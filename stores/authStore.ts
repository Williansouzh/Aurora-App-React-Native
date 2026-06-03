import { create } from 'zustand';
import axios from 'axios';
import { API_BASE_URL } from '@/lib/config';
import { storage, TOKEN_KEYS } from '@/lib/storage';
import { api, pickApiMessage } from '@/lib/api';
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
      credentials: 'include',
    });

    const text = await res.text();
    let json: { success?: boolean; data?: AuthResponse; message?: string; errors?: Record<string, string[]> } | null =
      null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      throw new Error(res.ok ? 'Resposta inválida do servidor' : 'Não foi possível fazer login');
    }

    if (!res.ok || !json?.success || !json.data) {
      throw new Error(pickApiMessage(json) ?? 'Login inválido');
    }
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
      credentials: 'include',
    });

    const text = await res.text();
    let json: { success?: boolean; data?: AuthResponse; message?: string; errors?: Record<string, string[]> } | null =
      null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      throw new Error(res.ok ? 'Resposta inválida do servidor' : 'Não foi possível criar conta');
    }

    if (!res.ok || !json?.success || !json.data) {
      throw new Error(pickApiMessage(json) ?? 'Erro no cadastro');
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
      const [accessToken, refreshToken] = await Promise.all([
        storage.get(TOKEN_KEYS.ACCESS),
        storage.get(TOKEN_KEYS.REFRESH),
      ]);

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
      if (refreshToken) headers.Cookie = `aurora.refresh=${refreshToken}`;

      await axios.post(`${API_BASE_URL}/api/auth/logout`, {}, { headers, withCredentials: true });
    } catch {}
    await storage.delete(TOKEN_KEYS.ACCESS);
    await storage.delete(TOKEN_KEYS.REFRESH);
    set({ user: null, isAuthenticated: false });
  },

  updateUser: (data) =>
    set((state) => ({ user: state.user ? { ...state.user, ...data } : null })),
}));
