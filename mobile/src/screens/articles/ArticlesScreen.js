import React from 'react';
import { Pressable, Text, View } from 'react-native';
import Directory from '../../components/Directory';
import { Icon, Screen } from '../../components/Controls';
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
  const result = useFocusedData(ApiService.getArticles);
  const term = query.trim().toLowerCase();
  const items = (result.data?.data || []).filter(
    (article) =>
      (!topic || article.topic.toLowerCase() === topic) &&
      (article.title.toLowerCase().includes(term) || article.topic.toLowerCase().includes(term))
  );
  return (
    <Directory
      title="Artikel kesehatan"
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
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Baca artikel lengkap"
          onPress={() => navigation.navigate('ArticleDetail', { article: item })}
          style={({ pressed }) => [ui.listRow, pressed && { backgroundColor: COLORS.tint }]}
        >
          <Text style={[ui.meta, ui.accent]}>{titleCase(item.topic)}</Text>
          <View style={ui.row}>
            <Text style={[ui.heading, ui.grow]}>{item.title}</Text>
            <Icon name="chevron-forward" size={18} />
          </View>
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
      <View style={ui.group}>
        <Text style={[ui.meta, ui.accent]}>{titleCase(article.topic)}</Text>
        <Text accessibilityRole="header" style={ui.title}>
          {article.title}
        </Text>
        <Text style={ui.meta}>{formatDate(article.updated_at)}</Text>
      </View>
      <Text selectable style={ui.body}>
        {article.summary}
      </Text>
      <View style={[ui.rule, ui.listRow]}>
        <Text style={ui.label}>Sumber rujukan</Text>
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
