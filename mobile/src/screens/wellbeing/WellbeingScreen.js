import React, { useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import ApiService from '../../services/ApiService';
import PartnerApiService from '../../services/PartnerApiService';
import { useFocusedData } from '../../hooks/useFocusedData';
import { CACHE_KEYS, setCachedEntry } from '../../hooks/dataCache';
import {
  AvatarBadge,
  Icon,
  PastelCardButton,
  Screen,
  SectionHeader,
} from '../../components/Controls';
import { ErrorView, LoadingView, StatusBadge } from '../../components/StateViews';
import { cardShadow, COLORS, pillShadow, ui } from '../../theme/colors';
import { formatDate, formatNumber, getIndonesianGreeting } from '../../utils/format';

const CARD_ICONS = {
  activity: require('../../../assets/images/card-activity.png'),
  water: require('../../../assets/images/card-water.png'),
  sleep: require('../../../assets/images/card-sleep.png'),
  health: require('../../../assets/images/card-health.png'),
};

async function loadHome() {
  const [profile, logs] = await Promise.all([
    ApiService.getWellbeingProfile(),
    ApiService.getDailyLogs(),
  ]);
  // Cross-seed profile cache so switching to the Profil tab is instantaneous.
  setCachedEntry(CACHE_KEYS.PROFILE, profile);
  return { profile, logs };
}

function cleanDisplayName(fullName = '') {
  const cleaned = String(fullName || '')
    .replace(/\([^)]*\)/g, '')
    .trim();
  return cleaned || 'Pengguna SetaraSehat';
}

function WeatherCard({ district }) {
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
    <View style={[ui.card, styles.weatherCard]}>
      <View style={styles.weatherIconWrap}>
        <Icon name="thermometer-outline" size={21} color={COLORS.primary} />
      </View>
      <View style={[ui.grow, ui.tight]}>
        <Text style={ui.label}>Cuaca di {district}</Text>
        <Text style={ui.body}>
          {!report
            ? 'Memuat suhu…'
            : report.temperatureC == null
              ? 'Suhu setempat belum tersedia.'
              : formatNumber(report.temperatureC) + ' °C · Open-Meteo'}
        </Text>
        <Text style={ui.meta}>Data kualitas udara (AQI) belum tersedia dari layanan cuaca.</Text>
      </View>
    </View>
  );
}

export default function WellbeingScreen({ navigation }) {
  const { user } = useAuth();
  const { data, loading, refreshing, error, retry, refresh } = useFocusedData(loadHome, {
    cacheKey: CACHE_KEYS.HOME,
  });
  const { width, fontScale } = useWindowDimensions();
  const singleColumn = width / fontScale < 325;
  const latest = data?.logs?.[0];
  const district = data?.profile?.district;
  const greeting = getIndonesianGreeting();
  const displayName = cleanDisplayName(user?.full_name);

  const openLogForm = () => navigation.navigate('LogForm', { district });

  const conditionCards = [
    {
      key: 'activity',
      title: 'Aktivitas',
      image: CARD_ICONS.activity,
      description: latest
        ? `${formatNumber(latest.activity_min)} menit aktivitas fisik tercatat.`
        : 'Catat durasi gerak & olahragamu hari ini.',
      ctaLabel: 'Catat',
      onPress: openLogForm,
    },
    {
      key: 'water',
      title: 'Air Minum',
      image: CARD_ICONS.water,
      description: latest
        ? `${formatNumber(latest.water_liters)} liter asupan air minum.`
        : 'Pantau hidrasi tubuh sepanjang hari.',
      ctaLabel: 'Catat',
      onPress: openLogForm,
    },
    {
      key: 'sleep',
      title: 'Tidur',
      image: CARD_ICONS.sleep,
      description: latest
        ? `${formatNumber(latest.sleep_hours)} jam durasi istirahatmu.`
        : 'Jaga kualitas dan durasi tidur teratur.',
      ctaLabel: 'Catat',
      onPress: openLogForm,
    },
    {
      key: 'health',
      title: 'Skor Sehat',
      image: CARD_ICONS.health,
      description: latest
        ? `Indeks ${formatNumber(latest.wellbeing_index)}/100 · ${latest.health_risk_level}`
        : 'Cek kesiapan faskes & rute terdekat.',
      ctaLabel: 'Faskes',
      onPress: () => navigation.navigate('Faskes'),
    },
  ];

  return (
    <Screen
      top
      bottom={false}
      tabbed
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[COLORS.primary]} />
      }
    >
      {/* Top greeting header matching reference */}
      <View style={ui.rowBetween}>
        <View style={[ui.row, ui.grow]}>
          <AvatarBadge name={user?.full_name} size={46} />
          <View style={[ui.grow, ui.tight]}>
            <Text style={styles.greetingText}>{greeting}</Text>
            <Text numberOfLines={1} style={styles.userName}>
              {displayName}
            </Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Buka profil kesehatan"
          onPress={() => navigation.navigate('Profil')}
          style={({ pressed }) => [styles.circleBtn, pressed && { opacity: 0.72 }]}
        >
          <Icon name="person-outline" size={20} color={COLORS.textPrimary} />
        </Pressable>
      </View>

      {/* Editorial headline */}
      <Text accessibilityRole="header" style={styles.heroHeadline}>
        Jaga Kesehatanmu,{'\n'}Tetap Terkendali
      </Text>

      {/* Two pure white pill quick-action CTAs matching "Checkup" & "Consult" */}
      <View style={singleColumn ? ui.group : styles.quickRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Catat kebiasaan kesehatan harian"
          onPress={openLogForm}
          style={({ pressed }) => [styles.quickPill, pressed && styles.pillPressed]}
        >
          <Icon name="heart-outline" size={20} color={COLORS.textPrimary} />
          <Text style={styles.quickLabel}>Catat Harian</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cari fasilitas kesehatan dan kondisi rute"
          onPress={() => navigation.navigate('Faskes')}
          style={({ pressed }) => [styles.quickPill, pressed && styles.pillPressed]}
        >
          <Icon name="medkit-outline" size={20} color={COLORS.textPrimary} />
          <Text style={styles.quickLabel}>Cek Faskes</Text>
        </Pressable>
      </View>

      {loading ? (
        <LoadingView message="Memuat ringkasan harian…" />
      ) : error ? (
        <ErrorView message={error} onRetry={retry} />
      ) : (
        <>
          {/* Section header matching "Health Condition" + "See all" */}
          <View style={styles.sectionBlock}>
            <SectionHeader
              title="Kondisi Harian"
              actionLabel="Wisata"
              onAction={() => navigation.navigate('Wisata')}
            />
            {latest ? (
              <View style={ui.rowBetween}>
                <Text style={ui.meta}>Terakhir dicatat {formatDate(latest.log_date)}</Text>
                <StatusBadge label={latest.health_risk_level} />
              </View>
            ) : (
              <Text style={ui.meta}>
                Belum ada catatan hari ini. Ketuk kartu di bawah untuk mulai mencatat.
              </Text>
            )}
          </View>

          {/* Signature 2x2 soft pastel 3D card grid */}
          <View style={singleColumn ? ui.group : styles.grid}>
            {conditionCards.map((card) => (
              <View
                key={card.key}
                style={singleColumn ? styles.gridCardFull : styles.gridCard}
              >
                <Text style={styles.gridTitle}>{card.title}</Text>
                <Image
                  source={card.image}
                  resizeMode="contain"
                  accessible={false}
                  style={styles.cardArt}
                />
                <Text numberOfLines={3} style={styles.gridDesc}>
                  {card.description}
                </Text>
                <PastelCardButton
                  label={card.ctaLabel}
                  accessibilityLabel={`${card.ctaLabel} ${card.title}`}
                  onPress={card.onPress}
                />
              </View>
            ))}
          </View>

          {/* Riwayat Harian */}
          {latest && (
            <View style={ui.group}>
              <SectionHeader
                title="Riwayat Harian"
                actionLabel="Artikel"
                onAction={() => navigation.navigate('Artikel')}
              />
              <View style={ui.card}>
                {data.logs.slice(0, 5).map((log, index) => (
                  <View
                    key={log.id}
                    style={[
                      styles.historyItem,
                      index === Math.min(data.logs.length, 5) - 1 && styles.historyLast,
                    ]}
                  >
                    <View style={ui.rowBetween}>
                      <Text style={ui.label}>{formatDate(log.log_date)}</Text>
                      <View style={styles.scorePill}>
                        <Text style={styles.scorePillText}>
                          Skor {formatNumber(log.wellbeing_index)}
                        </Text>
                      </View>
                    </View>
                    <Text style={ui.body}>
                      {formatNumber(log.activity_min)} mnt aktivitas ·{' '}
                      {formatNumber(log.water_liters)} L air · {formatNumber(log.sleep_hours)} jam
                      tidur
                    </Text>
                    {log.symptom ? <Text style={ui.meta}>Keluhan: {log.symptom}</Text> : null}
                  </View>
                ))}
              </View>
            </View>
          )}

          {district ? <WeatherCard key={district} district={district} /> : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  greetingText: {
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 17,
  },
  userName: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  circleBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...pillShadow,
  },
  heroHeadline: {
    color: COLORS.textPrimary,
    fontSize: 31,
    lineHeight: 39,
    fontWeight: '600',
    letterSpacing: -0.8,
    marginTop: 2,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 12,
  },
  quickPill: {
    flex: 1,
    minHeight: 54,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 18,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    ...pillShadow,
  },
  pillPressed: {
    backgroundColor: COLORS.orchidSoft,
  },
  quickLabel: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '500',
    flexShrink: 1,
  },
  sectionBlock: {
    gap: 8,
    marginTop: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
  },
  gridCard: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.96)',
    paddingHorizontal: 14,
    paddingTop: 18,
    paddingBottom: 14,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    ...cardShadow,
  },
  gridCardFull: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.96)',
    padding: 18,
    alignItems: 'center',
    gap: 10,
    ...cardShadow,
  },
  gridTitle: {
    color: COLORS.textPrimary,
    fontSize: 16.5,
    fontWeight: '600',
    textAlign: 'center',
  },
  cardArt: {
    width: 86,
    height: 86,
  },
  gridDesc: {
    color: COLORS.textMuted,
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: 'center',
    minHeight: 36,
  },
  scorePill: {
    backgroundColor: COLORS.orchidSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  scorePillText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  historyItem: {
    paddingBottom: 12,
    gap: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  historyLast: {
    paddingBottom: 0,
    borderBottomWidth: 0,
  },
  weatherCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  weatherIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.orchidSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
