import type { Community, GroupInfo, Language, Message, Permissions, Profile, Role, Story } from './models';
import { can, canAssign, isStaff, memberFor, viewer } from './access';
import { newEvent, scheduleIsValid, updateEvent, type EventAction } from './events';
import { toggle, validLink } from '../utils/labels';

export type Command =
  | EventAction
  | { type: 'view'; id: string }
  | { type: 'language'; language: Language }
  | { type: 'profile'; profile: Profile }
  | { type: 'permissions'; id: string; role: Role; flags: Permissions }
  | { type: 'savePost'; story: Story }
  | { type: 'pin' | 'react' | 'removePost'; id: string }
  | { type: 'comment' | 'announce' | 'note'; id: string; text: string; messageId: string }
  | { type: 'removeComment' | 'removeAnnouncement'; id: string; messageId: string }
  | { type: 'saveGroup'; group: GroupInfo }
  | { type: 'join' | 'leave'; id: string }
  | { type: 'approve' | 'decline' | 'removeMember'; id: string; memberId: string }
  | { type: 'pair'; id: string; mentorId: string; studentId: string }
  | { type: 'endPair'; id: string }
  | { type: 'reset'; fresh: Community };

export function storyIsValid(story: Story) {
  if (!story.title.trim() || !story.body.trim()) return false;
  if (story.type === 'photo') return !!story.photo && !!story.alt?.trim();
  if (story.type === 'audio' || story.type === 'video' || story.type === 'newsletter') {
    return validLink(story.url || '');
  }
  return true;
}

function change<T extends { id: string }>(items: T[], id: string, apply: (item: T) => T) {
  return items.map(item => (item.id === id ? apply(item) : item));
}

export function reduceCommunity(data: Community, action: Command, now: number): Community {
  const me = viewer(data);
  const staff = isStaff(me);
  const manages = can(me, 'canManageGroups');
  const message = (id: string, body: string): Message => ({
    id,
    body: body.trim(),
    authorId: me.id,
    created: now,
  });
  switch (action.type) {
    case 'view':
      return memberFor(data, action.id) ? { ...data, viewerId: action.id } : data;
    case 'language':
      return { ...data, language: action.language };
    case 'reset':
      return me.role === 'Admin' ? action.fresh : data;
    case 'profile': {
      const profile = action.profile;
      if (!profile.name.trim() || !profile.instruments.length) return data;
      const members = change(data.members, me.id, member => ({
        ...member,
        name: profile.name.trim(),
        status: profile.status,
        instruments: profile.instruments,
        chapter: profile.chapter,
        interests: profile.interests,
      }));
      // Keep the history of a pairing when the student graduates.
      const pairs =
        profile.status === me.status
          ? data.pairs
          : data.pairs.map(p =>
              p.studentId === me.id || p.mentorId === me.id ? { ...p, active: false } : p,
            );
      return { ...data, members, pairs };
    }
    case 'permissions': {
      const target = memberFor(data, action.id);
      if (!target || !canAssign(data, target, action.role)) return data;
      return {
        ...data,
        members: change(data.members, action.id, m => ({ ...m, ...action.flags, role: action.role })),
      };
    }
    case 'saveEvent':
    case 'cancelEvent':
    case 'attend':
    case 'rsvp':
    case 'perform':
    case 'volunteer': {
      if (
        (action.type === 'saveEvent' || action.type === 'cancelEvent' || action.type === 'attend') &&
        !can(me, 'canTakeAttendance')
      )
        return data;
      if (action.type === 'attend' && action.memberIds.some(id => !memberFor(data, id))) return data;
      const id = action.type === 'saveEvent' ? action.event.id : action.id;
      if (action.type === 'saveEvent' && !data.events.some(e => e.id === id)) {
        if (!scheduleIsValid(action.event)) return data;
        return { ...data, events: [newEvent(action.event), ...data.events] };
      }
      return { ...data, events: change(data.events, id, e => updateEvent(e, action, me.id, now)) };
    }
    case 'savePost': {
      if (!can(me, 'canPostToFeed') || !storyIsValid(action.story)) return data;
      const story = action.story;
      if (data.posts.some(p => p.id === story.id)) {
        return { ...data, posts: change(data.posts, story.id, p => ({ ...p, ...story })) };
      }
      return {
        ...data,
        posts: [
          { ...story, created: now, authorId: me.id, pinned: false, reactions: [], comments: [] },
          ...data.posts,
        ],
      };
    }
    case 'pin':
      if (!can(me, 'canPostToFeed')) return data;
      return { ...data, posts: change(data.posts, action.id, p => ({ ...p, pinned: !p.pinned })) };
    case 'react':
      return {
        ...data,
        posts: change(data.posts, action.id, p => ({ ...p, reactions: toggle(p.reactions, me.id) })),
      };
    case 'removePost':
      return staff ? { ...data, posts: data.posts.filter(p => p.id !== action.id) } : data;
    case 'comment':
      if (!action.text.trim()) return data;
      return {
        ...data,
        posts: change(data.posts, action.id, p => ({
          ...p,
          comments: [...p.comments, message(action.messageId, action.text)],
        })),
      };
    case 'removeComment':
      return {
        ...data,
        posts: change(data.posts, action.id, p => ({
          ...p,
          comments: p.comments.filter(c => c.id !== action.messageId || (!staff && c.authorId !== me.id)),
        })),
      };
    case 'saveGroup': {
      if (!manages || !action.group.name.trim() || !action.group.description.trim()) return data;
      const group = action.group;
      if (data.groups.some(g => g.id === group.id)) {
        return {
          ...data,
          groups: change(data.groups, group.id, g => ({
            ...g,
            ...group,
            requests: group.approval ? g.requests : [],
            memberIds: group.approval ? g.memberIds : [...new Set([...g.memberIds, ...g.requests])],
          })),
        };
      }
      return {
        ...data,
        groups: [{ ...group, memberIds: [me.id], requests: [], announcements: [] }, ...data.groups],
      };
    }
    case 'join':
    case 'leave':
    case 'approve':
    case 'decline':
    case 'removeMember': {
      const id = 'memberId' in action ? action.memberId : me.id;
      if ('memberId' in action && (!manages || !memberFor(data, id))) return data;
      return {
        ...data,
        groups: change(data.groups, action.id, g => {
          const members = g.memberIds.filter(i => i !== id);
          const requests = g.requests.filter(i => i !== id);
          if (action.type === 'join') {
            if (g.memberIds.includes(id) || g.requests.includes(id)) return g;
            return g.approval ? { ...g, requests: [...requests, id] } : { ...g, memberIds: [...members, id] };
          }
          if (action.type === 'approve') {
            return g.requests.includes(id) ? { ...g, requests, memberIds: [...members, id] } : g;
          }
          return { ...g, requests, memberIds: action.type === 'decline' ? g.memberIds : members };
        }),
      };
    }
    case 'announce':
      if (!manages || !action.text.trim()) return data;
      return {
        ...data,
        groups: change(data.groups, action.id, g => ({
          ...g,
          announcements: [message(action.messageId, action.text), ...g.announcements],
        })),
      };
    case 'removeAnnouncement':
      if (!manages) return data;
      return {
        ...data,
        groups: change(data.groups, action.id, g => ({
          ...g,
          announcements: g.announcements.filter(a => a.id !== action.messageId),
        })),
      };
    case 'pair': {
      const { mentorId, studentId } = action;
      if (
        !staff ||
        memberFor(data, mentorId)?.status !== 'Adult' ||
        memberFor(data, studentId)?.status !== 'Student' ||
        data.pairs.some(p => p.active && p.studentId === studentId && p.mentorId === mentorId)
      )
        return data;
      return {
        ...data,
        pairs: [{ id: action.id, mentorId, studentId, notes: [], active: true }, ...data.pairs],
      };
    }
    case 'note':
      if (!action.text.trim()) return data;
      return {
        ...data,
        pairs: change(data.pairs, action.id, p => {
          if (!p.active || (!staff && p.studentId !== me.id && p.mentorId !== me.id)) return p;
          return { ...p, notes: [message(action.messageId, action.text), ...p.notes] };
        }),
      };
    case 'endPair':
      if (!staff) return data;
      return { ...data, pairs: change(data.pairs, action.id, p => ({ ...p, active: false })) };
  }
}
