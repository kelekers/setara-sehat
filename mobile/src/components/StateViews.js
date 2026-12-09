import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Action, Icon } from './Controls';
import { COLORS, pillShadow, ui } from '../theme/colors';

export function LoadingView({ message = 'Memuat data…' }) {
  return (
    <View style={styles.center}>
      <View style={styles.spinnerWrap}>
        <ActivityIndicator color={COLORS.primary} />
      </View>
      <Text accessibilityLiveRegion="polite" style={ui.meta}>
        {message}
      </Text>
    </View>
  );
}

export function EmptyView({
  icon = 'file-tray-outline',
  title,
  description,
  actionLabel,
  onAction,
}) {
  return (
    <View style={styles.centerCard}>
      <View style={styles.emptyIcon}>
        <Icon name={icon} size={26} color={COLORS.primary} />
      </View>
      <Text style={[ui.heading, styles.centerText]}>{title}</Text>
      <Text style={[ui.body, styles.centerText]}>{description}</Text>
      {onAction && (
        <View style={styles.actionWrap}>
          <Action secondary label={actionLabel} onPress={onAction} />
        </View>
      )}
    </View>
  );
}

export function ErrorView({ message, onRetry }) {
  return (
    <EmptyView
      icon="cloud-offline-outline"
      title="Data belum termuat"
      description={message}
      actionLabel="Coba lagi"
      onAction={onRetry}
    />
  );
}

export function StatusBadge({ label }) {
  if (!label) return null;
  const normalized = label.toLowerCase();
  let color = COLORS.textSecondary;
  let backgroundColor = COLORS.soft;
  let borderColor = COLORS.border;
  let iconName = 'information-circle-outline';

  if (/optimal|siap|aman|kondusif|rendah|belum ada laporan/.test(normalized)) {
    color = COLORS.success;
    backgroundColor = COLORS.successBg;
    borderColor = COLORS.successBorder;
    iconName = 'checkmark-circle-outline';
  } else if (/terbatas|antre|perhatian|waspada|sedang|terdegradasi/.test(normalized)) {
    color = COLORS.warning;
    backgroundColor = COLORS.warningBg;
    borderColor = COLORS.warningBorder;
    iconName = 'alert-circle-outline';
  } else if (/tutup|penuh|tinggi|hindari|buruk|bahaya/.test(normalized)) {
    color = COLORS.danger;
    backgroundColor = COLORS.dangerBg;
    borderColor = COLORS.dangerBorder;
    iconName = 'warning-outline';
  }

  return (
    <View style={[styles.status, { backgroundColor, borderColor }]}>
      <Icon name={iconName} size={15} color={color} />
      <Text style={[styles.statusText, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flexGrow: 1,
    gap: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 16,
  },
  spinnerWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...pillShadow,
  },
  centerCard: {
    ...ui.card,
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 22,
    marginVertical: 8,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.orchidSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: { textAlign: 'center' },
  actionWrap: { marginTop: 6, alignSelf: 'stretch' },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    flexShrink: 1,
  },
  statusText: {
    fontSize: 12.5,
    lineHeight: 17,
    fontWeight: '600',
    flexShrink: 1,
  },
});
