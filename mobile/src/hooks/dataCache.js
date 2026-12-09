// Lightweight in-memory Stale-While-Revalidate (SWR) cache for instant tab switching.
// Cleared completely on logout / 401 / account switch in AuthContext so private data never leaks.

const store = new Map();

export const CACHE_KEYS = {
  HOME: 'home',
  PROFILE: 'profile',
  FACILITIES: 'facilities',
  BANDUNG_MOBILITY: 'bandung-mobility',
  DESTINATIONS: 'destinations',
  ARTICLES: 'articles',
};

export const DEFAULT_STALE_TIME_MS = 30000;

export function getCachedEntry(key) {
  if (!key) return null;
  return store.get(key) || null;
}

export function setCachedEntry(key, data, updatedAt = Date.now()) {
  if (!key) return;
  store.set(key, { data, updatedAt });
}

export function isCacheFresh(key, staleTimeMs = DEFAULT_STALE_TIME_MS, now = Date.now()) {
  const entry = getCachedEntry(key);
  if (!entry) return false;
  return now - entry.updatedAt < staleTimeMs;
}

export function invalidateCacheKey(key) {
  if (!key) return;
  const entry = store.get(key);
  if (entry) {
    // Keep last visible data for smooth transition, but mark updatedAt=0 so next focus refreshes live.
    store.set(key, { data: entry.data, updatedAt: 0 });
  }
}

export function clearAllMemoryCache() {
  store.clear();
}
