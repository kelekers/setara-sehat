import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ApiService from '../../services/ApiService';
import PartnerApiService from '../../services/PartnerApiService';
import { validateFacilityConfirmation } from '../../utils/validation';
import {
  StatusBadge,
  getReadinessBadgeVariant,
  PartnerNoticeBanner,
} from '../../components/StateViews';
import { COLORS, RADIUS, SHADOW, SPACING } from '../../theme/colors';

const QUEUE_LEVELS = [
  { key: 'sepi', label: 'Sepi' },
  { key: 'sedang', label: 'Sedang' },
  { key: 'penuh', label: 'Penuh' },
];

export default function FacilityDetailScreen({ route }) {
  const initialFacility = route.params.facility;
  const [readinessScore, setReadinessScore] = useState(initialFacility.readiness_score);
  const [readinessStatus, setReadinessStatus] = useState(initialFacility.readiness_status);
  const [confirmationCount, setConfirmationCount] = useState(null);

  // Mitra 1: Smart Mobility route status
  const [mobilityInfo, setMobilityInfo] = useState(null);
  const [loadingMobility, setLoadingMobility] = useState(true);

  // Form Konfirmasi Faskes
  const [isOpen, setIsOpen] = useState(true);
  const [queueLevel, setQueueLevel] = useState('sepi');
  const [note, setNote] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState('');
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    let mounted = true;
    async function loadMobility() {
      setLoadingMobility(true);
      const res = await PartnerApiService.getRouteSafetyStatus(initialFacility.district);
      if (mounted) {
        setMobilityInfo(res);
        setLoadingMobility(false);
      }
    }
    loadMobility();
    return () => {
      mounted = false;
    };
  }, [initialFacility.district]);

  const handleConfirm = async () => {
    setSubmitSuccess('');
    setSubmitError('');

    const { isValid, errors } = validateFacilityConfirmation({
      is_open: isOpen,
      queue_level: queueLevel,
      note,
    });
    setFieldErrors(errors);
    if (!isValid) return;

    setSubmitting(true);
    try {
      const updated = await ApiService.submitFacilityConfirmation(initialFacility.id, {
        is_open: isOpen,
        queue_level: queueLevel,
        note: note.trim() ? note.trim() : null,
      });
      setReadinessScore(updated.readiness_score);
      setReadinessStatus(updated.readiness_status);
      setConfirmationCount(updated.confirmation_count_24h);
      setNote('');
      setSubmitSuccess(
        `Terima kasih! Skor kesiapan diperbarui menjadi ${updated.readiness_score} (${updated.readiness_status}).`
      );
    } catch (err) {
      setSubmitError(err?.message || 'Gagal mengirim konfirmasi faskes.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Ringkasan Faskes */}
      <View style={styles.card}>
        <Text style={styles.facilityName}>{initialFacility.name}</Text>
        <Text style={styles.facilityMeta}>
          {initialFacility.facility_type.toUpperCase()} • Kecamatan {initialFacility.district} (
          {initialFacility.area_category})
        </Text>

        <View style={styles.readinessBox}>
          <View>
            <Text style={styles.readinessLabel}>Skor Kesiapan (ReadinessScore)</Text>
            <Text style={styles.readinessNumber}>{readinessScore} / 100</Text>
            {confirmationCount !== null ? (
              <Text style={styles.confirmMeta}>{confirmationCount} konfirmasi warga (24 jam)</Text>
            ) : null}
          </View>
          <StatusBadge
            label={readinessStatus}
            variant={getReadinessBadgeVariant(readinessStatus)}
          />
        </View>

        <View style={styles.infoRow}>
          <Ionicons name="time-outline" size={16} color={COLORS.primary} />
          <Text style={styles.infoText}>Jam Operasional: {initialFacility.operating_hours}</Text>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="navigate-outline" size={16} color={COLORS.primary} />
          <Text style={styles.infoText}>
            Koordinat: {initialFacility.latitude.toFixed(4)}, {initialFacility.longitude.toFixed(4)}
          </Text>
        </View>

        <Text style={styles.subTitle}>Layanan Tersedia</Text>
        <View style={styles.servicesRow}>
          {(initialFacility.services || []).map((srv, idx) => (
            <View key={idx} style={styles.serviceTag}>
              <Text style={styles.serviceTagText}>{srv}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Integrasi Mitra 1: Smart Mobility (Status Banjir / Macet) */}
      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <Ionicons name="car-outline" size={20} color={COLORS.secondary} />
          <Text style={styles.sectionTitle}>Kondisi Akses Jalan (Smart Mobility)</Text>
        </View>

        {loadingMobility ? (
          <View style={styles.inlineLoading}>
            <ActivityIndicator size="small" color={COLORS.secondary} />
            <Text style={styles.inlineLoadingText}>Memeriksa rute banjir & kemacetan...</Text>
          </View>
        ) : mobilityInfo ? (
          <>
            <View style={styles.mobilityRow}>
              <StatusBadge
                label={`Rute ${mobilityInfo.data.status}`}
                variant={mobilityInfo.data.status === 'Aman' ? 'success' : 'warning'}
              />
              <Text style={styles.mobilityMeta}>
                Risiko Banjir: {mobilityInfo.data.floodRisk} • Lalu Lintas:{' '}
                {mobilityInfo.data.trafficLevel}
              </Text>
            </View>
            <Text style={styles.advisoryText}>{mobilityInfo.data.advisory}</Text>
            <PartnerNoticeBanner
              isFallback={mobilityInfo.isFallback}
              message={`${mobilityInfo.source}: ${mobilityInfo.statusMessage}`}
            />
          </>
        ) : null}
      </View>

      {/* Form Konfirmasi Warga */}
      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <Ionicons name="megaphone-outline" size={20} color={COLORS.primary} />
          <Text style={styles.sectionTitle}>Konfirmasi Kesiapan Faskes</Text>
        </View>
        <Text style={styles.formDesc}>
          Bantu warga sekitar dengan melaporkan status buka/tutup dan kondisi antrean saat ini.
        </Text>

        {submitSuccess ? (
          <View style={styles.successAlert}>
            <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
            <Text style={styles.successAlertText}>{submitSuccess}</Text>
          </View>
        ) : null}

        {submitError ? (
          <View style={styles.errorAlert}>
            <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
            <Text style={styles.errorAlertText}>{submitError}</Text>
          </View>
        ) : null}

        <View style={styles.switchRow}>
          <Text style={styles.labelInline}>Status Faskes Saat Ini: {isOpen ? 'Buka' : 'Tutup'}</Text>
          <Switch
            value={isOpen}
            onValueChange={setIsOpen}
            trackColor={{ false: COLORS.dangerBg, true: COLORS.primaryContainer }}
            thumbColor={isOpen ? COLORS.primary : COLORS.danger}
          />
        </View>

        <Text style={styles.label}>Tingkat Antrean</Text>
        <View style={styles.chipRow}>
          {QUEUE_LEVELS.map((q) => (
            <TouchableOpacity
              key={q.key}
              style={[styles.chip, queueLevel === q.key && styles.chipActive]}
              onPress={() => setQueueLevel(q.key)}
            >
              <Text style={[styles.chipText, queueLevel === q.key && styles.chipTextActive]}>
                {q.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Catatan Tambahan (opsional)</Text>
        <TextInput
          style={[styles.input, fieldErrors.note && styles.inputError]}
          placeholder="Contoh: Poli umum buka, dokter jaga tersedia"
          placeholderTextColor={COLORS.textMuted}
          value={note}
          onChangeText={(t) => {
            setNote(t);
            if (fieldErrors.note) setFieldErrors((p) => ({ ...p, note: undefined }));
          }}
          multiline
        />
        {fieldErrors.note ? <Text style={styles.fieldError}>{fieldErrors.note}</Text> : null}

        <TouchableOpacity
          style={[styles.primaryBtn, submitting && styles.btnDisabled]}
          onPress={handleConfirm}
          disabled={submitting}
          activeOpacity={0.85}
        >
          {submitting ? (
            <ActivityIndicator color={COLORS.onPrimary} />
          ) : (
            <Text style={styles.primaryBtnText}>Kirim Konfirmasi Lapangan</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: SPACING.md,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    ...SHADOW.card,
  },
  facilityName: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  facilityMeta: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  readinessBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: 14,
    marginVertical: 14,
  },
  readinessLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  readinessNumber: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 2,
  },
  confirmMeta: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  infoText: {
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  subTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 10,
    marginBottom: 8,
  },
  servicesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  serviceTag: {
    backgroundColor: COLORS.primaryContainer,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.sm,
  },
  serviceTagText: {
    fontSize: 12,
    color: COLORS.onPrimaryContainer,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  inlineLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  inlineLoadingText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  mobilityRow: {
    gap: 8,
    marginBottom: 8,
  },
  mobilityMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  advisoryText: {
    fontSize: 13,
    color: COLORS.textPrimary,
    lineHeight: 19,
  },
  formDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 12,
    lineHeight: 18,
  },
  successAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.successBg,
    padding: 12,
    borderRadius: RADIUS.sm,
    marginBottom: 12,
  },
  successAlertText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.success,
    fontWeight: '600',
  },
  errorAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerBg,
    padding: 12,
    borderRadius: RADIUS.sm,
    marginBottom: 12,
  },
  errorAlertText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.danger,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  labelInline: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginTop: 12,
    marginBottom: 6,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: COLORS.onPrimary,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.textPrimary,
    minHeight: 68,
    textAlignVertical: 'top',
  },
  inputError: {
    borderColor: COLORS.danger,
  },
  fieldError: {
    fontSize: 12,
    color: COLORS.danger,
    marginTop: 4,
  },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  btnDisabled: {
    opacity: 0.7,
  },
  primaryBtnText: {
    color: COLORS.onPrimary,
    fontWeight: '700',
    fontSize: 15,
  },
});
