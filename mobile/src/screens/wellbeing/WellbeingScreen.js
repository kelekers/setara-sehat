import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import ApiService from '../../services/ApiService';
import PartnerApiService from '../../services/PartnerApiService';
import {
  LoadingView,
  ErrorView,
  EmptyView,
  StatusBadge,
  getRiskBadgeVariant,
  PartnerNoticeBanner,
} from '../../components/StateViews';
import { COLORS, RADIUS, SHADOW, SPACING } from '../../theme/colors';

export default function WellbeingScreen({ navigation, route }) {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [logs, setLogs] = useState([]);
  const [latestEvaluation, setLatestEvaluation] = useState(null);
  const [envInfo, setEnvInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const [profileRes, logsRes] = await Promise.all([
        ApiService.getWellbeingProfile(),
        ApiService.getDailyLogs(),
      ]);
      setProfile(profileRes);
      setLogs(logsRes || []);

      // Ambil info cuaca/lingkungan mitra (tidak pernah crash, selalu aman dengan fallback)
      const envRes = await PartnerApiService.getLocalEnvironmentInfo(
        profileRes?.district || 'Pangalengan'
      );
      setEnvInfo(envRes);
    } catch (err) {
      setError(err?.message || 'Gagal memuat data kesejahteraan.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (route?.params?.latestEvaluation) {
        setLatestEvaluation(route.params.latestEvaluation);
      }
      loadData(false);
    }, [loadData, route?.params?.latestEvaluation])
  );

  if (loading && !refreshing) {
    return <LoadingView message="Memuat ringkasan kesejahteraan Anda..." />;
  }

  if (error) {
    return <ErrorView message={error} onRetry={() => loadData(false)} />;
  }

  const latestLog = logs.length > 0 ? logs[0] : null;
  const currentScore = latestEvaluation?.wellbeing_index ?? latestLog?.wellbeing_index ?? null;
  const currentRisk = latestEvaluation?.health_risk_level ?? latestLog?.health_risk_level ?? null;

  // Bangun daftar rekomendasi preventif dari hasil evaluasi terbaru atau konteks log + cuaca
  const recommendations = latestEvaluation?.recommendations || [];
  const derivedRecs =
    recommendations.length > 0
      ? recommendations
      : latestLog
      ? [
          latestLog.water_liters < (profile?.target_water_liters || 2.2)
            ? `Asupan air terakhir ${latestLog.water_liters} L (target ${profile?.target_water_liters || 2.2} L). Tingkatkan hidrasi hari ini.`
            : 'Target hidrasi harian Anda sudah tercapai dengan baik.',
          latestLog.sleep_hours < (profile?.target_sleep_hours || 7.5)
            ? `Durasi tidur terakhir ${latestLog.sleep_hours} jam. Usahakan tidur minimal ${profile?.target_sleep_hours || 7.5} jam malam ini.`
            : 'Pola istirahat Anda sudah memenuhi target personal.',
          latestLog.symptom
            ? `Keluhan tercatat: "${latestLog.symptom}". Baca artikel medis terkurasi atau cek faskes terdekat.`
            : 'Tidak ada keluhan gejala. Pertahankan aktivitas fisik rutin Anda.',
        ]
      : [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} colors={[COLORS.primary]} />
      }
    >
      {/* Header sapaan */}
      <View style={styles.greetingRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.greetingSub}>Halo, Selamat Datang</Text>
          <Text style={styles.greetingName}>{user?.full_name || 'Pengguna SetaraSehat'}</Text>
        </View>
        <View style={styles.districtChip}>
          <Ionicons name="location-outline" size={14} color={COLORS.primary} />
          <Text style={styles.districtText}>{profile?.district || 'Pangalengan'}</Text>
        </View>
      </View>

      {/* Kartu WellbeingIndex */}
      <View style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <Text style={styles.heroLabel}>Indeks Kesejahteraan (WellbeingIndex)</Text>
          {currentRisk ? (
            <StatusBadge label={currentRisk} variant={getRiskBadgeVariant(currentRisk)} />
          ) : null}
        </View>

        {currentScore !== null ? (
          <View style={styles.scoreRow}>
            <Text style={styles.scoreNumber}>{currentScore}</Text>
            <Text style={styles.scoreMax}>/ 100</Text>
          </View>
        ) : (
          <Text style={styles.noScoreText}>Belum ada evaluasi hari ini</Text>
        )}

        <Text style={styles.heroHint}>
          {latestLog
            ? `Log terakhir: ${latestLog.log_date} • Aktivitas ${latestLog.activity_min} mnt • Air ${latestLog.water_liters} L • Tidur ${latestLog.sleep_hours} jam`
            : 'Catat aktivitas fisik, asupan air, dan tidur Anda untuk mendapatkan skor WellbeingIndex.'}
        </Text>

        <TouchableOpacity
          style={styles.ctaBtn}
          activeOpacity={0.85}
          onPress={() =>
            navigation.navigate('LogForm', {
              defaultTemp: envInfo?.data?.temperatureC ?? 26,
              defaultAqi: envInfo?.data?.aqi ?? 50,
            })
          }
        >
          <Ionicons name="add-circle-outline" size={20} color={COLORS.onPrimary} />
          <Text style={styles.ctaBtnText}>Catat Log Harian Sekarang</Text>
        </TouchableOpacity>
      </View>

      {/* Kartu Integrasi Mitra 2: Lingkungan & Cuaca Lokal */}
      {envInfo ? (
        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Ionicons name="partly-sunny-outline" size={20} color={COLORS.secondary} />
            <Text style={styles.sectionTitle}>Info Lingkungan Lokal</Text>
          </View>
          <View style={styles.envMetricsRow}>
            <View style={styles.envMetricBox}>
              <Text style={styles.envMetricValue}>{envInfo.data.temperatureC}°C</Text>
              <Text style={styles.envMetricLabel}>Suhu Lokal</Text>
            </View>
            <View style={styles.envMetricBox}>
              <Text style={styles.envMetricValue}>AQI {envInfo.data.aqi}</Text>
              <Text style={styles.envMetricLabel}>Kualitas Udara</Text>
            </View>
            <View style={styles.envMetricBox}>
              <Text style={styles.envMetricValueSmall}>{envInfo.data.condition}</Text>
              <Text style={styles.envMetricLabel}>Kondisi</Text>
            </View>
          </View>
          <Text style={styles.advisoryText}>{envInfo.data.outdoorAdvisory}</Text>
          <PartnerNoticeBanner
            isFallback={envInfo.isFallback}
            message={`${envInfo.source}: ${envInfo.statusMessage}`}
          />
        </View>
      ) : null}

      {/* Rekomendasi Preventif */}
      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <Ionicons name="shield-checkmark-outline" size={20} color={COLORS.primary} />
          <Text style={styles.sectionTitle}>Rekomendasi Preventif</Text>
        </View>

        {derivedRecs.length > 0 ? (
          derivedRecs.map((rec, idx) => (
            <View key={idx} style={styles.recItem}>
              <View style={styles.recBullet} />
              <Text style={styles.recText}>{rec}</Text>
            </View>
          ))
        ) : (
          <Text style={styles.emptyInlineText}>
            Belum ada rekomendasi. Isi log harian pertama Anda untuk evaluasi personal.
          </Text>
        )}

        {latestEvaluation?.suggested_article_title ? (
          <TouchableOpacity
            style={styles.shortcutBox}
            onPress={() => navigation.navigate('Artikel')}
          >
            <Ionicons name="book-outline" size={18} color={COLORS.primary} />
            <Text style={styles.shortcutText} numberOfLines={2}>
              Rujukan Artikel: {latestEvaluation.suggested_article_title}
            </Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        ) : null}

        {latestEvaluation?.suggested_facility_name ? (
          <TouchableOpacity
            style={styles.shortcutBox}
            onPress={() => navigation.navigate('Faskes')}
          >
            <Ionicons name="medkit-outline" size={18} color={COLORS.secondary} />
            <Text style={styles.shortcutText} numberOfLines={2}>
              Rujukan Faskes: {latestEvaluation.suggested_facility_name}
            </Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Riwayat Log Harian */}
      <View style={styles.sectionHeaderStandalone}>
        <Text style={styles.sectionTitle}>Riwayat Log Harian</Text>
        <Text style={styles.countText}>{logs.length} catatan</Text>
      </View>

      {logs.length === 0 ? (
        <View style={styles.emptyCard}>
          <EmptyView
            icon="fitness-outline"
            title="Belum Ada Catatan Log"
            description="Mulai catat aktivitas fisik, air minum, dan durasi tidur harian untuk melacak tren kesehatan Anda."
            actionLabel="Buat Log Pertama"
            onAction={() => navigation.navigate('LogForm')}
          />
        </View>
      ) : (
        logs.slice(0, 5).map((item) => (
          <View key={item.id} style={styles.logCard}>
            <View style={styles.logTopRow}>
              <Text style={styles.logDate}>{item.log_date}</Text>
              <StatusBadge
                label={`${item.health_risk_level} (${item.wellbeing_index})`}
                variant={getRiskBadgeVariant(item.health_risk_level)}
              />
            </View>
            <View style={styles.logMetricsRow}>
              <Text style={styles.logMetric}>🏃 {item.activity_min} mnt</Text>
              <Text style={styles.logMetric}>💧 {item.water_liters} L</Text>
              <Text style={styles.logMetric}>😴 {item.sleep_hours} jam</Text>
              <Text style={styles.logMetric}>🌡️ {item.local_temp_c}°C</Text>
            </View>
            {item.symptom ? (
              <Text style={styles.logSymptom}>Keluhan: {item.symptom}</Text>
            ) : null}
          </View>
        ))
      )}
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
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  greetingSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  greetingName: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  districtChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primaryContainer,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  districtText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.onPrimaryContainer,
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    ...SHADOW.card,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  heroLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 10,
    marginBottom: 6,
  },
  scoreNumber: {
    fontSize: 44,
    fontWeight: '800',
    color: COLORS.primary,
  },
  scoreMax: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginLeft: 6,
  },
  noScoreText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginVertical: 12,
  },
  heroHint: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 19,
    marginBottom: SPACING.md,
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 13,
    borderRadius: RADIUS.md,
  },
  ctaBtnText: {
    color: COLORS.onPrimary,
    fontWeight: '700',
    fontSize: 14,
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionHeaderStandalone: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  countText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  envMetricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  envMetricBox: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: 10,
    alignItems: 'center',
  },
  envMetricValue: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.secondary,
  },
  envMetricValueSmall: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  envMetricLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  advisoryText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  recItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 8,
  },
  recBullet: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
    marginTop: 6,
  },
  recText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textPrimary,
    lineHeight: 19,
  },
  emptyInlineText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 19,
  },
  shortcutBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.background,
    padding: 12,
    borderRadius: RADIUS.md,
    marginTop: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  shortcutText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  logCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  logTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  logDate: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  logMetricsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  logMetric: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  logSymptom: {
    marginTop: 6,
    fontSize: 12,
    color: COLORS.danger,
    fontStyle: 'italic',
  },
});
