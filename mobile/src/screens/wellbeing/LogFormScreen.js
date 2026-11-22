import React, { useEffect, useRef, useState } from 'react';
import { Keyboard, Text, View } from 'react-native';
import { Action, Field, Notice, Screen } from '../../components/Controls';
import { StatusBadge } from '../../components/StateViews';
import ApiService from '../../services/ApiService';
import PartnerApiService from '../../services/PartnerApiService';
import { ui } from '../../theme/colors';
import { formatDate, formatNumber, localDate, suggestedFacilityName } from '../../utils/format';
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
  const [date] = useState(localDate);

  useEffect(() => {
    let active = true;
    if (district)
      PartnerApiService.getLocalEnvironmentInfo(district).then((report) => {
        if (active) setWeatherTemp(report.temperatureC);
      });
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
    if (busy) return;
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
      setResult(await ApiService.createDailyLog(dailyLogPayload(form, date, weatherTemp)));
      scroll.current?.scrollTo({ y: 0, animated: false });
    } catch (error) {
      setFailure(error.message);
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    const facilityName = suggestedFacilityName(result.suggested_facility_name);
    return (
      <Screen scrollRef={scroll}>
        <View style={ui.group}>
          <Text style={[ui.meta, ui.accent]}>{formatDate(date)}</Text>
          <Text accessibilityRole="header" style={ui.title}>
            Catatan tersimpan
          </Text>
          <Text style={ui.heading}>Skor kebiasaan {formatNumber(result.wellbeing_index)}/100</Text>
          <StatusBadge label={result.health_risk_level} />
        </View>
        <View style={ui.group}>
          <Text style={ui.heading}>Hasil hari ini</Text>
          <Text style={ui.body}>
            Target air dari evaluasi · {formatNumber(result.calibrated_water_target)} liter
          </Text>
          {result.declining_3_day_trend && (
            <Text style={ui.body}>Skor kebiasaan menurun dalam tiga hari terakhir.</Text>
          )}
          {result.recommendations?.map((advice, i) => (
            <Text key={i} style={ui.body}>
              {advice}
            </Text>
          ))}
          {result.suggested_article_title && (
            <Action
              secondary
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
          Catat hari ini
        </Text>
      </View>
      <View style={ui.group}>
        <Field
          label="Aktivitas fisik"
          unit="menit"
          placeholder="Misalnya 30"
          keyboardType="number-pad"
          {...field('activity_min')}
        />
        <Field
          label="Air minum"
          unit="liter"
          placeholder="Misalnya 1,5"
          keyboardType="decimal-pad"
          {...field('water_liters')}
        />
        <Field
          label="Durasi tidur"
          unit="jam"
          placeholder="Misalnya 7,5"
          keyboardType="decimal-pad"
          {...field('sleep_hours')}
        />
        <Field label="Keluhan (opsional)" multiline maxLength={120} {...field('symptom')} />
      </View>
      <View style={ui.group}>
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
              keyboardType="numeric"
              {...field('local_temp_c')}
            />
            <Field
              label="Indeks kualitas udara"
              unit="AQI"
              keyboardType="number-pad"
              {...field('local_aqi')}
            />
          </>
        )}
      </View>
      <Notice error>{failure}</Notice>
      <Action label="Simpan catatan" busy={busy} onPress={save} />
    </Screen>
  );
}
