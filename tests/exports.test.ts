import assert from 'node:assert/strict';
import test from 'node:test';
import { seed } from '../src/data/seed';
import { attendanceFile, backupFile, calendarFile } from '../src/utils/exports';
import { reduceCommunity } from '../src/domain/reducer';

const time = Date.parse('2026-12-18T23:00:00Z');

test('Madrid calendar downloads encode UTC, skip cancelled events and fold long UTF-8 lines', () => {
  const s = seed(time);
  const e = s.events.find(e => e.id === 'patio')!;
  const file = calendarFile(
    [
      { ...e, description: 'Áéñ'.repeat(80) + ' first\nsecond; last\\word' },
      { ...s.events[0], cancelled: true },
    ],
    time,
  );
  assert.equal(file.format, 'ics');
  assert.match(file.filename, /\.ics$/);
  assert.ok(file.content.split('\r\n').every(line => Buffer.byteLength(line) <= 75));
  assert.ok(file.content.endsWith('\r\nEND:VCALENDAR\r\n'));
  assert.equal(file.content.split('BEGIN:VEVENT').length - 1, 1);
  const unfolded = file.content.replace(/\r\n /g, '');
  assert.match(unfolded, /DTSTART:20261228T160000Z/);
  assert.match(unfolded, /DTEND:20261228T180000Z/);
  assert.ok(unfolded.includes('LOCATION:Fundación Trébol\\, Madrid'));
  assert.ok(unfolded.includes('Áéñ'.repeat(80) + ' first\\nsecond\\; last\\\\word'));
});

test('CSV handles quoted names, non-ASCII text, walk-ins, waitlists and verified hours', () => {
  const s = seed(time);
  const e = s.events.find(event => event.id === 'joy')!;
  const data = reduceCommunity(s, { type: 'attend', id: e.id, memberIds: ['ines'], mark: 'Present' }, time);
  const changed = data.events.find(event => event.id === 'joy')!;
  const csv = attendanceFile({ ...changed, title: '=Title "1", Demo', waitlist: ['mia'] }, data, time);
  assert.equal(csv.content[0], '\uFEFF');
  assert.match(csv.content, /"'=Title ""1"", Demo"/);
  assert.ok(csv.content.includes('"Inés Molina","Adult","Walk-in","Present","1.5"'));
  assert.ok(csv.content.includes('"Anna Whitmore","Adult","Going","Excused","0"'));
  assert.ok(csv.content.includes('"Mia Chen","Student","Waitlist","Unmarked","0"'));
  const disabled = attendanceFile({ ...changed, cancelled: true }, data, time);
  assert.ok(!disabled.content.includes('"Present","1.5"'));
});

test('a JSON backup preserves the full demo snapshot, including language and queued members', () => {
  const data = reduceCommunity(seed(time), { type: 'rsvp', id: 'guest', join: true }, time);
  const file = backupFile({ ...data, language: 'es' });
  assert.equal(file.format, 'json');
  assert.deepEqual(JSON.parse(file.content), JSON.parse(JSON.stringify({ ...data, language: 'es' })));
});
