import { useState } from 'react';
import { Text, View } from 'react-native';
import { useCommunity } from '../data/CommunityProvider';
import { isStaff, memberFor, memberRole } from '../domain/access';
import { chapters, roles, statuses, type Member, type Mentorship } from '../domain/models';
import { serviceEvents, serviceMinutes } from '../domain/recommendations';
import { useNav } from '../navigation';
import { Button, Choices, Confirm, Search, Segments } from '../components/controls';
import {
  Avatar,
  Composer,
  Empty,
  Headline,
  MessageList,
  Meta,
  Page,
  Row,
  SectionTitle,
} from '../components/layout';
import { dayLabel, eventDay, hoursLabel } from '../utils/dates';
import { categoryLabel, makeId, matches, memberCount, roleLabel, statusLabel } from '../utils/labels';
import { color, numbers, ui } from '../theme';
import { Support } from './Support';

export function Members() {
  const { t } = useCommunity();
  const [mode, setMode] = useState<'directory' | 'mentorship' | 'support'>('directory');
  return (
    <Page>
      <Headline title={t('Members', 'Miembros')} />
      <View style={[ui.paper, { paddingTop: 0 }]}>
        <Segments
          value={mode}
          onChange={setMode}
          options={[
            { value: 'directory', label: t('Directory', 'Directorio') },
            { value: 'mentorship', label: t('Mentorship', 'Mentorías') },
            { value: 'support', label: t('Support', 'Apoyar') },
          ]}
        />
      </View>
      {mode === 'directory' ? <Directory /> : mode === 'mentorship' ? <Mentorships /> : <Support />}
    </Page>
  );
}

const none = { role: '', status: '', chapter: '', instrument: '', group: '' };
function Directory() {
  const { t, lang, data, now } = useCommunity();
  const { push } = useNav();
  const [query, search] = useState('');
  const [show, setShow] = useState(false);
  const [filters, setFilters] = useState(none);
  const active = Object.values(filters).filter(Boolean).length;
  const fields = [
    {
      key: 'role',
      label: t('Role', 'Rol'),
      options: roles.map(value => ({ value, label: roleLabel(value, t) })),
    },
    {
      key: 'status',
      label: t('Member type', 'Tipo de miembro'),
      options: statuses.map(value => ({ value, label: statusLabel(value, t) })),
    },
    {
      key: 'chapter',
      label: t('Chapter', 'Sede'),
      options: chapters.map(value => ({ value, label: value })),
    },
    {
      key: 'instrument',
      label: t('Instrument', 'Instrumento'),
      options: [...new Set(data.members.flatMap(m => m.instruments))]
        .sort()
        .map(value => ({ value, label: value })),
    },
    {
      key: 'group',
      label: t('Group', 'Grupo'),
      options: data.groups.map(g => ({ value: g.id, label: g.name })),
    },
  ] as const;
  const members = data.members
    .filter(
      m =>
        matches([m.name, ...m.instruments, m.chapter].join(' '), query) &&
        (!filters.role || m.role === filters.role) &&
        (!filters.status || m.status === filters.status) &&
        (!filters.chapter || m.chapter === filters.chapter) &&
        (!filters.instrument || m.instruments.includes(filters.instrument)) &&
        (!filters.group || data.groups.find(g => g.id === filters.group)?.memberIds.includes(m.id)),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <View style={[ui.paper, ui.line, { paddingTop: 0, paddingBottom: 12 }]}>
        <Search
          label={t('Search names or instruments', 'Buscar nombres o instrumentos')}
          value={query}
          onChange={search}
        />
        <View style={ui.spread}>
          <Text style={ui.note}>{memberCount(members.length, t)}</Text>
          <View style={ui.row}>
            {(active > 0 || !!query) && (
              <Button
                tone="text"
                compact
                label={t('Clear', 'Borrar')}
                onPress={() => {
                  setFilters(none);
                  search('');
                }}
              />
            )}
            <Button
              tone="text"
              compact
              icon="sliders"
              label={
                show ? t('Done', 'Listo') : t('Filters', 'Filtros') + (active ? ' (' + active + ')' : '')
              }
              onPress={() => setShow(!show)}
            />
          </View>
        </View>
        {show && (
          <>
            {fields.map(f => (
              <Choices
                key={f.key}
                label={f.label}
                value={filters[f.key]}
                onChange={value => setFilters(prev => ({ ...prev, [f.key]: value }))}
                options={[{ value: '', label: t('All', 'Todos') }, ...f.options]}
              />
            ))}
            <Button
              label={t('Show results', 'Ver resultados') + ' (' + members.length + ')'}
              onPress={() => setShow(false)}
            />
          </>
        )}
      </View>
      {members.map(m => (
        <Row
          key={m.id}
          label={m.name}
          leading={<Avatar member={m} />}
          subtitle={[
            statusLabel(m.status, t),
            m.instruments.join(', '),
            m.role !== 'Member' ? roleLabel(m.role, t) : '',
          ]
            .filter(Boolean)
            .join(' · ')}
          end={
            <Text style={[ui.note, { color: color.navy }]}>
              {hoursLabel(serviceMinutes(data, m.id, now), lang)}
            </Text>
          }
          onPress={() => push({ screen: 'member', id: m.id })}
        />
      ))}
      {!members.length && (
        <Empty>{t('No matches. Try clearing a filter.', 'Sin resultados. Prueba a borrar un filtro.')}</Empty>
      )}
    </>
  );
}

export function MemberDetail({ id }: { id: string }) {
  const { t, lang, me, data, now } = useCommunity();
  const { push } = useNav();
  const m = memberFor(data, id);
  const groups = data.groups.filter(g => g.memberIds.includes(id));
  const events = serviceEvents(data, id, now);
  const pairs = data.pairs.filter(
    p =>
      p.active &&
      [p.mentorId, p.studentId].includes(id) &&
      (isStaff(me) || [p.mentorId, p.studentId].includes(me.id)),
  );
  return (
    <Page>
      <View style={[ui.paper, ui.line]}>
        <View style={ui.row}>
          <Avatar member={m} size={66} />
          <View style={ui.flex}>
            <Text style={ui.heading}>{m.name}</Text>
            <Text style={ui.note}>
              {roleLabel(memberRole(m), t)}
              {m.role !== 'Member' && ' · ' + statusLabel(m.status, t)}
            </Text>
          </View>
        </View>
        <Meta icon="globe" text={m.chapter} />
        <Meta icon="music" text={m.instruments.join(', ')} />
        {!!m.interests.length && (
          <Meta icon="star" text={m.interests.map(c => categoryLabel(c, t)).join(' · ')} />
        )}
        {m.id === me.id && (
          <Button
            tone="outline"
            compact
            label={t('Edit profile', 'Editar perfil')}
            icon="edit-2"
            onPress={() => push({ screen: 'profile' })}
          />
        )}
      </View>
      <View style={[ui.section, ui.line, { gap: 8 }]}>
        <Text style={ui.eyebrow}>{t('Verified service', 'Servicio verificado')}</Text>
        <Text style={[ui.heading, numbers]}>{hoursLabel(serviceMinutes(data, id, now), lang)}</Text>
        <Text style={ui.note}>
          {t(
            'Only completed events marked Present count toward service hours.',
            'Solo se cuentan los eventos terminados con asistencia marcada como Presente.',
          )}
        </Text>
      </View>
      {events.map(e => (
        <Row
          key={e.id}
          label={e.title}
          subtitle={dayLabel(eventDay(e), lang, { day: 'numeric', month: 'short', year: 'numeric' })}
          end={<Text style={[ui.label, numbers, { color: color.sage }]}>{hoursLabel(e.minutes, lang)}</Text>}
          onPress={() => push({ screen: 'event', id: e.id })}
        />
      ))}
      {!!pairs.length && <SectionTitle title={t('Mentorship', 'Mentoría')} />}
      {pairs.map(p => (
        <PairRow key={p.id} pair={p} />
      ))}
      <SectionTitle title={t('Groups', 'Grupos')} />
      {groups.map(g => (
        <Row key={g.id} label={g.name} onPress={() => push({ screen: 'group', id: g.id })} />
      ))}
      {!groups.length && <Empty>{t('No group memberships.', 'No pertenece a ningún grupo.')}</Empty>}
    </Page>
  );
}

function PairRow({ pair }: { pair: Mentorship }) {
  const { data, t } = useCommunity();
  const { push } = useNav();
  const student = memberFor(data, pair.studentId);
  const mentor = memberFor(data, pair.mentorId);
  return (
    <Row
      label={student.name}
      leading={<Avatar member={student} />}
      subtitle={
        t('Mentor · ', 'Tutor · ') +
        mentor.name +
        '\n' +
        t('Session notes', 'Notas de sesión') +
        ' · ' +
        pair.notes.length
      }
      onPress={() => push({ screen: 'pair', id: pair.id })}
    />
  );
}

function Mentorships() {
  const { data, me, t } = useCommunity();
  const { push } = useNav();
  const staff = isStaff(me);
  const pairs = data.pairs.filter(p => staff || p.studentId === me.id || p.mentorId === me.id);
  return (
    <>
      <View style={[ui.section, ui.line]}>
        <Text style={ui.subheading}>
          {staff ? t('Mentorship pairs', 'Parejas de mentoría') : t('My mentorships', 'Mis mentorías')}
        </Text>
        <Text style={ui.note}>
          {t(
            'Students and adult mentors can keep shared notes after each session. Only the pair and administrators can read them.',
            'Estudiantes y tutores adultos pueden guardar notas después de cada sesión. Solo la pareja y los administradores pueden leerlas.',
          )}
        </Text>
        {staff && (
          <Button
            label={t('New pairing', 'Nueva pareja')}
            icon="user-plus"
            onPress={() => push({ screen: 'newPair' })}
          />
        )}
      </View>
      {pairs
        .filter(p => p.active)
        .map(p => (
          <PairRow key={p.id} pair={p} />
        ))}
      {!pairs.some(p => p.active) && <Empty>{t('No active pairings.', 'No hay parejas activas.')}</Empty>}
      {pairs.some(p => !p.active) && <SectionTitle title={t('Past pairings', 'Parejas anteriores')} />}
      {pairs
        .filter(p => !p.active)
        .map(p => (
          <PairRow key={p.id} pair={p} />
        ))}
    </>
  );
}

export function NewPair() {
  const { data, t, me, send, notify } = useCommunity();
  const { back } = useNav();
  const [studentId, setStudent] = useState('');
  const [mentorId, setMentor] = useState('');
  const duplicate = data.pairs.some(p => p.active && p.studentId === studentId && p.mentorId === mentorId);
  function choices(status: Member['status']) {
    return [
      { value: '', label: t('Choose a member', 'Elige un miembro') },
      ...data.members
        .filter(m => m.status === status)
        .map(m => ({
          value: m.id,
          label: m.name + ' · ' + m.instruments.join(', '),
        })),
    ];
  }
  if (!isStaff(me)) return null;
  return (
    <Page form>
      <Choices
        label={t('Student musician', 'Estudiante de música')}
        value={studentId}
        onChange={setStudent}
        options={choices('Student')}
      />
      <Choices
        label={t('Adult mentor', 'Tutor adulto')}
        value={mentorId}
        onChange={setMentor}
        options={choices('Adult')}
      />
      {duplicate && (
        <Text style={ui.error}>{t('These members are already paired.', 'Esta pareja ya está activa.')}</Text>
      )}
      <Button
        label={t('Create pairing', 'Crear pareja')}
        icon="check"
        disabled={duplicate || !studentId || !mentorId}
        onPress={() => {
          send({ type: 'pair', studentId, mentorId, id: makeId() });
          back();
          notify(t('Pairing created', 'Pareja creada'));
        }}
      />
      <Button tone="text" label={t('Cancel', 'Cancelar')} onPress={back} />
    </Page>
  );
}

export function PairDetail({ id }: { id: string }) {
  const { data, t, me, send } = useCommunity();
  const { push } = useNav();
  const pair = data.pairs.find(p => p.id === id)!;
  if (!isStaff(me) && pair.mentorId !== me.id && pair.studentId !== me.id) return null;
  return (
    <Page>
      {[pair.studentId, pair.mentorId].map(person => {
        const member = memberFor(data, person);
        return (
          <Row
            key={person}
            label={member.name}
            leading={<Avatar member={member} />}
            subtitle={person === pair.mentorId ? t('Mentor', 'Tutor') : t('Student', 'Estudiante')}
            onPress={() => push({ screen: 'member', id: person })}
          />
        );
      })}
      <SectionTitle title={t('Session notes', 'Notas de sesión')} />
      {pair.active ? (
        <Composer
          label={t('Add session note', 'Añadir nota de sesión')}
          post={text => send({ type: 'note', id, text, messageId: makeId() })}
        />
      ) : (
        <Empty>{t('This pairing has ended.', 'Esta mentoría ha finalizado.')}</Empty>
      )}
      <MessageList messages={pair.notes} />
      {!pair.notes.length && (
        <Empty>{t('No sessions recorded yet.', 'Aún no hay sesiones registradas.')}</Empty>
      )}
      {isStaff(me) && pair.active && (
        <Confirm
          title={t('End this pairing?', '¿Finalizar esta mentoría?')}
          detail={t(
            'Session notes will be kept in Past pairings.',
            'Las notas se conservarán en Parejas anteriores.',
          )}
          action={t('End pairing', 'Finalizar mentoría')}
          onConfirm={() => send({ type: 'endPair', id })}
          trigger={open => (
            <Button tone="danger" label={t('End pairing', 'Finalizar mentoría')} onPress={open} />
          )}
        />
      )}
    </Page>
  );
}
