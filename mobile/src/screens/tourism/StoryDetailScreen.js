import React, { useCallback } from 'react';
import { Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Icon, Screen } from '../../components/Controls';
import { ErrorView, LoadingView } from '../../components/StateViews';
import { useFocusedData } from '../../hooks/useFocusedData';
import PartnerApiService from '../../services/PartnerApiService';
import { COLORS, ui } from '../../theme/colors';
import { titleCase } from '../../utils/format';

export default function StoryDetailScreen({ navigation, route }) {
  const { storyId } = route.params || {};
  const loadStory = useCallback(() => PartnerApiService.getCulturalStory(storyId), [storyId]);
  const { data, loading, refreshing, error, retry, refresh } = useFocusedData(loadStory);

  const payload = data?.data;
  const story = payload?.story;
  const meta = payload?.meta;
  const fromCache = Boolean(data?.fromCache || meta?.cached || meta?.degraded);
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
            <View style={styles.banner}>
              <Text style={styles.bannerTitle}>
                {meta?.degraded
                  ? 'Mode darurat · Menampilkan salinan cerita tersimpan'
                  : 'Salinan di perangkat'}
              </Text>
              {Boolean(data?.notice || payload?.message) && (
                <Text style={ui.meta}>{data?.notice || payload?.message}</Text>
              )}
            </View>
          )}

          <View style={ui.group}>
            <Text style={[ui.meta, ui.accent]}>{titleCase(story.category || 'Budaya')}</Text>
            <Text accessibilityRole="header" style={ui.title}>
              {story.title}
            </Text>
          </View>

          <Text selectable style={ui.body}>
            {story.narrative || 'Narasi cerita belum tersedia.'}
          </Text>

          <View style={[ui.rule, ui.listRow]}>
            <Text style={ui.label}>Sumber cerita</Text>
            <Text selectable style={ui.body}>
              {story.source || 'JejakNusantara'}
            </Text>
          </View>

          <View style={ui.group}>
            <Text accessibilityRole="header" style={ui.heading}>
              Destinasi terkait
            </Text>
            {destinations.length === 0 ? (
              <Text style={ui.meta}>Belum ada destinasi terkait untuk cerita ini.</Text>
            ) : (
              <View style={ui.rule}>
                {destinations.map((dest) => (
                  <Pressable
                    key={dest.id}
                    accessibilityRole="button"
                    accessibilityHint="Buka detail destinasi terkait"
                    onPress={() => openDestination(dest.id)}
                    style={({ pressed }) => [ui.listRow, pressed && styles.pressed]}
                  >
                    <Text style={[ui.meta, ui.accent]}>
                      {titleCase(dest.category || 'Wisata')}
                      {dest.region ? ` · ${dest.region}` : ''}
                    </Text>
                    <View style={ui.row}>
                      <Text style={[ui.label, ui.grow]}>{dest.name}</Text>
                      <Icon name="chevron-forward" size={18} />
                    </View>
                    {Boolean(dest.description) && (
                      <Text numberOfLines={2} style={ui.meta}>
                        {dest.description}
                      </Text>
                    )}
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
