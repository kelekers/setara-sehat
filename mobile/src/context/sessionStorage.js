import AsyncStorage from '@react-native-async-storage/async-storage';

export const STORAGE_KEYS = {
  TOKEN: '@setarasehat_jwt_token',
  USER: '@setarasehat_user',
};

export async function readStoredSession(storage = AsyncStorage) {
  try {
    const [jwt, savedUser] = await Promise.all([
      storage.getItem(STORAGE_KEYS.TOKEN),
      storage.getItem(STORAGE_KEYS.USER),
    ]);
    const parsedUser = savedUser ? JSON.parse(savedUser) : null;
    return { jwt, parsedUser };
  } catch {
    return { jwt: null, parsedUser: null };
  }
}

export async function writeStoredSession(accessToken, userData, storage = AsyncStorage) {
  try {
    await Promise.all([
      storage.setItem(STORAGE_KEYS.TOKEN, accessToken),
      storage.setItem(STORAGE_KEYS.USER, JSON.stringify(userData)),
    ]);
  } catch {
    // Tetap pertahankan sesi di memori jika penyimpanan perangkat atau modul native bermasalah.
  }
}

export async function writeStoredUser(userData, storage = AsyncStorage) {
  try {
    await storage.setItem(STORAGE_KEYS.USER, JSON.stringify(userData));
  } catch {
    // Abaikan kegagalan sinkronisasi profil ke penyimpanan perangkat.
  }
}

export async function clearStoredSession(storage = AsyncStorage) {
  try {
    await Promise.all([
      storage.removeItem(STORAGE_KEYS.TOKEN),
      storage.removeItem(STORAGE_KEYS.USER),
    ]);
  } catch {
    // Abaikan error saat membersihkan penyimpanan perangkat.
  }
}
