import React, { useEffect, useRef, useState } from 'react';
import { Keyboard, StyleSheet, Text, View } from 'react-native';
import { Action, Field, Icon, Notice, Screen } from '../../components/Controls';
import { StatusBadge } from '../../components/StateViews';
import { CACHE_KEYS, invalidateCacheKey } from '../../hooks/dataCache';
import ApiService from '../../services/ApiService';
import PartnerApiService from '../../services/PartnerApiService';
import { COLORS, ui } from '../../theme/colors';
import { formatDate, formatNumber, localDate, suggestedFacilityName } from '../../utils/format';
import { runGuardedSubmit } from '../../utils/submitGuard';
import { dailyLogPayload, validateDailyLogForm } from '../../utils/validation';

const emptyLog = {
  activity_min: '',
  water_liters: '',
  sleep_hours: '',
  symptom: '',
  local_aqi: '',
  local_temp_c: '',
};

export default function LogFormScreen({ route, navigation }) {
  const district = route.params?.district;
  const [form, setForm] = useState(emptyLog);
  const [showEnvironment, setShowEnvironment] = useState(false);
  const [weatherTemp, setWeatherTemp] = useState(null);
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const scroll = useRef(null);
  const submitLockRef = useRef(false);
  const [date] = useState(localDate);

  useEffect(() => {
    let active = true;
    if (district) {
      PartnerApiService.getLocalEnvironmentInfo(district).then((report) => {
        if (active) setWeatherTemp(report.temperatureC);
      });
    }
    return () => {
      active = false;
    };
  }, [district]);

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
      const validation = validateDailyLogForm(form);
      setErrors(validation.errors);
      setFailure('');
      if (!validation.isValid) {
        if (validation.errors.local_temp_c || validation.errors.local_aqi) setShowEnvironment(true);
        return;
      }
      Keyboard.dismiss();
      setBusy(true);
      try {
        const created = await ApiService.createDailyLog(dailyLogPayload(form, date, weatherTemp));
        invalidateCacheKey(CACHE_KEYS.HOME);
        setResult(created);
        scroll.current?.scrollTo({ y: 0, animated: false });
      } catch (error) {
        setFailure(error.message || 'Gagal menyimpan catatan. Periksa koneksi lalu coba lagi.');
      } finally {
        setBusy(false);
      }
    });
  }

  if (result) {
    const facilityName = suggestedFacilityName(result.suggested_facility_name);
    return (
      <Screen scrollRef={scroll}>
        <View style={ui.heroCard}>
          <View style={ui.rowBetween}>
            <Text style={[ui.meta, ui.accent]}>{formatDate(date)}</Text>
            <StatusBadge label={result.health_risk_level} />
          </View>
          <Text accessibilityRole="header" style={ui.title}>
            Catatan Tersimpan
          </Text>
          <Text style={[ui.heading, { color: COLORS.primary }]}>
            Indeks kebiasaan {formatNumber(result.wellbeing_index)}/100
          </Text>
          <Text style={ui.body}>
            Target air terkalibrasi hari ini: {formatNumber(result.calibrated_water_target)} liter
          </Text>
        </View>

        <View style={ui.card}>
          <Text style={ui.heading}>Evaluasi Preventif Hari Ini</Text>
          {result.declining_3_day_trend && (
            <View style={styles.trendNote}>
              <Icon name="trending-down-outline" size={18} color={COLORS.warning} />
              <Text style={[ui.meta, ui.grow, { color: COLORS.warning, fontWeight: '600' }]}>
                Skor kebiasaan menurun dalam tiga hari terakhir.
              </Text>
            </View>
          )}
          {result.recommendations?.map((advice, i) => (
            <Text key={i} style={ui.body}>
              • {advice}
            </Text>
          ))}
          <View style={styles.disclaimer}>
            <Text style={ui.meta}>
              Catatan: evaluasi ini merupakan panduan gaya hidup preventif, bukan diagnosis medis.
              Jika keluhan berlanjut atau memburuk, periksakan diri ke tenaga kesehatan.
            </Text>
          </View>
          {result.suggested_article_title && (
            <Action
              secondary
              icon="book-outline"
              label={'Baca artikel · ' + result.suggested_article_title}
              onPress={() =>
                navigation.popTo('MainTabs', {
                  screen: 'Artikel',
                  params: { search: result.suggested_article_title, topic: '' },
                })
              }
            />
          )}
          {facilityName ? (
            <Action
              secondary
              icon="medkit-outline"
              label={'Lihat faskes · ' + facilityName}
              onPress={() =>
                navigation.popTo('MainTabs', {
                  screen: 'Faskes',
                  params: { search: facilityName, type: '' },
                })
              }
            />
          ) : null}
        </View>
        <Action label="Kembali ke Beranda" onPress={() => navigation.goBack()} />
      </Screen>
    );
  }

  return (
    <Screen scrollRef={scroll}>
      <View style={ui.tight}>
        <Text style={[ui.meta, ui.accent]}>{formatDate(date)}</Text>
        <Text accessibilityRole="header" style={ui.title}>
          Catat Kebiasaan{'\n'}Hari Ini
        </Text>
        <Text style={ui.meta}>
          Gunakan koma atau titik untuk angka desimal (contoh: 1,5 atau 7.5).
        </Text>
      </View>

      <View style={ui.card}>
        <Field
          label="Aktivitas fisik"
          unit="menit"
          placeholder="Misalnya 30 (bilangan bulat 0–600)"
          keyboardType="number-pad"
          {...field('activity_min')}
        />
        <Field
          label="Air minum"
          unit="liter"
          placeholder="Misalnya 1,5 atau 2.0 (0–10)"
          keyboardType="decimal-pad"
          {...field('water_liters')}
        />
        <Field
          label="Durasi tidur"
          unit="jam"
          placeholder="Misalnya 7,5 atau 8 (0–24)"
          keyboardType="decimal-pad"
          {...field('sleep_hours')}
        />
        <Field
          label="Keluhan (opsional)"
          placeholder="Misalnya pusing ringan atau tidak ada"
          multiline
          maxLength={120}
          {...field('symptom')}
        />
      </View>

      <View style={ui.card}>
        <Action
          secondary
          icon="thermometer-outline"
          label={
            showEnvironment ? 'Tutup pengukuran lingkungan' : 'Pengukuran lingkungan (opsional)'
          }
          onPress={() => setShowEnvironment((old) => !old)}
        />
        {showEnvironment && (
          <>
            <Text style={ui.meta}>
              {weatherTemp == null
                ? 'Suhu setempat belum tersedia.'
                : 'Suhu dari Open-Meteo di ' +
                  district +
                  ' · ' +
                  formatNumber(weatherTemp) +
                  ' °C.'}{' '}
              Jika punya pengukuran sendiri, isi di bawah. Server memakai nilai bawaan untuk data
              yang kosong.
            </Text>
            <Field
              label="Suhu terukur"
              unit="°C"
              placeholder="-10 sampai 60"
              keyboardType="numeric"
              {...field('local_temp_c')}
            />
            <Field
              label="Indeks kualitas udara"
              unit="AQI"
              placeholder="0 sampai 500"
              keyboardType="number-pad"
              {...field('local_aqi')}
            />
          </>
        )}
      </View>

      <Notice error>{failure}</Notice>
      <Action label="Simpan catatan" icon="checkmark-circle-outline" busy={busy} onPress={save} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  trendNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.warningBg,
    borderWidth: 1,
    borderColor: COLORS.warningBorder,
    borderRadius: 16,
    padding: 12,
  },
  disclaimer: {
    backgroundColor: COLORS.soft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 13,
  },
});
