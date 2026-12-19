import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useCommunity } from '../data/CommunityProvider';
import { Button, Choices, Field, Icon, Search, Segments } from '../components/controls';
import { Empty, Page } from '../components/layout';
import { DateField } from '../components/DateGrid';
import { useNav } from '../navigation';
import { can } from '../domain/access';
import { categories, chapters, type Schedule } from '../domain/models';
import { scheduleIsValid } from '../domain/events';
import { addDays, byDate, dayLabel, endsAt, eventDay, instant, timeRange, wallTime } from '../utils/dates';
import { categoryLabel, makeId, matches, uniqueList } from '../utils/labels';
import { color, pressedStyle, ui } from '../theme';

export function EventManager() {
  const { data, me, t, lang, now } = useCommunity();
  const { push } = useNav();
  const [mode, setMode] = useState<'upcoming' | 'past' | 'cancelled'>('upcoming');
  const [query, search] = useState('');
  if (!can(me, 'canTakeAttendance')) return null;
  const events = data.events
    .filter(
      e =>
        matches([e.title, e.location, e.chapter].join(' '), query) &&
        (mode === 'cancelled' ? e.cancelled : !e.cancelled && endsAt(e) > now === (mode === 'upcoming')),
    )
    .sort((a, b) => (mode === 'upcoming' ? byDate(a, b) : byDate(b, a)));
  return (
    <Page>
      <View style={[ui.paper, ui.line]}>
        <Button
          label={t('Create event', 'Crear evento')}
          icon="plus"
          onPress={() => push({ screen: 'eventForm' })}
        />
        <Search value={query} onChange={search} label={t('Search events', 'Buscar eventos')} />
        <Segments
          value={mode}
          onChange={setMode}
          options={[
            { value: 'upcoming', label: t('Upcoming', 'Próximos') },
            { value: 'past', label: t('Past', 'Pasados') },
            { value: 'cancelled', label: t('Cancelled', 'Cancelados') },
          ]}
        />
      </View>
      {events.map(e => (
        <View key={e.id} style={[ui.section, ui.line, { gap: 12 }]}>
          <Pressable
            accessibilityRole="button"
            onPress={() => push({ screen: 'event', id: e.id })}
            style={state => [ui.spread, pressedStyle(state)]}>
            <View style={[ui.flex, { gap: 4 }]}>
              <Text style={ui.small}>
                {dayLabel(eventDay(e), lang, { month: 'short', day: 'numeric', year: 'numeric' }) +
                  ' · ' +
                  timeRange(e, lang)}
              </Text>
              <Text style={ui.subheading}>{e.title}</Text>
              <Text style={ui.note}>
                {e.going.length +
                  ' / ' +
                  e.capacity +
                  t(' going', ' asisten') +
                  ' · ' +
                  Object.keys(e.attendance).length +
                  t(' marked', ' registrados')}
              </Text>
            </View>
            <Icon name="chevron-right" tint={color.muted} />
          </Pressable>
          {!e.cancelled && (
            <View style={ui.wrap}>
              <Button
                tone="outline"
                compact
                label={t('Attendance', 'Asistencia')}
                icon="check-square"
                style={{ flexGrow: 1 }}
                onPress={() => push({ screen: 'attendance', id: e.id })}
              />
              <Button
                tone="text"
                compact
                label={t('Edit', 'Editar')}
                icon="edit-2"
                style={{ flexGrow: 1 }}
                onPress={() => push({ screen: 'eventForm', id: e.id })}
              />
            </View>
          )}
        </View>
      ))}
      {!events.length && <Empty>{t('No events match this view.', 'No hay eventos para esta vista.')}</Empty>}
    </Page>
  );
}

export function EventForm({ id }: { id?: string }) {
  const { data, me, send, notify, t, now } = useCommunity();
  const { back } = useNav();
  const existing = data.events.find(e => e.id === id);
  const [title, setTitle] = useState(existing?.title ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [category, setCategory] = useState(existing?.category ?? categories[0]);
  const [chapter, setChapter] = useState(existing?.chapter ?? me.chapter);
  const [group, setGroup] = useState(existing?.groupId ?? '');
  const [date, setDate] = useState(existing ? eventDay(existing) : addDays(wallTime(now, chapter).date, 1));
  const [time, setTime] = useState(existing ? wallTime(existing.startsAt, chapter).time : '10:00');
  const [location, setLocation] = useState(existing?.location ?? '');
  const [minutes, setMinutes] = useState(String(existing?.minutes ?? 90));
  const [capacity, setCapacity] = useState(String(existing?.capacity ?? 20));
  const [slots, setSlots] = useState(String(existing?.slots ?? 1));
  const [tags, setTags] = useState(existing?.tags.join(', ') ?? '');
  const [shifts, setShifts] = useState(
    existing ? existing.shifts.join(', ') : t('Setup, Welcome table', 'Preparación, Bienvenida'),
  );
  const [error, setError] = useState('');
  if (!can(me, 'canTakeAttendance') || existing?.cancelled) return null;

  function save() {
    const event: Schedule = {
      id: id || makeId(),
      title: title.trim(),
      description: description.trim(),
      location: location.trim(),
      category,
      chapter,
      groupId: group || undefined,
      startsAt: instant(date.trim(), time.trim(), chapter),
      minutes: Number(minutes),
      capacity: Number(capacity),
      slots: Number(slots),
      tags: uniqueList(tags),
      shifts: uniqueList(shifts),
    };
    if (!event.title || !event.location)
      return setError(t('Enter a title and venue.', 'Introduce título y lugar.'));
    if (!Number.isFinite(event.startsAt))
      return setError(
        t(
          'Enter a valid local date (YYYY-MM-DD) and time (HH:MM).',
          'Introduce una fecha (AAAA-MM-DD) y hora (HH:MM) locales válidas.',
        ),
      );
    if (existing && Object.values(existing.volunteers).some(s => !event.shifts.includes(s))) {
      return setError(t('Keep shifts that already have volunteers.', 'Conserva los turnos con voluntarios.'));
    }
    if (!slots.trim() || !scheduleIsValid(event, existing)) {
      return setError(
        t(
          'Use whole numbers. Duration must be 1–1,440 minutes. Capacity must cover all confirmed members and slots. Keep all booked slots.',
          'Usa enteros. Duración de 1 a 1440 minutos. El aforo debe cubrir las asistencias y plazas. Conserva las plazas reservadas.',
        ),
      );
    }
    send({ type: 'saveEvent', event });
    back();
    notify(existing ? t('Event updated', 'Evento actualizado') : t('Event created', 'Evento creado'));
  }

  return (
    <Page form>
      <Field
        label={t('Event title', 'Título del evento')}
        value={title}
        onChangeText={setTitle}
        maxLength={120}
      />
      <Choices
        label={t('Category', 'Categoría')}
        value={category}
        onChange={setCategory}
        options={categories.map(value => ({ value, label: categoryLabel(value, t) }))}
      />
      <Choices
        label={t('Chapter', 'Sede')}
        value={chapter}
        onChange={setChapter}
        options={chapters.map(value => ({ value, label: value }))}
      />
      <Choices
        label={t('Host group', 'Grupo organizador')}
        value={group}
        onChange={setGroup}
        options={[
          { value: '', label: t('Open to all groups', 'Todos los grupos') },
          ...data.groups.map(g => ({ value: g.id, label: g.name })),
        ]}
      />
      <Field label={t('Venue', 'Lugar')} value={location} onChangeText={setLocation} />
      <View style={{ gap: 9 }}>
        <View style={ui.row}>
          <View style={{ flex: 1.9 }}>
            <DateField date={date} onChange={setDate} chapter={chapter} />
          </View>
          <View style={ui.flex}>
            <Field
              label={t('Start time', 'Hora de inicio')}
              value={time}
              onChangeText={setTime}
              placeholder="HH:MM"
              maxLength={5}
            />
          </View>
        </View>
        <Text style={ui.small}>
          {chapter === 'Music Angels in Spain'
            ? t('Madrid local time', 'Hora de Madrid')
            : t('Eastern time', 'Hora del Este')}
          {' · '}
          {t('24-hour format', 'Formato de 24 horas')}
        </Text>
      </View>
      <Field
        label={t('Duration in minutes', 'Duración en minutos')}
        keyboardType="number-pad"
        value={minutes}
        onChangeText={setMinutes}
      />
      <View style={ui.row}>
        <View style={ui.flex}>
          <Field
            label={t('Capacity', 'Aforo')}
            keyboardType="number-pad"
            value={capacity}
            onChangeText={setCapacity}
          />
        </View>
        <View style={ui.flex}>
          <Field
            label={t('Performer slots', 'Plazas de actuación')}
            keyboardType="number-pad"
            value={slots}
            onChangeText={setSlots}
          />
        </View>
      </View>
      <Field
        label={t('Instrument & skill tags', 'Instrumentos y habilidades')}
        placeholder={t('Violin, Piano, Phrasing', 'Violín, Piano, Fraseo')}
        value={tags}
        onChangeText={setTags}
        hint={t('Separate with commas.', 'Separa con comas.')}
      />
      <Field
        label={t('Volunteer shifts', 'Turnos de voluntariado')}
        value={shifts}
        onChangeText={setShifts}
        hint={t(
          'Separate shifts with commas. Leave empty for none.',
          'Separa los turnos con comas o deja en blanco.',
        )}
      />
      <Field
        label={t('Description', 'Descripción')}
        multiline
        value={description}
        onChangeText={setDescription}
      />
      {!!error && (
        <Text accessibilityRole="alert" style={ui.error}>
          {error}
        </Text>
      )}
      <Button
        label={id ? t('Save changes', 'Guardar cambios') : t('Create event', 'Crear evento')}
        icon="check"
        onPress={save}
      />
      <Button label={t('Cancel', 'Cancelar')} tone="text" onPress={back} />
    </Page>
  );
}
