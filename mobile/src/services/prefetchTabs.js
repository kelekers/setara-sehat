import ApiService from './ApiService';
import PartnerApiService from './PartnerApiService';
import { CACHE_KEYS, isCacheFresh, setCachedEntry } from '../hooks/dataCache';

const inflight = new Map();

function warmOnce(key, loader) {
  if (isCacheFresh(key) || inflight.has(key)) return;
  const promise = Promise.resolve()
    .then(loader)
    .then((result) => {
      setCachedEntry(key, result);
      return result;
    })
    .catch(() => {
      // Non-blocking background warmup: individual tabs handle errors & retries cleanly if opened.
    })
    .finally(() => {
      inflight.delete(key);
    });
  inflight.set(key, promise);
}

// Quietly warms up secondary tabs right after login so navbar transitions render instantaneously.
export function prefetchSecondaryTabs() {
  warmOnce(CACHE_KEYS.FACILITIES, () => ApiService.getFacilities());
  warmOnce(CACHE_KEYS.ARTICLES, () => ApiService.getArticles());
  warmOnce(CACHE_KEYS.DESTINATIONS, () => PartnerApiService.getDestinations());
  warmOnce(CACHE_KEYS.BANDUNG_MOBILITY, () => PartnerApiService.getBandungMobilitySummary());
}
