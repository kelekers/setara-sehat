import { Platform, StyleSheet } from 'react-native';

export const COLORS = {
  // Luminous pearl-pastel canvas & surfaces matching the soft health reference
  background: '#FAF7FD',
  surface: '#FFFFFF',
  surfaceFrosted: 'rgba(255, 255, 255, 0.92)',
  soft: '#F5EFFB',
  primary: '#6E46A6',
  primaryDark: '#523082',
  orchidBadge: '#D795EE',
  orchidSoft: '#F6E8FD',
  tint: '#F3E7FC',
  tintBorder: '#E7D4F7',
  onPrimary: '#FFFFFF',
  textPrimary: '#1F1B2C',
  textSecondary: '#5A536C',
  textMuted: '#7F7891',
  border: '#EFE8F7',
  controlBorder: '#D9CBEB',
  // Calm pastel semantic badges (always paired with icon + readable text)
  success: '#1D7452',
  successBg: '#EAF7F1',
  successBorder: '#CBEBD9',
  warning: '#9A5B13',
  warningBg: '#FFF4E6',
  warningBorder: '#F3D8B0',
  danger: '#B3354C',
  dangerBg: '#FDECEF',
  dangerBorder: '#F5C6CF',
};

export const TAB_BAR_CLEARANCE = 112;

export const cardShadow = Platform.select({
  ios: {
    shadowColor: '#8B6BA8',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
  },
  android: {
    elevation: 3,
  },
  default: {},
});

export const pillShadow = Platform.select({
  ios: {
    shadowColor: '#8B6BA8',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
  },
  android: {
    elevation: 2,
  },
  default: {},
});

export const ui = StyleSheet.create({
  page: { flex: 1, backgroundColor: COLORS.background },
  content: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 36,
    gap: 18,
  },
  tabContent: {
    paddingBottom: TAB_BAR_CLEARANCE,
  },
  group: { gap: 12 },
  tight: { gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  grow: { flex: 1, minWidth: 0 },
  title: {
    color: COLORS.textPrimary,
    fontSize: 30,
    lineHeight: 37,
    fontWeight: '600',
    letterSpacing: -0.7,
  },
  heading: {
    color: COLORS.textPrimary,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  subheading: {
    color: COLORS.textPrimary,
    fontSize: 15.5,
    lineHeight: 22,
    fontWeight: '600',
  },
  label: { color: COLORS.textPrimary, fontSize: 14.5, lineHeight: 20, fontWeight: '600' },
  body: { color: COLORS.textSecondary, fontSize: 14.5, lineHeight: 22 },
  meta: { color: COLORS.textMuted, fontSize: 13, lineHeight: 19 },
  accent: { color: COLORS.primary, fontWeight: '600' },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    padding: 18,
    gap: 12,
    ...cardShadow,
  },
  listCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    padding: 18,
    gap: 8,
    marginBottom: 14,
    ...cardShadow,
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    padding: 20,
    gap: 14,
    ...cardShadow,
  },
  rule: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: COLORS.border },
  listRow: {
    paddingVertical: 14,
    gap: 5,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
});
