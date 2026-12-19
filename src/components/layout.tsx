import { type ReactNode, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { memberFor } from '../domain/access';
import type { Member, Message } from '../domain/models';
import { useCommunity } from '../data/CommunityProvider';
import { color, gutter, pressedStyle, ui } from '../theme';
import { postDate } from '../utils/dates';
import { Button, Confirm, Icon, IconButton, type IconName } from './controls';

export function Page({ children, form = false }: { children: ReactNode; form?: boolean }) {
  return (
    <ScrollView
      style={ui.flex}
      contentContainerStyle={[{ paddingBottom: 30 }, form && styles.form]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag">
      {children}
    </ScrollView>
  );
}

export function Headline({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <View style={[ui.spread, { paddingHorizontal: gutter, paddingTop: 21, paddingBottom: 20 }]}>
      <Text accessibilityRole="header" style={[ui.title, ui.flex]}>
        {title}
      </Text>
      {children}
    </View>
  );
}

export function SectionTitle({ title, extra }: { title: string; extra?: ReactNode }) {
  return (
    <View
      style={[
        ui.spread,
        ui.line,
        {
          paddingHorizontal: gutter,
          minHeight: 52,
          backgroundColor: color.paper,
          paddingVertical: extra ? 3 : 14,
        },
      ]}>
      <Text accessibilityRole="header" style={[ui.label, ui.flex, { color: color.navy }]}>
        {title}
      </Text>
      {extra}
    </View>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <View style={{ padding: gutter }}>
      <Text style={ui.note}>{children}</Text>
    </View>
  );
}

export function Meta({ icon, text, tint = color.muted }: { icon: IconName; text: string; tint?: string }) {
  return (
    <View style={[ui.row, { gap: 7 }]}>
      <Icon name={icon} size={15} tint={tint} />
      <Text style={[ui.note, { flexShrink: 1, color: tint }]}>{text}</Text>
    </View>
  );
}

export function Row({
  label,
  onPress,
  subtitle,
  icon,
  leading,
  end,
  danger = false,
}: {
  label: string;
  subtitle?: string;
  onPress: () => void;
  icon?: IconName;
  leading?: ReactNode;
  end?: ReactNode;
  danger?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={state => [ui.line, ui.row, styles.row, pressedStyle(state)]}>
      {icon && <Icon name={icon} tint={danger ? color.brick : color.navy} />}
      {leading}
      <View style={[ui.flex, { gap: 3 }]}>
        <Text style={[ui.label, danger && { color: color.brick }]}>{label}</Text>
        {subtitle && <Text style={ui.note}>{subtitle}</Text>}
      </View>
      {end ?? <Icon name="chevron-right" size={18} tint={color.muted} />}
    </Pressable>
  );
}

export function Avatar({ member, size = 42 }: { member: Member; size?: number }) {
  const { portrait, name } = member;
  const initials = name
    .trim()
    .split(/\s+/)
    .map(n => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return (
    <View
      accessible={false}
      aria-hidden
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        overflow: 'hidden',
        backgroundColor: color.navyTint,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      {portrait === undefined ? (
        <Text
          allowFontScaling={false}
          style={{ fontSize: size * 0.37, color: color.navy, fontWeight: '600' }}>
          {initials}
        </Text>
      ) : (
        <Image
          source={require('../../assets/portraits.jpg')}
          resizeMode="cover"
          style={{
            position: 'absolute',
            width: size * 3,
            height: size * 3,
            left: -(portrait % 3) * size,
            top: -Math.floor(portrait / 3) * size,
          }}
        />
      )}
    </View>
  );
}

export function Faces({ ids, label, max = 3 }: { ids: string[]; label: string; max?: number }) {
  const { data } = useCommunity();
  return (
    <View style={[ui.row, { gap: 7, flexShrink: 1 }]}>
      {ids.length > 0 && (
        <View style={{ flexDirection: 'row' }}>
          {ids.slice(0, max).map((id, i) => (
            <View
              key={id}
              style={{ marginLeft: i ? -8 : 0, borderWidth: 2, borderColor: color.white, borderRadius: 18 }}>
              <Avatar member={memberFor(data, id)} size={26} />
            </View>
          ))}
        </View>
      )}
      <Text style={[ui.small, { flexShrink: 1 }]}>{label}</Text>
    </View>
  );
}

export function MessageList({
  messages,
  remove,
  moderate = false,
}: {
  messages: Message[];
  remove?: (id: string) => void;
  moderate?: boolean;
}) {
  const { data, lang, t, me } = useCommunity();
  return (
    <>
      {messages.map(msg => {
        const author = memberFor(data, msg.authorId);
        return (
          <View key={msg.id} style={[ui.line, ui.row, styles.row, { alignItems: 'flex-start' }]}>
            <Avatar member={author} size={36} />
            <View style={[ui.flex, { gap: 4 }]}>
              <Text style={ui.label}>{author.name}</Text>
              <Text style={ui.small}>{postDate(msg.created, lang)}</Text>
              <Text style={ui.body}>{msg.body}</Text>
            </View>
            {remove && (author.id === me.id || moderate) && (
              <Confirm
                title={t('Remove message?', '¿Eliminar mensaje?')}
                detail={msg.body}
                action={t('Remove', 'Eliminar')}
                onConfirm={() => remove(msg.id)}
                trigger={open => (
                  <IconButton
                    icon="trash-2"
                    label={t('Remove message', 'Eliminar mensaje')}
                    size={17}
                    tint={color.brick}
                    onPress={open}
                  />
                )}
              />
            )}
          </View>
        );
      })}
    </>
  );
}

export function Composer({ label, post }: { label: string; post: (text: string) => void }) {
  const [body, setBody] = useState('');
  return (
    <View style={[ui.section, ui.line]}>
      <TextInput
        multiline
        accessibilityLabel={label}
        placeholder={label}
        value={body}
        onChangeText={setBody}
        style={[
          ui.body,
          {
            padding: 12,
            borderColor: color.outline,
            borderWidth: 1,
            borderRadius: 8,
            minHeight: 88,
            textAlignVertical: 'top',
          },
        ]}
        placeholderTextColor={color.muted}
      />
      <Button
        label={label}
        icon="send"
        disabled={!body.trim()}
        onPress={() => {
          post(body.trim());
          setBody('');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { padding: gutter, gap: 20, paddingBottom: 50 },
  row: {
    paddingVertical: 15,
    minHeight: 58,
    paddingHorizontal: gutter,
    gap: 13,
    backgroundColor: color.white,
  },
});
