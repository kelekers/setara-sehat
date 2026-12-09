import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL, API_TIMEOUT_MS } from '../config/api';

export class ApiError extends Error {
  constructor(message, status = 0, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

let authToken = null;
let onUnauthorizedCallback = null;

export function extractRetryAfter(response) {
  return (
    response?.headers?.get?.('Retry-After') ??
    response?.headers?.get?.('retry-after') ??
    response?.headers?.['Retry-After'] ??
    response?.headers?.['retry-after'] ??
    null
  );
}

export function parseRetryAfterSeconds(retryAfterHeader, nowMs = Date.now()) {
  const raw = retryAfterHeader == null ? '' : String(retryAfterHeader).trim();
  if (!raw) return 0;
  if (/^\d+$/.test(raw)) {
    const seconds = Number(raw);
    return Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  }
  const parsedMs = Date.parse(raw);
  if (Number.isFinite(parsedMs)) {
    const diffSeconds = Math.ceil((parsedMs - nowMs) / 1000);
    return diffSeconds > 0 ? diffSeconds : 0;
  }
  return 0;
}

export function formatRateLimitMessage(retryAfterHeader, nowMs = Date.now()) {
  const seconds = parseRetryAfterSeconds(retryAfterHeader, nowMs);
  if (seconds > 0) {
    return `Permintaan terlalu cepat. Tunggu ${seconds} detik lalu coba lagi.`;
  }
  return 'Permintaan terlalu cepat. Tunggu beberapa detik lalu coba lagi.';
}

export function serializeCachePayload(payload, cachedAt = new Date().toISOString()) {
  return JSON.stringify({
    __setarasehat_cache: true,
    cachedAt,
    payload,
  });
}

export function deserializeCachePayload(raw) {
  const parsed = JSON.parse(raw);
  if (
    parsed &&
    typeof parsed === 'object' &&
    parsed.__setarasehat_cache === true &&
    Object.prototype.hasOwnProperty.call(parsed, 'payload')
  ) {
    return {
      payload: parsed.payload,
      cachedAt: typeof parsed.cachedAt === 'string' ? parsed.cachedAt : null,
    };
  }
  return { payload: parsed, cachedAt: null };
}

export function setAuthToken(token) {
  authToken = token || null;
}

export function getAuthToken() {
  return authToken;
}

export function setUnauthorizedHandler(callback) {
  onUnauthorizedCallback = callback;
}

async function request(path, options = {}) {
  if (!/^https?:\/\/[^/\s]+/i.test(BASE_URL)) {
    throw new ApiError('Alamat API belum diatur. Isi EXPO_PUBLIC_API_URL di mobile/.env.local lalu muat ulang aplikasi.');
  }
  const {
    method = 'GET',
    body = null,
    headers = {},
    timeoutMs = API_TIMEOUT_MS,
    requireAuth = false,
  } = options;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const finalHeaders = {
    Accept: 'application/json',
    ...headers,
  };

  if (body !== null) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  const requestToken = authToken;
  if (requireAuth && requestToken) {
    finalHeaders.Authorization = `Bearer ${requestToken}`;
  } else if (requireAuth) {
    clearTimeout(timer);
    throw new ApiError('Sesi login tidak ditemukan. Silakan masuk kembali.', 401);
  }

  try {
    const response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: finalHeaders,
      body: body !== null ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const text = await response.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      throw new ApiError('Server tidak mengirim data SetaraSehat. Periksa alamat API dan coba lagi.', response.status);
    }

    if (!response.ok) {
      if (response.status === 401 && requireAuth && requestToken === authToken && onUnauthorizedCallback) {
        onUnauthorizedCallback();
      }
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
        `Permintaan gagal dengan kode ${response.status}.`;
      throw new ApiError(
        typeof message === 'string' ? message : 'Data belum sesuai. Periksa kembali isian formulir.',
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
      throw new ApiError('Koneksi ke server melebihi batas waktu. Coba lagi nanti.', 408);
    }
    throw new ApiError(
      'Server SetaraSehat tidak terjangkau. Periksa koneksi dan alamat API, lalu coba lagi.',
      0
    );
  } finally {
    clearTimeout(timer);
  }
}

const CACHE_KEYS = {
  ARTICLES: '@setarasehat_cache_articles',
  FACILITIES: '@setarasehat_cache_facilities',
};

async function readList(path, cacheKey) {
  try {
    const data = await request(path);
    if (!Array.isArray(data)) throw new ApiError('Format daftar dari server belum sesuai.', 502);
    if (cacheKey) {
      await AsyncStorage.setItem(cacheKey, serializeCachePayload(data)).catch(() => {});
    }
    return { data, fromCache: false };
  } catch (error) {
    if (
      cacheKey &&
      (error.status === 0 || error.status === 408 || error.status === 429 || error.status >= 500)
    ) {
      const cached = await AsyncStorage.getItem(cacheKey).catch(() => null);
      if (cached) {
        try {
          const { payload: data, cachedAt } = deserializeCachePayload(cached);
          if (Array.isArray(data)) {
            return {
              data,
              fromCache: true,
              ...(cachedAt ? { cachedAt } : {}),
              ...(error.status === 429 ? { notice: error.message } : {}),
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

const ApiService = {
  setAuthToken,
  getAuthToken,
  setUnauthorizedHandler,
  request,

  // System
  healthCheck() {
    return request('/api/health');
  },

  // Identity & Auth
  login(email, password) {
    return request('/api/auth/login', {
      method: 'POST',
      body: { email: email.trim(), password },
    });
  },

  register(full_name, email, password) {
    return request('/api/auth/register', {
      method: 'POST',
      body: { full_name: full_name.trim(), email: email.trim(), password },
    });
  },

  getMe() {
    return request('/api/auth/me', { requireAuth: true });
  },

  // Curation: Articles (with offline cache fallback for pelosok)
  async getArticles(topic = '') {
    const query = topic && topic.trim() ? `?topic=${encodeURIComponent(topic.trim())}` : '';
    return readList(`/api/articles${query}`, query ? null : CACHE_KEYS.ARTICLES);
  },

  // Curation: Facilities (with offline cache fallback)
  async getFacilities({ district = '', type = '', bbox = '' } = {}) {
    const params = new URLSearchParams();
    if (district && district.trim()) params.append('district', district.trim());
    if (type && type.trim()) params.append('type', type.trim());
    if (bbox && bbox.trim()) params.append('bbox', bbox.trim());
    const qs = params.toString();
    const path = qs ? `/api/facilities?${qs}` : '/api/facilities';

    return readList(path, qs ? null : CACHE_KEYS.FACILITIES);
  },

  submitFacilityConfirmation(facilityId, payload) {
    return request(`/api/facilities/${encodeURIComponent(facilityId)}/confirmations`, {
      method: 'POST',
      body: payload,
      requireAuth: true,
    });
  },

  // Wellbeing: Profile & Daily Logs
  getWellbeingProfile() {
    return request('/api/wellbeing/profile', { requireAuth: true });
  },

  updateWellbeingProfile(payload) {
    return request('/api/wellbeing/profile', {
      method: 'PUT',
      body: payload,
      requireAuth: true,
    });
  },

  getDailyLogs() {
    return request('/api/wellbeing/logs', { requireAuth: true });
  },

  createDailyLog(payload) {
    return request('/api/wellbeing/logs', {
      method: 'POST',
      body: payload,
      requireAuth: true,
    });
  },
};

export default ApiService;
