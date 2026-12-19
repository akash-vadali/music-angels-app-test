import { Fragment, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useCommunity } from '../data/CommunityProvider';
import { useNav } from '../navigation';
import { can } from '../domain/access';
import { recommend } from '../domain/recommendations';
import type { MusicEvent } from '../domain/models';
import { byDate, eventDay, fullDay, monthLabel, wallTime } from '../utils/dates';
import { DateGrid } from '../components/DateGrid';
import { calendarFile } from '../utils/exports';
import { color, gutter, numbers, pressedStyle, serif, ui } from '../theme';
import { Button, Choices, Icon, IconButton, Segments, Sheet } from '../components/controls';
import { EventRow } from '../components/EventRow';
import { Empty, Page } from '../components/layout';

export function Events() {
  const { t, me, lang, now, data } = useCommunity();
  const { push } = useNav();
  const [mode, setMode] = useState<'list' | 'calendar'>('list');
  const [sort, setSort] = useState<'date' | 'recommended'>('date');
  const recommended = sort === 'recommended';
  const ranked = useMemo(() => recommend(data, now, t), [data, now, t]);
  const rows = recommended ? ranked : [...ranked].sort((a, b) => byDate(a.event, b.event));
  const upcoming = rows.map(r => r.event);
  const { width } = useWindowDimensions();
  return (
    <Page>
      <View style={styles.intro}>
        <View style={ui.flex}>
          <Text accessibilityRole="header" style={ui.title}>
            {t('Events', 'Eventos')}
          </Text>
          {can(me, 'canTakeAttendance') && (
            <Pressable
              accessibilityRole="button"
              onPress={() => push({ screen: 'manager' })}
              style={state => [
                ui.row,
                { minHeight: 44, gap: 5, marginTop: -2, alignSelf: 'flex-start' },
                pressedStyle(state),
              ]}>
              <Text style={ui.link}>{t('Event manager', 'Gestionar eventos')}</Text>
              <Icon name="arrow-right" size={15} />
            </Pressable>
          )}
        </View>
        <Image
          source={require('../../assets/violin-spot.png')}
          accessible={false}
          resizeMode="contain"
          style={{ width: width < 355 ? '44%' : '52%', height: 86, transform: [{ rotate: '-4deg' }] }}
        />
      </View>
      <View style={[styles.toolbar, ui.line, width < 360 && { columnGap: 9, paddingHorizontal: 16 }]}>
        {(['list', 'calendar'] as const).map(key => {
          const active = mode === key;
          const label = key === 'list' ? t('List', 'Lista') : t('Calendar', 'Calendario');
          return (
            <Pressable
              key={key}
              onPress={() => setMode(key)}
              accessibilityRole="tab"
              accessibilityLabel={label}
              aria-selected={active}
              style={state => [styles.tab, active && styles.activeTab, pressedStyle(state)]}>
              <Icon name={key} size={17} tint={active ? color.navy : color.muted} />
              <Text style={[ui.link, { color: active ? color.navy : color.muted }]}>{label}</Text>
            </Pressable>
          );
        })}
        <View style={ui.flex} />
        {mode === 'list' ? (
          <Choices
            label={t('Sort events', 'Ordenar eventos')}
            options={[
              { value: 'date', label: t('By date', 'Por fecha'), icon: 'calendar' },
              { value: 'recommended', label: t('Recommended for you', 'Recomendados para ti'), icon: 'star' },
            ]}
            value={sort}
            onChange={setSort}
            trigger={open => (
              <Pressable
                accessibilityRole="button"
                onPress={open}
                style={state => [styles.tab, { gap: 5 }, pressedStyle(state)]}>
                <Text style={ui.link}>
                  {recommended ? t('For you', 'Para ti') : t('By date', 'Por fecha')}
                </Text>
                <Icon name="chevron-down" size={16} />
              </Pressable>
            )}
          />
        ) : (
          <ExportCalendar events={upcoming} />
        )}
      </View>
      {mode === 'calendar' ? (
        <Calendar events={[...upcoming].sort(byDate)} />
      ) : (
        <>
          {recommended && (
            <View style={styles.month}>
              <RankingGuide />
              <ExportCalendar events={upcoming} />
            </View>
          )}
          {rows.map(({ event, reason }, index) => {
            const day = eventDay(event);
            const start = !index || day.slice(0, 7) !== eventDay(rows[index - 1].event).slice(0, 7);
            return (
              <Fragment key={event.id}>
                {!recommended && start && (
                  <View style={styles.month}>
                    <Text style={styles.monthName}>{monthLabel(day, lang)}</Text>
                    {index === 0 && <ExportCalendar events={upcoming} />}
                  </View>
                )}
                <EventRow event={event} showMonth={recommended} reason={recommended ? reason : undefined} />
              </Fragment>
            );
          })}
          {!rows.length && (
            <Empty>{t('No upcoming events are scheduled.', 'No hay eventos programados.')}</Empty>
          )}
          {!!rows.length && (
            <View style={{ padding: gutter }}>
              <ExportCalendar events={upcoming} full />
            </View>
          )}
        </>
      )}
    </Page>
  );
}

function RankingGuide() {
  const { t } = useCommunity();
  const [open, setOpen] = useState(false);
  const factors: [string, number][] = [
    [t('Event type & preferences', 'Tipo de evento y preferencias'), 30],
    [t('Chapter & venue', 'Sede y lugar'), 20],
    [t('Group membership & visits', 'Grupos y visitas'), 15],
    [t('Instruments & skills', 'Instrumentos y habilidades'), 15],
    [t('Weekday & time of day', 'Día y horario'), 15],
    [t('Capacity filled & recent RSVPs', 'Ocupación y reservas recientes'), 5],
  ];
  const title = t('How we recommend events', 'Cómo se recomiendan eventos');
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        style={state => [ui.row, { minHeight: 44, flexShrink: 1 }, pressedStyle(state)]}
        onPress={() => setOpen(true)}>
        <Text style={styles.monthName}>{t('Recommended for you', 'Recomendados para ti')}</Text>
        <Icon name="info" size={16} />
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={title}>
        <View style={{ gap: 16, paddingVertical: 10 }}>
          <Text style={ui.body}>
            {t(
              'An event can earn up to 100 points. The note under each event shows its strongest match.',
              'Cada evento puede sumar hasta 100 puntos. La nota muestra la coincidencia más importante.',
            )}
          </Text>
          <View>
            {factors.map(([name, weight]) => (
              <View key={weight + name} style={[ui.spread, ui.line, { paddingVertical: 12 }]}>
                <Text style={[ui.note, ui.flex]}>{name}</Text>
                <Text style={[ui.label, numbers]}>{weight}</Text>
              </View>
            ))}
          </View>
          <Text style={ui.note}>
            {t(
              'For past events, a Present mark has three times the weight of an unverified RSVP. Absences, excused visits and cancelled events have no weight. Attendance changes update your list automatically.',
              'Una asistencia confirmada vale el triple que una reserva sin verificar. No cuentan las ausencias, faltas justificadas ni eventos cancelados. La lista se actualiza al registrar la asistencia.',
            )}
          </Text>
        </View>
      </Sheet>
    </>
  );
}

function ExportCalendar({ events, full }: { events: MusicEvent[]; full?: boolean }) {
  const { t, download } = useCommunity();
  const props = {
    icon: 'download' as const,
    label: t('Add to Calendar (.ics)', 'Añadir al calendario (.ics)'),
    onPress: () => download(calendarFile(events)),
    disabled: !events.length,
  };
  return full ? (
    <Button {...props} tone="outline" />
  ) : (
    <IconButton {...props} size={18} style={{ marginRight: -12 }} />
  );
}

function Calendar({ events }: { events: MusicEvent[] }) {
  const { t, lang, me, now } = useCommunity();
  const { width } = useWindowDimensions();
  const today = wallTime(now, me.chapter).date;
  const [selected, select] = useState(() => (events.length ? eventDay(events[0]) : today));
  const [view, setView] = useState<'month' | 'week'>('month');
  const week = view === 'week';
  const dayEvents = events.filter(e => eventDay(e) === selected);
  return (
    <>
      <View style={[ui.section, ui.line, { paddingHorizontal: width < 334 ? 5 : 12, gap: 7 }]}>
        <View style={[ui.spread, { paddingHorizontal: 9 }]}>
          <View style={{ flex: 1, maxWidth: 210 }}>
            <Segments
              value={view}
              onChange={setView}
              options={[
                { value: 'month', label: t('Month', 'Mes') },
                { value: 'week', label: t('Week', 'Semana') },
              ]}
            />
          </View>
          <Button tone="text" compact label={t('Today', 'Hoy')} onPress={() => select(today)} />
        </View>
        <DateGrid
          selected={selected}
          select={select}
          browse={select}
          today={today}
          eventDays={events.map(eventDay)}
          week={week}
        />
      </View>
      <View style={[styles.month, { paddingVertical: 10 }]}>
        <Text style={[styles.monthName, { fontSize: 19 }]}>{fullDay(selected, lang)}</Text>
      </View>
      {dayEvents.map(e => (
        <EventRow key={e.id} event={e} />
      ))}
      {!dayEvents.length && (
        <Empty>{t('No upcoming events on this day.', 'No hay eventos próximos este día.')}</Empty>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  intro: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: gutter,
    paddingRight: 15,
    paddingTop: 19,
    paddingBottom: 11,
    gap: 6,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: gutter,
    columnGap: 20,
    flexWrap: 'wrap',
  },
  tab: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderBottomWidth: 2,
    borderColor: 'transparent',
  },
  activeTab: { borderColor: color.navy },
  month: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: gutter,
    minHeight: 54,
    borderBottomColor: color.rule,
    borderBottomWidth: 1,
  },
  monthName: {
    fontSize: 21,
    lineHeight: 27,
    fontFamily: serif,
    color: color.navy,
    flexShrink: 1,
    ...numbers,
  },
});
