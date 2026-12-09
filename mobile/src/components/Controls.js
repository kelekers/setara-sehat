import React, { useState } from 'react';
import {
  ActivityIndicator,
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
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { COLORS, ui } from '../theme/colors';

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

export function Brand() {
  return (
    <View style={ui.row}>
      <View style={styles.mark}>
        <Icon name="medkit" color={COLORS.onPrimary} size={21} />
      </View>
      <Text style={styles.wordmark}>SetaraSehat</Text>
    </View>
  );
}

export function Screen({ children, top = false, bottom = true, refreshControl, scrollRef }) {
  return (
    <SafeAreaView
      style={ui.page}
      edges={['left', 'right', ...(top ? ['top'] : []), ...(bottom ? ['bottom'] : [])]}
    >
      <KeyboardAvoidingView
        style={ui.page}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={ui.content}
          keyboardShouldPersistTaps="handled"
          refreshControl={refreshControl}
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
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
        <Icon name={icon} color={secondary ? COLORS.primary : COLORS.onPrimary} />
      ) : null}
      <Text style={[styles.actionText, secondary && ui.accent]}>{label}</Text>
    </Pressable>
  );
}

export function Notice({ children, error = false }) {
  if (!children) return null;
  return (
    <Text accessibilityLiveRegion="polite" style={[ui.body, error && styles.error]}>
      {children}
    </Text>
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
            <Icon name={visible ? 'eye-off-outline' : 'eye-outline'} />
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
          horizontal && styles.filterChoice,
          selected && styles.selected,
          pressed && styles.dim,
        ]}
      >
        <Text style={[ui.meta, selected && ui.accent]}>{title}</Text>
      </Pressable>
    );
  });
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label}>
      {horizontal && fontScale < 1.3 ? (
        <ScrollView
          horizontal
          keyboardShouldPersistTaps="handled"
          showsHorizontalScrollIndicator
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
      <Icon name="search-outline" color={COLORS.textMuted} />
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
          <Icon name="close-outline" />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  mark: {
    width: 34,
    height: 34,
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: {
    color: COLORS.primary,
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: -0.4,
    flexShrink: 1,
  },
  action: {
    minHeight: 50,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
  },
  secondary: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.controlBorder,
  },
  actionText: {
    fontWeight: '700',
    color: COLORS.onPrimary,
    fontSize: 16,
    textAlign: 'center',
    flexShrink: 1,
  },
  dim: { opacity: 0.74 },
  field: { gap: 6 },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderColor: COLORS.controlBorder,
    borderWidth: 1,
    borderRadius: 10,
  },
  focused: { borderColor: COLORS.primary, outlineColor: COLORS.primary, outlineWidth: 1 },
  invalid: { borderColor: COLORS.danger },
  input: {
    minHeight: 50,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flex: 1,
    minWidth: 0,
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  multiline: { minHeight: 78, textAlignVertical: 'top' },
  error: { color: COLORS.danger, fontSize: 14, lineHeight: 20 },
  iconButton: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  choice: {
    minHeight: 48,
    paddingHorizontal: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  filterChoice: { minWidth: 48, paddingHorizontal: 7 },
  selected: {
    backgroundColor: COLORS.tint,
    borderBottomColor: COLORS.primary,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  choices: { flexDirection: 'row', gap: 4 },
  wrap: { flexWrap: 'wrap' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 12,
    borderWidth: 1,
    borderColor: COLORS.controlBorder,
    backgroundColor: COLORS.surface,
    borderRadius: 10,
  },
});
