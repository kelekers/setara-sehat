import React, { useCallback } from 'react';
import { Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Icon, Screen } from '../../components/Controls';
import { ErrorView, LoadingView, StatusBadge } from '../../components/StateViews';
import { useFocusedData } from '../../hooks/useFocusedData';
import PartnerApiService from '../../services/PartnerApiService';
import { COLORS, ui } from '../../theme/colors';
import { formatNumber, titleCase } from '../../utils/format';

export default function DestinationDetailScreen({ navigation, route }) {
  const { destinationId } = route.params || {};
  const loadDetail = useCallback(
    () => PartnerApiService.getDestinationDetail(destinationId),
    [destinationId]
  );
  const { data, loading, refreshing, error, retry, refresh } = useFocusedData(loadDetail);

  const destination = data?.data;
  const fromCache = Boolean(data?.fromCache);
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
          <View style={ui.group}>
            <Text style={[ui.meta, ui.accent]}>
              {titleCase(destination.category || 'Wisata')}
              {destination.region ? ` · ${destination.region}` : ''}
            </Text>
            <Text accessibilityRole="header" style={ui.title}>
              {destination.name}
            </Text>
            {Boolean(destination.description) && (
              <Text style={ui.body}>{destination.description}</Text>
            )}
          </View>

          {(isDegradedOrCached || data?.notice || destination.message || meta?.notice) && (
            <View style={styles.banner}>
              {isDegradedOrCached && (
                <Text style={styles.bannerTitle}>
                  {meta?.degraded
                    ? 'Mode darurat · Menampilkan salinan data yang tersedia'
                    : 'Salinan di perangkat'}
                </Text>
              )}
              {Boolean(data?.notice || destination.message) && (
                <Text style={ui.meta}>{data?.notice || destination.message}</Text>
              )}
              {Boolean(meta?.notice) && <Text style={ui.meta}>{meta.notice}</Text>}
            </View>
          )}

          <View style={ui.rule}>
            <View style={ui.listRow}>
              <Text style={ui.label}>Informasi kunjungan</Text>
              <Text style={ui.body}>
                {destination.visit_information || 'Informasi kunjungan belum tersedia.'}
              </Text>
            </View>
          </View>

          <View style={ui.group}>
            <Text accessibilityRole="header" style={ui.heading}>
              Faskes Terdekat SetaraSehat
            </Text>
            {nearbyFacilities.length === 0 ? (
              <Text style={ui.meta}>
                {meta?.facilities_available === false
                  ? 'Data kesiapan faskes SetaraSehat sementara tidak tersedia.'
                  : 'Belum ada data fasilitas kesehatan terdekat.'}
              </Text>
            ) : (
              <View style={ui.rule}>
                {nearbyFacilities.map((facility) => (
                  <Pressable
                    key={facility.id}
                    accessibilityRole="button"
                    accessibilityHint="Buka detail fasilitas kesehatan"
                    onPress={() =>
                      navigation.navigate('FacilityDetail', {
                        facility,
                        fromCache: isDegradedOrCached,
                      })
                    }
                    style={({ pressed }) => [ui.listRow, pressed && styles.pressed]}
                  >
                    <View style={ui.row}>
                      <Text style={[ui.label, ui.grow]}>{facility.name}</Text>
                      <Icon name="chevron-forward" size={18} />
                    </View>
                    <Text style={ui.meta}>
                      {facility.distance_km != null
                        ? `${formatNumber(facility.distance_km)} km · `
                        : ''}
                      {facility.district}
                    </Text>
                    <StatusBadge label={facility.readiness_status} />
                    <View style={ui.row}>
                      <Icon name="time-outline" size={16} color={COLORS.textMuted} />
                      <Text style={[ui.meta, ui.grow]}>
                        {facility.operating_hours || 'Jam buka belum tersedia'}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            )}
          </View>

          <View style={ui.group}>
            <Text accessibilityRole="header" style={ui.heading}>
              Cerita Budaya Terkait
            </Text>
            {stories.length === 0 ? (
              <Text style={ui.meta}>Belum ada cerita budaya terkait destinasi ini.</Text>
            ) : (
              <View style={ui.rule}>
                {stories.map((story) => (
                  <Pressable
                    key={story.id}
                    accessibilityRole="button"
                    accessibilityHint="Baca cerita budaya terkait"
                    onPress={() => navigation.navigate('StoryDetail', { storyId: story.id })}
                    style={({ pressed }) => [ui.listRow, pressed && styles.pressed]}
                  >
                    {Boolean(story.category) && (
                      <Text style={[ui.meta, ui.accent]}>{titleCase(story.category)}</Text>
                    )}
                    <View style={ui.row}>
                      <Text style={[ui.label, ui.grow]}>{story.title}</Text>
                      <Icon name="chevron-forward" size={18} />
                    </View>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: COLORS.soft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 12,
    gap: 4,
  },
  bannerTitle: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: { backgroundColor: COLORS.tint },
});
