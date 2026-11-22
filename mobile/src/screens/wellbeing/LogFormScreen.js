import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ApiService from '../../services/ApiService';
import { validateDailyLogForm } from '../../utils/validation';
import { StatusBadge, getRiskBadgeVariant } from '../../components/StateViews';
import { COLORS, RADIUS, SHADOW, SPACING } from '../../theme/colors';

export default function LogFormScreen({ navigation, route }) {
  const defaultTemp = route?.params?.defaultTemp ?? 26;
  const defaultAqi = route?.params?.defaultAqi ?? 50;

  const [activityMin, setActivityMin] = useState('30');
  const [waterLiters, setWaterLiters] = useState('2.2');
  const [sleepHours, setSleepHours] = useState('7.5');
  const [symptom, setSymptom] = useState('');
  const [localTempC, setLocalTempC] = useState(String(defaultTemp));
  const [localAqi, setLocalAqi] = useState(String(defaultAqi));

  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [evaluationResult, setEvaluationResult] = useState(null);

  const handleSubmit = async () => {
    setServerError('');
    const { isValid, errors } = validateDailyLogForm({
      activity_min: activityMin,
      water_liters: waterLiters,
      sleep_hours: sleepHours,
      symptom,
      local_temp_c: localTempC,
      local_aqi: localAqi,
    });
    setFieldErrors(errors);
    if (!isValid) return;

    setSubmitting(true);
    try {
      const payload = {
        activity_min: Number(activityMin),
        water_liters: Number(waterLiters),
        sleep_hours: Number(sleepHours),
        symptom: symptom.trim() ? symptom.trim() : null,
        local_temp_c: Number(localTempC || 26),
        local_aqi: Number(localAqi || 50),
      };
      const result = await ApiService.createDailyLog(payload);
      setEvaluationResult(result);
    } catch (err) {
      setServerError(err?.message || 'Gagal menyimpan log harian.');
    } finally {
      setSubmitting(false);
    }
  };

  if (evaluationResult) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.resultCard}>
          <Ionicons name="checkmark-circle" size={44} color={COLORS.success} style={{ alignSelf: 'center' }} />
          <Text style={styles.resultTitle}>Evaluasi Kesejahteraan Harian</Text>

          <View style={styles.resultScoreBox}>
            <Text style={styles.resultScore}>{evaluationResult.wellbeing_index}</Text>
            <StatusBadge
              label={evaluationResult.health_risk_level}
              variant={getRiskBadgeVariant(evaluationResult.health_risk_level)}
            />
          </View>

          <Text style={styles.metaLine}>
            Target hidrasi terkalibrasi cuaca: {evaluationResult.calibrated_water_target} L
          </Text>
          {evaluationResult.declining_3_day_trend ? (
            <Text style={styles.warningLine}>
              ⚠️ Terdeteksi tren penurunan kesejahteraan selama 3 hari berturut-turut.
            </Text>
          ) : null}

          <Text style={styles.subHeading}>Rekomendasi Preventif:</Text>
          {(evaluationResult.recommendations || []).map((rec, idx) => (
            <View key={idx} style={styles.recRow}>
              <Text style={styles.recBullet}>•</Text>
              <Text style={styles.recText}>{rec}</Text>
            </View>
          ))}

          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() =>
              navigation.navigate('MainTabs', {
                screen: 'Beranda',
                params: { latestEvaluation: evaluationResult },
              })
            }
          >
            <Text style={styles.primaryBtnText}>Kembali ke Beranda</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.card}>
        <Text style={styles.title}>Catat Log Gaya Hidup Harian</Text>
        <Text style={styles.subtitle}>
          Data ini bersifat privat dan digunakan untuk menghitung WellbeingIndex serta rekomendasi preventif Anda.
        </Text>

        {serverError ? (
          <View style={styles.errorAlert}>
            <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
            <Text style={styles.errorAlertText}>{serverError}</Text>
          </View>
        ) : null}

        <Text style={styles.label}>Aktivitas Fisik (menit/hari) *</Text>
        <TextInput
          style={[styles.input, fieldErrors.activity_min && styles.inputError]}
          keyboardType="number-pad"
          placeholder="Contoh: 30"
          value={activityMin}
          onChangeText={(t) => {
            setActivityMin(t);
            if (fieldErrors.activity_min) setFieldErrors((p) => ({ ...p, activity_min: undefined }));
          }}
        />
        {fieldErrors.activity_min ? <Text style={styles.fieldError}>{fieldErrors.activity_min}</Text> : null}

        <Text style={styles.label}>Asupan Air Minum (liter) *</Text>
        <TextInput
          style={[styles.input, fieldErrors.water_liters && styles.inputError]}
          keyboardType="decimal-pad"
          placeholder="Contoh: 2.2"
          value={waterLiters}
          onChangeText={(t) => {
            setWaterLiters(t);
            if (fieldErrors.water_liters) setFieldErrors((p) => ({ ...p, water_liters: undefined }));
          }}
        />
        {fieldErrors.water_liters ? <Text style={styles.fieldError}>{fieldErrors.water_liters}</Text> : null}

        <Text style={styles.label}>Durasi Tidur (jam) *</Text>
        <TextInput
          style={[styles.input, fieldErrors.sleep_hours && styles.inputError]}
          keyboardType="decimal-pad"
          placeholder="Contoh: 7.5"
          value={sleepHours}
          onChangeText={(t) => {
            setSleepHours(t);
            if (fieldErrors.sleep_hours) setFieldErrors((p) => ({ ...p, sleep_hours: undefined }));
          }}
        />
        {fieldErrors.sleep_hours ? <Text style={styles.fieldError}>{fieldErrors.sleep_hours}</Text> : null}

        <Text style={styles.label}>Keluhan Gejala (opsional)</Text>
        <TextInput
          style={[styles.input, fieldErrors.symptom && styles.inputError]}
          placeholder="Contoh: demam ringan, pusing, nyeri otot"
          value={symptom}
          onChangeText={(t) => {
            setSymptom(t);
            if (fieldErrors.symptom) setFieldErrors((p) => ({ ...p, symptom: undefined }));
          }}
        />
        {fieldErrors.symptom ? <Text style={styles.fieldError}>{fieldErrors.symptom}</Text> : null}

        <View style={styles.rowTwo}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Suhu Lokal (°C)</Text>
            <TextInput
              style={[styles.input, fieldErrors.local_temp_c && styles.inputError]}
              keyboardType="decimal-pad"
              value={localTempC}
              onChangeText={(t) => {
                setLocalTempC(t);
                if (fieldErrors.local_temp_c) setFieldErrors((p) => ({ ...p, local_temp_c: undefined }));
              }}
            />
            {fieldErrors.local_temp_c ? <Text style={styles.fieldError}>{fieldErrors.local_temp_c}</Text> : null}
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Kualitas Udara (AQI)</Text>
            <TextInput
              style={[styles.input, fieldErrors.local_aqi && styles.inputError]}
              keyboardType="number-pad"
              value={localAqi}
              onChangeText={(t) => {
                setLocalAqi(t);
                if (fieldErrors.local_aqi) setFieldErrors((p) => ({ ...p, local_aqi: undefined }));
              }}
            />
            {fieldErrors.local_aqi ? <Text style={styles.fieldError}>{fieldErrors.local_aqi}</Text> : null}
          </View>
        </View>

        <TouchableOpacity
          style={[styles.primaryBtn, submitting && styles.btnDisabled]}
          onPress={handleSubmit}
          disabled={submitting}
          activeOpacity={0.85}
        >
          {submitting ? (
            <ActivityIndicator color={COLORS.onPrimary} />
          ) : (
            <Text style={styles.primaryBtnText}>Simpan & Evaluasi Kesejahteraan</Text>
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
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.card,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: 12,
    lineHeight: 19,
  },
  errorAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerBg,
    padding: 12,
    borderRadius: RADIUS.sm,
    marginBottom: 10,
  },
  errorAlertText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.danger,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  inputError: {
    borderColor: COLORS.danger,
  },
  fieldError: {
    fontSize: 12,
    color: COLORS.danger,
    marginTop: 4,
  },
  rowTwo: {
    flexDirection: 'row',
    gap: 12,
  },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: SPACING.lg,
  },
  btnDisabled: {
    opacity: 0.7,
  },
  primaryBtnText: {
    color: COLORS.onPrimary,
    fontWeight: '700',
    fontSize: 15,
  },
  resultCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.card,
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginTop: 10,
  },
  resultScoreBox: {
    alignItems: 'center',
    marginVertical: 16,
    gap: 8,
  },
  resultScore: {
    fontSize: 48,
    fontWeight: '800',
    color: COLORS.primary,
  },
  metaLine: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 8,
  },
  warningLine: {
    fontSize: 13,
    color: COLORS.danger,
    textAlign: 'center',
    fontWeight: '600',
    marginBottom: 10,
  },
  subHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 10,
    marginBottom: 8,
  },
  recRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 6,
  },
  recBullet: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  recText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textPrimary,
    lineHeight: 19,
  },
});
