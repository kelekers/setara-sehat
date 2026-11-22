// Expo inlines this public URL from mobile/.env.local at bundle time.
export const BASE_URL = (process.env.EXPO_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');
export const API_TIMEOUT_MS = 10000;

export const DEMO_ACCOUNT = {
  email: 'demo@setarasehat.id',
  password: 'SetaraSehat2026!',
};
