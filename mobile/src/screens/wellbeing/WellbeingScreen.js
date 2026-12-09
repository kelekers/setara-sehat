import React, { useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import ApiService from '../../services/ApiService';
import PartnerApiService from '../../services/PartnerApiService';
import { useFocusedData } from '../../hooks/useFocusedData';
import { Action, Brand, Icon, Screen } from '../../components/Controls';
import { ErrorView, LoadingView, StatusBadge } from '../../components/StateViews';
import { COLORS, ui } from '../../theme/colors';
import { formatDate, formatNumber } from '../../utils/format';

const metrics = [
  { key: 'activity_min', label: 'Aktivitas', unit: 'menit', icon: 'walk-outline' },
  { key: 'water_liters', label: 'Air minum', unit: 'liter', icon: 'water-outline' },
  { key: 'sleep_hours', label: 'Tidur', unit: 'jam', icon: 'moon-outline' },
];

async function loadHome() {
  const [profile, logs] = await Promise.all([
    ApiService.getWellbeingProfile(),
    ApiService.getDailyLogs(),
  ]);
  return { profile, logs };
}

function Weather({ district }) {
  const [report, setReport] = useState(null);
  useEffect(() => {
    let active = true;
    PartnerApiService.getLocalEnvironmentInfo(district).then((value) => {
      if (active) setReport(value);
    });
    return () => {
      active = false;
    };
  }, [district]);
  return (
    <View style={[ui.rule, styles.weather]}>
      <Icon name="thermometer-outline" />
      <View style={[ui.grow, ui.tight]}>
        <Text style={ui.label}>Cuaca di {district}</Text>
        <Text style={ui.meta}>
          {!report
            ? 'Memuat suhu…'
            : report.temperatureC == null
              ? 'Suhu belum tersedia.'
              : formatNumber(report.temperatureC) + ' °C · Open-Meteo'}
        </Text>
        <Text style={ui.meta}>Data kualitas udara belum tersedia.</Text>
      </View>
    </View>
  );
}

export default function WellbeingScreen({ navigation }) {
  const { user } = useAuth();
  const { data, loading, refreshing, error, retry, refresh } = useFocusedData(loadHome);
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < 315;
  const latest = data?.logs[0];
  const district = data?.profile.district;
  const firstName = user?.full_name?.trim().split(/\s+/)[0];
  return (
    <Screen
      top
      bottom={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[COLORS.primary]} />
      }
    >
      <Brand />
      <View style={ui.tight}>
        <Text style={ui.meta}>{firstName ? 'Halo, ' + firstName : 'Beranda'}</Text>
        <Text accessibilityRole="header" style={ui.title}>
          Catatan terakhir
        </Text>
      </View>
      {loading ? (
        <LoadingView message="Memuat catatan…" />
      ) : error ? (
        <ErrorView message={error} onRetry={retry} />
      ) : (
        <>
          <View style={styles.summary}>
            {latest ? (
              <>
                <View style={ui.row}>
                  <Icon name="calendar-outline" size={17} />
                  <Text style={[ui.meta, ui.accent]}>{formatDate(latest.log_date)}</Text>
                </View>
                <View style={stacked ? ui.group : styles.metrics}>
                  {metrics.map(({ key, label, unit, icon }) => (
                    <View key={key} style={stacked ? styles.metricRow : styles.metric}>
                      <Icon name={icon} size={21} />
                      <Text style={ui.meta}>{label}</Text>
                      <Text style={styles.value}>
                        {formatNumber(latest[key])}
                        <Text style={styles.unit}> {unit}</Text>
                      </Text>
                    </View>
                  ))}
                </View>
                <View style={styles.score}>
                  <Text style={ui.meta}>
                    Skor kebiasaan{' '}
                    <Text style={ui.accent}>{formatNumber(latest.wellbeing_index)}/100</Text>
                  </Text>
                  <StatusBadge label={latest.health_risk_level} />
                </View>
              </>
            ) : (
              <View style={ui.tight}>
                <Text style={ui.heading}>Belum ada catatan</Text>
                <Text style={ui.body}>
                  Mulai dengan aktivitas, air minum, dan durasi tidurmu hari ini.
                </Text>
              </View>
            )}
            <Action
              icon="add-circle-outline"
              label="Catat hari ini"
              onPress={() => navigation.navigate('LogForm', { district })}
            />
          </View>
          {latest && (
            <View>
              <Text accessibilityRole="header" style={ui.heading}>
                Riwayat harian
              </Text>
              {data.logs.slice(0, 5).map((log) => (
                <View key={log.id} style={ui.listRow}>
                  <Text style={ui.label}>{formatDate(log.log_date)}</Text>
                  <Text style={ui.body}>
                    {formatNumber(log.activity_min)} menit aktivitas ·{' '}
                    {formatNumber(log.water_liters)} L air · {formatNumber(log.sleep_hours)} jam
                    tidur
                  </Text>
                  {log.symptom ? <Text style={ui.meta}>Keluhan · {log.symptom}</Text> : null}
                </View>
              ))}
            </View>
          )}
          {district ? <Weather key={district} district={district} /> : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: { backgroundColor: COLORS.tint, borderRadius: 18, padding: 16, gap: 17 },
  metrics: { flexDirection: 'row', gap: 8 },
  metric: { flex: 1, gap: 4 },
  metricRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap', alignItems: 'center' },
  value: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.7,
    color: COLORS.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  unit: { fontSize: 14, fontWeight: '500', color: COLORS.textSecondary, letterSpacing: 0 },
  score: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.controlBorder,
    paddingTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
  },
  weather: { flexDirection: 'row', gap: 12, paddingTop: 16 },
});
