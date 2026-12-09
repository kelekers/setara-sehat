import React, { useCallback } from 'react';
import { Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Action, Icon, Screen } from '../../components/Controls';
import { ErrorView, LoadingView, StatusBadge } from '../../components/StateViews';
import { useFocusedData } from '../../hooks/useFocusedData';
import PartnerApiService from '../../services/PartnerApiService';
import { COLORS, ui } from '../../theme/colors';
import { formatCacheTime, formatNumber, titleCase } from '../../utils/format';

export default function DestinationDetailScreen({ navigation, route }) {
  const { destinationId } = route.params || {};
  const loadDetail = useCallback(
    () => PartnerApiService.getDestinationDetail(destinationId),
    [destinationId]
  );
  const { data, loading, refreshing, error, retry, refresh } = useFocusedData(loadDetail);

  const destination = data?.data;
  const fromCache = Boolean(data?.fromCache);
  const cachedTime = formatCacheTime(data?.cachedAt);
  const meta = destination?.meta;
  const isDegradedOrCached = Boolean(fromCache || meta?.cached || meta?.degraded);
  const nearbyFacilities = destination?.nearby_facilities || [];
  const stories = destination?.stories || [];

  return (
    <Screen
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[COLORS.primary]} />
      }
    >
      {loading ? (
        <LoadingView message="Memuat detail destinasi…" />
      ) : error ? (
        <ErrorView message={error} onRetry={retry} />
      ) : !destination ? (
        <ErrorView message="Detail destinasi tidak tersedia." onRetry={retry} />
      ) : (
        <>
          <View style={ui.heroCard}>
            <Text style={styles.metaPill}>
              {titleCase(destination.category || 'Wisata')}
              {destination.region ? ` · ${destination.region}` : ''} · Contoh JejakNusantara
            </Text>
            <Text accessibilityRole="header" style={ui.title}>
              {destination.name}
            </Text>
            {Boolean(destination.description) && (
              <Text style={ui.body}>{destination.description}</Text>
            )}
          </View>

          {(isDegradedOrCached || data?.notice || destination.message || meta?.notice) && (
            <View style={[styles.banner, meta?.degraded && styles.bannerDegraded]}>
              {isDegradedOrCached && (
                <Text style={[styles.bannerTitle, meta?.degraded && { color: COLORS.warning }]}>
                  {meta?.degraded
                    ? 'Mode darurat · Menampilkan salinan data yang tersedia'
                    : `Salinan di perangkat${cachedTime ? ` · tersimpan ${cachedTime}` : ''}`}
                </Text>
              )}
              {Boolean(data?.notice || destination.message) && (
                <Text style={ui.meta}>{data?.notice || destination.message}</Text>
              )}
              {Boolean(meta?.notice) && <Text style={ui.meta}>{meta.notice}</Text>}
              {meta?.degraded && (
                <Action
                  secondary
                  icon="refresh-outline"
                  label="Muat ulang destinasi"
                  onPress={retry}
                />
              )}
            </View>
          )}

          <View style={ui.card}>
            <View style={ui.row}>
              <View style={styles.infoIcon}>
                <Icon name="information-circle-outline" size={19} color={COLORS.primary} />
              </View>
              <Text style={ui.label}>Informasi kunjungan</Text>
            </View>
            <Text style={ui.body}>
              {destination.visit_information || 'Informasi kunjungan belum tersedia.'}
            </Text>
          </View>

          <View style={ui.group}>
            <Text accessibilityRole="header" style={ui.heading}>
              Faskes Terdekat SetaraSehat
            </Text>
            {nearbyFacilities.length === 0 ? (
              <View style={ui.card}>
                <Text style={ui.meta}>
                  {meta?.facilities_available === false
                    ? 'Data kesiapan faskes SetaraSehat sementara tidak tersedia.'
                    : 'Belum ada data fasilitas kesehatan terdekat.'}
                </Text>
              </View>
            ) : (
              nearbyFacilities.map((facility) => (
                <Pressable
                  key={facility.id}
                  accessibilityRole="button"
                  accessibilityHint="Buka detail fasilitas kesehatan dan kondisi rute"
                  onPress={() =>
                    navigation.navigate('FacilityDetail', {
                      facility,
                      fromCache: isDegradedOrCached,
                      cachedAt: data?.cachedAt || null,
                    })
                  }
                  style={({ pressed }) => [ui.listCard, pressed && styles.pressed]}
                >
                  <View style={ui.rowBetween}>
                    <Text style={[ui.subheading, ui.grow]}>{facility.name}</Text>
                    <View style={styles.arrowCircle}>
                      <Icon name="chevron-forward" size={15} color={COLORS.primary} />
                    </View>
                  </View>
                  <Text style={ui.meta}>
                    {facility.distance_km != null
                      ? `${formatNumber(facility.distance_km)} km (koordinat demo) · `
                      : ''}
                    {facility.district}
                  </Text>
                  <StatusBadge label={facility.readiness_status} />
                  <View style={ui.row}>
                    <Icon name="time-outline" size={16} color={COLORS.textMuted} />
                    <Text style={[ui.meta, ui.grow]}>
                      {facility.operating_hours || 'Jam layanan belum tersedia'}
                    </Text>
                  </View>
                </Pressable>
              ))
            )}
          </View>

          <View style={ui.group}>
            <Text accessibilityRole="header" style={ui.heading}>
              Cerita Budaya Terkait
            </Text>
            {stories.length === 0 ? (
              <View style={ui.card}>
                <Text style={ui.meta}>Belum ada cerita budaya terkait destinasi ini.</Text>
              </View>
            ) : (
              stories.map((story) => (
                <Pressable
                  key={story.id}
                  accessibilityRole="button"
                  accessibilityHint="Baca cerita budaya terkait"
                  onPress={() => navigation.navigate('StoryDetail', { storyId: story.id })}
                  style={({ pressed }) => [ui.listCard, pressed && styles.pressed]}
                >
                  {Boolean(story.category) && (
                    <Text style={styles.metaPill}>{titleCase(story.category)}</Text>
                  )}
                  <View style={ui.rowBetween}>
                    <Text style={[ui.subheading, ui.grow]}>{story.title}</Text>
                    <View style={styles.arrowCircle}>
                      <Icon name="chevron-forward" size={15} color={COLORS.primary} />
                    </View>
                  </View>
                </Pressable>
              ))
            )}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  metaPill: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.orchidSoft,
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: 'hidden',
  },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.orchidSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  banner: {
    backgroundColor: COLORS.orchidSoft,
    borderWidth: 1,
    borderColor: COLORS.tintBorder,
    borderRadius: 20,
    padding: 15,
    gap: 6,
  },
  bannerDegraded: {
    backgroundColor: COLORS.warningBg,
    borderColor: COLORS.warningBorder,
  },
  bannerTitle: {
    color: COLORS.primary,
    fontSize: 13.5,
    fontWeight: '700',
  },
  pressed: { backgroundColor: COLORS.orchidSoft },
});
