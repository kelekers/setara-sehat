import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Directory from '../../components/Directory';
import { Icon } from '../../components/Controls';
import { StatusBadge } from '../../components/StateViews';
import { useFocusedData } from '../../hooks/useFocusedData';
import ApiService from '../../services/ApiService';
import { COLORS, ui } from '../../theme/colors';
import { titleCase } from '../../utils/format';

const types = [
  ['', 'Semua'],
  ['puskesmas', 'Puskesmas'],
  ['rsud', 'RSUD'],
  ['klinik', 'Klinik'],
  ['apotek', 'Apotek'],
];

export default function FacilitiesScreen({ navigation, route }) {
  const { search: query = '', type = '' } = route.params || {};
  const result = useFocusedData(ApiService.getFacilities);
  const term = query.trim().toLowerCase();
  const items = (result.data?.data || []).filter(
    (facility) =>
      (!type || facility.facility_type.toLowerCase() === type) &&
      (facility.name.toLowerCase().includes(term) || facility.district.toLowerCase().includes(term))
  );
  return (
    <Directory
      title="Fasilitas kesehatan"
      query={query}
      onQuery={(search) => navigation.setParams({ search })}
      searchLabel="Cari nama atau kecamatan"
      filterLabel="Jenis fasilitas"
      options={types}
      selected={type}
      onSelect={(value) => navigation.setParams({ type: value })}
      result={result}
      items={items}
      noun="fasilitas"
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Buka detail fasilitas"
          onPress={() =>
            navigation.navigate('FacilityDetail', {
              facility: item,
              fromCache: result.data.fromCache,
            })
          }
          style={({ pressed }) => [ui.listRow, pressed && styles.pressed]}
        >
          <View style={ui.row}>
            <Text style={[ui.heading, ui.grow]}>{item.name}</Text>
            <Icon name="chevron-forward" size={18} />
          </View>
          <Text style={ui.meta}>
            {types.find(([key]) => key === item.facility_type)?.[1] ||
              titleCase(item.facility_type)}{' '}
            · {item.district}
          </Text>
          <StatusBadge label={item.readiness_status} />
          <View style={ui.row}>
            <Icon name="time-outline" size={16} color={COLORS.textMuted} />
            <Text style={[ui.meta, ui.grow]}>
              {item.operating_hours || 'Jam buka belum tersedia'}
            </Text>
          </View>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({ pressed: { backgroundColor: COLORS.tint } });
