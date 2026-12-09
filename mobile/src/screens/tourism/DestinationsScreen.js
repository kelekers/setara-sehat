import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Directory from '../../components/Directory';
import { Icon } from '../../components/Controls';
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
  const result = useFocusedData(PartnerApiService.getDestinations);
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

  return (
    <Directory
      title="Destinasi wisata"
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
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Buka detail destinasi dan faskes terdekat"
          onPress={() => navigation.navigate('DestinationDetail', { destinationId: item.id })}
          style={({ pressed }) => [ui.listRow, pressed && styles.pressed]}
        >
          <Text style={[ui.meta, ui.accent]}>
            {titleCase(item.category || 'Wisata')}
            {item.region ? ` · ${item.region}` : ''}
          </Text>
          <View style={ui.row}>
            <Text style={[ui.heading, ui.grow]}>{item.name}</Text>
            <Icon name="chevron-forward" size={18} />
          </View>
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

const styles = StyleSheet.create({ pressed: { backgroundColor: COLORS.tint } });
