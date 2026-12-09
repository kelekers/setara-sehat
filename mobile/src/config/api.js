// Expo inlines these public URLs from mobile/.env.local at bundle time.
export const BASE_URL = (process.env.EXPO_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');
export const INTEGRATION_BASE_URL = (process.env.EXPO_PUBLIC_INTEGRATION_API_URL || '')
  .trim()
  .replace(/\/+$/, '');
export const API_TIMEOUT_MS = 10000;

export function isValidHttpUrl(url) {
  return /^https?:\/\/[^/\s]+/i.test(url || '');
}

export const DEMO_ACCOUNT = {
  email: 'demo@setarasehat.id',
  password: 'SetaraSehat2026!',
};
