import React from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Choices, Icon, PastelBackdrop, SearchField } from './Controls';
import { EmptyView, ErrorView, LoadingView } from './StateViews';
import { COLORS, TAB_BAR_CLEARANCE, ui } from '../theme/colors';
import { formatCacheTime } from '../utils/format';

export default function Directory({
  title,
  subtitle = '',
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
  emptyDescription = 'Data belum tersedia saat ini.',
  renderItem,
}) {
  const insets = useSafeAreaInsets();
  const { data, error, loading, refreshing, retry, refresh } = result;
  const visible = !error && !loading;
  const cachedTime = formatCacheTime(data?.cachedAt);
  const statusNotice = data?.notice || data?.message || data?.meta?.notice || '';
  const isDegraded = Boolean(data?.meta?.degraded);
  const isCached = Boolean(data?.fromCache);

  return (
    <View style={ui.page}>
      <PastelBackdrop />
      <View collapsable={false} style={styles.foreground}>
        <FlatList
          style={styles.list}
          data={visible ? items : []}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            ui.content,
            {
              gap: 0,
              paddingTop: insets.top + 14,
              paddingBottom: TAB_BAR_CLEARANCE + insets.bottom,
              paddingLeft: insets.left + 20,
              paddingRight: insets.right + 20,
            },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              colors={[COLORS.primary]}
            />
          }
          ListHeaderComponent={
            <View style={[ui.group, { paddingBottom: 14 }]}>
              <View style={ui.tight}>
                <Text accessibilityRole="header" style={ui.title}>
                  {title}
                </Text>
                {Boolean(subtitle) && <Text style={ui.meta}>{subtitle}</Text>}
              </View>
              {banner}
              {visible && (isDegraded || isCached || Boolean(statusNotice)) && (
                <View
                  style={[styles.noticeCard, isDegraded && styles.noticeDegraded]}
                  accessibilityLiveRegion="polite"
                >
                  <View style={ui.row}>
                    <Icon
                      name={isDegraded ? 'alert-circle-outline' : 'cloud-done-outline'}
                      size={16}
                      color={isDegraded ? COLORS.warning : COLORS.primary}
                    />
                    <Text
                      style={[
                        styles.noticeTitle,
                        isDegraded && { color: COLORS.warning },
                        ui.grow,
                      ]}
                    >
                      {isDegraded
                        ? 'Layanan mitra sedang terdegradasi'
                        : isCached
                          ? `Salinan di perangkat${cachedTime ? ` · tersimpan ${cachedTime}` : ''}`
                          : 'Informasi layanan'}
                    </Text>
                  </View>
                  {Boolean(statusNotice) && <Text style={ui.meta}>{statusNotice}</Text>}
                </View>
              )}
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
                  {isCached ? ` · Salinan di perangkat${cachedTime ? ` (${cachedTime})` : ''}` : ''}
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
                  query || selected ? 'Coba kata kunci atau filter lain.' : emptyDescription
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
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  foreground: {
    flex: 1,
    zIndex: 1,
    backgroundColor: 'transparent',
  },
  list: {
    flex: 1,
    width: '100%',
    backgroundColor: 'transparent',
  },
  noticeCard: {
    backgroundColor: COLORS.orchidSoft,
    borderWidth: 1,
    borderColor: COLORS.tintBorder,
    borderRadius: 20,
    padding: 14,
    gap: 4,
  },
  noticeDegraded: {
    backgroundColor: COLORS.warningBg,
    borderColor: COLORS.warningBorder,
  },
  noticeTitle: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '700',
  },
});
