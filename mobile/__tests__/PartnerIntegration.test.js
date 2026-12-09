function jsonResponse(status, data, headers = {}) {
  return {
    ok: status >= 200 && status < 400,
    status,
    headers: {
      get: (name) => headers[name] ?? headers[name.toLowerCase()] ?? null,
    },
    text: async () => JSON.stringify(data),
  };
}

describe('PartnerApiService integrasi JejakNusantara', () => {
  const originalEnv = process.env.EXPO_PUBLIC_INTEGRATION_API_URL;
  let AsyncStorage;
  let PartnerApiService;

  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    process.env.EXPO_PUBLIC_INTEGRATION_API_URL = 'https://integration.example.test/';
    global.fetch = jest.fn();
    AsyncStorage = require('@react-native-async-storage/async-storage');
    PartnerApiService = require('../src/services/PartnerApiService').default;
  });

  afterAll(() => {
    process.env.EXPO_PUBLIC_INTEGRATION_API_URL = originalEnv;
  });

  test('getDestinations memotong query q hingga 100 karakter dan menyimpan cache', async () => {
    const longQuery = 'a'.repeat(130);
    const payload = {
      items: [{ id: 'lembah-ranu', name: 'Lembah Ranu', region: 'Lirang', category: 'Alam' }],
      total: 1,
      message: null,
      meta: { source: 'JejakNusantara', cached: false, degraded: false },
    };
    global.fetch.mockResolvedValueOnce(jsonResponse(200, payload));

    const result = await PartnerApiService.getDestinations({ q: longQuery, category: 'Alam' });
    expect(global.fetch).toHaveBeenCalledWith(
      `https://integration.example.test/api/v1/wisata/destinations?q=${'a'.repeat(100)}&category=Alam`,
      expect.objectContaining({ method: 'GET' })
    );
    expect(result).toMatchObject({
      data: payload.items,
      total: 1,
      fromCache: false,
    });
    expect(AsyncStorage.setItem).toHaveBeenCalledTimes(1);
  });

  test('getDestinations memakai cache AsyncStorage saat jaringan gagal', async () => {
    const cachedPayload = {
      items: [{ id: 'padepokan-sora', name: 'Padepokan Sora', region: 'Lirang', category: 'Budaya' }],
      total: 1,
      message: null,
      meta: { source: 'JejakNusantara', cached: false, degraded: false },
    };
    AsyncStorage.getItem.mockResolvedValueOnce(JSON.stringify(cachedPayload));
    global.fetch.mockRejectedValueOnce(new Error('Network error'));

    const result = await PartnerApiService.getDestinations();
    expect(result).toMatchObject({
      data: cachedPayload.items,
      fromCache: true,
    });
  });

  test('getDestinationDetail meneruskan 404 tanpa fallback ke cache dan menolak HTML', async () => {
    AsyncStorage.getItem.mockResolvedValueOnce(JSON.stringify({ id: 'lembah-ranu' }));
    global.fetch.mockResolvedValueOnce(jsonResponse(404, { detail: 'Destinasi tidak ditemukan' }));

    await expect(PartnerApiService.getDestinationDetail('tidak-ada')).rejects.toThrow(
      'Destinasi tidak ditemukan'
    );
    expect(AsyncStorage.getItem).not.toHaveBeenCalled();

    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () => '<html>gateway offline</html>',
    });
    await expect(PartnerApiService.getCulturalStory('tradisi-lentera')).rejects.toThrow(
      'alamat API integrasi'
    );
  });

  test('getCulturalStory mengambil cerita budaya dan mengembalikan fromCache saat server 503', async () => {
    const cachedStory = {
      story: {
        id: 'tradisi-lentera',
        title: 'Tradisi Lentera',
        category: 'Tradisi',
        narrative: 'Kisah lentera.',
        source: 'JejakNusantara',
        destinations: [],
      },
      meta: { source: 'JejakNusantara', cached: false, degraded: false },
    };
    AsyncStorage.getItem.mockResolvedValueOnce(JSON.stringify(cachedStory));
    global.fetch.mockResolvedValueOnce(jsonResponse(503, { detail: 'Upstream sibuk' }));

    const result = await PartnerApiService.getCulturalStory('tradisi-lentera');
    expect(result).toEqual({
      data: cachedStory,
      fromCache: true,
    });
  });

  test('gagal dengan pesan konfigurasi apabila EXPO_PUBLIC_INTEGRATION_API_URL belum diisi', async () => {
    jest.resetModules();
    process.env.EXPO_PUBLIC_INTEGRATION_API_URL = '';
    const UnconfiguredService = require('../src/services/PartnerApiService').default;

    await expect(UnconfiguredService.getDestinations()).rejects.toThrow(
      'EXPO_PUBLIC_INTEGRATION_API_URL'
    );
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('HTTP 429 di PartnerApiService meneruskan Retry-After dan fallback ke cache jika ada', async () => {
    global.fetch.mockResolvedValueOnce(
      jsonResponse(429, { detail: 'Terlalu banyak permintaan' }, { 'Retry-After': '20' })
    );
    await expect(PartnerApiService.getDestinations()).rejects.toMatchObject({
      status: 429,
      message: expect.stringContaining('20 detik'),
    });

    const cached = {
      items: [{ id: 'lembah-ranu', name: 'Lembah Ranu', region: 'Lirang', category: 'Alam' }],
      total: 1,
      message: null,
      meta: { source: 'JejakNusantara', cached: false, degraded: false },
    };
    AsyncStorage.getItem.mockResolvedValueOnce(JSON.stringify(cached));
    global.fetch.mockResolvedValueOnce(jsonResponse(429, { detail: 'Rate limit' }));

    const fallback = await PartnerApiService.getDestinations();
    expect(fallback).toMatchObject({
      data: cached.items,
      fromCache: true,
      message: 'Permintaan terlalu cepat. Tunggu beberapa detik lalu coba lagi.',
    });
  });

  test('getFacilityRouteRisk memanggil Lululala dan menangani mode degraded serta fallback cache', async () => {
    const routeRiskPayload = {
      facility: { id: 'faskes-bandung-rshs', name: 'RSUP Dr. Hasan Sadikin Bandung' },
      origin: { lat: -6.9158, lon: 107.6611, label: 'Titik Asal Pilihan', is_default: false },
      distance_km: 7.1,
      route_risk: {
        risk_level: 'Waspada',
        risk_score: 1.4,
        weather_factor: 0.3,
        matching_mode: 'corridor_fallback',
        causes: [
          {
            id: 7,
            incident_type: 'genangan',
            severity: 3,
            lat: -6.905,
            lon: 107.62,
            confidence_score: 0.72,
            status: 'Aktif',
          },
        ],
      },
      meta: { source: 'Lululala & SetaraSehat', cached: false, degraded: false, notice: null },
    };
    global.fetch.mockResolvedValueOnce(jsonResponse(200, routeRiskPayload));

    const res = await PartnerApiService.getFacilityRouteRisk('faskes-bandung-rshs', {
      originLat: -6.9158,
      originLon: 107.6611,
    });
    expect(global.fetch).toHaveBeenCalledWith(
      'https://integration.example.test/api/v1/mobility/facility-route-risk/faskes-bandung-rshs?origin_lat=-6.9158&origin_lon=107.6611',
      expect.objectContaining({ method: 'GET' })
    );
    expect(res).toEqual({ data: routeRiskPayload, fromCache: false });

    const degradedPayload = {
      facility: { id: 'faskes-bandung-rshs', name: 'RSUP Dr. Hasan Sadikin Bandung' },
      origin: { lat: -6.8915, lon: 107.6107, label: 'ITB Ganesha', is_default: true },
      distance_km: 1.4,
      route_risk: null,
      meta: {
        source: 'Lululala & SetaraSehat',
        cached: false,
        degraded: true,
        notice: 'Layanan Lululala sementara tidak tersedia.',
      },
    };
    global.fetch.mockResolvedValueOnce(jsonResponse(200, degradedPayload));
    await expect(PartnerApiService.getFacilityRouteRisk('faskes-bandung-rshs')).resolves.toEqual({
      data: degradedPayload,
      fromCache: false,
    });

    AsyncStorage.getItem.mockResolvedValueOnce(JSON.stringify(degradedPayload));
    global.fetch.mockRejectedValueOnce(new Error('Offline'));
    await expect(PartnerApiService.getFacilityRouteRisk('faskes-bandung-rshs')).resolves.toEqual({
      data: degradedPayload,
      fromCache: true,
    });
  });

  test('getBandungMobilitySummary menangani hazards kosong normal dan fallback cache', async () => {
    const cleanBandung = {
      city: 'Bandung',
      summary: {
        city: 'Bandung',
        active_hazards: 0,
        easing_hazards: 0,
        active_reports: 1,
        reporters_today: 1,
        weather: { rain_mm: 0, weather_factor: 0, recorded_at: null },
        updated_at: '2026-12-09T13:45:00Z',
      },
      total: 0,
      hazards: [],
      status_label: 'Kondusif / Aman',
      message: 'Jalan Kota Bandung terpantau aman (0 titik rawan aktif).',
      meta: { source: 'Lululala', cached: false, degraded: false, notice: null },
    };
    global.fetch.mockResolvedValueOnce(jsonResponse(200, cleanBandung));

    const summary = await PartnerApiService.getBandungMobilitySummary();
    expect(summary).toEqual({ data: cleanBandung, fromCache: false });

    AsyncStorage.getItem.mockResolvedValueOnce(JSON.stringify(cleanBandung));
    global.fetch.mockResolvedValueOnce(jsonResponse(503, { detail: 'Rate limit nginx' }));
    const cachedSummary = await PartnerApiService.getBandungMobilitySummary();
    expect(cachedSummary).toEqual({ data: cleanBandung, fromCache: true });
  });
});
