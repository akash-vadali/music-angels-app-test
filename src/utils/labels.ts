import type { Category, Mark, MemberStatus, Permission, PostType, Role, Translate } from '../domain/models';

const categoryNames: Record<Category, [string, string]> = {
  therapy: ['Music Therapy Workshop', 'Taller de musicoterapia'],
  outreach: ['Community Outreach', 'Servicio comunitario'],
  mentorship: ['Mentorship Session', 'Sesión de mentoría'],
  masterclass: ['Masterclass with Guest Musicians', 'Clase con músicos invitados'],
  chapter: ['Chapter Gathering', 'Encuentro de la sede'],
};
export const categoryLabel = (key: Category, t: Translate) => t(...categoryNames[key]);
export function shortCategory(key: Category, t: Translate) {
  if (key === 'masterclass') return t('Guest masterclass', 'Clase magistral');
  if (key === 'therapy') return t('Music therapy', 'Musicoterapia');
  if (key === 'mentorship') return t('Mentorship', 'Mentoría');
  return categoryLabel(key, t);
}

export const statusLabel = (status: MemberStatus, t: Translate) =>
  status === 'Student' ? t('Student', 'Estudiante') : t('Adult', 'Adulto');
export function roleLabel(role: Role | string, t: Translate) {
  switch (role) {
    case 'Admin':
      return t('Admin', 'Admin');
    case 'Co-Admin':
      return t('Co-Admin', 'Coadmin');
    case 'Approved Contributor':
      return t('Approved Contributor', 'Colaborador autorizado');
    case 'Student Member':
      return t('Student Member', 'Miembro estudiante');
    case 'Adult Member':
      return t('Adult Member', 'Miembro adulto');
    default:
      return t('Member', 'Miembro');
  }
}
export function flagLabel(flag: Permission, t: Translate) {
  switch (flag) {
    case 'canPostToFeed':
      return t('Post to feed', 'Publicar en el muro');
    case 'canTakeAttendance':
      return t('Manage events & take attendance', 'Gestionar eventos y asistencia');
    case 'canManageGroups':
      return t('Manage groups', 'Gestionar grupos');
  }
}
export function markLabel(mark: Mark, t: Translate) {
  switch (mark) {
    case 'Present':
      return t('Present', 'Presente');
    case 'Absent':
      return t('Absent', 'Ausente');
    case 'Excused':
      return t('Excused', 'Justificada');
  }
}
export function typeLabel(type: PostType, t: Translate) {
  switch (type) {
    case 'update':
      return t('Community update', 'Comunidad');
    case 'workshop':
      return t('Workshop recap', 'Resumen del taller');
    case 'photo':
      return t('Photo', 'Foto');
    case 'audio':
      return t('Audio', 'Audio');
    case 'video':
      return t('Video', 'Vídeo');
    case 'newsletter':
      return t('Newsletter', 'Boletín');
  }
}
export function memberCount(count: number, t: Translate) {
  return count + (count === 1 ? t(' member', ' miembro') : t(' members', ' miembros'));
}
export function goingCount(count: number, t: Translate) {
  return count + (count === 1 ? t(' going', ' asiste') : t(' going', ' asisten'));
}

export const uniqueList = (value: string) => [
  ...new Set(
    value
      .split(',')
      .map(s => s.trim())
      .filter(Boolean),
  ),
];
export const normalize = (value: string) =>
  value
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
export const matches = (text: string, query: string) => normalize(text).includes(normalize(query));
export const toggle = <T>(list: T[], value: T) =>
  list.includes(value) ? list.filter(v => v !== value) : [...list, value];

export const makeId = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);

export function validLink(url: string) {
  return /^https?:\/\/[^\s/]+\.[^\s/]+(?:\/[^\s]*)?$/i.test(url);
}
