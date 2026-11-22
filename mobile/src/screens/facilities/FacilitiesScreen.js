import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import ApiService from '../../services/ApiService';
import {
  LoadingView,
  ErrorView,
  EmptyView,
  StatusBadge,
  getReadinessBadgeVariant,
} from '../../components/StateViews';
import { COLORS, RADIUS, SHADOW, SPACING } from '../../theme/colors';

const FACILITY_TYPES = [
  { key: '', label: 'Semua' },
  { key: 'puskesmas', label: 'Puskesmas' },
  { key: 'rsud', label: 'RSUD' },
  { key: 'klinik', label: 'Klinik' },
  { key: 'apotek', label: 'Apotek' },
];

export default function FacilitiesScreen({ navigation }) {
  const [district, setDistrict] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [facilities, setFacilities] = useState([]);
  const [fromCache, setFromCache] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchFacilities = useCallback(
    async (isRefresh = false, overrideDistrict = district, overrideType = selectedType) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');

      try {
        const res = await ApiService.getFacilities({
          district: overrideDistrict,
          type: overrideType,
        });
        setFacilities(res.data || []);
        setFromCache(Boolean(res.fromCache));
      } catch (err) {
        setError(err?.message || 'Gagal memuat daftar fasilitas kesehatan.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [district, selectedType]
  );

  useFocusEffect(
    useCallback(() => {
      fetchFacilities(false);
    }, [fetchFacilities])
  );

  const handleSelectType = (typeKey) => {
    setSelectedType(typeKey);
    fetchFacilities(false, district, typeKey);
  };

  const renderFacilityCard = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.85}
      onPress={() => navigation.navigate('FacilityDetail', { facility: item })}
    >
      <View style={styles.cardTopRow}>
        <View style={{ flex: 1, marginRight: 8 }}>
          <Text style={styles.facilityName}>{item.name}</Text>
          <Text style={styles.facilityMeta}>
            {item.facility_type.toUpperCase()} • Kec. {item.district} ({item.area_category})
          </Text>
        </View>
        <View style={styles.scorePill}>
          <Text style={styles.scoreText}>{item.readiness_score}</Text>
          <Text style={styles.scoreLabel}>Skor</Text>
        </View>
      </View>

      <View style={styles.badgeRow}>
        <StatusBadge
          label={item.readiness_status}
          variant={getReadinessBadgeVariant(item.readiness_status)}
        />
        <Text style={styles.hoursText}>{item.operating_hours}</Text>
      </View>

      <View style={styles.servicesRow}>
        {(item.services || []).slice(0, 3).map((srv, idx) => (
          <View key={idx} style={styles.serviceTag}>
            <Text style={styles.serviceTagText}>{srv}</Text>
          </View>
        ))}
      </View>

      <View style={styles.cardFooter}>
        <Text style={styles.detailLink}>Lihat Rute & Konfirmasi Kesiapan</Text>
        <Ionicons name="chevron-forward" size={16} color={COLORS.primary} />
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Search & Filter */}
      <View style={styles.filterPanel}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Cari kecamatan (mis. Pangalengan, Ciwidey)..."
            placeholderTextColor={COLORS.textMuted}
            value={district}
            onChangeText={setDistrict}
            returnKeyType="search"
            onSubmitEditing={() => fetchFacilities(false, district, selectedType)}
          />
          {district ? (
            <TouchableOpacity
              onPress={() => {
                setDistrict('');
                fetchFacilities(false, '', selectedType);
              }}
            >
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.chipRow}>
          {FACILITY_TYPES.map((ft) => (
            <TouchableOpacity
              key={ft.key}
              style={[styles.chip, selectedType === ft.key && styles.chipActive]}
              onPress={() => handleSelectType(ft.key)}
            >
              <Text style={[styles.chipText, selectedType === ft.key && styles.chipTextActive]}>
                {ft.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {fromCache ? (
          <View style={styles.cacheBanner}>
            <Ionicons name="cloud-offline-outline" size={15} color={COLORS.warning} />
            <Text style={styles.cacheBannerText}>
              Mode luring: menampilkan data faskes dari cache lokal perangkat.
            </Text>
          </View>
        ) : null}
      </View>

      {/* Content states */}
      {loading && !refreshing ? (
        <LoadingView message="Memuat daftar faskes & skor kesiapan..." />
      ) : error ? (
        <ErrorView message={error} onRetry={() => fetchFacilities(false)} />
      ) : facilities.length === 0 ? (
        <EmptyView
          icon="medkit-outline"
          title="Faskes Tidak Ditemukan"
          description="Coba ubah filter kecamatan atau tipe fasilitas kesehatan."
          actionLabel="Reset Filter"
          onAction={() => {
            setDistrict('');
            setSelectedType('');
            fetchFacilities(false, '', '');
          }}
        />
      ) : (
        <FlatList
          data={facilities}
          keyExtractor={(item) => item.id}
          renderItem={renderFacilityCard}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchFacilities(true)}
              colors={[COLORS.primary]}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  filterPanel: {
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: COLORS.onPrimary,
  },
  cacheBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.warningBg,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    marginTop: 10,
  },
  cacheBannerText: {
    fontSize: 12,
    color: COLORS.warning,
    fontWeight: '500',
  },
  listContent: {
    padding: SPACING.md,
    paddingBottom: 28,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
    ...SHADOW.card,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  facilityName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  facilityMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  scorePill: {
    backgroundColor: COLORS.primaryContainer,
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
  },
  scoreText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.onPrimaryContainer,
  },
  scoreLabel: {
    fontSize: 10,
    color: COLORS.primary,
    fontWeight: '600',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    gap: 8,
    flexWrap: 'wrap',
  },
  hoursText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  servicesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  serviceTag: {
    backgroundColor: COLORS.surfaceVariant,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
  },
  serviceTagText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  detailLink: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
});
