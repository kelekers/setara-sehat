import React, { useCallback } from 'react';
import { Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Icon, Screen } from '../../components/Controls';
import { ErrorView, LoadingView } from '../../components/StateViews';
import { useFocusedData } from '../../hooks/useFocusedData';
import PartnerApiService from '../../services/PartnerApiService';
import { COLORS, ui } from '../../theme/colors';
import { formatCacheTime, titleCase } from '../../utils/format';

export default function StoryDetailScreen({ navigation, route }) {
  const { storyId } = route.params || {};
  const loadStory = useCallback(() => PartnerApiService.getCulturalStory(storyId), [storyId]);
  const { data, loading, refreshing, error, retry, refresh } = useFocusedData(loadStory);

  const payload = data?.data;
  const story = payload?.story;
  const meta = payload?.meta;
  const fromCache = Boolean(data?.fromCache || meta?.cached || meta?.degraded);
  const cachedTime = formatCacheTime(data?.cachedAt);
  const destinations = story?.destinations || [];

  const openDestination = (destinationId) => {
    if (typeof navigation.push === 'function') {
      navigation.push('DestinationDetail', { destinationId });
    } else {
      navigation.navigate('DestinationDetail', { destinationId });
    }
  };

  return (
    <Screen
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[COLORS.primary]} />
      }
    >
      {loading ? (
        <LoadingView message="Memuat cerita budaya…" />
      ) : error ? (
        <ErrorView message={error} onRetry={retry} />
      ) : !story ? (
        <ErrorView message="Cerita budaya tidak tersedia." onRetry={retry} />
      ) : (
        <>
          {(fromCache || Boolean(data?.notice)) && (
            <View style={[styles.banner, meta?.degraded && styles.bannerDegraded]}>
              <Text style={[styles.bannerTitle, meta?.degraded && { color: COLORS.warning }]}>
                {meta?.degraded
                  ? 'Mode darurat · Menampilkan salinan cerita tersimpan'
                  : `Salinan di perangkat${cachedTime ? ` · tersimpan ${cachedTime}` : ''}`}
              </Text>
              {Boolean(data?.notice || payload?.message) && (
                <Text style={ui.meta}>{data?.notice || payload?.message}</Text>
              )}
            </View>
          )}

          <View style={ui.heroCard}>
            <Text style={styles.metaPill}>
              {titleCase(story.category || 'Budaya')} · Contoh JejakNusantara
            </Text>
            <Text accessibilityRole="header" style={ui.title}>
              {story.title}
            </Text>
          </View>

          <View style={ui.card}>
            <Text selectable style={ui.body}>
              {story.narrative || 'Narasi cerita belum tersedia.'}
            </Text>
          </View>

          <View style={ui.card}>
            <View style={ui.row}>
              <View style={styles.infoIcon}>
                <Icon name="book-outline" size={18} color={COLORS.primary} />
              </View>
              <Text style={ui.label}>Sumber cerita</Text>
            </View>
            <Text selectable style={ui.body}>
              {story.source || 'JejakNusantara (contoh uji integrasi)'}
            </Text>
          </View>

          <View style={ui.group}>
            <Text accessibilityRole="header" style={ui.heading}>
              Destinasi Terkait
            </Text>
            {destinations.length === 0 ? (
              <View style={ui.card}>
                <Text style={ui.meta}>Belum ada destinasi terkait untuk cerita ini.</Text>
              </View>
            ) : (
              destinations.map((dest) => (
                <Pressable
                  key={dest.id}
                  accessibilityRole="button"
                  accessibilityHint="Buka detail destinasi terkait"
                  onPress={() => openDestination(dest.id)}
                  style={({ pressed }) => [ui.listCard, pressed && styles.pressed]}
                >
                  <View style={ui.rowBetween}>
                    <Text style={styles.metaPill}>
                      {titleCase(dest.category || 'Wisata')}
                      {dest.region ? ` · ${dest.region}` : ''}
                    </Text>
                    <View style={styles.arrowCircle}>
                      <Icon name="chevron-forward" size={15} color={COLORS.primary} />
                    </View>
                  </View>
                  <Text style={ui.subheading}>{dest.name}</Text>
                  {Boolean(dest.description) && (
                    <Text numberOfLines={2} style={ui.meta}>
                      {dest.description}
                    </Text>
                  )}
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
    gap: 4,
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
