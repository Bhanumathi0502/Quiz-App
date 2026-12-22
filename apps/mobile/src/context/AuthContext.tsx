import React, { createContext, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import apiClient, { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from '../api/client';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'teacher' | 'student';
  preferredLang: string;
  xp: number;
  streakDays: number;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    role: 'student' | 'teacher';
  }) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        const token = await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
        if (!token) {
          if (active) setLoading(false);
          return;
        }
        const res = await apiClient.get('/users/me');
        if (active) setUser(res.data.user);
      } catch {
        await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
        await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    restore();
    return () => {
      active = false;
    };
  }, []);

  async function login(email: string, password: string) {
    const res = await apiClient.post('/auth/login', { email, password });
    await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, res.data.accessToken);
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, res.data.refreshToken);
    setUser(res.data.user);
    return res.data.user;
  }

  async function register(payload: {
    name: string;
    email: string;
    password: string;
    role: 'student' | 'teacher';
  }) {
    const res = await apiClient.post('/auth/register', payload);
    await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, res.data.accessToken);
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, res.data.refreshToken);
    setUser(res.data.user);
    return res.data.user;
  }

  async function logout() {
    try {
      const refreshToken = await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
      if (refreshToken) {
        await apiClient.post('/auth/logout', { refreshToken });
      }
    } finally {
      await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
      await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
