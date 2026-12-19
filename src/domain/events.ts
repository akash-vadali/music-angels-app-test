import type { Mark, MusicEvent, Performance, Schedule } from './models';
import { endsAt } from '../utils/dates';

export type EventAction =
  | { type: 'saveEvent'; event: Schedule }
  | { type: 'cancelEvent'; id: string }
  | { type: 'attend'; id: string; memberIds: string[]; mark?: Mark }
  | { type: 'rsvp'; id: string; join: boolean }
  | { type: 'perform'; id: string; signup?: Omit<Performance, 'memberId'> }
  | { type: 'volunteer'; id: string; shift?: string };

export function scheduleIsValid(s: Schedule, original?: MusicEvent) {
  return (
    !!s.title.trim() &&
    !!s.location.trim() &&
    Number.isFinite(s.startsAt) &&
    Number.isInteger(s.minutes) &&
    s.minutes > 0 &&
    s.minutes <= 1440 &&
    Number.isInteger(s.capacity) &&
    s.capacity >= Math.max(1, original?.going.length ?? 0) &&
    Number.isInteger(s.slots) &&
    s.slots >= (original?.performers.length ?? 0) &&
    s.slots <= s.capacity &&
    Object.values(original?.volunteers ?? {}).every(shift => s.shifts.includes(shift))
  );
}

export function newEvent(schedule: Schedule): MusicEvent {
  return {
    ...schedule,
    cancelled: false,
    going: [],
    waitlist: [],
    rsvpTimes: {},
    performers: [],
    volunteers: {},
    attendance: {},
  };
}

function promote(event: MusicEvent) {
  const places = event.capacity - event.going.length;
  if (places <= 0 || !event.waitlist.length) return event;
  return {
    ...event,
    going: [...event.going, ...event.waitlist.slice(0, places)],
    waitlist: event.waitlist.slice(places),
  };
}

// Only called after the command has passed the actor's permission check.
export function updateEvent(event: MusicEvent, action: EventAction, id: string, now: number): MusicEvent {
  if (event.cancelled) return event;
  switch (action.type) {
    case 'cancelEvent':
      return { ...event, cancelled: true };
    case 'saveEvent':
      return scheduleIsValid(action.event, event) ? promote({ ...event, ...action.event }) : event;
    case 'attend': {
      const attendance = { ...event.attendance };
      for (const memberId of action.memberIds) {
        if (action.mark) attendance[memberId] = action.mark;
        else delete attendance[memberId];
      }
      return { ...event, attendance };
    }
  }
  if (endsAt(event) <= now) return event;
  const going = event.going.includes(id);
  const waiting = event.waitlist.includes(id);
  switch (action.type) {
    case 'rsvp': {
      if (action.join) {
        if (going || waiting) return event;
        return goingOrWaiting(event, id, now);
      }
      if (!going && !waiting) return event;
      const volunteers = { ...event.volunteers };
      const rsvpTimes = { ...event.rsvpTimes };
      delete volunteers[id];
      delete rsvpTimes[id];
      return promote({
        ...event,
        volunteers,
        rsvpTimes,
        going: event.going.filter(m => m !== id),
        waitlist: event.waitlist.filter(m => m !== id),
        performers: event.performers.filter(p => p.memberId !== id),
      });
    }
    case 'perform': {
      if (!going) return event;
      const performers = event.performers.filter(p => p.memberId !== id);
      if (!action.signup) return { ...event, performers };
      const instrument = action.signup.instrument.trim();
      const piece = action.signup.piece.trim();
      if (!instrument || !piece || performers.length >= event.slots) return event;
      return { ...event, performers: [...performers, { memberId: id, instrument, piece }] };
    }
    case 'volunteer': {
      if (!going || (action.shift && !event.shifts.includes(action.shift))) return event;
      const volunteers = { ...event.volunteers };
      if (action.shift) volunteers[id] = action.shift;
      else delete volunteers[id];
      return { ...event, volunteers };
    }
  }
}

function goingOrWaiting(event: MusicEvent, id: string, now: number) {
  const rsvpTimes = { ...event.rsvpTimes, [id]: now };
  return event.going.length < event.capacity
    ? { ...event, rsvpTimes, going: [...event.going, id] }
    : { ...event, rsvpTimes, waitlist: [...event.waitlist, id] };
}

export function attendanceRoster(event: MusicEvent) {
  return [...new Set([...event.going, ...Object.keys(event.attendance)])];
}
