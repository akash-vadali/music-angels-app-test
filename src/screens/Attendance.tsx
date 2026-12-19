import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useCommunity } from '../data/CommunityProvider';
import { can, memberFor } from '../domain/access';
import { marks, type Mark } from '../domain/models';
import { attendanceRoster } from '../domain/events';
import { attendanceFile } from '../utils/exports';
import { endsAt, eventDay, fullDay, timeRange } from '../utils/dates';
import { markLabel, matches } from '../utils/labels';
import { Button, Choices, Icon, Search, SwitchRow } from '../components/controls';
import { Avatar, Empty, Page } from '../components/layout';
import { color, pressedStyle, ui } from '../theme';

const tones = {
  Present: [color.sage, color.paleSage],
  Absent: [color.brick, color.paleBrick],
  Excused: [color.amber, color.paleAmber],
};

export function Attendance({ id }: { id: string }) {
  const { data, me, t, lang, send, download, now, notify } = useCommunity();
  const [query, search] = useState('');
  const [all, showAll] = useState(false);
  const e = data.events.find(event => event.id === id)!;
  if (!can(me, 'canTakeAttendance') || e.cancelled) return null;
  const roster = attendanceRoster(e).map(person => memberFor(data, person));
  const results = (all ? data.members : roster).filter(m =>
    matches(m.name + ' ' + m.instruments.join(' '), query),
  );
  const count = Object.values(e.attendance);
  const markMany = (mark: string) => {
    send({
      type: 'attend',
      id,
      memberIds: results.map(m => m.id),
      mark: mark === 'clear' ? undefined : (mark as Mark),
    });
    notify(t('Attendance updated', 'Asistencia actualizada') + ' · ' + results.length);
  };
  return (
    <Page>
      <View style={[ui.paper, ui.line, { gap: 10 }]}>
        <Text style={ui.subheading}>{e.title}</Text>
        <Text style={ui.note}>{fullDay(eventDay(e), lang) + ' · ' + timeRange(e, lang)}</Text>
        <View style={ui.wrap}>
          {marks.map(mark => (
            <Text key={mark} style={[ui.note, { color: tones[mark][0], fontWeight: '600' }]}>
              {markLabel(mark, t) + ' ' + count.filter(m => m === mark).length}
            </Text>
          ))}
        </View>
        {endsAt(e) > now && (
          <Text style={ui.small}>
            {t(
              'Present marks count toward service after the event ends.',
              'Las horas se acreditan a los presentes al finalizar el evento.',
            )}
          </Text>
        )}
        <Search label={t('Search roster', 'Buscar en la lista')} value={query} onChange={search} />
        <SwitchRow
          label={t('Include all members', 'Incluir a todos')}
          value={all}
          onChange={showAll}
          caption={t('Mark walk-ins outside the RSVP list.', 'Registra asistentes sin reserva.')}
        />
        <View style={ui.wrap}>
          <Choices<string>
            label={t('Mark all shown', 'Marcar a los visibles') + ' (' + results.length + ')'}
            value=""
            onChange={markMany}
            options={[
              ...marks.map(value => ({ value, label: markLabel(value, t) })),
              { value: 'clear', label: t('Clear marks', 'Quitar marcas') },
            ]}
            trigger={open => (
              <Button
                label={t('Mark all', 'Marcar todos') + ' (' + results.length + ')'}
                compact
                style={{ flexGrow: 1 }}
                onPress={open}
                disabled={!results.length}
                icon="check-square"
              />
            )}
          />
          <Button
            label={t('Export CSV', 'Exportar CSV')}
            tone="outline"
            compact
            icon="download"
            style={{ flexGrow: 1 }}
            onPress={() => download(attendanceFile(e, data))}
          />
        </View>
        <Text style={ui.small}>
          {t(
            'Changes save instantly. Tap a selected mark to clear it.',
            'Guardado automático. Toca una marca para quitarla.',
          )}
        </Text>
      </View>
      {results.map(m => (
        <View key={m.id} style={[ui.section, ui.line, { gap: 10, paddingVertical: 15 }]}>
          <View style={ui.row}>
            <Avatar member={m} size={32} />
            <Text style={[ui.label, ui.flex]}>{m.name}</Text>
            {!e.going.includes(m.id) && (
              <Text style={ui.small}>
                {e.waitlist.includes(m.id) ? t('Waitlist', 'En espera') : t('Walk-in', 'Sin reserva')}
              </Text>
            )}
          </View>
          <View style={[ui.row, { gap: 6 }]}>
            {marks.map(mark => {
              const checked = e.attendance[m.id] === mark;
              const [ink, background] = tones[mark];
              return (
                <Pressable
                  key={mark}
                  accessibilityRole="button"
                  aria-selected={checked}
                  accessibilityLabel={m.name + ' · ' + markLabel(mark, t)}
                  onPress={() =>
                    send({ type: 'attend', id, memberIds: [m.id], mark: checked ? undefined : mark })
                  }
                  style={state => [
                    ui.flex,
                    ui.row,
                    {
                      gap: 4,
                      minHeight: 44,
                      borderRadius: 6,
                      justifyContent: 'center',
                      borderWidth: 1,
                      borderColor: checked ? ink : color.outline,
                      backgroundColor: checked ? background : color.white,
                    },
                    pressedStyle(state),
                  ]}>
                  {checked && <Icon name="check" size={14} tint={ink} />}
                  <Text
                    style={[
                      ui.small,
                      {
                        color: checked ? ink : color.muted,
                        fontWeight: checked ? '700' : '500',
                        flexShrink: 1,
                      },
                    ]}>
                    {markLabel(mark, t)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
      {!results.length && (
        <Empty>
          {t(
            'No matching members. Include all members to add a walk-in.',
            'Sin coincidencias. Incluye a todos para registrar asistentes sin reserva.',
          )}
        </Empty>
      )}
    </Page>
  );
}
