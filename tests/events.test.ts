import test from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../src/data/seed';
import { reduceCommunity, type Command } from '../src/domain/reducer';
import { scheduleIsValid, attendanceRoster } from '../src/domain/events';
import { recommend, historyWeight, serviceMinutes, momentum } from '../src/domain/recommendations';
import { instant, wallTime, calendarDays, addDays, moveMonth } from '../src/utils/dates';
import { chapters, type Community, type Schedule } from '../src/domain/models';

const now = Date.parse('2026-12-18T23:00:00Z');
const event = (s: Community, id: string) => s.events.find(e => e.id === id)!;
const run = (s: Community, ...actions: Command[]) =>
  actions.reduce((state, a) => reduceCommunity(state, a, now), s);
const as = (id: string): Command => ({ type: 'view', id });
const rank = (s: Community) => recommend(s, now, en => en);

test('DST conversions use venue time and reject invalid dates or nonexistent local hours', () => {
  const [pa, es] = chapters;
  assert.equal(new Date(instant('2026-07-14', '10:00', pa)).toISOString(), '2026-07-14T14:00:00.000Z');
  assert.equal(new Date(instant('2026-07-14', '10:00', es)).toISOString(), '2026-07-14T08:00:00.000Z');
  assert.equal(new Date(instant('2026-12-14', '00:00', es)).toISOString(), '2026-12-13T23:00:00.000Z');
  for (const [date, time, where] of [
    ['2026-02-29', '14:00', pa],
    ['2026-03-08', '02:30', pa],
    ['2026-03-29', '02:10', es],
    ['2026-12-10', '24:30', es],
    ['2026-12-10', '09:60', es],
    ['2026-00-12', '12:00', es],
  ] as const)
    assert.ok(Number.isNaN(instant(date, time, where)));
  assert.deepEqual(wallTime(instant('2026-11-01', '01:30', pa), pa), { date: '2026-11-01', time: '01:30' });
});

test('calendar covers leap days, six-week months, and year boundaries', () => {
  assert.equal(addDays('2024-02-28', 1), '2024-02-29');
  assert.equal(moveMonth('2026-12-31', 1), '2027-01-01');
  assert.equal(calendarDays('2026-08-10', false).length, 42);
  assert.deepEqual(calendarDays('2026-12-31', true), [
    '2026-12-27',
    '2026-12-28',
    '2026-12-29',
    '2026-12-30',
    '2026-12-31',
    '2027-01-01',
    '2027-01-02',
  ]);
});

test('seed dates are relative and internally consistent on both sides of DST', () => {
  for (const start of ['2026-03-03', '2026-03-19', '2026-10-24', '2026-12-31']) {
    const clock = Date.parse(start + 'T15:00Z');
    const s = seed(clock);
    assert.equal(recommend(s, clock, en => en).length, 11);
    assert.ok(s.events.every(e => scheduleIsValid(e, e) && e.going.length <= e.capacity));
    assert.ok(s.events.every(e => e.going.every(id => s.members.some(m => m.id === id))));
  }
});

test('a full event has a unique FIFO queue, promoted on cancellation or added capacity', () => {
  const join: Command = { type: 'rsvp', id: 'guest', join: true };
  const leave: Command = { ...join, join: false };
  const start = seed(now);
  const queued = run(start, join, join, as('ines'), join, as('sam'), join);
  assert.deepEqual(event(start, 'guest').waitlist, []);
  assert.deepEqual(event(queued, 'guest').waitlist, ['min', 'ines', 'sam']);
  const cancelled = run(queued, as('jay'), leave, leave);
  assert.equal(event(cancelled, 'guest').going.length, 6);
  assert.equal(event(cancelled, 'guest').going.at(-1), 'min');
  assert.deepEqual(event(cancelled, 'guest').waitlist, ['ines', 'sam']);
  const expanded = run(cancelled, {
    type: 'saveEvent',
    event: { ...event(cancelled, 'guest'), capacity: 7 },
  });
  assert.equal(event(expanded, 'guest').going.at(-1), 'ines');
  assert.deepEqual(event(expanded, 'guest').waitlist, ['sam']);
  const left = run(expanded, as('sam'), leave);
  assert.equal(event(left, 'guest').waitlist.length, 0);
  assert.equal(event(left, 'guest').going.length, 7);
});

test('capacity, performance and volunteer reservations remain consistent', () => {
  const id = 'listening';
  const start = seed(now);
  const play: Command = { type: 'perform', id, signup: { instrument: 'Violin', piece: 'Adagio' } };
  const help: Command = { type: 'volunteer', id, shift: 'Room setup' };
  const noRSVP = run(start, play, help);
  assert.deepEqual(event(noRSVP, id), event(start, id));
  const signed = run(start, { type: 'rsvp', id, join: true }, play, help, play);
  const old = event(signed, id);
  assert.equal(old.performers.filter(p => p.memberId === 'min').length, 1);
  assert.equal(old.volunteers.min, 'Room setup');
  assert.equal(scheduleIsValid({ ...old, capacity: 1 }, old), false);
  assert.equal(scheduleIsValid({ ...old, slots: 1 }, old), false);
  assert.equal(scheduleIsValid({ ...old, shifts: [] }, old), false);
  const cancelled = event(run(signed, { type: 'rsvp', id, join: false }), id);
  assert.ok(!cancelled.performers.some(p => p.memberId === 'min'));
  assert.equal(cancelled.volunteers.min, undefined);
  assert.equal(old.volunteers.min, 'Room setup');
});

test('create, edit, and cancel an event without mutating earlier snapshots', () => {
  const first = seed(now);
  const schedule: Schedule = {
    id: 'recital',
    title: 'Recital',
    description: '',
    location: 'Town hall',
    chapter: chapters[1],
    category: 'chapter',
    startsAt: now + 3600000,
    minutes: 45,
    capacity: 1,
    slots: 1,
    tags: ['Piano'],
    shifts: [],
  };
  const created = run(first, { type: 'saveEvent', event: schedule });
  assert.equal(created.events.length, first.events.length + 1);
  const edited = run(created, { type: 'saveEvent', event: { ...schedule, title: 'New recital' } });
  assert.equal(event(edited, 'recital').title, 'New recital');
  assert.equal(event(created, 'recital').title, 'Recital');
  const cancelled = run(
    edited,
    { type: 'cancelEvent', id: schedule.id },
    { type: 'rsvp', id: schedule.id, join: true },
  );
  assert.ok(!rank(cancelled).some(r => r.event.id === schedule.id));
  assert.deepEqual(event(cancelled, schedule.id).going, []);
});

test('only completed, noncancelled Present records contribute service time', () => {
  const initial = seed(now);
  assert.equal(serviceMinutes(initial, 'min', now), 330);
  const attended = run(
    initial,
    { type: 'attend', id: 'ear', memberIds: ['min', 'dev'], mark: 'Present' },
    { type: 'attend', id: 'strings', memberIds: ['min'], mark: 'Present' },
  );
  assert.equal(serviceMinutes(attended, 'min', now), 420);
  assert.equal(serviceMinutes(attended, 'dev', now) - serviceMinutes(initial, 'dev', now), 90);
  const removed = run(
    attended,
    { type: 'cancelEvent', id: 'joy' },
    { type: 'attend', id: 'ear', memberIds: ['min'], mark: 'Excused' },
    { type: 'attend', id: 'visit', memberIds: ['min'] },
  );
  assert.equal(serviceMinutes(removed, 'min', now), 120);
  const walkIn = run(initial, { type: 'attend', id: 'joy', memberIds: ['sam'], mark: 'Present' });
  assert.ok(attendanceRoster(event(walkIn, 'joy')).includes('sam'));
});

test('past Present weighs three times an unmarked RSVP and affects rank immediately', () => {
  const initial = seed(now);
  const old = event(initial, 'ear');
  assert.deepEqual(
    ['mia', 'min', 'ben', 'dev', 'ann'].map(m => historyWeight(old, m)),
    [3, 1, 0, 0, 0],
  );
  const marked = run(initial, { type: 'attend', id: 'ear', memberIds: ['min'], mark: 'Present' });
  const item = (s: Community) => rank(s).find(x => x.event.id === 'guest')!;
  assert.ok(item(marked).parts.category > item(initial).parts.category);
  assert.ok(
    rank(marked).findIndex(r => r.event.id === 'guest') <
      rank(initial).findIndex(r => r.event.id === 'guest'),
  );
  assert.ok(rank(initial).every(r => r.score >= 0 && r.score <= 100 && r.reason.length > 0));
  assert.match(rank(initial)[0].reason, /outreach/);
  assert.equal(rank(run(initial, as('ines')))[0].event.chapter, chapters[1]);
});

test('RSVP momentum distinguishes equal occupancy, expires after a week and clears on cancellation', () => {
  const s = seed(now);
  const id = 'strings';
  const active = event(s, id);
  const stale = { ...active, rsvpTimes: {} };
  assert.ok(momentum(active, now) > momentum(stale, now));
  assert.equal(momentum(active, now + 8 * 86400000), momentum(stale, now));
  const joined = run(s, as('ben'), { type: 'rsvp', join: true, id });
  assert.equal(event(joined, id).rsvpTimes?.ben, now);
  const left = run(joined, { type: 'rsvp', join: false, id });
  assert.equal(event(left, id).rsvpTimes?.ben, undefined);
  assert.equal(momentum(event(left, id), now), momentum(active, now));
});

test('all six score components can contribute their maximum, and missing history still works', () => {
  const s = seed(now);
  const source = event(s, 'strings');
  const a = {
    ...source,
    tags: ['Violin', 'Piano'],
    capacity: source.going.length,
    rsvpTimes: Object.fromEntries(source.going.map(id => [id, now])),
  };
  const p = {
    ...a,
    id: 'past',
    startsAt: a.startsAt - 14 * 86400000,
    attendance: { min: 'Present' as const },
  };
  const ranked = rank({ ...s, events: [a, p] });
  assert.deepEqual(ranked[0].parts, {
    category: 30,
    location: 20,
    group: 15,
    skills: 15,
    timing: 15,
    momentum: 5,
  });
  assert.equal(ranked[0].score, 100);
  const cold = rank({ ...s, events: [a] });
  assert.ok(cold[0].score < 100 && cold[0].score > 0);
  assert.equal(rank({ ...s, events: [] }).length, 0);
});
