import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  DEFAULT_STALE_TIME_MS,
  getCachedEntry,
  isCacheFresh,
  setCachedEntry,
} from './dataCache';

// Ignore results from an older filter, refresh, or screen that has lost focus.
// Supports in-memory Stale-While-Revalidate (SWR) caching for zero-spinner tab transitions.
export function useFocusedData(load, options = {}) {
  const { cacheKey = null, staleTimeMs = DEFAULT_STALE_TIME_MS } = options;
  const sequence = useRef(0);
  const [state, setState] = useState(() => {
    const cached = getCachedEntry(cacheKey);
    return {
      data: cached ? cached.data : null,
      loading: !cached,
      refreshing: false,
      error: '',
    };
  });

  const run = useCallback(
    async ({ refresh = false, force = false } = {}) => {
      // Sync latest prefetched/shared cache before deciding whether to hit the network.
      const existing = getCachedEntry(cacheKey);
      if (existing && !refresh && !force && isCacheFresh(cacheKey, staleTimeMs)) {
        setState((previous) =>
          previous.data === existing.data && !previous.loading && !previous.error
            ? previous
            : { data: existing.data, error: '', loading: false, refreshing: false }
        );
        return;
      }

      const id = ++sequence.current;
      setState((previous) => {
        const visibleData = previous.data ?? existing?.data ?? null;
        return {
          data: visibleData,
          error: '',
          loading: !refresh && visibleData == null,
          refreshing: Boolean(refresh),
        };
      });

      try {
        const data = await load();
        if (cacheKey) setCachedEntry(cacheKey, data);
        if (id === sequence.current) {
          setState({ data, error: '', loading: false, refreshing: false });
        }
      } catch (error) {
        if (id === sequence.current) {
          setState({
            data: null,
            error: error.message || 'Gagal memuat data.',
            loading: false,
            refreshing: false,
          });
        }
      }
    },
    [load, cacheKey, staleTimeMs]
  );

  useFocusEffect(
    useCallback(() => {
      run({ refresh: false, force: false });
      return () => {
        sequence.current += 1;
      };
    }, [run])
  );

  return {
    ...state,
    retry: () => run({ refresh: false, force: true }),
    refresh: () => run({ refresh: true, force: true }),
  };
}
