import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { cardShadow, COLORS, pillShadow, TAB_BAR_CLEARANCE, ui } from '../theme/colors';
import { getInitials } from '../utils/format';

const AURA_BG = require('../../assets/images/pastel-aura.png');

export function PastelBackdrop() {
  const { width, height } = useWindowDimensions();
  return (
    <View
      pointerEvents="none"
      collapsable={false}
      style={[styles.auraBackdrop, { width, height }]}
    >
      <Image
        source={AURA_BG}
        resizeMode="cover"
        accessible={false}
        style={{ width, height }}
      />
    </View>
  );
}

export function Icon({ name, size = 20, color = COLORS.primary }) {
  return (
    <Ionicons
      name={name}
      size={size}
      color={color}
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}

export function Brand({ subtitle = '' }) {
  return (
    <View style={ui.row}>
      <View style={styles.mark}>
        <Icon name="medkit" color={COLORS.onPrimary} size={19} />
      </View>
      <View style={ui.grow}>
        <Text style={styles.wordmark}>SetaraSehat</Text>
        {Boolean(subtitle) && <Text style={styles.brandSub}>{subtitle}</Text>}
      </View>
    </View>
  );
}

export function AvatarBadge({ name, size = 46 }) {
  return (
    <View
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2 },
      ]}
      accessible={false}
    >
      <Text style={[styles.avatarText, { fontSize: Math.round(size * 0.35) }]}>
        {getInitials(name)}
      </Text>
    </View>
  );
}

export function SectionHeader({ title, actionLabel, onAction }) {
  return (
    <View style={ui.rowBetween}>
      <Text accessibilityRole="header" style={[ui.heading, ui.grow]}>
        {title}
      </Text>
      {Boolean(actionLabel && onAction) && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          style={({ pressed }) => [styles.sectionPill, pressed && styles.dim]}
        >
          <Text style={styles.sectionPillText}>{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

// Signature pastel pill button with circular orchid play/arrow badge from the reference UI
export function PastelCardButton({ label, onPress, icon = 'play', accessibilityLabel }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      onPress={onPress}
      style={({ pressed }) => [styles.pastelCta, pressed && styles.dim]}
    >
      <View style={styles.pastelCtaCircle}>
        <Icon name={icon} size={13} color={COLORS.onPrimary} />
      </View>
      <Text numberOfLines={1} style={styles.pastelCtaText}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Screen({
  children,
  top = false,
  bottom = true,
  tabbed = false,
  refreshControl,
  scrollRef,
}) {
  const insets = useSafeAreaInsets();
  const insetPadding = {
    paddingTop: (top ? insets.top : 0) + 14,
    paddingBottom: tabbed
      ? TAB_BAR_CLEARANCE + insets.bottom
      : (bottom ? insets.bottom : 0) + 32,
    paddingLeft: insets.left + 20,
    paddingRight: insets.right + 20,
  };

  const content = (
    <ScrollView
      ref={scrollRef}
      style={styles.scroll}
      contentContainerStyle={[ui.content, insetPadding]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  );

  return (
    <View style={ui.page}>
      <PastelBackdrop />
      <View collapsable={false} style={styles.foreground}>
        {Platform.OS === 'ios' ? (
          <KeyboardAvoidingView style={styles.scroll} behavior="padding">
            {content}
          </KeyboardAvoidingView>
        ) : (
          content
        )}
      </View>
    </View>
  );
}

export function Action({
  label,
  icon,
  onPress,
  secondary = false,
  busy = false,
  disabled = false,
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: busy || disabled, busy }}
      disabled={busy || disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        secondary && styles.secondary,
        (pressed || disabled || busy) && styles.dim,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={secondary ? COLORS.primary : COLORS.onPrimary} />
      ) : icon ? (
        <Icon name={icon} size={18} color={secondary ? COLORS.textPrimary : COLORS.onPrimary} />
      ) : null}
      <Text style={[styles.actionText, secondary && styles.secondaryText]}>{label}</Text>
    </Pressable>
  );
}

export function Notice({ children, error = false }) {
  if (!children) return null;
  return (
    <View style={[styles.noticeBox, error ? styles.noticeError : styles.noticeSuccess]}>
      <Icon
        name={error ? 'alert-circle-outline' : 'checkmark-circle-outline'}
        size={18}
        color={error ? COLORS.danger : COLORS.success}
      />
      <Text
        accessibilityLiveRegion="polite"
        style={[styles.noticeText, ui.grow, error ? styles.error : styles.successText]}
      >
        {children}
      </Text>
    </View>
  );
}

export function Field({ label, unit, error, secret = false, ...input }) {
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const fullLabel = unit ? label + ' (' + unit + ')' : label;
  return (
    <View style={styles.field}>
      <Text style={ui.label}>{fullLabel}</Text>
      <View style={[styles.inputBox, focused && styles.focused, error && styles.invalid]}>
        <TextInput
          {...input}
          accessibilityLabel={fullLabel}
          accessibilityHint={error || undefined}
          secureTextEntry={secret && !visible}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholderTextColor={COLORS.textMuted}
          style={[styles.input, input.multiline && styles.multiline]}
        />
        {secret && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
            style={styles.iconButton}
            onPress={() => setVisible(!visible)}
          >
            <Icon name={visible ? 'eye-off-outline' : 'eye-outline'} color={COLORS.textMuted} />
          </Pressable>
        )}
      </View>
      {error ? (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export function Choices({ options, value, onChange, horizontal = false, label }) {
  const { fontScale } = useWindowDimensions();
  const items = options.map(([key, title]) => {
    const selected = key === value;
    return (
      <Pressable
        key={String(key)}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        onPress={() => onChange(key)}
        style={({ pressed }) => [
          styles.choice,
          selected && styles.selected,
          pressed && styles.dim,
        ]}
      >
        <Text style={[styles.choiceText, selected && styles.selectedText]}>{title}</Text>
      </Pressable>
    );
  });
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label}>
      {horizontal && fontScale < 1.3 ? (
        <ScrollView
          horizontal
          keyboardShouldPersistTaps="handled"
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.choices}
        >
          {items}
        </ScrollView>
      ) : (
        <View style={[styles.choices, styles.wrap]}>{items}</View>
      )}
    </View>
  );
}

export function SearchField({ label, value, onChange, onSubmit, maxLength }) {
  return (
    <View style={styles.search}>
      <Icon name="search-outline" size={19} color={COLORS.textMuted} />
      <TextInput
        style={styles.input}
        accessibilityLabel={label}
        placeholder={label}
        placeholderTextColor={COLORS.textMuted}
        value={value}
        onChangeText={onChange}
        maxLength={maxLength}
        returnKeyType="search"
        onSubmitEditing={onSubmit}
        autoCorrect={false}
      />
      {value.length > 0 && (
        <Pressable
          accessibilityLabel="Hapus pencarian"
          accessibilityRole="button"
          onPress={() => onChange('')}
          style={styles.iconButton}
        >
          <Icon name="close-circle-outline" size={20} color={COLORS.textMuted} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  auraBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 0,
  },
  foreground: {
    flex: 1,
    zIndex: 1,
    backgroundColor: 'transparent',
  },
  scroll: {
    flex: 1,
    width: '100%',
    backgroundColor: 'transparent',
  },
  mark: {
    width: 40,
    height: 40,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    ...pillShadow,
  },
  wordmark: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
    flexShrink: 1,
  },
  brandSub: {
    color: COLORS.textMuted,
    fontSize: 12.5,
    lineHeight: 16,
  },
  avatar: {
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.tintBorder,
    alignItems: 'center',
    justifyContent: 'center',
    ...pillShadow,
  },
  avatarText: {
    color: COLORS.primary,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  sectionPill: {
    minHeight: 34,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
    ...pillShadow,
  },
  sectionPillText: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    fontWeight: '600',
  },
  pastelCta: {
    minHeight: 42,
    width: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.orchidSoft,
    paddingLeft: 5,
    paddingRight: 14,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pastelCtaCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.orchidBadge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pastelCtaText: {
    flex: 1,
    textAlign: 'center',
    marginRight: 14,
    color: COLORS.textPrimary,
    fontSize: 13.5,
    fontWeight: '600',
  },
  action: {
    minHeight: 52,
    borderRadius: 999,
    paddingHorizontal: 22,
    paddingVertical: 13,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    ...cardShadow,
  },
  secondary: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.95)',
  },
  actionText: {
    fontWeight: '600',
    color: COLORS.onPrimary,
    fontSize: 15,
    textAlign: 'center',
    flexShrink: 1,
  },
  secondaryText: {
    color: COLORS.textPrimary,
  },
  dim: { opacity: 0.72 },
  field: { gap: 6 },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.soft,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: 18,
  },
  focused: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.primary,
    borderWidth: 1.5,
  },
  invalid: { borderColor: COLORS.danger, borderWidth: 1.5 },
  input: {
    minHeight: 50,
    paddingHorizontal: 15,
    paddingVertical: 10,
    flex: 1,
    minWidth: 0,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  multiline: { minHeight: 86, textAlignVertical: 'top' },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderRadius: 18,
    borderWidth: 1,
    padding: 13,
  },
  noticeError: {
    backgroundColor: COLORS.dangerBg,
    borderColor: COLORS.dangerBorder,
  },
  noticeSuccess: {
    backgroundColor: COLORS.successBg,
    borderColor: COLORS.successBorder,
  },
  noticeText: { fontSize: 13.5, lineHeight: 20, fontWeight: '500' },
  error: { color: COLORS.danger, fontSize: 13, lineHeight: 19 },
  successText: { color: COLORS.success },
  iconButton: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  choice: {
    minHeight: 42,
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...pillShadow,
  },
  choiceText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  selected: {
    backgroundColor: COLORS.orchidSoft,
    borderColor: COLORS.orchidBadge,
  },
  selectedText: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  choices: { flexDirection: 'row', gap: 8, paddingVertical: 4 },
  wrap: { flexWrap: 'wrap' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.95)',
    backgroundColor: COLORS.surface,
    borderRadius: 999,
    ...pillShadow,
  },
});
