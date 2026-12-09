import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Directory from '../../components/Directory';
import { Icon, Screen } from '../../components/Controls';
import { CACHE_KEYS } from '../../hooks/dataCache';
import { useFocusedData } from '../../hooks/useFocusedData';
import ApiService from '../../services/ApiService';
import { COLORS, ui } from '../../theme/colors';
import { formatDate, formatNumber, titleCase } from '../../utils/format';

const topics = [
  ['', 'Semua'],
  ['demam', 'Demam'],
  ['hipertensi', 'Hipertensi'],
  ['hidrasi', 'Hidrasi'],
];

export default function ArticlesScreen({ navigation, route }) {
  const { search: query = '', topic = '' } = route.params || {};
  const result = useFocusedData(ApiService.getArticles, { cacheKey: CACHE_KEYS.ARTICLES });
  const term = query.trim().toLowerCase();
  const items = (result.data?.data || []).filter(
    (article) =>
      (!topic || article.topic.toLowerCase() === topic) &&
      (article.title.toLowerCase().includes(term) || article.topic.toLowerCase().includes(term))
  );
  return (
    <Directory
      title="Artikel Kesehatan"
      subtitle="Panduan kesehatan terkurasi yang tetap dapat dibaca saat koneksi lemah."
      query={query}
      onQuery={(search) => navigation.setParams({ search })}
      searchLabel="Cari judul atau topik"
      filterLabel="Topik artikel"
      options={topics}
      selected={topic}
      onSelect={(value) => navigation.setParams({ topic: value })}
      result={result}
      items={items}
      noun="artikel"
      emptyDescription="Artikel kesehatan belum tersedia dari SetaraSehat."
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Baca artikel lengkap"
          onPress={() => navigation.navigate('ArticleDetail', { article: item })}
          style={({ pressed }) => [ui.listCard, pressed && styles.pressed]}
        >
          <View style={ui.rowBetween}>
            <Text style={styles.topicPill}>{titleCase(item.topic)}</Text>
            <View style={styles.arrowCircle}>
              <Icon name="chevron-forward" size={15} color={COLORS.primary} />
            </View>
          </View>
          <Text style={ui.heading}>{item.title}</Text>
          <Text numberOfLines={2} style={ui.body}>
            {item.summary}
          </Text>
          <Text style={ui.meta}>
            {item.reference_source} · {formatDate(item.updated_at)}
          </Text>
        </Pressable>
      )}
    />
  );
}

export function ArticleDetailScreen({ route }) {
  const { article } = route.params;
  return (
    <Screen>
      <View style={ui.heroCard}>
        <Text style={styles.topicPill}>{titleCase(article.topic)}</Text>
        <Text accessibilityRole="header" style={ui.title}>
          {article.title}
        </Text>
        <Text style={ui.meta}>Diperbarui {formatDate(article.updated_at)}</Text>
      </View>

      <View style={ui.card}>
        <Text selectable style={ui.body}>
          {article.summary}
        </Text>
      </View>

      <View style={ui.card}>
        <View style={ui.row}>
          <View style={styles.sourceIcon}>
            <Icon name="shield-checkmark-outline" size={18} color={COLORS.primary} />
          </View>
          <Text style={ui.label}>Sumber rujukan terkurasi</Text>
        </View>
        <Text selectable style={ui.body}>
          {article.reference_source}
        </Text>
        {typeof article.credibility_score === 'number' && (
          <Text style={ui.meta}>
            Skor kurasi SetaraSehat · {formatNumber(article.credibility_score * 100)}%
          </Text>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topicPill: {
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
  sourceIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.orchidSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { backgroundColor: COLORS.orchidSoft },
});
