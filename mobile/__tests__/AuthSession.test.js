import fs from 'fs';
import path from 'path';
import {
  clearStoredSession,
  readStoredSession,
  writeStoredSession,
  writeStoredUser,
} from '../src/context/sessionStorage';

function createAsyncStorageV3Mock() {
  const store = new Map();
  return {
    getItem: jest.fn(async (key) => (store.has(key) ? store.get(key) : null)),
    setItem: jest.fn(async (key, value) => {
      store.set(key, String(value));
    }),
    removeItem: jest.fn(async (key) => {
      store.delete(key);
    }),
    // Pastikan method v2 multiGet/multiSet/multiRemove tidak tersedia (seperti AsyncStorage v3.1.1)
    multiGet: undefined,
    multiSet: undefined,
    multiRemove: undefined,
  };
}

describe('Regresi persistensi sesi AuthContext (AsyncStorage v2 & v3)', () => {
  test('write, read, update user, dan clear sesi berjalan tanpa memanggil multiSet/multiGet/multiRemove', async () => {
    const storageV3 = createAsyncStorageV3Mock();
    const user = { id: 'u1', email: 'demo@setarasehat.id', full_name: 'Warga Demo' };

    await writeStoredSession('jwt-token-demo', user, storageV3);
    expect(storageV3.setItem).toHaveBeenCalledTimes(2);

    const restored = await readStoredSession(storageV3);
    expect(restored).toEqual({ jwt: 'jwt-token-demo', parsedUser: user });
    expect(storageV3.getItem).toHaveBeenCalledTimes(2);

    const updatedUser = { ...user, full_name: 'Warga Demo Terbaru' };
    await writeStoredUser(updatedUser, storageV3);
    await expect(readStoredSession(storageV3)).resolves.toEqual({
      jwt: 'jwt-token-demo',
      parsedUser: updatedUser,
    });

    await clearStoredSession(storageV3);
    expect(storageV3.removeItem).toHaveBeenCalledTimes(2);
    await expect(readStoredSession(storageV3)).resolves.toEqual({ jwt: null, parsedUser: null });
  });

  test('kegagalan native module AsyncStorage tidak melempar error saat login atau logout', async () => {
    const brokenStorage = {
      getItem: jest.fn(async () => {
        throw new Error('Native module is null, cannot access legacy storage');
      }),
      setItem: jest.fn(async () => {
        throw new Error('Native module is null, cannot access legacy storage');
      }),
      removeItem: jest.fn(async () => {
        throw new Error('Native module is null, cannot access legacy storage');
      }),
    };

    await expect(
      writeStoredSession('jwt-token', { id: 'u1' }, brokenStorage)
    ).resolves.toBeUndefined();
    await expect(writeStoredUser({ id: 'u1' }, brokenStorage)).resolves.toBeUndefined();
    await expect(clearStoredSession(brokenStorage)).resolves.toBeUndefined();
    await expect(readStoredSession(brokenStorage)).resolves.toEqual({
      jwt: null,
      parsedUser: null,
    });
  });

  test('AuthContext dan sessionStorage tidak memakai API AsyncStorage v2 multiGet/multiSet/multiRemove', () => {
    const authSrc = fs.readFileSync(
      path.join(__dirname, '../src/context/AuthContext.js'),
      'utf8'
    );
    const storageSrc = fs.readFileSync(
      path.join(__dirname, '../src/context/sessionStorage.js'),
      'utf8'
    );

    for (const src of [authSrc, storageSrc]) {
      expect(src).not.toMatch(/\b(multiGet|multiSet|multiRemove)\b/);
    }
  });
});
