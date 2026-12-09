import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Directory from '../../components/Directory';
import { Icon } from '../../components/Controls';
import { CACHE_KEYS } from '../../hooks/dataCache';
import { useFocusedData } from '../../hooks/useFocusedData';
import PartnerApiService from '../../services/PartnerApiService';
import { COLORS, ui } from '../../theme/colors';
import { titleCase } from '../../utils/format';

const BASE_FILTER_OPTIONS = [
  ['', 'Semua'],
  ['category:Alam', 'Alam'],
  ['category:Budaya', 'Budaya'],
];

export default function DestinationsScreen({ navigation, route }) {
  const { search: query = '', filter = '' } = route.params || {};
  const result = useFocusedData(PartnerApiService.getDestinations, {
    cacheKey: CACHE_KEYS.DESTINATIONS,
  });
  const allItems = useMemo(() => result.data?.data || [], [result.data]);

  const filterOptions = useMemo(() => {
    const seen = new Set(BASE_FILTER_OPTIONS.map(([key]) => key));
    const options = [...BASE_FILTER_OPTIONS];

    for (const item of allItems) {
      if (item.category) {
        const catKey = `category:${item.category}`;
        if (!seen.has(catKey)) {
          seen.add(catKey);
          options.push([catKey, titleCase(item.category)]);
        }
      }
      if (item.region) {
        const regKey = `region:${item.region}`;
        if (!seen.has(regKey)) {
          seen.add(regKey);
          options.push([regKey, `Wilayah: ${item.region}`]);
        }
      }
    }
    return options;
  }, [allItems]);

  const term = query.trim().toLowerCase();
  const items = allItems.filter((dest) => {
    if (filter.startsWith('category:')) {
      const target = filter.slice('category:'.length).toLowerCase();
      if ((dest.category || '').toLowerCase() !== target) return false;
    } else if (filter.startsWith('region:')) {
      const target = filter.slice('region:'.length).toLowerCase();
      if ((dest.region || '').toLowerCase() !== target) return false;
    }

    if (!term) return true;
    return (
      (dest.name || '').toLowerCase().includes(term) ||
      (dest.region || '').toLowerCase().includes(term) ||
      (dest.category || '').toLowerCase().includes(term) ||
      (dest.description || '').toLowerCase().includes(term)
    );
  });

  const demoPartnerBanner = (
    <View style={ui.card}>
      <View style={ui.row}>
        <View style={styles.partnerIcon}>
          <Icon name="compass-outline" size={18} color={COLORS.primary} />
        </View>
        <Text style={[ui.label, ui.grow]}>Integrasi JejakNusantara · Data contoh wisata</Text>
      </View>
      <Text style={ui.meta}>
        Daftar destinasi dan cerita budaya berasal dari layanan mitra JejakNusantara (termasuk
        lokasi fiktif untuk uji integrasi) yang dipadukan dengan faskes SetaraSehat.
      </Text>
    </View>
  );

  return (
    <Directory
      title="Destinasi Wisata"
      subtitle="Jelajahi wisata, cerita budaya, dan faskes terdekat."
      banner={demoPartnerBanner}
      query={query}
      onQuery={(search) => navigation.setParams({ search: String(search || '').slice(0, 100) })}
      searchLabel="Cari destinasi, wilayah, atau kategori"
      searchMaxLength={100}
      filterLabel="Kategori dan wilayah"
      options={filterOptions}
      selected={filter}
      onSelect={(value) => navigation.setParams({ filter: value })}
      result={result}
      items={items}
      noun="destinasi"
      emptyDescription="Belum ada destinasi yang tersedia dari JejakNusantara."
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Buka detail destinasi, cerita budaya, dan faskes terdekat"
          onPress={() => navigation.navigate('DestinationDetail', { destinationId: item.id })}
          style={({ pressed }) => [ui.listCard, pressed && styles.pressed]}
        >
          <View style={ui.rowBetween}>
            <Text style={styles.metaPill}>
              {titleCase(item.category || 'Wisata')}
              {item.region ? ` · ${item.region}` : ''}
            </Text>
            <View style={styles.arrowCircle}>
              <Icon name="chevron-forward" size={15} color={COLORS.primary} />
            </View>
          </View>
          <Text style={ui.heading}>{item.name}</Text>
          {Boolean(item.description) && (
            <Text numberOfLines={2} style={ui.body}>
              {item.description}
            </Text>
          )}
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  partnerIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.orchidSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  arrowCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { backgroundColor: COLORS.orchidSoft },
});
