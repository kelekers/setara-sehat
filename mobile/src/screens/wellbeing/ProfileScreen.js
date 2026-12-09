import React, { useRef, useState } from 'react';
import { Keyboard, RefreshControl, StyleSheet, Text, View } from 'react-native';
import {
  Action,
  AvatarBadge,
  Choices,
  Field,
  Notice,
  PastelCardButton,
  Screen,
} from '../../components/Controls';
import { ErrorView, LoadingView } from '../../components/StateViews';
import { useAuth } from '../../context/AuthContext';
import { CACHE_KEYS, invalidateCacheKey } from '../../hooks/dataCache';
import { useFocusedData } from '../../hooks/useFocusedData';
import ApiService from '../../services/ApiService';
import { COLORS, ui } from '../../theme/colors';
import { formatNumber, titleCase } from '../../utils/format';
import { runGuardedSubmit } from '../../utils/submitGuard';
import { decimalNumber, validateWellbeingProfileForm } from '../../utils/validation';

const targetFields = [
  ['target_activity_min', 'Aktivitas fisik', 'menit'],
  ['target_water_liters', 'Air minum', 'liter'],
  ['target_sleep_hours', 'Durasi tidur', 'jam'],
];
const measurements = [
  ['height_cm', 'Tinggi badan', 'cm'],
  ['weight_kg', 'Berat badan', 'kg'],
];
const numericFields = [...measurements, ...targetFields];

export default function ProfileScreen({ navigation }) {
  const { user, signOut } = useAuth();
  const {
    data: profile,
    loading,
    refreshing,
    error,
    retry,
    refresh,
  } = useFocusedData(ApiService.getWellbeingProfile, { cacheKey: CACHE_KEYS.PROFILE });
  const [confirmExit, setConfirmExit] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const signOutLockRef = useRef(false);

  async function handleSignOut() {
    await runGuardedSubmit(signOutLockRef, async () => {
      setSigningOut(true);
      try {
        await signOut();
      } finally {
        setSigningOut(false);
      }
    });
  }

  return (
    <Screen
      top
      bottom={false}
      tabbed
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[COLORS.primary]} />
      }
    >
      <View style={ui.tight}>
        <Text style={ui.meta}>Pengaturan Akun</Text>
        <Text accessibilityRole="header" style={ui.title}>
          Profil Kesehatan
        </Text>
      </View>

      <View style={ui.heroCard}>
        <View style={ui.row}>
          <AvatarBadge name={user?.full_name} size={56} />
          <View style={[ui.grow, ui.tight]}>
            <Text style={[ui.meta, ui.accent]}>Akun SetaraSehat</Text>
            <Text style={ui.heading}>{user?.full_name}</Text>
            <Text selectable style={ui.meta}>
              {user?.email}
            </Text>
          </View>
        </View>
        {profile && (
          <PastelCardButton
            label="Edit profil & target"
            icon="create-outline"
            onPress={() => navigation.navigate('ProfileEdit', { profile })}
          />
        )}
      </View>

      {loading ? (
        <LoadingView message="Memuat profil kesehatan…" />
      ) : error ? (
        <ErrorView message={error} onRetry={retry} />
      ) : (
        profile && (
          <>
            <View style={ui.card}>
              <Text style={ui.heading}>Target Harian</Text>
              {targetFields.map(([key, label, unit], index) => (
                <View
                  key={key}
                  style={[
                    styles.infoRow,
                    index === targetFields.length - 1 && styles.infoRowLast,
                  ]}
                >
                  <Text style={[ui.body, ui.grow]}>{label}</Text>
                  <View style={styles.valuePill}>
                    <Text style={styles.valuePillText}>
                      {formatNumber(profile[key])} {unit}
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            <View style={ui.card}>
              <Text style={ui.heading}>Data Kesehatan</Text>
              <View style={styles.infoRow}>
                <Text style={[ui.body, ui.grow]}>Kelompok usia</Text>
                <Text style={ui.label}>{titleCase(profile.age_group)}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={[ui.body, ui.grow]}>Kecamatan</Text>
                <Text style={ui.label}>{profile.district}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={[ui.body, ui.grow]}>Tinggi & berat badan</Text>
                <Text style={ui.label}>
                  {formatNumber(profile.height_cm)} cm · {formatNumber(profile.weight_kg)} kg
                </Text>
              </View>
              <View
                style={[
                  styles.infoRow,
                  styles.infoRowLast,
                  { flexDirection: 'column', alignItems: 'flex-start' },
                ]}
              >
                <Text style={ui.meta}>Riwayat kesehatan</Text>
                <Text style={ui.body}>{profile.medical_history || 'Belum diisi'}</Text>
              </View>
            </View>
          </>
        )
      )}

      <View style={ui.card}>
        {confirmExit ? (
          <>
            <Text style={ui.label}>Keluar dari akun ini?</Text>
            <Text style={ui.meta}>
              Sesi login akan dihapus dari perangkat ini. Anda dapat masuk kembali kapan saja.
            </Text>
            <Action label="Ya, keluar" busy={signingOut} onPress={handleSignOut} />
            <Action
              secondary
              label="Batal"
              disabled={signingOut}
              onPress={() => setConfirmExit(false)}
            />
          </>
        ) : (
          <Action
            secondary
            icon="log-out-outline"
            label="Keluar dari akun"
            onPress={() => setConfirmExit(true)}
          />
        )}
      </View>
    </Screen>
  );
}

export function ProfileEditScreen({ route, navigation }) {
  const { profile } = route.params;
  const [form, setForm] = useState(() => ({
    age_group: profile.age_group,
    district: profile.district,
    medical_history: profile.medical_history || '',
    ...Object.fromEntries(
      numericFields.map(([key]) => [key, String(profile[key]).replace('.', ',')])
    ),
  }));
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const submitLockRef = useRef(false);

  function field(name) {
    return {
      value: form[name],
      error: errors[name],
      onChangeText: (value) => {
        setForm((old) => ({ ...old, [name]: value }));
        setErrors((old) => ({ ...old, [name]: '' }));
      },
    };
  }

  async function save() {
    await runGuardedSubmit(submitLockRef, async () => {
      const validation = validateWellbeingProfileForm(form);
      setErrors(validation.errors);
      setFailure('');
      if (!validation.isValid) return;
      Keyboard.dismiss();
      setBusy(true);
      try {
        await ApiService.updateWellbeingProfile({
          ...form,
          district: form.district.trim(),
          medical_history: form.medical_history.trim() || 'tidak ada',
          ...Object.fromEntries(numericFields.map(([key]) => [key, decimalNumber(form[key])])),
        });
        invalidateCacheKey(CACHE_KEYS.PROFILE);
        invalidateCacheKey(CACHE_KEYS.HOME);
        navigation.goBack();
      } catch (error) {
        setFailure(error.message || 'Gagal memperbarui profil. Coba lagi.');
      } finally {
        setBusy(false);
      }
    });
  }

  return (
    <Screen>
      <View style={ui.card}>
        <Text accessibilityRole="header" style={ui.heading}>
          Target Harian
        </Text>
        {targetFields.map(([key, label, unit]) => (
          <Field
            key={key}
            label={label}
            unit={unit}
            keyboardType={key === 'target_activity_min' ? 'number-pad' : 'decimal-pad'}
            {...field(key)}
          />
        ))}
      </View>

      <View style={ui.card}>
        <Text accessibilityRole="header" style={ui.heading}>
          Data Kesehatan
        </Text>
        <Text style={ui.label}>Kelompok usia</Text>
        <Choices
          label="Kelompok usia"
          options={[
            ['remaja', 'Remaja'],
            ['dewasa', 'Dewasa'],
            ['lansia', 'Lansia'],
          ]}
          value={form.age_group}
          onChange={field('age_group').onChangeText}
        />
        <Notice error>{errors.age_group}</Notice>
        {measurements.map(([key, label, unit]) => (
          <Field key={key} label={label} unit={unit} keyboardType="decimal-pad" {...field(key)} />
        ))}
        <Field label="Kecamatan" autoCapitalize="words" {...field('district')} />
        <Field label="Riwayat kesehatan" multiline {...field('medical_history')} />
      </View>

      <Notice error>{failure}</Notice>
      <Action label="Simpan perubahan" icon="checkmark-circle-outline" busy={busy} onPress={save} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingBottom: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  infoRowLast: {
    paddingBottom: 0,
    borderBottomWidth: 0,
  },
  valuePill: {
    backgroundColor: COLORS.orchidSoft,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  valuePillText: {
    color: COLORS.primary,
    fontSize: 13.5,
    fontWeight: '700',
  },
});
