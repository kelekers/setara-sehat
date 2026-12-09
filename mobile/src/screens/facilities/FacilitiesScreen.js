import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Directory from '../../components/Directory';
import { Icon } from '../../components/Controls';
import { StatusBadge } from '../../components/StateViews';
import { useFocusedData } from '../../hooks/useFocusedData';
import ApiService from '../../services/ApiService';
import PartnerApiService from '../../services/PartnerApiService';
import { COLORS, ui } from '../../theme/colors';
import { formatNumber, titleCase } from '../../utils/format';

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
  const [mobility, setMobility] = useState(null);

  const loadMobility = useCallback(async () => {
    try {
      const response = await PartnerApiService.getBandungMobilitySummary();
      setMobility(response);
    } catch {
      setMobility(null);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadMobility();
    }, [loadMobility])
  );

  useEffect(() => {
    if (result.refreshing) {
      loadMobility();
    }
  }, [result.refreshing, loadMobility]);

  const term = query.trim().toLowerCase();
  const items = (result.data?.data || []).filter(
    (facility) =>
      (!type || facility.facility_type.toLowerCase() === type) &&
      (facility.name.toLowerCase().includes(term) || facility.district.toLowerCase().includes(term))
  );

  const summaryPayload = mobility?.data;
  const summaryStats = summaryPayload?.summary;
  const mobilityNotice = mobility?.notice || summaryPayload?.meta?.notice;

  const mobilityBanner = summaryPayload ? (
    <View style={styles.mobilityBanner}>
      <View style={ui.row}>
        <Text style={[ui.meta, ui.accent, ui.grow]}>Kondisi Jalan Bandung · Lululala</Text>
        <StatusBadge label={summaryPayload.status_label} />
      </View>
      {Boolean(summaryPayload.message) && <Text style={ui.meta}>{summaryPayload.message}</Text>}
      {summaryStats && (
        <Text style={ui.meta}>
          {summaryStats.active_hazards} titik rawan aktif · {summaryStats.easing_hazards} mereda ·
          Curah hujan {formatNumber(summaryStats.weather?.rain_mm ?? 0)} mm
        </Text>
      )}
      {(mobility.fromCache || summaryPayload.meta?.degraded || mobilityNotice) && (
        <Text style={ui.meta}>{mobilityNotice || 'Salinan kondisi jalan di perangkat'}</Text>
      )}
    </View>
  ) : null;

  return (
    <Directory
      title="Fasilitas kesehatan"
      banner={mobilityBanner}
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

const styles = StyleSheet.create({
  mobilityBanner: {
    backgroundColor: COLORS.soft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 12,
    gap: 4,
  },
  pressed: { backgroundColor: COLORS.tint },
});
