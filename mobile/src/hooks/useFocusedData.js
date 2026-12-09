import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

// Ignore results from an older filter, refresh, or screen that has lost focus.
export function useFocusedData(load) {
  const sequence = useRef(0);
  const [state, setState] = useState({ data: null, loading: true, refreshing: false, error: '' });
  const run = useCallback(
    async (refresh = false) => {
      const id = ++sequence.current;
      setState((previous) => ({ ...previous, error: '', loading: !refresh, refreshing: refresh }));
      try {
        const data = await load();
        if (id === sequence.current)
          setState({ data, error: '', loading: false, refreshing: false });
      } catch (error) {
        if (id === sequence.current)
          setState({
            data: null,
            error: error.message || 'Gagal memuat data.',
            loading: false,
            refreshing: false,
          });
      }
    },
    [load]
  );
  useFocusEffect(
    useCallback(() => {
      run();
      return () => {
        sequence.current += 1;
      };
    }, [run])
  );
  return { ...state, retry: () => run(), refresh: () => run(true) };
}
