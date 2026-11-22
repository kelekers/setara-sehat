// Konfigurasi terpusat URL Backend SetaraSehat & Layanan Mitra
// Ganti BASE_URL ke 'https://setarasehat.stei.fun' saat production (STB + Cloudflare Tunnel permanen)

export const BASE_URL = 'https://quantity-tramadol-clear-america.trycloudflare.com';

export const API_TIMEOUT_MS = 10000;

export const PARTNER_CONFIG = {
  SMART_MOBILITY: {
    name: 'JalanAman (Smart Mobility)',
    // Ganti dengan URL API kelompok mitra Smart Mobility saat sudah online di API Registry
    baseUrl: 'https://jalanaman.stei.fun/api',
    timeoutMs: 3500,
    useMockFallback: true,
  },
  ENVIRONMENT_TOURISM: {
    name: 'Open-Meteo & Info Lingkungan Mitra',
    // Menggunakan Open-Meteo / layanan cuaca mitra untuk kalibrasi hidrasi & info lingkungan
    baseUrl: 'https://api.open-meteo.com/v1',
    timeoutMs: 3500,
    useMockFallback: true,
  },
};

export const DEMO_ACCOUNT = {
  email: 'demo@setarasehat.id',
  password: 'SetaraSehat2026!',
};
