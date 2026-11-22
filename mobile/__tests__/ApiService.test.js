import AsyncStorage from '@react-native-async-storage/async-storage';
import ApiService, { ApiError } from '../src/services/ApiService';
import PartnerApiService from '../src/services/PartnerApiService';

describe('ApiService & PartnerApiService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    ApiService.setAuthToken(null);
    global.fetch = jest.fn();
  });

  test('ApiService menyisipkan header Authorization Bearer JWT saat token diset', async () => {
    ApiService.setAuthToken('jwt-demo-token');
    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ id: 'u1', email: 'demo@setarasehat.id', full_name: 'Demo', role: 'user' }),
    });

    const me = await ApiService.getMe();
    expect(me.email).toBe('demo@setarasehat.id');
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/me'),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer jwt-demo-token',
        }),
      })
    );
  });

  test('ApiService melempar ApiError dengan pesan server saat status HTTP 401', async () => {
    const onUnauth = jest.fn();
    ApiService.setUnauthorizedHandler(onUnauth);
    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 401,
      text: async () => JSON.stringify({ detail: 'Email atau password salah' }),
    });

    await expect(ApiService.login('demo@setarasehat.id', 'salah')).rejects.toThrow(ApiError);
    expect(onUnauth).toHaveBeenCalledTimes(1);
  });

  test('ApiService mengembalikan cache artikel saat server tidak terjangkau', async () => {
    const cachedArticles = [
      { id: 'art-1', title: 'Artikel Cache', topic: 'demam', credibility_score: 0.95 },
    ];
    AsyncStorage.getItem.mockResolvedValueOnce(JSON.stringify(cachedArticles));
    global.fetch.mockRejectedValueOnce(new Error('Network error'));

    const res = await ApiService.getArticles('');
    expect(res.fromCache).toBe(true);
    expect(res.data).toHaveLength(1);
    expect(res.data[0].title).toBe('Artikel Cache');
  });

  test('PartnerApiService tidak crash dan mengembalikan fallback ramah saat API Smart Mobility mati', async () => {
    global.fetch.mockRejectedValueOnce(new Error('ECONNREFUSED'));

    const res = await PartnerApiService.getRouteSafetyStatus('Pangalengan');
    expect(res.isFallback).toBe(true);
    expect(res.statusMessage).toContain('tidak terjangkau');
    expect(res.data).toHaveProperty('status');
    expect(res.data).toHaveProperty('advisory');
  });

  test('PartnerApiService tidak crash dan mengembalikan fallback saat API Cuaca/Lingkungan mati', async () => {
    global.fetch.mockRejectedValueOnce(new Error('Timeout'));

    const res = await PartnerApiService.getLocalEnvironmentInfo('Ciwidey');
    expect(res.isFallback).toBe(true);
    expect(res.data.temperatureC).toBeGreaterThan(0);
    expect(res.data.aqi).toBeGreaterThan(0);
  });
});
