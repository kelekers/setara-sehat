import React, { useCallback, useState } from 'react';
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
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import ApiService from '../../services/ApiService';
import { validateWellbeingProfileForm } from '../../utils/validation';
import { LoadingView, ErrorView } from '../../components/StateViews';
import { COLORS, RADIUS, SHADOW, SPACING } from '../../theme/colors';

const AGE_GROUPS = ['remaja', 'dewasa', 'lansia'];

export default function ProfileScreen() {
  const { user, signOut } = useAuth();

  const [ageGroup, setAgeGroup] = useState('dewasa');
  const [heightCm, setHeightCm] = useState('168');
  const [weightKg, setWeightKg] = useState('60');
  const [medicalHistory, setMedicalHistory] = useState('tidak ada');
  const [targetActivity, setTargetActivity] = useState('30');
  const [targetWater, setTargetWater] = useState('2.2');
  const [targetSleep, setTargetSleep] = useState('7.5');
  const [district, setDistrict] = useState('Pangalengan');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const p = await ApiService.getWellbeingProfile();
      setAgeGroup(p.age_group || 'dewasa');
      setHeightCm(String(p.height_cm ?? 168));
      setWeightKg(String(p.weight_kg ?? 60));
      setMedicalHistory(p.medical_history || 'tidak ada');
      setTargetActivity(String(p.target_activity_min ?? 30));
      setTargetWater(String(p.target_water_liters ?? 2.2));
      setTargetSleep(String(p.target_sleep_hours ?? 7.5));
      setDistrict(p.district || 'Pangalengan');
    } catch (err) {
      setError(err?.message || 'Gagal memuat profil kesejahteraan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile])
  );

  const handleSave = async () => {
    setSaveMessage('');
    const { isValid, errors } = validateWellbeingProfileForm({
      age_group: ageGroup,
      height_cm: heightCm,
      weight_kg: weightKg,
      target_activity_min: targetActivity,
      target_water_liters: targetWater,
      target_sleep_hours: targetSleep,
      district,
    });
    setFieldErrors(errors);
    if (!isValid) return;

    setSaving(true);
    try {
      await ApiService.updateWellbeingProfile({
        age_group: ageGroup,
        height_cm: Number(heightCm),
        weight_kg: Number(weightKg),
        medical_history: medicalHistory.trim() || 'tidak ada',
        target_activity_min: Number(targetActivity),
        target_water_liters: Number(targetWater),
        target_sleep_hours: Number(targetSleep),
        district: district.trim(),
      });
      setSaveMessage('Profil kesejahteraan berhasil diperbarui.');
    } catch (err) {
      Alert.alert('Gagal Menyimpan', err?.message || 'Terjadi kesalahan saat menyimpan profil.');
    } finally {
      setSaving(false);
    }
  };

  const confirmLogout = () => {
    Alert.alert('Keluar Akun', 'Apakah Anda yakin ingin keluar dari SetaraSehat?', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: signOut },
    ]);
  };

  if (loading) {
    return <LoadingView message="Memuat profil kesehatan..." />;
  }

  if (error) {
    return <ErrorView message={error} onRetry={loadProfile} />;
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Kartu Identitas Akun */}
      <View style={styles.accountCard}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={26} color={COLORS.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.accountName}>{user?.full_name || 'Pengguna'}</Text>
          <Text style={styles.accountEmail}>{user?.email}</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={confirmLogout}>
          <Ionicons name="log-out-outline" size={20} color={COLORS.danger} />
        </TouchableOpacity>
      </View>

      {/* Form WellbeingProfile */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Profil Kesejahteraan & Target Harian</Text>

        {saveMessage ? (
          <View style={styles.successAlert}>
            <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
            <Text style={styles.successAlertText}>{saveMessage}</Text>
          </View>
        ) : null}

        <Text style={styles.label}>Kelompok Usia</Text>
        <View style={styles.chipRow}>
          {AGE_GROUPS.map((g) => (
            <TouchableOpacity
              key={g}
              style={[styles.chip, ageGroup === g && styles.chipActive]}
              onPress={() => setAgeGroup(g)}
            >
              <Text style={[styles.chipText, ageGroup === g && styles.chipTextActive]}>
                {g.charAt(0).toUpperCase() + g.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.rowTwo}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Tinggi Badan (cm)</Text>
            <TextInput
              style={[styles.input, fieldErrors.height_cm && styles.inputError]}
              keyboardType="decimal-pad"
              value={heightCm}
              onChangeText={(t) => {
                setHeightCm(t);
                if (fieldErrors.height_cm) setFieldErrors((p) => ({ ...p, height_cm: undefined }));
              }}
            />
            {fieldErrors.height_cm ? <Text style={styles.fieldError}>{fieldErrors.height_cm}</Text> : null}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Berat Badan (kg)</Text>
            <TextInput
              style={[styles.input, fieldErrors.weight_kg && styles.inputError]}
              keyboardType="decimal-pad"
              value={weightKg}
              onChangeText={(t) => {
                setWeightKg(t);
                if (fieldErrors.weight_kg) setFieldErrors((p) => ({ ...p, weight_kg: undefined }));
              }}
            />
            {fieldErrors.weight_kg ? <Text style={styles.fieldError}>{fieldErrors.weight_kg}</Text> : null}
          </View>
        </View>

        <Text style={styles.label}>Riwayat Kesehatan</Text>
        <TextInput
          style={styles.input}
          placeholder="Contoh: hipertensi, asma, atau tidak ada"
          value={medicalHistory}
          onChangeText={setMedicalHistory}
        />

        <Text style={styles.label}>Kecamatan Tempat Tinggal</Text>
        <TextInput
          style={[styles.input, fieldErrors.district && styles.inputError]}
          placeholder="Contoh: Pangalengan"
          value={district}
          onChangeText={(t) => {
            setDistrict(t);
            if (fieldErrors.district) setFieldErrors((p) => ({ ...p, district: undefined }));
          }}
        />
        {fieldErrors.district ? <Text style={styles.fieldError}>{fieldErrors.district}</Text> : null}

        <Text style={styles.label}>Target Aktivitas Fisik (menit/hari)</Text>
        <TextInput
          style={[styles.input, fieldErrors.target_activity_min && styles.inputError]}
          keyboardType="number-pad"
          value={targetActivity}
          onChangeText={(t) => {
            setTargetActivity(t);
            if (fieldErrors.target_activity_min) {
              setFieldErrors((p) => ({ ...p, target_activity_min: undefined }));
            }
          }}
        />
        {fieldErrors.target_activity_min ? (
          <Text style={styles.fieldError}>{fieldErrors.target_activity_min}</Text>
        ) : null}

        <View style={styles.rowTwo}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Target Air (liter)</Text>
            <TextInput
              style={[styles.input, fieldErrors.target_water_liters && styles.inputError]}
              keyboardType="decimal-pad"
              value={targetWater}
              onChangeText={(t) => {
                setTargetWater(t);
                if (fieldErrors.target_water_liters) {
                  setFieldErrors((p) => ({ ...p, target_water_liters: undefined }));
                }
              }}
            />
            {fieldErrors.target_water_liters ? (
              <Text style={styles.fieldError}>{fieldErrors.target_water_liters}</Text>
            ) : null}
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Target Tidur (jam)</Text>
            <TextInput
              style={[styles.input, fieldErrors.target_sleep_hours && styles.inputError]}
              keyboardType="decimal-pad"
              value={targetSleep}
              onChangeText={(t) => {
                setTargetSleep(t);
                if (fieldErrors.target_sleep_hours) {
                  setFieldErrors((p) => ({ ...p, target_sleep_hours: undefined }));
                }
              }}
            />
            {fieldErrors.target_sleep_hours ? (
              <Text style={styles.fieldError}>{fieldErrors.target_sleep_hours}</Text>
            ) : null}
          </View>
        </View>

        <TouchableOpacity
          style={[styles.primaryBtn, saving && styles.btnDisabled]}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.85}
        >
          {saving ? (
            <ActivityIndicator color={COLORS.onPrimary} />
          ) : (
            <Text style={styles.primaryBtnText}>Simpan Perubahan Profil</Text>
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
  accountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    ...SHADOW.card,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  accountEmail: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  logoutBtn: {
    padding: 10,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.dangerBg,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.card,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  successAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.successBg,
    padding: 12,
    borderRadius: RADIUS.sm,
    marginVertical: 8,
  },
  successAlertText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.success,
    fontWeight: '600',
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
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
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
});
