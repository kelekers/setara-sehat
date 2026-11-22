import React from 'react';
import { View, Text, ActivityIndicator, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../theme/colors';

export function LoadingView({ message = 'Memuat data...' }) {
  return (
    <View style={styles.centerBox}>
      <ActivityIndicator size="large" color={COLORS.primary} />
      <Text style={styles.loadingText}>{message}</Text>
    </View>
  );
}

export function ErrorView({ message = 'Terjadi kesalahan saat memuat data.', onRetry }) {
  return (
    <View style={styles.centerBox}>
      <View style={[styles.iconCircle, { backgroundColor: COLORS.dangerBg }]}>
        <Ionicons name="cloud-offline-outline" size={32} color={COLORS.danger} />
      </View>
      <Text style={styles.stateTitle}>Gagal Memuat Data</Text>
      <Text style={styles.stateDesc}>{message}</Text>
      {onRetry ? (
        <TouchableOpacity style={styles.retryBtn} onPress={onRetry} activeOpacity={0.85}>
          <Ionicons name="refresh" size={18} color={COLORS.onPrimary} />
          <Text style={styles.retryBtnText}>Coba Lagi</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function EmptyView({
  icon = 'document-text-outline',
  title = 'Belum Ada Data',
  description = 'Data yang Anda cari belum tersedia saat ini.',
  actionLabel,
  onAction,
}) {
  return (
    <View style={styles.centerBox}>
      <View style={[styles.iconCircle, { backgroundColor: COLORS.primaryContainer }]}>
        <Ionicons name={icon} size={32} color={COLORS.primary} />
      </View>
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateDesc}>{description}</Text>
      {actionLabel && onAction ? (
        <TouchableOpacity style={styles.retryBtn} onPress={onAction} activeOpacity={0.85}>
          <Text style={styles.retryBtnText}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function StatusBadge({ label, variant = 'info' }) {
  const palette = {
    success: { bg: COLORS.successBg, fg: COLORS.success },
    warning: { bg: COLORS.warningBg, fg: COLORS.warning },
    danger: { bg: COLORS.dangerBg, fg: COLORS.danger },
    info: { bg: COLORS.infoBg, fg: COLORS.info },
  }[variant] || { bg: COLORS.infoBg, fg: COLORS.info };

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <View style={[styles.badgeDot, { backgroundColor: palette.fg }]} />
      <Text style={[styles.badgeText, { color: palette.fg }]}>{label}</Text>
    </View>
  );
}

export function getRiskBadgeVariant(riskLevel = '') {
  const s = riskLevel.toLowerCase();
  if (s.includes('optimal')) return 'success';
  if (s.includes('perhatian')) return 'warning';
  if (s.includes('tinggi')) return 'danger';
  return 'info';
}

export function getReadinessBadgeVariant(readinessStatus = '') {
  const s = readinessStatus.toLowerCase();
  if (s.includes('siap')) return 'success';
  if (s.includes('terbatas') || s.includes('antre')) return 'warning';
  if (s.includes('tutup') || s.includes('penuh')) return 'danger';
  return 'info';
}

export function PartnerNoticeBanner({ isFallback, message }) {
  if (!message) return null;
  return (
    <View
      style={[
        styles.banner,
        { backgroundColor: isFallback ? COLORS.warningBg : COLORS.infoBg },
      ]}
    >
      <Ionicons
        name={isFallback ? 'information-circle-outline' : 'checkmark-circle-outline'}
        size={16}
        color={isFallback ? COLORS.warning : COLORS.info}
      />
      <Text
        style={[
          styles.bannerText,
          { color: isFallback ? COLORS.warning : COLORS.info },
        ]}
      >
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  loadingText: {
    marginTop: SPACING.md,
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  stateTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 6,
    textAlign: 'center',
  },
  stateDesc: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: SPACING.md,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: RADIUS.full,
  },
  retryBtnText: {
    color: COLORS.onPrimary,
    fontWeight: '600',
    fontSize: 14,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    gap: 6,
  },
  badgeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    marginTop: 8,
  },
  bannerText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
  },
});
