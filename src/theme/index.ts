import { Platform, StyleSheet, type TextStyle } from 'react-native';

export const color = {
  paper: '#FAF8F4',
  white: '#FFFFFF',
  ink: '#1C232B',
  muted: '#5D646B',
  rule: '#E5E0D8',
  navy: '#1F3A52',
  brass: '#A67C37',
  goldText: '#805C22',
  sage: '#33604D',
  paleSage: '#E6F1E9',
  amber: '#805517',
  paleAmber: '#FBF0DD',
  brick: '#934236',
  paleBrick: '#FAEBE7',
  navyTint: '#EAF0F4',
  outer: '#EDEAE4',
  outline: '#898884',
};
export const serif = Platform.select({
  web: 'Georgia, "Times New Roman", serif',
  ios: 'Georgia',
  default: 'serif',
});
export const numbers: TextStyle = { fontVariant: ['tabular-nums'] };
export const gutter = 20;
export const ui = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  spread: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  wrap: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  flex: { flex: 1, minWidth: 0 },
  section: { paddingHorizontal: gutter, paddingVertical: 20, backgroundColor: color.white, gap: 14 },
  paper: { paddingHorizontal: gutter, paddingVertical: 20, gap: 14 },
  line: { borderBottomWidth: 1, borderColor: color.rule },
  topLine: { borderTopWidth: 1, borderColor: color.rule },
  title: { fontFamily: serif, fontSize: 39, lineHeight: 48, color: color.ink, letterSpacing: -1.3 },
  heading: { fontFamily: serif, fontSize: 30, lineHeight: 36, color: color.ink, letterSpacing: -0.6 },
  subheading: { fontFamily: serif, fontSize: 23, lineHeight: 29, color: color.ink, letterSpacing: -0.35 },
  eyebrow: {
    fontSize: 11.5,
    letterSpacing: 1.35,
    lineHeight: 16,
    fontWeight: '700',
    color: color.goldText,
    textTransform: 'uppercase',
  },
  label: { fontSize: 15, lineHeight: 21, fontWeight: '600', color: color.ink },
  body: { fontSize: 16, lineHeight: 24, color: color.ink },
  note: { fontSize: 14, lineHeight: 21, color: color.muted, ...numbers },
  small: { fontSize: 13, lineHeight: 18, color: color.muted, ...numbers },
  link: { fontSize: 14, lineHeight: 19, color: color.navy, fontWeight: '600' },
  error: { fontSize: 14, lineHeight: 21, color: color.brick },
});
export const pressedStyle = ({ pressed }: { pressed: boolean }) => ({ opacity: pressed ? 0.6 : 1 });
