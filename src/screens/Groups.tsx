import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  Button,
  Choices,
  Confirm,
  Field,
  Icon,
  IconButton,
  Segments,
  SwitchRow,
} from '../components/controls';
import {
  Avatar,
  Composer,
  Empty,
  Faces,
  Headline,
  MessageList,
  Meta,
  Page,
  Row,
  SectionTitle,
} from '../components/layout';
import { EventRow } from '../components/EventRow';
import { useCommunity } from '../data/CommunityProvider';
import { can, memberFor } from '../domain/access';
import { chapters, type Group } from '../domain/models';
import { useNav } from '../navigation';
import { color, pressedStyle, ui } from '../theme';
import { byDate, endsAt } from '../utils/dates';
import { makeId, memberCount, normalize, statusLabel } from '../utils/labels';

export function Groups() {
  const { data, me, t } = useCommunity();
  const { push } = useNav();
  const manage = can(me, 'canManageGroups');
  const [view, setView] = useState<'all' | 'mine'>('all');
  const groups = data.groups.filter(g => view === 'all' || g.memberIds.includes(me.id));
  return (
    <Page>
      <Headline title={t('Groups', 'Grupos')}>
        {manage && (
          <Button
            icon="plus"
            label={t('New group', 'Crear grupo')}
            compact
            onPress={() => push({ screen: 'groupForm' })}
          />
        )}
      </Headline>
      <View style={[ui.paper, ui.line, { paddingTop: 0 }]}>
        <Segments
          value={view}
          onChange={setView}
          options={[
            { value: 'all', label: t('Groups & chapters', 'Grupos y sedes') },
            { value: 'mine', label: t('My groups', 'Mis grupos') },
          ]}
        />
      </View>
      {groups.map(group => {
        const member = group.memberIds.includes(me.id);
        const pending = group.requests.includes(me.id);
        const open = () => push({ screen: 'group', id: group.id });
        return (
          <View key={group.id} style={[ui.section, ui.line, { gap: 10 }]}>
            <Pressable
              accessibilityRole="button"
              onPress={open}
              style={state => [{ gap: 7 }, pressedStyle(state)]}>
              <View style={ui.spread}>
                <Text style={[ui.eyebrow, ui.flex]}>
                  {group.chapter === group.name
                    ? t('International chapter', 'Sede internacional')
                    : group.chapter}
                </Text>
                <Icon name="chevron-right" tint={color.muted} size={18} />
              </View>
              <Text style={ui.subheading}>{group.name}</Text>
              <Text style={ui.note}>{group.description}</Text>
            </Pressable>
            <View style={[ui.spread, { flexWrap: 'wrap' }]}>
              <Faces ids={group.memberIds} label={memberCount(group.memberIds.length, t)} />
              {member ? (
                <Button compact icon="check" tone="text" label={t('Joined', 'Miembro')} onPress={open} />
              ) : pending ? (
                <Button compact tone="amber" icon="clock" label={t('Pending', 'Pendiente')} onPress={open} />
              ) : (
                <JoinButton group={group} />
              )}
            </View>
            {manage && !!group.requests.length && (
              <Button
                compact
                icon="user-plus"
                tone="text"
                style={{ alignSelf: 'flex-start' }}
                label={t('Review requests', 'Revisar solicitudes') + ' (' + group.requests.length + ')'}
                onPress={open}
              />
            )}
          </View>
        );
      })}
      {!groups.length && (
        <Empty>
          {t(
            'Explore groups and chapters to join your first group.',
            'Explora grupos y sedes para unirte a tu primer grupo.',
          )}
        </Empty>
      )}
    </Page>
  );
}

function JoinButton({ group }: { group: Group }) {
  const { me, send, t, notify } = useCommunity();
  const id = group.id;
  const joined = group.memberIds.includes(me.id);
  const pending = group.requests.includes(me.id);
  if (joined)
    return (
      <Confirm
        title={t('Leave this group?', '¿Salir del grupo?')}
        detail={
          group.approval
            ? t('You’ll need approval to join again.', 'Se necesitará aprobación para volver.')
            : group.name
        }
        action={t('Leave group', 'Salir del grupo')}
        onConfirm={() => send({ type: 'leave', id })}
        trigger={open => (
          <Button tone="danger" compact label={t('Leave group', 'Salir del grupo')} onPress={open} />
        )}
      />
    );
  if (pending)
    return (
      <Button
        tone="text"
        compact
        label={t('Cancel request', 'Cancelar solicitud')}
        onPress={() => send({ type: 'leave', id })}
      />
    );
  return (
    <Button
      compact
      icon={group.approval ? 'user-plus' : 'plus'}
      tone="outline"
      label={group.approval ? t('Request to join', 'Solicitar acceso') : t('Join', 'Unirme')}
      onPress={() => {
        send({ type: 'join', id });
        notify(
          group.approval
            ? t('Request sent', 'Solicitud enviada')
            : t('You joined the group', 'Te uniste al grupo'),
        );
      }}
    />
  );
}

export function GroupDetail({ id }: { id: string }) {
  const { data, me, now, send, t, openLink } = useCommunity();
  const { push } = useNav();
  const [view, setView] = useState<'news' | 'members' | 'events'>('news');
  const group = data.groups.find(g => g.id === id)!;
  const manage = can(me, 'canManageGroups');
  const events = data.events.filter(e => e.groupId === id && !e.cancelled && endsAt(e) > now).sort(byDate);
  return (
    <Page>
      <View style={ui.paper}>
        <Text style={ui.eyebrow}>{group.chapter}</Text>
        <Text accessibilityRole="header" style={ui.heading}>
          {group.name}
        </Text>
        <Text style={ui.body}>{group.description}</Text>
        <Meta
          icon={group.approval ? 'lock' : 'users'}
          text={
            group.approval
              ? t('Approval required', 'Requiere aprobación')
              : t('Open membership', 'Acceso libre')
          }
        />
        {group.chapter === chapters[1] && (
          <Button
            label={t('Music Angels in Spain', 'Music Angels en España')}
            tone="text"
            compact
            icon="external-link"
            style={{ alignSelf: 'flex-start' }}
            onPress={() =>
              openLink(
                t(
                  'https://www.musicangelsinc.com/music-angels-in-spain',
                  'https://www.musicangelsinc.com/angeles-de-la-musica-en-madrid',
                ),
              )
            }
          />
        )}
        <View style={ui.wrap}>
          <JoinButton group={group} />
          {manage && (
            <Button
              compact
              icon="edit-2"
              tone="outline"
              label={t('Edit group', 'Editar grupo')}
              onPress={() => push({ screen: 'groupForm', id })}
            />
          )}
        </View>
        {manage && !!group.requests.length && (
          <>
            <Text style={ui.label}>{t('Join requests', 'Solicitudes')}</Text>
            {group.requests.map(memberId => {
              const member = memberFor(data, memberId);
              return (
                <View key={memberId} style={ui.row}>
                  <Avatar member={member} size={32} />
                  <Text style={[ui.body, ui.flex]}>{member.name}</Text>
                  <IconButton
                    icon="x"
                    tint={color.brick}
                    label={t('Decline ', 'Rechazar a ') + member.name}
                    onPress={() => send({ type: 'decline', id, memberId })}
                  />
                  <IconButton
                    icon="check"
                    tint={color.sage}
                    label={t('Approve ', 'Aceptar a ') + member.name}
                    onPress={() => send({ type: 'approve', id, memberId })}
                  />
                </View>
              );
            })}
          </>
        )}
        <Segments
          value={view}
          onChange={setView}
          options={[
            { value: 'news', label: t('Updates', 'Avisos') },
            { value: 'members', label: t('Roster', 'Miembros') + ' (' + group.memberIds.length + ')' },
            { value: 'events', label: t('Events', 'Eventos') + ' (' + events.length + ')' },
          ]}
        />
      </View>
      {view === 'news' && (
        <>
          <SectionTitle title={t('Group announcements', 'Avisos del grupo')} />
          {manage && (
            <Composer
              label={t('Post announcement', 'Publicar aviso')}
              post={text => send({ type: 'announce', text, messageId: makeId(), id })}
            />
          )}
          <MessageList
            messages={group.announcements}
            moderate={manage}
            remove={manage ? messageId => send({ type: 'removeAnnouncement', id, messageId }) : undefined}
          />
          {!group.announcements.length && <Empty>{t('No announcements yet.', 'Aún no hay avisos.')}</Empty>}
        </>
      )}
      {view === 'members' && (
        <>
          {group.memberIds.map(memberId => {
            const m = memberFor(data, memberId);
            return (
              <View key={memberId} style={[ui.row, { backgroundColor: color.white, paddingRight: 10 }]}>
                <View style={ui.flex}>
                  <Row
                    label={m.name}
                    leading={<Avatar member={m} />}
                    subtitle={statusLabel(m.status, t) + ' · ' + m.instruments.join(', ')}
                    onPress={() => push({ screen: 'member', id: memberId })}
                  />
                </View>
                {manage && memberId !== me.id && (
                  <Confirm
                    title={t('Remove from group?', '¿Quitar del grupo?')}
                    detail={m.name + ' · ' + group.name}
                    action={t('Remove member', 'Quitar miembro')}
                    onConfirm={() => send({ type: 'removeMember', id, memberId })}
                    trigger={open => (
                      <IconButton
                        onPress={open}
                        icon="user-minus"
                        size={18}
                        tint={color.brick}
                        label={t('Remove ', 'Quitar a ') + m.name}
                      />
                    )}
                  />
                )}
              </View>
            );
          })}
          {!group.memberIds.length && (
            <Empty>{t('Be the first member to join.', 'Sé el primero en unirte.')}</Empty>
          )}
        </>
      )}
      {view === 'events' && (
        <>
          {events.map(event => (
            <EventRow key={event.id} event={event} showMonth />
          ))}
          {!events.length && (
            <Empty>{t('No upcoming events for this group.', 'No hay eventos próximos en este grupo.')}</Empty>
          )}
        </>
      )}
    </Page>
  );
}

export function GroupForm({ id }: { id?: string }) {
  const { data, me, send, t, notify } = useCommunity();
  const { back } = useNav();
  const group = data.groups.find(g => g.id === id);
  const [name, setName] = useState(group?.name ?? '');
  const [chapter, setChapter] = useState(group?.chapter ?? me.chapter);
  const [description, setDescription] = useState(group?.description ?? '');
  const [approval, setApproval] = useState(group?.approval ?? false);
  const duplicate = data.groups.some(g => g.id !== id && normalize(g.name) === normalize(name));
  if (!can(me, 'canManageGroups')) return null;
  return (
    <Page form>
      <Field label={t('Group name', 'Nombre del grupo')} value={name} onChangeText={setName} maxLength={90} />
      <Field
        multiline
        label={t('Description', 'Descripción')}
        value={description}
        onChangeText={setDescription}
      />
      <Choices
        label={t('Chapter', 'Sede')}
        value={chapter}
        onChange={setChapter}
        options={chapters.map(value => ({ value, label: value }))}
      />
      <SwitchRow
        label={t('Require approval to join', 'Requerir aprobación')}
        value={approval}
        onChange={setApproval}
        caption={
          group?.requests.length && !approval
            ? t('Pending requests will be accepted.', 'Se aceptarán las solicitudes pendientes.')
            : t(
                'Managers review requests before admission.',
                'Los responsables revisan las solicitudes de acceso.',
              )
        }
      />
      {duplicate && (
        <Text style={ui.error}>{t('This group name is taken.', 'Ya existe un grupo con ese nombre.')}</Text>
      )}
      <Button
        label={id ? t('Save changes', 'Guardar cambios') : t('Create group', 'Crear grupo')}
        icon="check"
        disabled={duplicate || !name.trim() || !description.trim()}
        onPress={() => {
          send({
            type: 'saveGroup',
            group: {
              id: id || makeId(),
              name: name.trim(),
              description: description.trim(),
              chapter,
              approval,
            },
          });
          back();
          notify(group ? t('Group updated', 'Grupo actualizado') : t('Group created', 'Grupo creado'));
        }}
      />
      <Button tone="text" label={t('Cancel', 'Cancelar')} onPress={back} />
    </Page>
  );
}
