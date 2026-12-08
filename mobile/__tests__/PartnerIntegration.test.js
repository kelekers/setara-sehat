function jsonResponse(status, data) {
  return {
    ok: status >= 200 && status < 400,
    status,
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
});
