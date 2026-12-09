import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  CACHE_KEYS,
  clearAllMemoryCache,
  getCachedEntry,
  invalidateCacheKey,
  isCacheFresh,
  setCachedEntry,
} from '../src/hooks/dataCache';
import ApiService, {
  deserializeCachePayload,
  formatRateLimitMessage,
  parseRetryAfterSeconds,
  serializeCachePayload,
  setAuthToken,
  setUnauthorizedHandler,
} from '../src/services/ApiService';
import {
  describeBandungStatusBadge,
  describeEmptyBandungHazards,
  describeEmptyRouteCauses,
  describeOriginLabel,
  describeRouteMatchingMode,
  describeRouteRiskBadge,
  formatCacheTime,
  getInitials,
} from '../src/utils/format';
import { runGuardedSubmit } from '../src/utils/submitGuard';
import {
  decimalNumber,
  validateDailyLogForm,
  validateFacilityConfirmation,
} from '../src/utils/validation';

function makeResponse(status, data, headers = {}) {
  return {
    ok: status >= 200 && status < 400,
    status,
    headers: {
      get: (name) => headers[name] ?? headers[name.toLowerCase()] ?? null,
    },
    text: async () => JSON.stringify(data),
  };
}

describe('Regresi ketahanan jaringan, sesi, submit ganda, dan presentasi jujur', () => {
  const originalIntegrationUrl = process.env.EXPO_PUBLIC_INTEGRATION_API_URL;

  beforeEach(() => {
    jest.clearAllMocks();
    setAuthToken(null);
    setUnauthorizedHandler(null);
    global.fetch = jest.fn();
  });

  afterAll(() => {
    process.env.EXPO_PUBLIC_INTEGRATION_API_URL = originalIntegrationUrl;
  });

  test('parseRetryAfterSeconds mendukung detik angka, HTTP-date masa depan, dan menolak tanggal lampau', () => {
    const nowMs = Date.parse('2026-12-09T12:00:00Z');
    expect(parseRetryAfterSeconds('45', nowMs)).toBe(45);
    expect(parseRetryAfterSeconds('Wed, 09 Dec 2026 12:00:30 GMT', nowMs)).toBe(30);
    expect(parseRetryAfterSeconds('Wed, 09 Dec 2026 11:59:00 GMT', nowMs)).toBe(0);
    expect(formatRateLimitMessage('Wed, 09 Dec 2026 12:00:18 GMT', nowMs)).toBe(
      'Permintaan terlalu cepat. Tunggu 18 detik lalu coba lagi.'
    );
    expect(formatRateLimitMessage('invalid-header', nowMs)).toBe(
      'Permintaan terlalu cepat. Tunggu beberapa detik lalu coba lagi.'
    );
  });

  test('cache envelope menyimpan cachedAt dan tetap kompatibel dengan cache format lama', async () => {
    const sample = [{ id: 'faskes-bandung-rshs', name: 'RSUP Dr. Hasan Sadikin Bandung' }];
    const savedAt = '2026-12-09T08:15:00.000Z';
    const serialized = serializeCachePayload(sample, savedAt);
    expect(deserializeCachePayload(serialized)).toEqual({ payload: sample, cachedAt: savedAt });
    expect(deserializeCachePayload(JSON.stringify(sample))).toEqual({
      payload: sample,
      cachedAt: null,
    });

    AsyncStorage.getItem.mockResolvedValueOnce(serialized);
    const abortErr = new Error('Aborted');
    abortErr.name = 'AbortError';
    global.fetch.mockRejectedValueOnce(abortErr);

    const res = await ApiService.getFacilities();
    expect(res).toEqual({
      data: sample,
      fromCache: true,
      cachedAt: savedAt,
    });
    expect(formatCacheTime(savedAt, new Date(savedAt))).toContain('pukul');
  });

  test('timeout tanpa cache menghasilkan ApiError 408 dengan pesan bahasa Indonesia jelas', async () => {
    AsyncStorage.getItem.mockResolvedValueOnce(null);
    const abortErr = new Error('Timeout');
    abortErr.name = 'AbortError';
    global.fetch.mockRejectedValueOnce(abortErr);

    await expect(ApiService.getArticles()).rejects.toMatchObject({
      status: 408,
      message: expect.stringContaining('melebihi batas waktu'),
    });
  });

  test('401 terlambat dari token akun lama tidak mengeluarkan akun baru yang sedang aktif', async () => {
    const onUnauthorized = jest.fn();
    setUnauthorizedHandler(onUnauthorized);
    setAuthToken('token-akun-A');

    let resolveOldFetch;
    global.fetch.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveOldFetch = resolve;
      })
    );

    const pendingOldRequest = ApiService.getMe();
    // Pengguna berpindah akun sebelum respons lama tiba
    setAuthToken('token-akun-B');
    resolveOldFetch(makeResponse(401, { detail: 'Token akun A kedaluwarsa' }));

    await expect(pendingOldRequest).rejects.toThrow('Token akun A kedaluwarsa');
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  test('runGuardedSubmit mencegah submit ganda sinkron dan membuka kunci kembali setelah gagal', async () => {
    const lockRef = { current: false };
    let resolveTask;
    const task = jest.fn(
      () =>
        new Promise((resolve) => {
          resolveTask = resolve;
        })
    );

    const p1 = runGuardedSubmit(lockRef, task);
    const p2 = runGuardedSubmit(lockRef, task);
    const p3 = runGuardedSubmit(lockRef, task);

    expect(task).toHaveBeenCalledTimes(1);
    await expect(p2).resolves.toEqual({ skipped: true, value: undefined });
    await expect(p3).resolves.toEqual({ skipped: true, value: undefined });

    resolveTask('ok');
    await expect(p1).resolves.toEqual({ skipped: false, value: 'ok' });
    expect(lockRef.current).toBe(false);

    // Pastikan kunci dilepas meski task melempar error
    await expect(
      runGuardedSubmit(lockRef, async () => {
        throw new Error('Server error');
      })
    ).rejects.toThrow('Server error');
    expect(lockRef.current).toBe(false);
  });

  test('validasi angka desimal Indonesia, batas ekstrem, dan konfirmasi faskes', () => {
    expect(decimalNumber('1,75')).toBe(1.75);
    expect(decimalNumber('2.5')).toBe(2.5);
    expect(Number.isNaN(decimalNumber('   '))).toBe(true);
    expect(Number.isNaN(decimalNumber('1,2,3'))).toBe(true);

    const boundaryValid = validateDailyLogForm({
      activity_min: '600',
      water_liters: '10',
      sleep_hours: '24',
      symptom: 'a'.repeat(120),
      local_temp_c: '-10',
      local_aqi: '500',
    });
    expect(boundaryValid.isValid).toBe(true);

    const boundaryInvalid = validateDailyLogForm({
      activity_min: '601',
      water_liters: '10,1',
      sleep_hours: '24,5',
      symptom: 'a'.repeat(121),
      local_temp_c: '61',
      local_aqi: '501',
    });
    expect(boundaryInvalid.isValid).toBe(false);
    expect(Object.keys(boundaryInvalid.errors)).toHaveLength(6);

    const invalidConf = validateFacilityConfirmation({
      is_open: null,
      queue_level: '',
      note: 'x'.repeat(251),
    });
    expect(invalidConf.isValid).toBe(false);
    expect(invalidConf.errors.is_open).toBeDefined();
    expect(invalidConf.errors.queue_level).toBeDefined();
    expect(invalidConf.errors.note).toBeDefined();
  });

  test('membedakan hasil integrasi kosong normal vs layanan mitra mati (503 tanpa cache)', async () => {
    expect(describeBandungStatusBadge('Kondusif / Aman', 0)).toBe('Belum ada laporan aktif');
    expect(describeEmptyBandungHazards({ summary: { active_hazards: 0 }, total: 0 })).toContain(
      'Belum ada laporan gangguan jalan aktif'
    );
    expect(describeRouteMatchingMode('corridor_fallback')).toBe('Estimasi koridor (radius 500 m)');
    expect(describeRouteMatchingMode('segments')).toBe('Analisis segmen jalur');
    expect(describeRouteRiskBadge('Aman', 0)).toBe('Rendah (tanpa laporan cocok)');
    expect(describeEmptyRouteCauses()).toContain('bukan jaminan rute bebas hambatan');
    expect(describeOriginLabel({ is_default: true, label: 'ITB Ganesha' }, 'ITB Ganesha')).toBe(
      'Titik asal contoh (bawaan): ITB Ganesha'
    );
    expect(describeOriginLabel({ is_default: false, label: 'Antapani' }, 'Antapani')).toBe(
      'Titik asal contoh (pilihan): Antapani'
    );
    expect(getInitials('Warga Pangalengan (Demo)')).toBe('WP');
    expect(getInitials('Rafif Azis')).toBe('RA');
    expect(getInitials('')).toBe('SS');

    // Simulasi mitra mati (503) tanpa cache harus melempar ApiError, bukan mengembalikan kosong diam-diam
    jest.resetModules();
    process.env.EXPO_PUBLIC_INTEGRATION_API_URL = 'https://integration.example.test';
    const FreshStorage = require('@react-native-async-storage/async-storage');
    const FreshPartnerApiService = require('../src/services/PartnerApiService').default;
    FreshStorage.getItem.mockResolvedValueOnce(null);
    global.fetch.mockResolvedValueOnce(makeResponse(503, { detail: 'Mitra tidak tersedia' }));
    await expect(FreshPartnerApiService.getBandungMobilitySummary()).rejects.toMatchObject({
      status: 503,
      message: 'Mitra tidak tersedia',
    });
  });

  test('dataCache SWR mendukung TTL segar, invalidasi pasca-mutasi, dan bersih total saat logout', () => {
    clearAllMemoryCache();
    const t0 = 1_700_000_000_000;
    setCachedEntry(CACHE_KEYS.PROFILE, { district: 'Pangalengan' }, t0);

    expect(getCachedEntry(CACHE_KEYS.PROFILE)?.data).toEqual({ district: 'Pangalengan' });
    expect(isCacheFresh(CACHE_KEYS.PROFILE, 30000, t0 + 10000)).toBe(true);
    expect(isCacheFresh(CACHE_KEYS.PROFILE, 30000, t0 + 35000)).toBe(false);

    // Invalidasi mempertahankan data lama untuk tampilan instan tetapi menandai perlu refresh
    invalidateCacheKey(CACHE_KEYS.PROFILE);
    expect(getCachedEntry(CACHE_KEYS.PROFILE)?.data).toEqual({ district: 'Pangalengan' });
    expect(isCacheFresh(CACHE_KEYS.PROFILE, 30000, t0 + 1000)).toBe(false);

    // Logout / ganti akun membersihkan seluruh cache memori privat
    clearAllMemoryCache();
    expect(getCachedEntry(CACHE_KEYS.PROFILE)).toBeNull();
  });
});
