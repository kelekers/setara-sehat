import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_TIMEOUT_MS, INTEGRATION_BASE_URL, isValidHttpUrl } from '../config/api';
import {
  ApiError,
  deserializeCachePayload,
  extractRetryAfter,
  formatRateLimitMessage,
  parseRetryAfterSeconds,
  serializeCachePayload,
} from './ApiService';

// Open-Meteo is a public weather service used for local temperature context.
const coordinates = {
  pangalengan: [-7.1765, 107.5682],
  ciwidey: [-7.0921, 107.4608],
  coblong: [-6.8842, 107.6145],
  sukajadi: [-6.8986, 107.5989],
};

const MAX_QUERY_LENGTH = 100;

const INTEGRATION_CACHE_KEYS = {
  DESTINATIONS: '@setarasehat_cache_wisata_destinations',
  DESTINATION_DETAIL_PREFIX: '@setarasehat_cache_wisata_destination:',
  STORY_DETAIL_PREFIX: '@setarasehat_cache_wisata_story:',
  FACILITY_ROUTE_RISK_PREFIX: '@setarasehat_cache_lululala_route_risk:',
  BANDUNG_SUMMARY: '@setarasehat_cache_lululala_bandung_summary',
};

export function sanitizeIntegrationQuery(value = '') {
  return String(value ?? '').trim().slice(0, MAX_QUERY_LENGTH);
}

async function requestIntegration(path, timeoutMs = API_TIMEOUT_MS) {
  if (!isValidHttpUrl(INTEGRATION_BASE_URL)) {
    const error = new ApiError(
      'Alamat API integrasi belum diatur. Isi EXPO_PUBLIC_INTEGRATION_API_URL di mobile/.env.local lalu muat ulang aplikasi.'
    );
    error.isConfigError = true;
    throw error;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${INTEGRATION_BASE_URL}${path}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    const text =
      typeof response.text === 'function'
        ? await response.text()
        : JSON.stringify(await response.json());

    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      throw new ApiError(
        'Server integrasi tidak mengirim data yang valid. Periksa alamat API integrasi dan coba lagi.',
        response.status
      );
    }

    if (!response.ok) {
      if (response.status === 429) {
        const retryAfter = extractRetryAfter(response);
        const retryAfterSeconds = parseRetryAfterSeconds(retryAfter);
        const rateLimitError = new ApiError(formatRateLimitMessage(retryAfter), 429, data);
        rateLimitError.retryAfter = retryAfter;
        rateLimitError.retryAfterSeconds = retryAfterSeconds;
        throw rateLimitError;
      }
      const message =
        (data && (data.detail || data.message)) ||
        `Permintaan ke layanan integrasi gagal dengan kode ${response.status}.`;
      throw new ApiError(
        typeof message === 'string'
          ? message
          : 'Permintaan data belum sesuai. Periksa kembali parameter pencarian.',
        response.status,
        data
      );
    }

    return data;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err && err.name === 'AbortError') {
      throw new ApiError('Koneksi ke server integrasi melebihi batas waktu. Coba lagi nanti.', 408);
    }
    throw new ApiError(
      'Server integrasi tidak terjangkau. Periksa koneksi dan alamat API, lalu coba lagi.',
      0
    );
  } finally {
    clearTimeout(timer);
  }
}

async function readIntegrationWithCache(path, cacheKey, isValidPayload) {
  try {
    const payload = await requestIntegration(path);
    if (!isValidPayload(payload)) {
      throw new ApiError('Format data dari layanan integrasi belum sesuai.', 502);
    }
    if (cacheKey) {
      await AsyncStorage.setItem(cacheKey, serializeCachePayload(payload)).catch(() => {});
    }
    return { payload, fromStorage: false, cachedAt: null, rateLimitedNotice: null };
  } catch (error) {
    if (
      !error.isConfigError &&
      cacheKey &&
      (error.status === 0 || error.status === 408 || error.status === 429 || error.status >= 500)
    ) {
      const cached = await AsyncStorage.getItem(cacheKey).catch(() => null);
      if (cached) {
        try {
          const { payload, cachedAt } = deserializeCachePayload(cached);
          if (isValidPayload(payload)) {
            return {
              payload,
              fromStorage: true,
              cachedAt,
              rateLimitedNotice: error.status === 429 ? error.message : null,
            };
          }
        } catch {
          // A damaged cache must not hide the original connection error.
        }
      }
    }
    throw error;
  }
}

const PartnerApiService = {
  async getLocalEnvironmentInfo(district = '') {
    const key = district
      .trim()
      .toLowerCase()
      .replace(/^kec(?:amatan|\.)?\s+/, '');
    const coords = Object.hasOwn(coordinates, key) ? coordinates[key] : null;
    if (!coords) return { temperatureC: null };
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const url =
        'https://api.open-meteo.com/v1/forecast?latitude=' +
        coords[0] +
        '&longitude=' +
        coords[1] +
        '&current=temperature_2m';
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) return { temperatureC: null };
      const weather = await response.json();
      const temperature = weather.current?.temperature_2m;
      return { temperatureC: Number.isFinite(temperature) ? temperature : null };
    } catch {
      return { temperatureC: null };
    } finally {
      clearTimeout(timer);
    }
  },

  async getDestinations({ q = '', region = '', category = '' } = {}) {
    const cleanQ = sanitizeIntegrationQuery(q);
    const cleanRegion = sanitizeIntegrationQuery(region);
    const cleanCategory = sanitizeIntegrationQuery(category);

    const params = new URLSearchParams();
    if (cleanQ) params.append('q', cleanQ);
    if (cleanRegion) params.append('region', cleanRegion);
    if (cleanCategory) params.append('category', cleanCategory);

    const qs = params.toString();
    const path = qs ? `/api/v1/wisata/destinations?${qs}` : '/api/v1/wisata/destinations';
    const cacheKey = qs
      ? `${INTEGRATION_CACHE_KEYS.DESTINATIONS}:${qs}`
      : INTEGRATION_CACHE_KEYS.DESTINATIONS;

    const { payload, fromStorage, cachedAt, rateLimitedNotice } = await readIntegrationWithCache(
      path,
      cacheKey,
      (data) => Boolean(data && typeof data === 'object' && Array.isArray(data.items))
    );

    return {
      data: payload.items,
      total: typeof payload.total === 'number' ? payload.total : payload.items.length,
      message: rateLimitedNotice || payload.message || null,
      meta: payload.meta || null,
      fromCache: Boolean(fromStorage || payload.meta?.cached || payload.meta?.degraded),
      ...(cachedAt ? { cachedAt } : {}),
    };
  },

  async getDestinationDetail(destinationId) {
    const cleanId = sanitizeIntegrationQuery(destinationId);
    if (!cleanId) {
      throw new ApiError('ID destinasi tidak valid.', 400);
    }
    const path = `/api/v1/wisata/destinations/${encodeURIComponent(cleanId)}`;
    const cacheKey = `${INTEGRATION_CACHE_KEYS.DESTINATION_DETAIL_PREFIX}${cleanId}`;

    const { payload, fromStorage, cachedAt, rateLimitedNotice } = await readIntegrationWithCache(
      path,
      cacheKey,
      (data) => Boolean(data && typeof data === 'object' && typeof data.id === 'string')
    );

    return {
      data: payload,
      fromCache: Boolean(fromStorage || payload.meta?.cached),
      ...(cachedAt ? { cachedAt } : {}),
      ...(rateLimitedNotice ? { notice: rateLimitedNotice } : {}),
    };
  },

  async getCulturalStory(storyId) {
    const cleanId = sanitizeIntegrationQuery(storyId);
    if (!cleanId) {
      throw new ApiError('ID cerita budaya tidak valid.', 400);
    }
    const path = `/api/v1/wisata/stories/${encodeURIComponent(cleanId)}`;
    const cacheKey = `${INTEGRATION_CACHE_KEYS.STORY_DETAIL_PREFIX}${cleanId}`;

    const { payload, fromStorage, cachedAt, rateLimitedNotice } = await readIntegrationWithCache(
      path,
      cacheKey,
      (data) =>
        Boolean(
          data &&
            typeof data === 'object' &&
            data.story &&
            typeof data.story === 'object' &&
            typeof data.story.id === 'string'
        )
    );

    return {
      data: payload,
      fromCache: Boolean(fromStorage || payload.meta?.cached),
      ...(cachedAt ? { cachedAt } : {}),
      ...(rateLimitedNotice ? { notice: rateLimitedNotice } : {}),
    };
  },

  async getFacilityRouteRisk(facilityId, { originLat, originLon } = {}) {
    const cleanId = sanitizeIntegrationQuery(facilityId);
    if (!cleanId) {
      throw new ApiError('ID fasilitas tidak valid.', 400);
    }

    const hasOrigin = Number.isFinite(originLat) && Number.isFinite(originLon);
    const params = new URLSearchParams();
    if (hasOrigin) {
      params.append('origin_lat', String(originLat));
      params.append('origin_lon', String(originLon));
    }

    const qs = params.toString();
    const encodedId = encodeURIComponent(cleanId);
    const path = qs
      ? `/api/v1/mobility/facility-route-risk/${encodedId}?${qs}`
      : `/api/v1/mobility/facility-route-risk/${encodedId}`;
    const originKey = hasOrigin ? `${originLat},${originLon}` : 'default';
    const cacheKey = `${INTEGRATION_CACHE_KEYS.FACILITY_ROUTE_RISK_PREFIX}${cleanId}:${originKey}`;

    const { payload, fromStorage, cachedAt, rateLimitedNotice } = await readIntegrationWithCache(
      path,
      cacheKey,
      (data) => Boolean(data && typeof data === 'object' && data.facility && data.meta)
    );

    return {
      data: payload,
      fromCache: Boolean(fromStorage || payload.meta?.cached),
      ...(cachedAt ? { cachedAt } : {}),
      ...(rateLimitedNotice ? { notice: rateLimitedNotice } : {}),
    };
  },

  async getBandungMobilitySummary() {
    const { payload, fromStorage, cachedAt, rateLimitedNotice } = await readIntegrationWithCache(
      '/api/v1/mobility/bandung-summary',
      INTEGRATION_CACHE_KEYS.BANDUNG_SUMMARY,
      (data) => Boolean(data && typeof data === 'object' && data.meta && Array.isArray(data.hazards))
    );

    return {
      data: payload,
      fromCache: Boolean(fromStorage || payload.meta?.cached),
      ...(cachedAt ? { cachedAt } : {}),
      ...(rateLimitedNotice ? { notice: rateLimitedNotice } : {}),
    };
  },
};

export default PartnerApiService;
