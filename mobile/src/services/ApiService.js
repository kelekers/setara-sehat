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

  if (authToken) {
    finalHeaders.Authorization = `Bearer ${authToken}`;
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
      data = { detail: text };
    }

    if (!response.ok) {
      if (response.status === 401 && onUnauthorizedCallback) {
        onUnauthorizedCallback();
      }
      const message =
        (data && (data.detail || data.message)) ||
        `Permintaan gagal dengan kode ${response.status}.`;
      throw new ApiError(
        typeof message === 'string' ? message : JSON.stringify(message),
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
      'Tidak dapat terhubung ke server SetaraSehat. Periksa koneksi internet Anda.',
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
    try {
      const data = await request(`/api/articles${query}`);
      if (!query) {
        await AsyncStorage.setItem(CACHE_KEYS.ARTICLES, JSON.stringify(data)).catch(() => {});
      }
      return { data, fromCache: false };
    } catch (error) {
      if (!query) {
        const cached = await AsyncStorage.getItem(CACHE_KEYS.ARTICLES).catch(() => null);
        if (cached) {
          return { data: JSON.parse(cached), fromCache: true };
        }
      }
      throw error;
    }
  },

  // Curation: Facilities (with offline cache fallback)
  async getFacilities({ district = '', type = '', bbox = '' } = {}) {
    const params = new URLSearchParams();
    if (district && district.trim()) params.append('district', district.trim());
    if (type && type.trim()) params.append('type', type.trim());
    if (bbox && bbox.trim()) params.append('bbox', bbox.trim());
    const qs = params.toString();
    const path = qs ? `/api/facilities?${qs}` : '/api/facilities';

    try {
      const data = await request(path);
      if (!qs) {
        await AsyncStorage.setItem(CACHE_KEYS.FACILITIES, JSON.stringify(data)).catch(() => {});
      }
      return { data, fromCache: false };
    } catch (error) {
      if (!qs) {
        const cached = await AsyncStorage.getItem(CACHE_KEYS.FACILITIES).catch(() => null);
        if (cached) {
          return { data: JSON.parse(cached), fromCache: true };
        }
      }
      throw error;
    }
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
