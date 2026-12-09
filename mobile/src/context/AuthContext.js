import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import ApiService, { setAuthToken, setUnauthorizedHandler } from '../services/ApiService';
import {
  clearStoredSession,
  readStoredSession,
  writeStoredSession,
  writeStoredUser,
} from './sessionStorage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);

  const clearSession = useCallback(async () => {
    setAuthToken(null);
    setToken(null);
    setUser(null);
    await clearStoredSession();
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  useEffect(() => {
    let mounted = true;
    async function restoreSession() {
      try {
        const { jwt, parsedUser } = await readStoredSession();

        if (jwt) {
          setAuthToken(jwt);
          if (mounted) {
            setToken(jwt);
            if (parsedUser) setUser(parsedUser);
          }
          // Verifikasi token di background (jika offline, tetap pertahankan sesi tersimpan)
          try {
            const freshUser = await ApiService.getMe();
            if (mounted) {
              setUser(freshUser);
              await writeStoredUser(freshUser);
            }
          } catch {
            // The request handler clears expired sessions. A network failure keeps the saved session.
          }
        }
      } catch {
        // Ignore storage read errors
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
    await writeStoredSession(accessToken, userData);
    setAuthToken(accessToken);
    setToken(accessToken);
    setUser(userData);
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
    await clearSession();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        isBootstrapping,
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
