import { type ComponentProps, type ReactNode, useState } from 'react';
import {
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { color, gutter, numbers, pressedStyle, ui } from '../theme';
import { useCommunity } from '../data/CommunityProvider';

export type IconName = ComponentProps<typeof Feather>['name'];
export function Icon({
  name,
  size = 20,
  tint = color.navy,
}: {
  name: IconName;
  size?: number;
  tint?: string;
}) {
  return (
    <Feather
      name={name}
      color={tint}
      size={size}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      aria-hidden
    />
  );
}

interface ActionProps {
  label: string;
  icon?: IconName;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}
export function IconButton({
  icon,
  label,
  disabled,
  onPress,
  tint,
  style,
  size = 20,
}: ActionProps & { icon: IconName; tint?: string; size?: number }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      accessibilityState={{ disabled }}
      onPress={onPress}
      style={state => [styles.iconButton, style, disabled ? styles.disabled : pressedStyle(state)]}>
      <Icon name={icon} size={size} tint={tint} />
    </Pressable>
  );
}

type Tone = 'solid' | 'outline' | 'text' | 'danger' | 'dangerFill' | 'sage' | 'amber';
export function Button({
  label,
  onPress,
  disabled,
  style,
  icon,
  accessibilityLabel,
  tone = 'solid',
  compact = false,
}: ActionProps & { tone?: Tone; compact?: boolean }) {
  const ink =
    tone === 'solid' || tone === 'dangerFill'
      ? color.white
      : tone === 'danger'
        ? color.brick
        : tone === 'sage'
          ? color.sage
          : tone === 'amber'
            ? color.amber
            : color.navy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={state => [
        styles.button,
        compact && { paddingHorizontal: 13, minHeight: 44 },
        styles[tone],
        style,
        disabled ? styles.disabled : pressedStyle(state),
      ]}>
      {icon && <Icon name={icon} size={compact ? 16 : 18} tint={ink} />}
      <Text
        style={[ui.label, { fontSize: compact ? 14 : 15, textAlign: 'center', flexShrink: 1, color: ink }]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Sheet({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const { t } = useCommunity();
  const safe = useSafeAreaInsets();
  if (!visible) return null;
  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={onClose}
      onShow={Platform.OS === 'ios' ? Keyboard.dismiss : undefined}>
      <View
        style={[
          ui.flex,
          {
            alignItems: 'center',
            justifyContent: 'flex-end',
            paddingTop: safe.top + 18,
            backgroundColor: 'rgba(22,32,42,0.36)',
          },
        ]}>
        <Pressable
          accessibilityLabel={t('Dismiss', 'Cerrar')}
          accessibilityRole="button"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View
          accessibilityViewIsModal
          style={{
            backgroundColor: color.white,
            width: '100%',
            maxWidth: 430,
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            paddingBottom: Math.max(safe.bottom, 14),
            maxHeight: '95%',
          }}>
          <View style={[ui.spread, ui.line, { paddingLeft: gutter, paddingRight: 10, paddingVertical: 10 }]}>
            <Text accessibilityRole="header" style={[ui.subheading, ui.flex]}>
              {title}
            </Text>
            <IconButton icon="x" label={t('Close', 'Cerrar')} onPress={onClose} />
          </View>
          <ScrollView
            bounces={false}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: gutter, paddingVertical: 8 }}>
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export function Confirm({
  title,
  detail,
  action,
  onConfirm,
  trigger,
}: {
  title: string;
  detail: string;
  action: string;
  onConfirm: () => void;
  trigger: (open: () => void) => ReactNode;
}) {
  const { t } = useCommunity();
  const [open, setOpen] = useState(false);
  return (
    <>
      {trigger(() => setOpen(true))}
      <Sheet visible={open} onClose={() => setOpen(false)} title={title}>
        <View style={{ paddingTop: 10, gap: 16 }}>
          <Text style={ui.body}>{detail}</Text>
          <Button
            label={action}
            tone="dangerFill"
            onPress={() => {
              setOpen(false);
              onConfirm();
            }}
          />
          <Button label={t('Go back', 'Volver')} tone="text" onPress={() => setOpen(false)} />
        </View>
      </Sheet>
    </>
  );
}

export function Field({ label, style, hint, ...props }: TextInputProps & { label: string; hint?: string }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 7 }}>
      <Text style={ui.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={color.muted}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        {...props}
        style={[
          styles.input,
          numbers,
          focused && styles.focus,
          props.multiline && { minHeight: 104, textAlignVertical: 'top' },
          style,
        ]}
      />
      {hint && <Text style={ui.small}>{hint}</Text>}
    </View>
  );
}

export function Search({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (q: string) => void;
  label: string;
}) {
  const { t } = useCommunity();
  return (
    <View
      style={[
        ui.row,
        {
          flexGrow: 1,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: color.outline,
          paddingLeft: 12,
          paddingRight: 3,
          backgroundColor: color.white,
        },
      ]}>
      <Icon name="search" size={18} tint={color.muted} />
      <TextInput
        value={value}
        accessibilityLabel={label}
        placeholder={label}
        autoCorrect={false}
        placeholderTextColor={color.muted}
        returnKeyType="search"
        onChangeText={onChange}
        style={[ui.flex, { fontSize: 16, color: color.ink, minHeight: 44 }]}
      />
      {!!value && (
        <IconButton
          icon="x"
          size={18}
          label={t('Clear search', 'Borrar búsqueda')}
          onPress={() => onChange('')}
        />
      )}
    </View>
  );
}

export function SwitchRow({
  label,
  value,
  onChange,
  disabled,
  caption,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  caption?: string;
}) {
  return (
    <View style={[ui.spread, { minHeight: 48, paddingVertical: 6 }]}>
      <View style={ui.flex}>
        <Text style={ui.label}>{label}</Text>
        {caption && <Text style={ui.note}>{caption}</Text>}
      </View>
      <Pressable
        onPress={() => onChange(!value)}
        disabled={disabled}
        accessibilityLabel={label}
        accessibilityRole="switch"
        aria-checked={value}
        aria-disabled={disabled}
        style={styles.iconButton}>
        <View
          style={{
            width: 46,
            height: 26,
            padding: 3,
            borderRadius: 13,
            opacity: disabled ? 0.6 : 1,
            backgroundColor: value ? color.navy : color.muted,
            alignItems: value ? 'flex-end' : 'flex-start',
          }}>
          <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: color.white }} />
        </View>
      </Pressable>
    </View>
  );
}

interface Option<T> {
  value: T;
  label: string;
  icon?: IconName;
}
interface ChoiceProps<T> {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}
export function Choices<T extends string>({
  value,
  options,
  onChange,
  label,
  trigger,
}: ChoiceProps<T> & { label: string; trigger?: (open: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const selected = options.find(o => o.value === value);
  const show = () => setOpen(true);
  return (
    <>
      {trigger ? (
        trigger(show)
      ) : (
        <View style={{ gap: 7 }}>
          <Text style={ui.label}>{label}</Text>
          <Pressable
            onPress={show}
            accessibilityLabel={label + ', ' + (selected?.label || '')}
            accessibilityRole="button"
            aria-expanded={open}
            style={state => [ui.spread, styles.input, pressedStyle(state)]}>
            <Text style={[ui.flex, ui.body]}>{selected?.label}</Text>
            <Icon name="chevron-down" size={18} />
          </Pressable>
        </View>
      )}
      <Sheet title={label} visible={open} onClose={() => setOpen(false)}>
        {options.map(option => (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            aria-checked={option.value === value}
            onPress={() => {
              setOpen(false);
              onChange(option.value);
            }}
            style={state => [ui.row, ui.line, { minHeight: 54, paddingVertical: 12 }, pressedStyle(state)]}>
            {option.icon && <Icon name={option.icon} size={18} />}
            <Text
              style={[ui.body, ui.flex, value === option.value && { color: color.navy, fontWeight: '600' }]}>
              {option.label}
            </Text>
            {value === option.value && <Icon name="check" size={19} />}
          </Pressable>
        ))}
      </Sheet>
    </>
  );
}

export function Segments<T extends string>({ options, value, onChange }: ChoiceProps<T>) {
  return (
    <View style={styles.segments} accessibilityRole="tablist">
      {options.map(option => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="tab"
            aria-selected={selected}
            accessibilityLabel={option.label}
            style={state => [
              styles.segment,
              selected && { backgroundColor: color.navy },
              pressedStyle(state),
            ]}>
            {option.icon && <Icon name={option.icon} size={17} tint={selected ? color.white : color.navy} />}
            <Text
              style={[
                ui.link,
                { textAlign: 'center', color: selected ? color.white : color.navy, flexShrink: 1 },
              ]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SelectLine({
  selected,
  label,
  onPress,
}: {
  selected: boolean;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      aria-checked={selected}
      onPress={onPress}
      style={state => [ui.row, { minHeight: 46 }, pressedStyle(state)]}>
      <Icon name={selected ? 'check-square' : 'square'} tint={selected ? color.navy : color.muted} />
      <Text style={[ui.body, ui.flex]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    minWidth: 44,
    gap: 7,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  solid: { backgroundColor: color.navy },
  outline: { backgroundColor: color.white, borderWidth: 1, borderColor: color.navy },
  text: { backgroundColor: 'transparent', paddingHorizontal: 0 },
  danger: { backgroundColor: 'transparent', paddingHorizontal: 0 },
  dangerFill: { backgroundColor: color.brick },
  sage: { backgroundColor: color.paleSage },
  amber: { backgroundColor: color.paleAmber },
  iconButton: { minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  disabled: { opacity: 0.48 },
  input: {
    minHeight: 48,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: color.outline,
    backgroundColor: color.white,
    color: color.ink,
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: 16,
  },
  focus: { borderColor: color.navy },
  segments: {
    flexDirection: 'row',
    borderRadius: 9,
    backgroundColor: color.white,
    borderColor: color.rule,
    borderWidth: 1,
    overflow: 'hidden',
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    minHeight: 44,
    paddingVertical: 9,
    paddingHorizontal: 6,
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
});
