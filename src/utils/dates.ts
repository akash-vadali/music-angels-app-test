import type { Chapter, Language, Schedule } from '../domain/models';

const pad = (n: number) => String(n).padStart(2, '0');
export const zone = (chapter: Chapter) =>
  chapter === 'Music Angels in Spain' ? 'Europe/Madrid' : 'America/New_York';

const formatters = new Map<string, Intl.DateTimeFormat>();
function formatter(lang: Language, opts: Intl.DateTimeFormatOptions) {
  const key = lang + JSON.stringify(opts);
  let fmt = formatters.get(key);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat(lang === 'es' ? 'es-ES' : 'en-US', opts);
    formatters.set(key, fmt);
  }
  return fmt;
}

// Store instants in UTC, but show and edit each event in its venue's time zone.
export function wallTime(ms: number, chapter: Chapter) {
  const parts = formatter('en', {
    timeZone: zone(chapter),
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(ms);
  const get = (type: string) => parts.find(p => p.type === type)!.value;
  return {
    date: get('year') + '-' + get('month') + '-' + get('day'),
    time: pad(Number(get('hour')) % 24) + ':' + get('minute'),
  };
}

export function instant(date: string, time: string, chapter: Chapter) {
  if (!/^20\d\d-\d\d-\d\d$/.test(date) || !/^[0-2]\d:[0-5]\d$/.test(time)) return NaN;
  const desired = Date.parse(date + 'T' + time + ':00Z');
  if (!Number.isFinite(desired)) return NaN;
  let candidate = desired;
  // The offset can change on the chosen date. Confirm the converted wall time
  // to reject invalid dates and nonexistent hours during a DST transition.
  for (let n = 0; n < 3; n++) {
    const wall = wallTime(candidate, chapter);
    if (wall.date === date && wall.time === time) return candidate;
    candidate += desired - Date.parse(wall.date + 'T' + wall.time + ':00Z');
  }
  return NaN;
}

export const eventDay = (e: Schedule) => wallTime(e.startsAt, e.chapter).date;
export const endsAt = (e: Schedule) => e.startsAt + e.minutes * 60000;
export const byDate = (a: Schedule, b: Schedule) => a.startsAt - b.startsAt;
const midnight = (day: string) => new Date(day + 'T00:00:00Z');
export const weekday = (day: string) => midnight(day).getUTCDay();
export function addDays(day: string, n: number) {
  const date = midnight(day);
  date.setUTCDate(date.getUTCDate() + n);
  return date.toISOString().slice(0, 10);
}
export const monthStart = (day: string) => day.slice(0, 8) + '01';
export function moveMonth(day: string, n: number) {
  const date = midnight(monthStart(day));
  date.setUTCMonth(date.getUTCMonth() + n);
  return date.toISOString().slice(0, 10);
}
export function calendarDays(day: string, week: boolean) {
  const base = week ? day : monthStart(day);
  const first = addDays(base, -weekday(base));
  const count = week
    ? 7
    : Math.ceil((weekday(base) + Number(addDays(moveMonth(day, 1), -1).slice(-2))) / 7) * 7;
  return Array.from({ length: count }, (_, i) => addDays(first, i));
}
export const dayLabel = (day: string, lang: Language, opts: Intl.DateTimeFormatOptions) =>
  formatter(lang, { ...opts, timeZone: 'UTC' }).format(midnight(day));
export const monthLabel = (day: string, lang: Language) =>
  dayLabel(day, lang, { month: 'long', year: 'numeric' });
export const fullDay = (day: string, lang: Language) =>
  dayLabel(day, lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const postDate = (ms: number, lang: Language) =>
  formatter(lang, { day: 'numeric', month: 'short', year: 'numeric' }).format(ms);

export function timeRange(e: Schedule, lang: Language) {
  const fmt = formatter(lang, {
    timeZone: zone(e.chapter),
    hour: lang === 'es' ? '2-digit' : 'numeric',
    minute: '2-digit',
  });
  return fmt.format(e.startsAt) + ' – ' + fmt.format(endsAt(e));
}
export const hoursLabel = (minutes: number, lang: Language) =>
  (minutes / 60).toLocaleString(lang === 'es' ? 'es-ES' : 'en-US', { maximumFractionDigits: 2 }) + ' h';
