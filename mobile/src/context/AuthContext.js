import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { clearAllMemoryCache } from '../hooks/dataCache';
import ApiService, { setAuthToken, setUnauthorizedHandler } from '../services/ApiService';
import {
  clearStoredSession,
  readStoredSession,
  writeStoredSession,
  writeStoredUser,
} from './sessionStorage';

const AuthContext = createContext(null);

export const SESSION_EXPIRED_NOTICE =
  'Sesi login Anda berakhir atau tidak lagi valid. Silakan masuk kembali.';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [sessionNotice, setSessionNotice] = useState('');
  const sessionVersionRef = useRef(0);

  const clearSession = useCallback(async (notice = '') => {
    sessionVersionRef.current += 1;
    clearAllMemoryCache();
    setAuthToken(null);
    setToken(null);
    setUser(null);
    setSessionNotice(notice);
    await clearStoredSession();
  }, []);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice('');
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession(SESSION_EXPIRED_NOTICE);
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  useEffect(() => {
    let mounted = true;
    const bootstrapVersion = sessionVersionRef.current;

    async function restoreSession() {
      try {
        const { jwt, parsedUser } = await readStoredSession();
        if (!mounted || sessionVersionRef.current !== bootstrapVersion) return;

        if (jwt) {
          setAuthToken(jwt);
          if (parsedUser) {
            setToken(jwt);
            setUser(parsedUser);
          }
          // Verifikasi token di background (jika offline dengan user tersimpan, pertahankan sesi)
          try {
            const freshUser = await ApiService.getMe();
            if (mounted && sessionVersionRef.current === bootstrapVersion) {
              setToken(jwt);
              setUser(freshUser);
              await writeStoredUser(freshUser);
            }
          } catch {
            // Jika 401, unauthorized handler sudah membersihkan sesi.
            // Jika offline dan data user belum ada di penyimpanan, jangan biarkan token menggantung.
            if (mounted && sessionVersionRef.current === bootstrapVersion && !parsedUser) {
              setAuthToken(null);
              setToken(null);
              setUser(null);
            }
          }
        }
      } catch {
        // Abaikan error pembacaan penyimpanan perangkat
      } finally {
        if (mounted) setIsBootstrapping(false);
      }
    }

    restoreSession();
    return () => {
      mounted = false;
    };
  }, [clearSession]);

  const persistSession = async (accessToken, userData) => {
    sessionVersionRef.current += 1;
    clearAllMemoryCache();
    await writeStoredSession(accessToken, userData);
    setAuthToken(accessToken);
    setToken(accessToken);
    setUser(userData);
    setSessionNotice('');
  };

  const signIn = async (email, password) => {
    const res = await ApiService.login(email, password);
    await persistSession(res.access_token, res.user);
    return res.user;
  };

  const signUp = async (fullName, email, password) => {
    const res = await ApiService.register(fullName, email, password);
    await persistSession(res.access_token, res.user);
    return res.user;
  };

  const signOut = async () => {
    await clearSession('');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        isBootstrapping,
        sessionNotice,
        clearSessionNotice,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider');
  }
  return ctx;
}
