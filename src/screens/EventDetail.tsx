import { useState } from 'react';
import { Text, View } from 'react-native';
import { useCommunity } from '../data/CommunityProvider';
import { can, memberFor } from '../domain/access';
import type { MusicEvent } from '../domain/models';
import { Button, Confirm, Field, SelectLine } from '../components/controls';
import { Faces, Meta, Page, Row, SectionTitle } from '../components/layout';
import { EventRoster, RsvpButton } from '../components/EventRow';
import { color, ui } from '../theme';
import { endsAt, eventDay, fullDay, timeRange } from '../utils/dates';
import { categoryLabel } from '../utils/labels';
import { calendarFile } from '../utils/exports';
import { useNav } from '../navigation';

export function EventDetail({ id }: { id: string }) {
  const { data, me, lang, t, send, download, notify, now } = useCommunity();
  const { push, back } = useNav();
  const [people, showPeople] = useState(false);
  const event = data.events.find(e => e.id === id)!;
  const group = data.groups.find(g => g.id === event.groupId);
  const open = !event.cancelled && endsAt(event) > now;
  const manager = can(me, 'canTakeAttendance');
  const going = event.going.includes(me.id);
  const waiting = event.waitlist.indexOf(me.id);
  return (
    <Page>
      <View style={[ui.paper, { gap: 11 }]}>
        <Text style={ui.eyebrow}>{categoryLabel(event.category, t)}</Text>
        <Text accessibilityRole="header" style={ui.heading}>
          {event.title}
        </Text>
        {event.cancelled && <Text style={ui.error}>{t('Event cancelled', 'Evento cancelado')}</Text>}
        <Meta icon="calendar" text={fullDay(eventDay(event), lang)} />
        <Meta
          icon="clock"
          text={
            timeRange(event, lang) +
            (event.chapter === 'Music Angels in Spain' ? t(' · Madrid time', ' · hora de Madrid') : ' ET')
          }
        />
        <Meta icon="map-pin" text={event.location} />
        <Meta icon="globe" text={event.chapter} />
        {open && (
          <>
            {going && (
              <Meta icon="check-circle" tint={color.sage} text={t('You’re going', 'Asistencia confirmada')} />
            )}
            {waiting >= 0 && (
              <Meta
                icon="clock"
                tint={color.amber}
                text={t('Waitlist position ', 'Puesto en lista de espera ') + (waiting + 1)}
              />
            )}
            <RsvpButton event={event} detail />
            <Button
              icon="download"
              tone="text"
              compact
              label={t('Add to Calendar (.ics)', 'Añadir al calendario (.ics)')}
              onPress={() => download(calendarFile([event]))}
            />
          </>
        )}
      </View>
      {manager && !event.cancelled && (
        <View style={[ui.section, ui.line, ui.topLine, { paddingVertical: 14 }]}>
          <View style={ui.wrap}>
            <Button
              label={t('Attendance', 'Asistencia')}
              icon="check-square"
              compact
              onPress={() => push({ screen: 'attendance', id })}
              style={{ flexGrow: 1 }}
            />
            <Button
              label={t('Edit event', 'Editar evento')}
              tone="outline"
              icon="edit-2"
              compact
              onPress={() => push({ screen: 'eventForm', id })}
              style={{ flexGrow: 1 }}
            />
          </View>
        </View>
      )}
      <View style={[ui.section, ui.line]}>
        {!!event.description && <Text style={ui.body}>{event.description}</Text>}
        {!!event.tags.length && <Meta icon="tag" text={event.tags.join(' · ')} />}
        <View style={ui.spread}>
          <Faces
            ids={event.going}
            max={2}
            label={event.going.length + ' / ' + event.capacity + t(' going', ' asisten')}
          />
          <Button
            tone="text"
            compact
            icon={people ? 'chevron-up' : 'chevron-down'}
            label={people ? t('Hide', 'Ocultar') : t('Roster', 'Lista')}
            onPress={() => showPeople(!people)}
          />
        </View>
        {event.waitlist.length > 0 && (
          <Text style={ui.note}>{t('Waitlist', 'Lista de espera') + ' · ' + event.waitlist.length}</Text>
        )}
        {people && <EventRoster event={event} />}
      </View>
      {group && (
        <Row
          label={group.name}
          icon="users"
          subtitle={t('Host group', 'Grupo organizador')}
          onPress={() => push({ screen: 'group', id: group.id })}
        />
      )}
      {!event.cancelled && <Participation event={event} active={open && going} />}
      {manager && !event.cancelled && (
        <View style={ui.paper}>
          <Confirm
            title={t('Cancel this event?', '¿Cancelar este evento?')}
            detail={t(
              'It will be removed from calendars, recommendations and verified hours. You can still see the record in Event manager.',
              'Se quitará de calendarios, recomendaciones y horas verificadas. El registro seguirá en la gestión de eventos.',
            )}
            action={t('Cancel event', 'Cancelar evento')}
            onConfirm={() => {
              send({ type: 'cancelEvent', id });
              back();
              notify(t('Event cancelled', 'Evento cancelado'));
            }}
            trigger={show => (
              <Button
                tone="danger"
                icon="x-circle"
                label={t('Cancel event', 'Cancelar evento')}
                onPress={show}
              />
            )}
          />
        </View>
      )}
    </Page>
  );
}

function Participation({ event, active }: { event: MusicEvent; active: boolean }) {
  const { data, me, t, send, now, notify } = useCommunity();
  const signup = event.performers.find(p => p.memberId === me.id);
  const [instrument, setInstrument] = useState(signup?.instrument || me.instruments[0] || '');
  const [piece, setPiece] = useState(signup?.piece || '');
  const [edit, setEdit] = useState(false);
  const id = event.id;
  const canJoin = event.performers.length < event.slots || !!signup;
  const hint =
    endsAt(event) > now && !active ? (
      <Text style={ui.note}>
        {t('A confirmed RSVP is needed to sign up.', 'Necesitas asistencia confirmada para inscribirte.')}
      </Text>
    ) : null;
  return (
    <>
      {event.slots > 0 && (
        <>
          <SectionTitle
            title={t('Performer slots', 'Plazas de actuación')}
            extra={
              <Text style={ui.note}>
                {event.performers.length} / {event.slots}
              </Text>
            }
          />
          <View style={[ui.section, ui.line]}>
            {event.performers.map(p => (
              <View key={p.memberId} style={{ gap: 3 }}>
                <Text style={ui.label}>{memberFor(data, p.memberId).name + ' · ' + p.instrument}</Text>
                <Text style={ui.body}>{p.piece}</Text>
              </View>
            ))}
            {!canJoin && (
              <Text style={ui.note}>{t('All slots are filled.', 'No hay plazas disponibles.')}</Text>
            )}
            {canJoin && hint}
            {active && canJoin && !edit && (
              <Button
                tone="outline"
                icon="music"
                label={
                  signup
                    ? t('Edit my performance', 'Editar mi actuación')
                    : t('Sign up to perform', 'Inscribirme para tocar')
                }
                onPress={() => setEdit(true)}
              />
            )}
            {active && canJoin && edit && (
              <>
                <Field
                  label={t('Instrument', 'Instrumento')}
                  value={instrument}
                  onChangeText={setInstrument}
                />
                <Field label={t('Piece', 'Obra')} value={piece} onChangeText={setPiece} />
                <Button
                  label={t('Save performance', 'Guardar actuación')}
                  disabled={!piece.trim() || !instrument.trim()}
                  onPress={() => {
                    send({ type: 'perform', id, signup: { instrument, piece } });
                    notify(t('Performance saved', 'Actuación guardada'));
                    setEdit(false);
                  }}
                />
                <Button
                  tone="text"
                  label={t('Cancel', 'Cancelar')}
                  onPress={() => {
                    setInstrument(signup?.instrument || me.instruments[0]);
                    setPiece(signup?.piece || '');
                    setEdit(false);
                  }}
                />
              </>
            )}
            {active && signup && !edit && (
              <Button
                tone="danger"
                label={t('Release my slot', 'Dejar mi plaza')}
                onPress={() => {
                  send({ type: 'perform', id });
                  setPiece('');
                }}
              />
            )}
          </View>
        </>
      )}
      {event.shifts.length > 0 && (
        <>
          <SectionTitle title={t('Volunteer shifts', 'Turnos de voluntariado')} />
          <View style={[ui.section, ui.line, { gap: 8 }]}>
            {hint}
            {event.shifts.map(shift => {
              const taken = shift === event.volunteers[me.id];
              const names = Object.keys(event.volunteers)
                .filter(person => event.volunteers[person] === shift)
                .map(person => memberFor(data, person).name);
              return (
                <View key={shift}>
                  {active ? (
                    <SelectLine
                      selected={taken}
                      label={shift}
                      onPress={() => send({ type: 'volunteer', id, shift: taken ? undefined : shift })}
                    />
                  ) : (
                    <Text style={ui.label}>{shift}</Text>
                  )}
                  {!!names.length && <Text style={ui.small}>{names.join(', ')}</Text>}
                </View>
              );
            })}
          </View>
        </>
      )}
    </>
  );
}
