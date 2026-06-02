import { create } from 'zustand';
import axios from 'axios';
import { API_BASE_URL } from '@/lib/config';
import { storage, TOKEN_KEYS } from '@/lib/storage';
import { api } from '@/lib/api';
import type { User, AuthResponse } from '@/types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  initialize: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (data: Partial<User>) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,

  initialize: async () => {
    try {
      const token = await storage.get(TOKEN_KEYS.ACCESS);
      if (token) {
        const res = await api.get<{ success: boolean; data: User }>('/api/auth/me');
        set({ user: res.data.data, isAuthenticated: true });
      }
    } catch {
      await storage.delete(TOKEN_KEYS.ACCESS);
      await storage.delete(TOKEN_KEYS.REFRESH);
    } finally {
      set({ isLoading: false });
    }
  },

  login: async (email, password) => {
    // Usa fetch para capturar Set-Cookie (axios não expõe em RN)
    const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const json = await res.json();
    if (!json.success) throw new Error(json.message ?? 'Login inválido');

    const data: AuthResponse = json.data;

    await storage.set(TOKEN_KEYS.ACCESS, data.accessToken);

    // Extrai o refresh token do cookie HttpOnly
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) {
      const match = setCookie.match(/aurora\.refresh=([^;]+)/);
      if (match) await storage.set(TOKEN_KEYS.REFRESH, match[1]);
    }

    set({
      user: { userId: data.userId, name: data.name, email: data.email },
      isAuthenticated: true,
    });
  },

  register: async (name, email, password) => {
    const res = await fetch(`${API_BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });

    const json = await res.json();
    if (!json.success) {
      const firstError =
        json.message ??
        (Object.values(json.errors ?? {}) as string[][])[0]?.[0] ??
        'Erro no cadastro';
      throw new Error(firstError);
    }

    const data: AuthResponse = json.data;
    await storage.set(TOKEN_KEYS.ACCESS, data.accessToken);

    const setCookie = res.headers.get('set-cookie');
    if (setCookie) {
      const match = setCookie.match(/aurora\.refresh=([^;]+)/);
      if (match) await storage.set(TOKEN_KEYS.REFRESH, match[1]);
    }

    set({
      user: { userId: data.userId, name: data.name, email: data.email },
      isAuthenticated: true,
    });
  },

  logout: async () => {
    try {
      await api.post('/api/auth/logout');
    } catch {}
    await storage.delete(TOKEN_KEYS.ACCESS);
    await storage.delete(TOKEN_KEYS.REFRESH);
    set({ user: null, isAuthenticated: false });
  },

  updateUser: (data) =>
    set((state) => ({ user: state.user ? { ...state.user, ...data } : null })),
}));
