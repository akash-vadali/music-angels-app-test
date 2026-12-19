import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useCommunity } from '../data/CommunityProvider';
import type { Chapter } from '../domain/models';
import {
  addDays,
  calendarDays,
  dayLabel,
  fullDay,
  instant,
  monthLabel,
  moveMonth,
  wallTime,
} from '../utils/dates';
import { color, gutter, numbers, pressedStyle, serif, ui } from '../theme';
import { Button, Field, IconButton, Sheet } from './controls';

interface GridProps {
  selected: string;
  today: string;
  week?: boolean;
  eventDays?: string[];
  browse: (day: string) => void;
  select: (day: string) => void;
}

export function DateGrid({ selected, today, week = false, eventDays = [], browse, select }: GridProps) {
  const { t, lang } = useCommunity();
  const days = calendarDays(selected, week);
  function go(n: number) {
    const next = week ? addDays(selected, n * 7) : moveMonth(selected, n);
    const visible = calendarDays(next, week);
    browse(
      eventDays.find(day => visible.includes(day) && (week || day.slice(0, 7) === next.slice(0, 7))) || next,
    );
  }
  return (
    <>
      <View style={ui.spread}>
        <IconButton icon="chevron-left" label={t('Previous', 'Anterior')} onPress={() => go(-1)} />
        <Text style={[styles.monthName, { textAlign: 'center' }]}>{monthLabel(selected, lang)}</Text>
        <IconButton icon="chevron-right" label={t('Next', 'Siguiente')} onPress={() => go(1)} />
      </View>
      <View style={{ flexDirection: 'row' }}>
        {days.slice(0, 7).map(day => (
          <Text key={day} style={[ui.small, ui.flex, { textAlign: 'center' }]}>
            {dayLabel(day, lang, { weekday: 'short' }).replace('.', '')}
          </Text>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {days.map(day => {
          const active = selected === day;
          const hasEvent = eventDays.includes(day);
          const off = !week && day.slice(0, 7) !== selected.slice(0, 7);
          return (
            <Pressable
              key={day}
              onPress={() => select(day)}
              accessibilityRole="button"
              accessibilityLabel={fullDay(day, lang) + (hasEvent ? t(', events', ', con eventos') : '')}
              aria-selected={active}
              style={state => [styles.cell, pressedStyle(state)]}>
              <View
                style={[
                  styles.dateBubble,
                  day === today && { borderColor: color.brass },
                  active && { backgroundColor: color.navy, borderColor: color.navy },
                ]}>
                <Text
                  style={[
                    ui.label,
                    numbers,
                    {
                      color: active ? color.white : off ? color.muted : color.ink,
                      fontWeight: hasEvent ? '700' : '400',
                    },
                  ]}>
                  {Number(day.slice(-2))}
                </Text>
                {hasEvent && <View style={[styles.dot, active && { backgroundColor: color.white }]} />}
              </View>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

export function DateField({
  date,
  chapter,
  onChange,
}: {
  date: string;
  chapter: Chapter;
  onChange: (day: string) => void;
}) {
  const { t, now } = useCommunity();
  const { width } = useWindowDimensions();
  const [cursor, setCursor] = useState('');
  const today = wallTime(now, chapter).date;
  const choose = (day: string) => {
    onChange(day);
    setCursor('');
  };
  return (
    <View>
      <Field
        label={t('Date', 'Fecha')}
        value={date}
        onChangeText={onChange}
        autoCapitalize="none"
        placeholder={t('YYYY-MM-DD', 'AAAA-MM-DD')}
        maxLength={10}
        style={{ paddingRight: 46 }}
      />
      <IconButton
        icon="calendar"
        label={t('Choose date', 'Elegir fecha')}
        size={18}
        style={{ position: 'absolute', right: 2, bottom: 2 }}
        onPress={() => setCursor(Number.isFinite(instant(date, '12:00', chapter)) ? date : today)}
      />
      <Sheet visible={!!cursor} title={t('Choose date', 'Elegir fecha')} onClose={() => setCursor('')}>
        <View style={{ gap: 8, marginHorizontal: width < 334 ? 5 - gutter : -8 }}>
          {cursor && <DateGrid selected={cursor} today={today} browse={setCursor} select={choose} />}
          <Button tone="text" label={t('Today', 'Hoy')} onPress={() => choose(today)} />
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  monthName: {
    fontSize: 21,
    lineHeight: 27,
    fontFamily: serif,
    color: color.navy,
    flexShrink: 1,
    ...numbers,
  },
  cell: { minHeight: 46, width: '14.2857%', alignItems: 'center', justifyContent: 'center' },
  dateBubble: {
    height: 40,
    width: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    position: 'absolute',
    bottom: 3,
    backgroundColor: color.brass,
  },
});
