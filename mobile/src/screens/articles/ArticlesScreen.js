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
import { LoadingView, ErrorView, EmptyView, StatusBadge } from '../../components/StateViews';
import { COLORS, RADIUS, SHADOW, SPACING } from '../../theme/colors';

const TOPICS = [
  { key: '', label: 'Semua' },
  { key: 'demam', label: 'Demam' },
  { key: 'hipertensi', label: 'Hipertensi' },
  { key: 'hidrasi', label: 'Hidrasi' },
];

export default function ArticlesScreen() {
  const [query, setQuery] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('');
  const [articles, setArticles] = useState([]);
  const [fromCache, setFromCache] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchArticles = useCallback(
    async (isRefresh = false, topicValue = query || selectedTopic) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');

      try {
        const res = await ApiService.getArticles(topicValue);
        setArticles(res.data || []);
        setFromCache(Boolean(res.fromCache));
      } catch (err) {
        setError(err?.message || 'Gagal memuat artikel medis terkurasi.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [query, selectedTopic]
  );

  useFocusEffect(
    useCallback(() => {
      fetchArticles(false, query || selectedTopic);
    }, [fetchArticles, query, selectedTopic])
  );

  const handleSelectTopic = (topicKey) => {
    setSelectedTopic(topicKey);
    setQuery('');
    fetchArticles(false, topicKey);
  };

  const renderArticle = ({ item }) => {
    const scorePct = Math.round((item.credibility_score || 0) * 100);
    const updatedDate = item.updated_at ? String(item.updated_at).slice(0, 10) : '-';

    return (
      <View style={styles.card}>
        <View style={styles.cardTopRow}>
          <View style={styles.topicPill}>
            <Text style={styles.topicPillText}>#{item.topic}</Text>
          </View>
          <StatusBadge label={`Kredibilitas ${scorePct}%`} variant="success" />
        </View>

        <Text style={styles.articleTitle}>{item.title}</Text>
        <Text style={styles.articleSummary}>{item.summary}</Text>

        <View style={styles.sourceBox}>
          <Ionicons name="shield-checkmark" size={16} color={COLORS.primary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.sourceLabel}>Sumber Rujukan Resmi</Text>
            <Text style={styles.sourceValue}>{item.reference_source}</Text>
          </View>
          <Text style={styles.dateText}>{updatedDate}</Text>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.filterPanel}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Cari topik penyakit atau gejala (mis. demam)..."
            placeholderTextColor={COLORS.textMuted}
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            onSubmitEditing={() => {
              setSelectedTopic('');
              fetchArticles(false, query);
            }}
          />
          {query ? (
            <TouchableOpacity
              onPress={() => {
                setQuery('');
                fetchArticles(false, selectedTopic);
              }}
            >
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.chipRow}>
          {TOPICS.map((t) => (
            <TouchableOpacity
              key={t.key}
              style={[styles.chip, selectedTopic === t.key && !query && styles.chipActive]}
              onPress={() => handleSelectTopic(t.key)}
            >
              <Text
                style={[
                  styles.chipText,
                  selectedTopic === t.key && !query && styles.chipTextActive,
                ]}
              >
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {fromCache ? (
          <View style={styles.cacheBanner}>
            <Ionicons name="cloud-offline-outline" size={15} color={COLORS.warning} />
            <Text style={styles.cacheBannerText}>
              Mode luring: menampilkan artikel medis dari cache perangkat.
            </Text>
          </View>
        ) : null}
      </View>

      {loading && !refreshing ? (
        <LoadingView message="Memuat artikel medis terverifikasi..." />
      ) : error ? (
        <ErrorView message={error} onRetry={() => fetchArticles(false)} />
      ) : articles.length === 0 ? (
        <EmptyView
          icon="book-outline"
          title="Artikel Tidak Ditemukan"
          description="Belum ada artikel medis terkurasi untuk kata kunci tersebut."
          actionLabel="Tampilkan Semua Artikel"
          onAction={() => {
            setQuery('');
            setSelectedTopic('');
            fetchArticles(false, '');
          }}
        />
      ) : (
        <FlatList
          data={articles}
          keyExtractor={(item) => item.id}
          renderItem={renderArticle}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchArticles(true)}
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
    alignItems: 'center',
    marginBottom: 10,
  },
  topicPill: {
    backgroundColor: COLORS.secondaryContainer,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  topicPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.secondary,
  },
  articleTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
    lineHeight: 22,
    marginBottom: 6,
  },
  articleSummary: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 21,
    marginBottom: 12,
  },
  sourceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.background,
    padding: 10,
    borderRadius: RADIUS.md,
  },
  sourceLabel: {
    fontSize: 10,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  sourceValue: {
    fontSize: 12,
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  dateText: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
});
