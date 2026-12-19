import type { Community, Member, Permission, Role } from './models';

export const memberFor = (data: Community, id: string) => data.members.find(person => person.id === id)!;

export const viewer = (data: Community) => memberFor(data, data.viewerId);

export const isStaff = (member: Member) => member.role === 'Admin' || member.role === 'Co-Admin';

export const can = (member: Member, permission: Permission) => isStaff(member) || member[permission];

export const canAssign = (data: Community, target: Member, role: Role) =>
  viewer(data).role === 'Admin' &&
  (role === 'Admin' ||
    target.role !== 'Admin' ||
    data.members.some(m => m.id !== target.id && m.role === 'Admin'));

export const memberRole = (member: Member) =>
  member.role === 'Member' ? member.status + ' Member' : member.role;
