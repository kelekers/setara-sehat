import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Directory from '../../components/Directory';
import { Icon } from '../../components/Controls';
import { StatusBadge } from '../../components/StateViews';
import {
  CACHE_KEYS,
  getCachedEntry,
  isCacheFresh,
  setCachedEntry,
} from '../../hooks/dataCache';
import { useFocusedData } from '../../hooks/useFocusedData';
import ApiService from '../../services/ApiService';
import PartnerApiService from '../../services/PartnerApiService';
import { COLORS, ui } from '../../theme/colors';
import {
  describeBandungStatusBadge,
  describeEmptyBandungHazards,
  formatCacheTime,
  formatNumber,
  titleCase,
} from '../../utils/format';

const types = [
  ['', 'Semua'],
  ['puskesmas', 'Puskesmas'],
  ['rsud', 'RSUD'],
  ['klinik', 'Klinik'],
  ['apotek', 'Apotek'],
];

export default function FacilitiesScreen({ navigation, route }) {
  const { search: query = '', type = '' } = route.params || {};
  const result = useFocusedData(ApiService.getFacilities, { cacheKey: CACHE_KEYS.FACILITIES });
  const mobilitySeqRef = useRef(0);
  const [mobilityState, setMobilityState] = useState(() => {
    const cached = getCachedEntry(CACHE_KEYS.BANDUNG_MOBILITY);
    return {
      loading: !cached,
      response: cached ? cached.data : null,
      error: '',
    };
  });

  const loadMobility = useCallback(async () => {
    const reqId = ++mobilitySeqRef.current;
    setMobilityState((prev) => ({
      ...prev,
      loading: prev.response == null,
      error: '',
    }));
    try {
      const response = await PartnerApiService.getBandungMobilitySummary();
      setCachedEntry(CACHE_KEYS.BANDUNG_MOBILITY, response);
      if (reqId === mobilitySeqRef.current) {
        setMobilityState({ loading: false, response, error: '' });
      }
    } catch (err) {
      if (reqId === mobilitySeqRef.current) {
        setMobilityState((prev) => ({
          loading: false,
          response: prev.response,
          error: err.message || 'Layanan kondisi jalan Lululala sementara tidak tersedia.',
        }));
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      const cached = getCachedEntry(CACHE_KEYS.BANDUNG_MOBILITY);
      if (cached && isCacheFresh(CACHE_KEYS.BANDUNG_MOBILITY)) {
        setMobilityState((prev) =>
          prev.response === cached.data && !prev.loading && !prev.error
            ? prev
            : { loading: false, response: cached.data, error: '' }
        );
        return undefined;
      }

      let active = true;
      const reqId = ++mobilitySeqRef.current;
      PartnerApiService.getBandungMobilitySummary()
        .then((response) => {
          setCachedEntry(CACHE_KEYS.BANDUNG_MOBILITY, response);
          if (active && reqId === mobilitySeqRef.current) {
            setMobilityState({ loading: false, response, error: '' });
          }
        })
        .catch((err) => {
          if (active && reqId === mobilitySeqRef.current) {
            setMobilityState((prev) => ({
              loading: false,
              response: prev.response,
              error: err.message || 'Layanan kondisi jalan Lululala sementara tidak tersedia.',
            }));
          }
        });
      return () => {
        active = false;
      };
    }, [])
  );

  const combinedResult = useMemo(
    () => ({
      ...result,
      refresh: () => {
        result.refresh();
        loadMobility();
      },
    }),
    [result, loadMobility]
  );

  const term = query.trim().toLowerCase();
  const items = (result.data?.data || []).filter(
    (facility) =>
      (!type || facility.facility_type.toLowerCase() === type) &&
      (facility.name.toLowerCase().includes(term) || facility.district.toLowerCase().includes(term))
  );

  const mobility = mobilityState.response;
  const summaryPayload = mobility?.data;
  const summaryStats = summaryPayload?.summary;
  const mobilityNotice = mobility?.notice || summaryPayload?.meta?.notice;
  const mobilityCachedTime = formatCacheTime(mobility?.cachedAt);
  const isMobilityDegraded = Boolean(summaryPayload?.meta?.degraded || mobilityState.error);

  const mobilityBanner = (
    <View
      style={[
        styles.mobilityCard,
        isMobilityDegraded && !summaryPayload && styles.mobilityDegraded,
      ]}
    >
      <View style={ui.row}>
        <View
          style={[
            styles.bannerIcon,
            isMobilityDegraded && { backgroundColor: COLORS.warningBg },
          ]}
        >
          <Icon
            name={isMobilityDegraded ? 'alert-circle-outline' : 'car-outline'}
            size={18}
            color={isMobilityDegraded ? COLORS.warning : COLORS.primary}
          />
        </View>
        <Text style={[ui.label, ui.grow]}>Kondisi Jalan Bandung · Lululala</Text>
      </View>

      {mobilityState.loading && !summaryPayload ? (
        <View style={ui.row}>
          <ActivityIndicator size="small" color={COLORS.primary} />
          <Text style={ui.meta}>Memuat ringkasan kondisi jalan…</Text>
        </View>
      ) : summaryPayload ? (
        <>
          <StatusBadge
            label={describeBandungStatusBadge(
              summaryPayload.status_label,
              summaryStats?.active_hazards
            )}
          />
          <Text style={ui.meta}>{describeEmptyBandungHazards(summaryPayload)}</Text>
          {summaryStats && (
            <Text style={ui.meta}>
              {summaryStats.active_hazards} laporan aktif · {summaryStats.easing_hazards} mereda ·
              Curah hujan {formatNumber(summaryStats.weather?.rain_mm ?? 0)} mm
            </Text>
          )}
          {(mobility.fromCache || summaryPayload.meta?.degraded || mobilityNotice) && (
            <Text style={styles.cacheMeta}>
              {mobilityNotice ||
                `Salinan kondisi jalan di perangkat${
                  mobilityCachedTime ? ` (${mobilityCachedTime})` : ''
                }`}
            </Text>
          )}
          {Boolean(mobilityState.error) && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Muat ulang ringkasan kondisi jalan Lululala"
              onPress={loadMobility}
              style={styles.retryLink}
            >
              <Text style={[ui.meta, ui.accent]}>Gagal memperbarui · Muat ulang</Text>
            </Pressable>
          )}
        </>
      ) : (
        <View style={ui.tight}>
          <Text style={ui.meta}>
            Ringkasan kondisi jalan dari Lululala sementara tidak tersedia ({mobilityState.error}).
            Daftar dan kesiapan faskes SetaraSehat tetap dapat digunakan.
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Muat ulang ringkasan kondisi jalan Lululala"
            onPress={loadMobility}
            style={styles.retryLink}
          >
            <Text style={[ui.meta, ui.accent]}>Muat ulang kondisi jalan</Text>
          </Pressable>
        </View>
      )}
    </View>
  );

  return (
    <Directory
      title="Fasilitas Kesehatan"
      subtitle="Cek kesiapan layanan faskes dan kondisi akses jalan Bandung."
      banner={mobilityBanner}
      query={query}
      onQuery={(search) => navigation.setParams({ search })}
      searchLabel="Cari nama atau kecamatan"
      filterLabel="Jenis fasilitas"
      options={types}
      selected={type}
      onSelect={(value) => navigation.setParams({ type: value })}
      result={combinedResult}
      items={items}
      noun="fasilitas"
      emptyDescription="Data fasilitas kesehatan belum tersedia dari SetaraSehat."
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Buka detail fasilitas dan kondisi rute"
          onPress={() =>
            navigation.navigate('FacilityDetail', {
              facility: item,
              fromCache: Boolean(result.data?.fromCache),
              cachedAt: result.data?.cachedAt || null,
            })
          }
          style={({ pressed }) => [ui.listCard, pressed && styles.pressed]}
        >
          <View style={ui.rowBetween}>
            <Text style={styles.typePill}>
              {types.find(([key]) => key === item.facility_type)?.[1] ||
                titleCase(item.facility_type)}{' '}
              · {item.district}
            </Text>
            <View style={styles.arrowCircle}>
              <Icon name="chevron-forward" size={15} color={COLORS.primary} />
            </View>
          </View>
          <Text style={ui.heading}>{item.name}</Text>
          <StatusBadge label={item.readiness_status} />
          <View style={ui.row}>
            <Icon name="time-outline" size={16} color={COLORS.textMuted} />
            <Text style={[ui.meta, ui.grow]}>
              {item.operating_hours || 'Jam layanan belum tersedia'}
            </Text>
          </View>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  mobilityCard: {
    ...ui.card,
    gap: 8,
  },
  mobilityDegraded: {
    backgroundColor: COLORS.warningBg,
    borderColor: COLORS.warningBorder,
  },
  bannerIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.orchidSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typePill: {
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
  cacheMeta: {
    color: COLORS.warning,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  retryLink: {
    minHeight: 44,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  pressed: { backgroundColor: COLORS.orchidSoft },
});
