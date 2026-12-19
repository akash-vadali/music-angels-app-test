export type Language = 'en' | 'es';
export type Translate = (english: string, spanish: string) => string;
export const chapters = ['Greater Philadelphia', 'Music Angels in Spain'] as const;
export type Chapter = (typeof chapters)[number];
export const categories = ['therapy', 'outreach', 'mentorship', 'masterclass', 'chapter'] as const;
export type Category = (typeof categories)[number];
export const roles = ['Admin', 'Co-Admin', 'Approved Contributor', 'Member'] as const;
export type Role = (typeof roles)[number];
export const flags = ['canPostToFeed', 'canTakeAttendance', 'canManageGroups'] as const;
export type Permission = (typeof flags)[number];
export type Permissions = Record<Permission, boolean>;
export const statuses = ['Student', 'Adult'] as const;
export type MemberStatus = (typeof statuses)[number];
export interface Profile {
  name: string;
  status: MemberStatus;
  instruments: string[];
  chapter: Chapter;
  interests: Category[];
}
export interface Member extends Profile, Permissions {
  id: string;
  role: Role;
  portrait?: number;
}

export interface Message {
  id: string;
  authorId: string;
  body: string;
  created: number;
}
export interface GroupInfo {
  id: string;
  name: string;
  description: string;
  chapter: Chapter;
  approval: boolean;
}
export interface Group extends GroupInfo {
  memberIds: string[];
  requests: string[];
  announcements: Message[];
}

export const marks = ['Present', 'Absent', 'Excused'] as const;
export type Mark = (typeof marks)[number];
export interface Performance {
  memberId: string;
  instrument: string;
  piece: string;
}
export interface Schedule {
  id: string;
  title: string;
  description: string;
  category: Category;
  chapter: Chapter;
  location: string;
  startsAt: number;
  minutes: number;
  groupId?: string;
  tags: string[];
  capacity: number;
  slots: number;
  shifts: string[];
}
export interface MusicEvent extends Schedule {
  cancelled: boolean;
  going: string[];
  waitlist: string[];
  // Older local snapshots can lack individual signup times.
  rsvpTimes?: Record<string, number>;
  performers: Performance[];
  volunteers: Record<string, string>;
  attendance: Record<string, Mark>;
}

export const postTypes = ['update', 'workshop', 'photo', 'audio', 'video', 'newsletter'] as const;
export type PostType = (typeof postTypes)[number];
export interface Story {
  id: string;
  type: PostType;
  title: string;
  body: string;
  url?: string;
  photo?: string;
  alt?: string;
  linkTitle?: string;
}
export interface Post extends Story {
  authorId: string;
  created: number;
  pinned: boolean;
  reactions: string[];
  comments: Message[];
}
export interface Mentorship {
  id: string;
  studentId: string;
  mentorId: string;
  notes: Message[];
  active: boolean;
}

export interface Community {
  version: 1;
  viewerId: string;
  language: Language;
  members: Member[];
  groups: Group[];
  events: MusicEvent[];
  posts: Post[];
  pairs: Mentorship[];
}
