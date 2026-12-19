import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useCommunity } from '../data/CommunityProvider';
import { useNav } from '../navigation';
import type { MusicEvent } from '../domain/models';
import { can, memberFor } from '../domain/access';
import { dayLabel, endsAt, eventDay, timeRange } from '../utils/dates';
import { goingCount, shortCategory } from '../utils/labels';
import { color, gutter, numbers, pressedStyle, serif, ui } from '../theme';
import { Button, Confirm, Icon, Sheet } from './controls';
import { Avatar, Faces, Meta } from './layout';

export function RsvpButton({ event, detail = false }: { event: MusicEvent; detail?: boolean }) {
  const { me, t, send, now, notify } = useCommunity();
  if (event.cancelled || endsAt(event) <= now) {
    return (
      <Text style={ui.note}>{event.cancelled ? t('Cancelled', 'Cancelado') : t('Ended', 'Finalizado')}</Text>
    );
  }
  const going = event.going.includes(me.id);
  const waiting = event.waitlist.includes(me.id);
  const full = event.going.length >= event.capacity;
  const active = going || waiting;
  const cancel = going ? t('Cancel RSVP', 'Cancelar asistencia') : t('Leave waitlist', 'Salir de la lista');
  const status = going ? t('Going', 'Voy') : t('Waitlisted', 'En espera');
  const label = active
    ? detail
      ? cancel
      : status
    : full
      ? t('Join waitlist', 'Lista de espera')
      : t('RSVP', 'Asistir');
  const act = () => {
    send({ type: 'rsvp', id: event.id, join: !active });
    notify(
      going
        ? t('RSVP cancelled', 'Asistencia cancelada')
        : waiting
          ? t('You left the waitlist', 'Saliste de la lista')
          : full
            ? t('You’re on the waitlist', 'Estás en la lista de espera')
            : t('You’re going', 'Asistencia confirmada'),
    );
  };
  const button = (onPress: () => void) => (
    <Button
      label={label}
      compact={!detail}
      style={{ minWidth: 93, flexShrink: 0 }}
      accessibilityLabel={(active ? status + ' · ' + cancel : label) + ' · ' + event.title}
      icon={active ? (detail ? 'x' : going ? 'check' : 'clock') : full ? 'clock' : 'plus'}
      tone={active && detail ? 'outline' : going ? 'sage' : full || waiting ? 'amber' : 'solid'}
      onPress={onPress}
    />
  );
  if (going && (event.volunteers[me.id] || event.performers.some(p => p.memberId === me.id))) {
    return (
      <Confirm
        title={t('Cancel your RSVP?', '¿Cancelar tu asistencia?')}
        detail={t(
          'This also releases your performance slot and any volunteer shift.',
          'También dejarás libre tu turno de actuación y de voluntariado.',
        )}
        action={cancel}
        onConfirm={act}
        trigger={button}
      />
    );
  }
  return button(act);
}

export function EventRoster({ event, onOpen }: { event: MusicEvent; onOpen?: () => void }) {
  const { data, t, me } = useCommunity();
  const { push } = useNav();
  const waitlist = can(me, 'canTakeAttendance') ? event.waitlist : [];
  if (!event.going.length) return <Text style={ui.note}>{t('No RSVPs yet.', 'Aún no hay reservas.')}</Text>;
  return (
    <>
      {[...event.going, ...waitlist].map(id => {
        const member = memberFor(data, id);
        const position = waitlist.indexOf(id);
        return (
          <Pressable
            key={id}
            accessibilityRole="button"
            onPress={() => {
              onOpen?.();
              push({ screen: 'member', id });
            }}
            style={state => [ui.row, ui.line, { minHeight: 56, paddingVertical: 10 }, pressedStyle(state)]}>
            <Avatar member={member} size={34} />
            <Text style={[ui.label, ui.flex]}>{member.name}</Text>
            {position >= 0 && (
              <Text style={[ui.small, { color: color.amber }]}>
                {t('Waitlist', 'En espera') + ' ' + (position + 1)}
              </Text>
            )}
            <Icon name="chevron-right" size={16} tint={color.muted} />
          </Pressable>
        );
      })}
    </>
  );
}

export function EventRow({
  event,
  reason,
  showMonth = false,
}: {
  event: MusicEvent;
  reason?: string;
  showMonth?: boolean;
}) {
  const { t, lang } = useCommunity();
  const { push } = useNav();
  const [roster, setRoster] = useState(false);
  const day = eventDay(event);
  const { width, fontScale } = useWindowDimensions();
  const tight = width < 380 || fontScale > 1.1;
  const open = () => push({ screen: 'event', id: event.id });
  return (
    <View style={[ui.line, styles.item]}>
      <Pressable
        accessibilityRole="button"
        onPress={open}
        style={state => [styles.details, pressedStyle(state)]}>
        <View style={styles.date}>
          <Text style={styles.weekday}>{dayLabel(day, lang, { weekday: 'short' }).replace('.', '')}</Text>
          <Text style={styles.day}>{day.slice(-2)}</Text>
          {showMonth && (
            <Text style={styles.month}>{dayLabel(day, lang, { month: 'short' }).replace('.', '')}</Text>
          )}
        </View>
        <View style={ui.flex}>
          <View style={[ui.spread, { gap: 3 }]}>
            <Text style={[ui.eyebrow, ui.flex]}>{shortCategory(event.category, t)}</Text>
            <Icon name="chevron-right" size={17} tint={color.muted} />
          </View>
          <Text style={[ui.subheading, styles.eventName]}>{event.title}</Text>
          <View style={{ gap: 3 }}>
            <Meta
              icon="clock"
              text={timeRange(event, lang) + (event.chapter === 'Music Angels in Spain' ? ' · Madrid' : '')}
            />
            <Meta icon="map-pin" text={event.location} />
          </View>
          {reason && <Text style={[ui.small, styles.reason]}>{reason}</Text>}
        </View>
      </Pressable>
      <View style={[ui.spread, { paddingLeft: tight ? 0 : 73, marginTop: 12, flexWrap: 'wrap' }]}>
        <Pressable
          onPress={() => setRoster(true)}
          accessibilityRole="button"
          accessibilityLabel={t('See attendees', 'Ver asistentes') + ' · ' + event.title}
          style={state => [{ justifyContent: 'center', minHeight: 44, minWidth: 44 }, pressedStyle(state)]}>
          <Faces ids={event.going} max={tight ? 2 : 3} label={goingCount(event.going.length, t)} />
        </Pressable>
        <RsvpButton event={event} />
      </View>
      {roster && (
        <Sheet visible onClose={() => setRoster(false)} title={event.title}>
          <Text style={[ui.note, { marginVertical: 12 }]}>
            {goingCount(event.going.length, t) + ' · ' + t('Capacity ', 'Aforo ') + event.capacity}
          </Text>
          <EventRoster event={event} onOpen={() => setRoster(false)} />
        </Sheet>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  item: { backgroundColor: color.white, paddingHorizontal: gutter, paddingTop: 22, paddingBottom: 18 },
  details: { flexDirection: 'row', alignItems: 'flex-start', gap: 17 },
  date: { width: 56, paddingRight: 14, alignItems: 'center', borderRightWidth: 1, borderColor: color.rule },
  weekday: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
    letterSpacing: 1.2,
    color: color.muted,
    textTransform: 'uppercase',
  },
  day: { fontSize: 33, lineHeight: 38, fontFamily: serif, color: color.navy, ...numbers },
  month: { fontSize: 11, letterSpacing: 1, textTransform: 'uppercase', color: color.muted },
  eventName: { marginTop: 4, marginBottom: 8, color: color.ink },
  reason: { marginTop: 8, color: color.goldText },
});
