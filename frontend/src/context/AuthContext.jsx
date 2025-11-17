// src/context/AuthContext.jsx
import React, { createContext, useContext, useEffect, useState } from 'react';
import { startAuth, exchangeCodeForToken, refreshAccessToken } from '../services/auth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => {
    // persisted tokens in localStorage (simple approach)
    try {
      const raw = localStorage.getItem('rt_auth');
      return raw ? JSON.parse(raw) : { access_token: null, refresh_token: null, expires_at: null };
    } catch {
      return { access_token: null, refresh_token: null, expires_at: null };
    }
  });

  useEffect(() => {
    localStorage.setItem('rt_auth', JSON.stringify(auth));
  }, [auth]);

  // start login flow
  const login = () => startAuth();

  // logout
  const logout = () => {
    localStorage.removeItem('rt_auth');
    setAuth({ access_token: null, refresh_token: null, expires_at: null });
  };

  // called after callback receives code
  const handleAuthorizationCode = async (code) => {
    const data = await exchangeCodeForToken(code);
    const expires_at = Date.now() + (data.expires_in * 1000);
    setAuth({
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at,
    });
  };

  // token refresh if expired (simple timer)
  useEffect(() => {
    let timer;
    if (auth && auth.expires_at) {
      const msLeft = auth.expires_at - Date.now() - 60000; // refresh 1min before expiry
      if (msLeft > 0) {
        timer = setTimeout(async () => {
          try {
            const data = await refreshAccessToken(auth.refresh_token);
            const newExpiresAt = Date.now() + (data.expires_in * 1000);
            setAuth((prev) => ({
              ...prev,
              access_token: data.access_token,
              refresh_token: data.refresh_token || prev.refresh_token,
              expires_at: newExpiresAt,
            }));
          } catch (err) {
            console.error('refresh failed', err);
            logout();
          }
        }, msLeft);
      } else {
        // expired already — try refresh immediately
        (async () => {
          try {
            const data = await refreshAccessToken(auth.refresh_token);
            const newExpiresAt = Date.now() + (data.expires_in * 1000);
            setAuth((prev) => ({
              ...prev,
              access_token: data.access_token,
              refresh_token: data.refresh_token || prev.refresh_token,
              expires_at: newExpiresAt,
            }));
          } catch (err) {
            console.error('refresh failed', err);
            logout();
          }
        })();
      }
    }
    return () => clearTimeout(timer);
  }, [auth?.expires_at]);

  return (
    <AuthContext.Provider value={{ auth, login, logout, handleAuthorizationCode }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
