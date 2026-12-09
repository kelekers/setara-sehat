import { StyleSheet } from 'react-native';

export const COLORS = {
  background: '#FCFBF7',
  surface: '#FFFFFF',
  soft: '#F2F3EB',
  primary: '#106457',
  tint: '#E5F0E9',
  onPrimary: '#FFFFFF',
  textPrimary: '#192E28',
  textSecondary: '#455B52',
  textMuted: '#566A60',
  border: '#D6DFD5',
  controlBorder: '#84948B',
  success: '#266746',
  warning: '#855416',
  danger: '#9F3938',
};

export const ui = StyleSheet.create({
  page: { flex: 1, backgroundColor: COLORS.background },
  content: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 28,
    gap: 24,
  },
  group: { gap: 12 },
  tight: { gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  grow: { flex: 1, minWidth: 0 },
  title: { color: COLORS.textPrimary, fontSize: 32, fontWeight: '700', letterSpacing: -0.8 },
  heading: { color: COLORS.textPrimary, fontSize: 21, fontWeight: '700', letterSpacing: -0.35 },
  label: { color: COLORS.textPrimary, fontSize: 16, fontWeight: '600' },
  body: { color: COLORS.textSecondary, fontSize: 16, lineHeight: 24 },
  meta: { color: COLORS.textMuted, fontSize: 14, lineHeight: 20 },
  accent: { color: COLORS.primary, fontWeight: '700' },
  rule: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: COLORS.border },
  listRow: {
    paddingVertical: 16,
    gap: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
});
