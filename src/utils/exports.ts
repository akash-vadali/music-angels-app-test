import type { Community, MusicEvent } from '../domain/models';
import { memberFor } from '../domain/access';
import { attendanceRoster } from '../domain/events';
import { endsAt, eventDay, wallTime, zone } from './dates';

export type Download = { filename: string; content: string; format: 'ics' | 'csv' | 'json' };

const utc = (ms: number) =>
  new Date(ms)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
const escaped = (value: string) =>
  value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n?|\n/g, '\\n')
    .replace(/[,;]/g, c => '\\' + c);

// RFC 5545 lines are folded at 75 octets without splitting a Unicode code point.
function fold(line: string) {
  let result = '';
  let bytes = 0;
  for (const char of line) {
    const code = char.codePointAt(0)!;
    const size = code <= 0x7f ? 1 : code <= 0x7ff ? 2 : code <= 0xffff ? 3 : 4;
    if (bytes + size > 75) {
      result += '\r\n ';
      bytes = 1;
    }
    result += char;
    bytes += size;
  }
  return result;
}

export function calendarFile(events: MusicEvent[], now = Date.now()): Download {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Music Angels Inc.//Events//EN',
    'CALSCALE:GREGORIAN',
  ];
  for (const event of events) {
    if (event.cancelled) continue;
    lines.push(
      'BEGIN:VEVENT',
      'UID:' + event.id + '@musicangelsinc.com',
      'DTSTAMP:' + utc(now),
      'DTSTART:' + utc(event.startsAt),
      'DTEND:' + utc(endsAt(event)),
      'SUMMARY:' + escaped(event.title),
      'LOCATION:' + escaped(event.location),
      'DESCRIPTION:' + escaped([event.chapter, event.description].join('\n')),
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return {
    filename: 'music-angels' + (events.length === 1 ? '-' + events[0].id : '') + '.ics',
    format: 'ics',
    content: lines.map(fold).join('\r\n') + '\r\n',
  };
}

function csvCell(value: string) {
  const safe = /^\s*[=+\-@]/.test(value) ? "'" + value : value;
  return '"' + safe.replace(/"/g, '""') + '"';
}
export function attendanceFile(event: MusicEvent, data: Community, now = Date.now()): Download {
  const rows = [
    [
      'Event',
      'Date',
      'Time',
      'Time zone',
      'Chapter',
      'Member ID',
      'Member',
      'Status',
      'RSVP',
      'Attendance',
      'Verified hours',
      'Instrument',
      'Piece',
      'Volunteer shift',
    ],
  ];
  for (const id of [...new Set([...attendanceRoster(event), ...event.waitlist])]) {
    const member = memberFor(data, id);
    const performer = event.performers.find(p => p.memberId === id);
    const mark = event.attendance[id];
    const minutes = mark === 'Present' && !event.cancelled && endsAt(event) <= now ? event.minutes : 0;
    rows.push([
      event.title,
      eventDay(event),
      wallTime(event.startsAt, event.chapter).time,
      zone(event.chapter),
      event.chapter,
      member.id,
      member.name,
      member.status,
      event.going.includes(id) ? 'Going' : event.waitlist.includes(id) ? 'Waitlist' : 'Walk-in',
      mark ?? 'Unmarked',
      String(Number((minutes / 60).toFixed(2))),
      performer?.instrument ?? '',
      performer?.piece ?? '',
      event.volunteers[id] ?? '',
    ]);
  }
  return {
    filename: 'attendance-' + event.id + '-' + eventDay(event) + '.csv',
    format: 'csv',
    content: '\uFEFF' + rows.map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n',
  };
}
export function backupFile(data: Community): Download {
  return { filename: 'music-angels-backup.json', format: 'json', content: JSON.stringify(data, null, 2) };
}
