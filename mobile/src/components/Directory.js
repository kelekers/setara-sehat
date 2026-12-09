import React from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Choices, SearchField } from './Controls';
import { EmptyView, ErrorView, LoadingView } from './StateViews';
import { COLORS, ui } from '../theme/colors';

export default function Directory({
  title,
  query,
  onQuery,
  searchLabel,
  searchMaxLength,
  filterLabel,
  options,
  selected,
  onSelect,
  banner = null,
  result,
  items,
  noun,
  renderItem,
}) {
  const { data, error, loading, refreshing, retry, refresh } = result;
  const visible = !error && !loading;
  return (
    <SafeAreaView style={ui.page} edges={['top', 'left', 'right']}>
      <FlatList
        data={visible ? items : []}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[ui.content, { gap: 0 }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[COLORS.primary]} />
        }
        ListHeaderComponent={
          <View style={[ui.group, { paddingBottom: 12 }]}>
            <Text accessibilityRole="header" style={ui.title}>
              {title}
            </Text>
            {banner}
            <SearchField
              label={searchLabel}
              value={query}
              onChange={onQuery}
              maxLength={searchMaxLength}
            />
            <Choices
              horizontal
              options={options}
              label={filterLabel}
              value={selected}
              onChange={onSelect}
            />
            {visible && (
              <Text accessibilityLiveRegion="polite" style={ui.meta}>
                {items.length} {noun}
                {data?.fromCache ? ' · Salinan di perangkat' : ''}
              </Text>
            )}
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <LoadingView />
          ) : error ? (
            <ErrorView message={error} onRetry={retry} />
          ) : (
            <EmptyView
              icon="search-outline"
              title={'Belum ada ' + noun}
              description={
                query || selected
                  ? 'Coba kata kunci atau filter lain.'
                  : 'Data belum tersedia dari SetaraSehat.'
              }
              actionLabel={query || selected ? 'Hapus filter' : 'Muat ulang'}
              onAction={
                query || selected
                  ? () => {
                      onQuery('');
                      onSelect('');
                    }
                  : retry
              }
            />
          )
        }
      />
    </SafeAreaView>
  );
}
