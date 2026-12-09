import React, { useState } from 'react';
import { Keyboard, Text, View } from 'react-native';
import { Action, Choices, Field, Notice, Screen } from '../../components/Controls';
import { ErrorView, LoadingView } from '../../components/StateViews';
import { useAuth } from '../../context/AuthContext';
import { useFocusedData } from '../../hooks/useFocusedData';
import ApiService from '../../services/ApiService';
import { ui } from '../../theme/colors';
import { formatNumber, titleCase } from '../../utils/format';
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
  const { data: profile, loading, error, retry } = useFocusedData(ApiService.getWellbeingProfile);
  const [confirmExit, setConfirmExit] = useState(false);
  return (
    <Screen top bottom={false}>
      <Text accessibilityRole="header" style={ui.title}>
        Profil
      </Text>
      <View style={ui.tight}>
        <Text style={[ui.meta, ui.accent]}>Akun SetaraSehat</Text>
        <Text style={ui.heading}>{user?.full_name}</Text>
        <Text selectable style={ui.body}>
          {user?.email}
        </Text>
      </View>
      {loading ? (
        <LoadingView message="Memuat profil…" />
      ) : error ? (
        <ErrorView message={error} onRetry={retry} />
      ) : (
        profile && (
          <>
            <View style={ui.rule}>
              <View style={ui.listRow}>
                <Text style={ui.heading}>Target harian</Text>
              </View>
              {targetFields.map(([key, label, unit]) => (
                <View key={key} style={[ui.listRow, ui.row]}>
                  <Text style={[ui.body, ui.grow]}>{label}</Text>
                  <Text style={ui.label}>
                    {formatNumber(profile[key])} {unit}
                  </Text>
                </View>
              ))}
            </View>
            <View style={ui.group}>
              <Text style={ui.heading}>Data kesehatan</Text>
              <Text style={ui.body}>
                {titleCase(profile.age_group)} · {profile.district}
              </Text>
              <Text style={ui.body}>
                {formatNumber(profile.height_cm)} cm · {formatNumber(profile.weight_kg)} kg
              </Text>
              <Text style={ui.meta}>
                Riwayat kesehatan · {profile.medical_history || 'Belum diisi'}
              </Text>
              <Action
                secondary
                icon="create-outline"
                label="Edit profil dan target"
                onPress={() => navigation.navigate('ProfileEdit', { profile })}
              />
            </View>
          </>
        )
      )}
      <View style={[ui.rule, ui.group, { paddingTop: 16 }]}>
        {confirmExit ? (
          <>
            <Text style={ui.label}>Keluar dari akun ini?</Text>
            <Action label="Ya, keluar" onPress={signOut} />
            <Action secondary label="Batal" onPress={() => setConfirmExit(false)} />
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
    if (busy) return;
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
      navigation.goBack();
    } catch (error) {
      setFailure(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <View style={ui.group}>
        <Text accessibilityRole="header" style={ui.heading}>
          Target harian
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
      <View style={ui.group}>
        <Text accessibilityRole="header" style={ui.heading}>
          Data kesehatan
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
      <Action label="Simpan perubahan" busy={busy} onPress={save} />
    </Screen>
  );
}
