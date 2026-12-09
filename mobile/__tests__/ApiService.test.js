import AsyncStorage from '@react-native-async-storage/async-storage';
import ApiService, {
  ApiError,
  setAuthToken,
  setUnauthorizedHandler,
} from '../src/services/ApiService';
import PartnerApiService from '../src/services/PartnerApiService';

function response(status, data, headers = {}) {
  return {
    ok: status < 400,
    status,
    headers: {
      get: (name) => headers[name] ?? headers[name.toLowerCase()] ?? null,
    },
    text: async () => JSON.stringify(data),
  };
}

describe('ApiService dan sumber cuaca', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setAuthToken(null);
    setUnauthorizedHandler(null);
    global.fetch = jest.fn();
  });

  test('profil mengirim Bearer JWT dan membaca identitas pengguna', async () => {
    setAuthToken('jwt-demo-token');
    global.fetch.mockResolvedValueOnce(response(200, { id: 'u1', email: 'demo@setarasehat.id' }));
    await expect(ApiService.getMe()).resolves.toMatchObject({ email: 'demo@setarasehat.id' });
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/me'),
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer jwt-demo-token' }),
      })
    );
  });

  test('login salah menampilkan pesan server, 401 pada JWT aktif mengakhiri sesi', async () => {
    const onUnauthorized = jest.fn();
    setUnauthorizedHandler(onUnauthorized);
    global.fetch.mockResolvedValueOnce(response(401, { detail: 'Email atau password salah' }));
    await expect(ApiService.login('demo@setarasehat.id', 'salah')).rejects.toThrow(
      'Email atau password salah'
    );
    expect(onUnauthorized).not.toHaveBeenCalled();
    setAuthToken('expired-token');
    global.fetch.mockResolvedValueOnce(response(401, { detail: 'Sesi kedaluwarsa' }));
    await expect(ApiService.getMe()).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  test('artikel luring menggunakan salinan yang tersimpan', async () => {
    const articles = [{ id: 'art-1', title: 'Artikel tersimpan', topic: 'demam' }];
    AsyncStorage.getItem.mockResolvedValueOnce(JSON.stringify(articles));
    global.fetch.mockRejectedValueOnce(new Error('Network error'));
    await expect(ApiService.getArticles()).resolves.toEqual({ data: articles, fromCache: true });
  });

  test('data kesiapan luring tetap ditandai dan cache rusak menghasilkan pesan yang dapat dicoba kembali', async () => {
    global.fetch.mockRejectedValue(new Error('Offline'));
    AsyncStorage.getItem.mockResolvedValueOnce('[{"id":"f1"}]').mockResolvedValueOnce('broken');
    await expect(ApiService.getFacilities()).resolves.toEqual({
      data: [{ id: 'f1' }],
      fromCache: true,
    });
    await expect(ApiService.getFacilities()).rejects.toThrow('tidak terjangkau');
  });

  test('halaman HTML dari tunnel tidak lolos sebagai hasil API', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () => '<html>tunnel</html>',
    });
    await expect(ApiService.getArticles()).rejects.toThrow('alamat API');
  });

  test('Open-Meteo tidak tersedia tidak menghasilkan suhu atau AQI buatan', async () => {
    global.fetch.mockRejectedValueOnce(new Error('Timeout'));
    await expect(PartnerApiService.getLocalEnvironmentInfo('Ciwidey')).resolves.toEqual({
      temperatureC: null,
    });
  });

  test('HTTP 429 dengan Retry-After memberi pesan ramah dan memakai cache bila tersedia', async () => {
    global.fetch.mockResolvedValueOnce(
      response(429, { detail: 'Too many requests' }, { 'Retry-After': '15' })
    );
    await expect(ApiService.login('demo@setarasehat.id', 'SetaraSehat2026!')).rejects.toMatchObject({
      status: 429,
      message: expect.stringContaining('15 detik'),
    });

    const cachedArticles = [{ id: 'art-1', title: 'Artikel cache', topic: 'demam' }];
    AsyncStorage.getItem.mockResolvedValueOnce(JSON.stringify(cachedArticles));
    global.fetch.mockResolvedValueOnce(
      response(429, { detail: 'Rate limit' }, { 'Retry-After': '10' })
    );
    await expect(ApiService.getArticles()).resolves.toMatchObject({
      data: cachedArticles,
      fromCache: true,
      notice: expect.stringContaining('10 detik'),
    });
  });

  test('HTTP 429 tanpa Retry-After menampilkan pesan tunggu ramah dalam bahasa Indonesia', async () => {
    global.fetch.mockResolvedValueOnce(response(429, { detail: 'Too many requests' }));
    await expect(ApiService.getFacilities()).rejects.toMatchObject({
      status: 429,
      message: 'Permintaan terlalu cepat. Tunggu beberapa detik lalu coba lagi.',
    });
  });
});
