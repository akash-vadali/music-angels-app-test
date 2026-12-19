import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useCommunity } from '../data/CommunityProvider';
import { can, canAssign, isStaff, memberFor, memberRole } from '../domain/access';
import { categories, chapters, flags, roles, statuses, type Permissions } from '../domain/models';
import { serviceMinutes } from '../domain/recommendations';
import {
  Button,
  Choices,
  Confirm,
  Field,
  Icon,
  Search,
  Segments,
  SelectLine,
  SwitchRow,
} from '../components/controls';
import { Avatar, Empty, Headline, Page, Row, SectionTitle } from '../components/layout';
import { useNav } from '../navigation';
import { color, pressedStyle, ui } from '../theme';
import { hoursLabel } from '../utils/dates';
import { backupFile } from '../utils/exports';
import {
  categoryLabel,
  flagLabel,
  matches,
  roleLabel,
  statusLabel,
  toggle,
  uniqueList,
} from '../utils/labels';

function LanguageControl() {
  const { lang, t, send } = useCommunity();
  return (
    <View style={{ gap: 9 }}>
      <Text style={ui.label}>{t('Language', 'Idioma')}</Text>
      <Segments
        value={lang}
        onChange={language => send({ type: 'language', language })}
        options={[
          { value: 'en', label: 'English' },
          { value: 'es', label: 'Español' },
        ]}
      />
    </View>
  );
}

export function Settings() {
  const { me, data, t, lang, now, download, reset, notify } = useCommunity();
  const { push, home } = useNav();
  const admin = me.role === 'Admin';
  return (
    <Page>
      <Headline title={t('Settings', 'Ajustes')} />
      <Row
        leading={<Avatar member={me} size={54} />}
        label={me.name}
        subtitle={roleLabel(memberRole(me), t) + ' · ' + t('Edit profile', 'Editar perfil')}
        onPress={() => push({ screen: 'profile' })}
      />
      <Row
        label={t('My service record', 'Mi historial de servicio')}
        icon="clock"
        subtitle={hoursLabel(serviceMinutes(data, me.id, now), lang) + t(' verified', ' verificadas')}
        onPress={() => push({ screen: 'member', id: me.id })}
      />
      <View style={[ui.section, ui.line]}>
        <LanguageControl />
      </View>
      {isStaff(me) && (
        <>
          <SectionTitle title={t('Administration', 'Administración')} />
          <Row
            icon="shield"
            label={t('Roles & permissions', 'Roles y permisos')}
            subtitle={
              admin
                ? t('Manage access for each member', 'Gestiona el acceso de cada miembro')
                : t('View the permission matrix', 'Ver la matriz de permisos')
            }
            onPress={() => push({ screen: 'matrix' })}
          />
        </>
      )}
      {can(me, 'canTakeAttendance') && (
        <Row
          icon="calendar"
          label={t('Event manager', 'Gestionar eventos')}
          onPress={() => push({ screen: 'manager' })}
        />
      )}
      {admin && (
        <>
          <SectionTitle title={t('Demo data', 'Datos de demostración')} />
          <Row
            icon="download"
            label={t('Export JSON backup', 'Exportar copia JSON')}
            subtitle={t(
              'Includes attendance, posts and session notes',
              'Incluye asistencia, publicaciones y notas',
            )}
            onPress={() => download(backupFile(data))}
          />
          <Confirm
            title={t('Reset demo data?', '¿Restablecer los datos?')}
            detail={t(
              'All local changes, including photos and session notes, will be replaced by a fresh sample community. Export a backup first if you need a copy.',
              'Los cambios locales, incluidas las fotos y notas, se reemplazarán con nuevos datos de ejemplo. Exporta una copia si quieres conservarlos.',
            )}
            action={t('Reset demo data', 'Restablecer datos')}
            onConfirm={() => {
              reset();
              home('events');
              notify(t('Demo data reset', 'Datos restablecidos'));
            }}
            trigger={open => (
              <Row
                icon="refresh-ccw"
                danger
                label={t('Reset demo data', 'Restablecer datos')}
                onPress={open}
              />
            )}
          />
        </>
      )}
      <SectionTitle title={t('Music Angels Inc.', 'Music Angels Inc.')} />
      <Row
        icon="gift"
        label={t('Donate & Gifting', 'Donaciones y regalos')}
        onPress={() => push({ screen: 'donate' })}
      />
      <Row icon="shopping-bag" label="Music Angels Marketplace" onPress={() => push({ screen: 'market' })} />
      <Row
        icon="info"
        label={t('About & membership', 'Información y afiliación')}
        onPress={() => push({ screen: 'about' })}
      />
      <View style={ui.paper}>
        <Text style={ui.small}>
          {t(
            'Local demo · Members and activity are fictional. Anyone with this device can switch profiles. Use sample information only.',
            'Demostración local · Los miembros y las actividades son ficticios. Cualquiera con este dispositivo puede cambiar de perfil. Usa solo datos de ejemplo.',
          )}
        </Text>
      </View>
    </Page>
  );
}

export function ProfileEditor() {
  const { data, me, send, notify, t } = useCommunity();
  const { back } = useNav();
  const [name, setName] = useState(me.name);
  const [status, setStatus] = useState(me.status);
  const [instruments, setInstruments] = useState(me.instruments.join(', '));
  const [chapter, setChapter] = useState(me.chapter);
  const [interests, setInterests] = useState(me.interests);
  const invalid = !name.trim() || !uniqueList(instruments).length;
  const endsPair =
    status !== me.status && data.pairs.some(p => p.active && (p.mentorId === me.id || p.studentId === me.id));
  function save() {
    send({
      type: 'profile',
      profile: { name: name.trim(), status, chapter, interests, instruments: uniqueList(instruments) },
    });
    back();
    notify(t('Profile saved', 'Perfil guardado'));
  }
  return (
    <Page form>
      <Field label={t('Full name', 'Nombre completo')} value={name} onChangeText={setName} maxLength={80} />
      <View style={{ gap: 8 }}>
        <Text style={ui.label}>{t('Member type', 'Tipo de miembro')}</Text>
        <Segments
          value={status}
          onChange={setStatus}
          options={statuses.map(value => ({ value, label: statusLabel(value, t) }))}
        />
      </View>
      <Field
        label={t('Instruments & skills', 'Instrumentos y habilidades')}
        value={instruments}
        onChangeText={setInstruments}
        hint={t('Separate entries with commas.', 'Separa los elementos con comas.')}
      />
      <Choices
        label={t('Chapter', 'Sede')}
        value={chapter}
        onChange={setChapter}
        options={chapters.map(value => ({ value, label: value }))}
      />
      <View style={{ gap: 3 }}>
        <Text style={ui.label}>{t('Preferred event types', 'Tipos de eventos favoritos')}</Text>
        {categories.map(key => (
          <SelectLine
            key={key}
            label={categoryLabel(key, t)}
            selected={interests.includes(key)}
            onPress={() => setInterests(toggle(interests, key))}
          />
        ))}
      </View>
      <LanguageControl />
      {invalid && (
        <Text style={ui.error}>
          {t(
            'Enter a name and at least one instrument or skill.',
            'Introduce un nombre y al menos un instrumento o habilidad.',
          )}
        </Text>
      )}
      {endsPair ? (
        <Confirm
          title={t('Change member type?', '¿Cambiar el tipo de miembro?')}
          detail={t(
            'Changing member type ends your current mentorships and preserves all session notes.',
            'Al cambiar el tipo de miembro finalizarán tus mentorías y se conservarán las notas.',
          )}
          action={t('Save and end pairings', 'Guardar y finalizar mentorías')}
          onConfirm={save}
          trigger={open => (
            <Button label={t('Save profile', 'Guardar perfil')} disabled={invalid} onPress={open} />
          )}
        />
      ) : (
        <Button label={t('Save profile', 'Guardar perfil')} icon="check" disabled={invalid} onPress={save} />
      )}
      <Button tone="text" label={t('Cancel', 'Cancelar')} onPress={back} />
    </Page>
  );
}

export function PermissionMatrix() {
  const { me, data, t } = useCommunity();
  const { push } = useNav();
  const [q, search] = useState('');
  if (!isStaff(me)) return null;
  const admin = me.role === 'Admin';
  const members = data.members.filter(m => matches(m.name + ' ' + roleLabel(memberRole(m), t), q));
  return (
    <Page>
      <View style={ui.paper}>
        <Text style={ui.note}>
          {admin
            ? t(
                'Select a member to grant or revoke a role or individual permission.',
                'Elige un miembro para asignar o revocar un rol o permiso.',
              )
            : t('Only an Admin can change permissions.', 'Solo un administrador puede cambiar permisos.')}
        </Text>
        <Search label={t('Search members', 'Buscar miembros')} value={q} onChange={search} />
      </View>
      <View style={[ui.row, ui.line, { paddingHorizontal: 16, paddingBottom: 12, gap: 4 }]}>
        <Text style={[ui.small, ui.flex]}>{t('Member', 'Miembro')}</Text>
        {[t('Feed', 'Muro'), t('Events', 'Eventos'), t('Groups', 'Grupos')].map(label => (
          <Text key={label} style={[ui.small, { width: 54, textAlign: 'center' }]}>
            {label}
          </Text>
        ))}
      </View>
      {members.map(m => (
        <Pressable
          key={m.id}
          disabled={!admin}
          accessibilityRole={admin ? 'button' : 'text'}
          accessibilityLabel={[
            m.name,
            roleLabel(memberRole(m), t),
            ...flags.filter(f => can(m, f)).map(f => flagLabel(f, t)),
          ].join(', ')}
          onPress={() => push({ screen: 'access', id: m.id })}
          style={state => [
            ui.row,
            ui.section,
            ui.line,
            { paddingHorizontal: 16, paddingVertical: 15, gap: 4 },
            pressedStyle(state),
          ]}>
          <View style={ui.flex}>
            <Text style={ui.label}>{m.name}</Text>
            <Text style={ui.small}>{roleLabel(memberRole(m), t)}</Text>
          </View>
          {flags.map(flag => (
            <View key={flag} style={{ alignItems: 'center', width: 54 }}>
              <Icon
                name={can(m, flag) ? 'check' : 'minus'}
                size={18}
                tint={can(m, flag) ? color.sage : color.muted}
              />
            </View>
          ))}
        </Pressable>
      ))}
      {!members.length && <Empty>{t('No members found.', 'No hay coincidencias.')}</Empty>}
    </Page>
  );
}

export function AccessEditor({ id }: { id: string }) {
  const { me, data, send, notify, t } = useCommunity();
  const { back, home } = useNav();
  const m = memberFor(data, id);
  const [role, setRole] = useState(m.role);
  const [custom, setCustom] = useState<Permissions>({
    canPostToFeed: m.canPostToFeed,
    canTakeAttendance: m.canTakeAttendance,
    canManageGroups: m.canManageGroups,
  });
  if (me.role !== 'Admin') return null;
  const inherited = role === 'Admin' || role === 'Co-Admin';
  const allowed = canAssign(data, m, role);
  return (
    <Page form>
      <View style={ui.row}>
        <Avatar member={m} size={54} />
        <View style={ui.flex}>
          <Text style={ui.subheading}>{m.name}</Text>
          <Text style={ui.note}>{statusLabel(m.status, t) + ' · ' + m.chapter}</Text>
        </View>
      </View>
      <Choices
        label={t('Role', 'Rol')}
        value={role}
        onChange={setRole}
        options={roles.map(value => ({ value, label: roleLabel(value, t) }))}
      />
      <Text style={ui.note}>
        {inherited
          ? t(
              'Admins and Co-Admins have all three permissions, moderation and mentorship management. Only Admins can change access or reset data.',
              'Los administradores y coadministradores tienen los tres permisos, moderación y gestión de mentorías. Solo los administradores cambian accesos o restablecen datos.',
            )
          : t(
              'Individual permissions apply to this member. Posting includes editing and pinning. Attendance includes event management.',
              'Los permisos son individuales. Publicar incluye editar y fijar. Tomar asistencia incluye gestionar eventos.',
            )}
      </Text>
      {flags.map(flag => (
        <SwitchRow
          key={flag}
          label={flagLabel(flag, t)}
          value={inherited || custom[flag]}
          disabled={inherited}
          onChange={value => setCustom({ ...custom, [flag]: value })}
        />
      ))}
      {!allowed && (
        <Text style={ui.error}>
          {t(
            'Keep at least one Admin. Assign another Admin first.',
            'Debe quedar al menos un administrador. Asigna a otro primero.',
          )}
        </Text>
      )}
      <Button
        label={t('Save permissions', 'Guardar permisos')}
        icon="shield"
        disabled={!allowed}
        onPress={() => {
          send({ type: 'permissions', id, role, flags: custom });
          if (id === me.id && role !== 'Admin') home('settings');
          else back();
          notify(t('Permissions saved', 'Permisos guardados'));
        }}
      />
      <Button tone="text" label={t('Cancel', 'Cancelar')} onPress={back} />
    </Page>
  );
}
