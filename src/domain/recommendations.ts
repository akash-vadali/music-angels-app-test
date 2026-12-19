import type { Community, MusicEvent, Translate } from './models';
import { viewer } from './access';
import { byDate, endsAt, wallTime, weekday } from '../utils/dates';
import { normalize } from '../utils/labels';

function features(e: MusicEvent) {
  const { date, time } = wallTime(e.startsAt, e.chapter);
  const hour = Number(time.slice(0, 2));
  return { day: weekday(date), period: hour < 12 ? 0 : hour < 17 ? 1 : 2, tags: e.tags.map(normalize) };
}

export function historyWeight(event: MusicEvent, memberId: string) {
  const mark = event.attendance[memberId];
  if (mark) return mark === 'Present' ? 3 : 0;
  return event.going.includes(memberId) ? 1 : 0;
}

export function momentum(event: MusicEvent, now: number) {
  const weekAgo = now - 7 * 86400000;
  const recent = [...event.going, ...event.waitlist].filter(id => {
    const at = event.rsvpTimes?.[id];
    return at !== undefined && at >= weekAgo && at <= now;
  }).length;
  // Three points for occupancy, two for gaining half a room in the last week.
  return (
    3 * Math.min(1, event.going.length / event.capacity) + 2 * Math.min(1, (recent * 2) / event.capacity)
  );
}

export function recommend(data: Community, now: number, t: Translate) {
  const me = viewer(data);
  const myGroups = data.groups.filter(g => g.memberIds.includes(me.id)).map(g => g.id);
  const skills = me.instruments.map(normalize);
  const past = data.events
    .filter(e => !e.cancelled && endsAt(e) <= now)
    .map(e => ({ ...features(e), event: e, weight: historyWeight(e, me.id) }))
    .filter(row => row.weight > 0);
  // One unverified RSVP alone must not have the confidence of one verified visit.
  const total = Math.max(
    3,
    past.reduce((n, row) => n + row.weight, 0),
  );
  const share = (matches: (p: (typeof past)[number]) => boolean) =>
    past.reduce((sum, row) => sum + (matches(row) ? row.weight : 0), 0) / total;

  return data.events
    .filter(e => !e.cancelled && endsAt(e) > now)
    .map(event => {
      const { day, period, tags } = features(event);
      const familiar = share(p => p.event.category === event.category);
      const sameChapter = me.chapter === event.chapter;
      const sameGroup = !!event.groupId && myGroups.includes(event.groupId);
      const skill = me.instruments.find(s => tags.includes(normalize(s)));
      const overlap = skills.filter(s => tags.includes(s)).length;
      const parts = {
        category: 24 * familiar + (me.interests.includes(event.category) ? 6 : 0),
        location:
          (sameChapter ? 8 : 0) +
          8 * share(p => p.event.chapter === event.chapter) +
          4 * share(p => normalize(p.event.location) === normalize(event.location)),
        group: (sameGroup ? 10 : 0) + 5 * share(p => !!event.groupId && p.event.groupId === event.groupId),
        skills: Math.min(overlap * 10, 12) + 3 * share(p => p.tags.some(tag => tags.includes(tag))),
        timing: 7.5 * share(p => p.day === day) + 7.5 * share(p => p.period === period),
        momentum: momentum(event, now),
      };
      const reasons: [number, string][] = [
        [
          parts.category,
          familiar
            ? t('You’ve signed up for similar events', 'Ya te apuntaste a eventos similares')
            : t('One of your preferred event types', 'Uno de tus tipos de evento favoritos'),
        ],
        [
          parts.group,
          sameGroup
            ? t('Hosted by one of your groups', 'Lo organiza uno de tus grupos')
            : t('A group you’ve attended before', 'Ya has participado con este grupo'),
        ],
        [
          parts.skills,
          skill
            ? t('Matches your instrument', 'Coincide con tu instrumento') + ' · ' + skill
            : t('Similar skills to past events', 'Habilidades similares a eventos anteriores'),
        ],
        [parts.timing, t('Fits your usual schedule', 'Coincide con tu horario habitual')],
        [
          parts.location,
          sameChapter
            ? t('In your chapter', 'En tu sede') + ' · ' + event.chapter
            : t('Near past events you joined', 'Cerca de eventos anteriores'),
        ],
        [parts.momentum, t('Filling up with fellow members', 'Otros miembros se están apuntando')],
      ];
      const present = past.some(p => p.weight === 3 && p.event.category === event.category);
      if (present) {
        const names = {
          therapy: t('Matches your past music therapy workshops', 'Como tus talleres de musicoterapia'),
          outreach: t('Matches your past outreach visits', 'Como tus visitas comunitarias'),
          mentorship: t('Matches your past mentoring sessions', 'Como tus sesiones de mentoría'),
          masterclass: t('Matches your past masterclasses', 'Como tus clases magistrales'),
          chapter: t('Matches your past chapter gatherings', 'Como tus encuentros anteriores'),
        };
        reasons[0][1] = names[event.category];
      }
      const score = Object.values(parts).reduce((sum, n) => sum + n, 0);
      const reason =
        score === 0
          ? t('Explore something new', 'Descubre algo nuevo')
          : reasons.sort((a, b) => b[0] - a[0])[0][1];
      return { event, score, reason, parts };
    })
    .sort((a, b) => b.score - a.score || byDate(a.event, b.event));
}

export function serviceEvents(data: Community, id: string, now: number) {
  return data.events
    .filter(e => !e.cancelled && e.attendance[id] === 'Present' && endsAt(e) <= now)
    .sort((a, b) => byDate(b, a));
}

export function serviceMinutes(data: Community, id: string, now: number) {
  return serviceEvents(data, id, now).reduce((sum, e) => sum + e.minutes, 0);
}
