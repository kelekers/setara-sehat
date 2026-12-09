import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Action, Icon } from './Controls';
import { COLORS, ui } from '../theme/colors';

export function LoadingView({ message = 'Memuat data…' }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={COLORS.primary} />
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
    <View style={styles.center}>
      <Icon name={icon} size={28} />
      <Text style={ui.heading}>{title}</Text>
      <Text style={[ui.body, styles.centerText]}>{description}</Text>
      {onAction && <Action secondary label={actionLabel} onPress={onAction} />}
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
  if (/optimal|siap|aman|kondusif/.test(normalized)) color = COLORS.success;
  else if (/terbatas|antre|perhatian|waspada/.test(normalized)) color = COLORS.warning;
  else if (/tutup|penuh|tinggi|hindari/.test(normalized)) color = COLORS.danger;
  return (
    <View style={styles.status}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[ui.meta, styles.statusText, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flexGrow: 1,
    gap: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 28,
    paddingHorizontal: 12,
  },
  centerText: { textAlign: 'center' },
  status: { flexDirection: 'row', alignItems: 'center', gap: 7, flexShrink: 1 },
  statusText: { fontWeight: '600', flexShrink: 1 },
  dot: { width: 7, height: 7, borderRadius: 4 },
});
