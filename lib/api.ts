import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { API_BASE_URL } from './config';
import { storage, TOKEN_KEYS } from './storage';

// Callback chamado quando o refresh falha definitivamente (→ logout)
let onAuthFailure: (() => void) | null = null;
export const setAuthFailureCallback = (cb: () => void) => {
  onAuthFailure = cb;
};

// Decodifica o JWT para checar expiração sem biblioteca extra
function getTokenExp(token: string): number | null {
  try {
    const payload = token.split('.')[1];
    const decoded = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return decoded.exp ?? null;
  } catch {
    return null;
  }
}

function isTokenExpiringSoon(token: string): boolean {
  const exp = getTokenExp(token);
  if (!exp) return true;
  return exp - Date.now() / 1000 < 120; // refresh se faltar < 2 min
}

// Fila de requests aguardando o refresh
let isRefreshing = false;
let waitingQueue: ((token: string) => void)[] = [];

async function performRefresh(): Promise<string> {
  const refreshToken = await storage.get(TOKEN_KEYS.REFRESH);
  if (!refreshToken) throw new Error('No refresh token');

  const res = await axios.post(
    `${API_BASE_URL}/api/auth/refresh`,
    {},
    { headers: { Cookie: `aurora.refresh=${refreshToken}` } },
  );

  const newToken: string = res.data.data.accessToken;
  await storage.set(TOKEN_KEYS.ACCESS, newToken);

  // Captura novo refresh token se veio no Set-Cookie
  const setCookie: string | undefined = res.headers['set-cookie']?.[0];
  if (setCookie) {
    const match = setCookie.match(/aurora\.refresh=([^;]+)/);
    if (match) await storage.set(TOKEN_KEYS.REFRESH, match[1]);
  }

  return newToken;
}

async function getValidToken(): Promise<string | null> {
  const token = await storage.get(TOKEN_KEYS.ACCESS);
  if (!token) return null;
  if (!isTokenExpiringSoon(token)) return token;

  if (isRefreshing) {
    return new Promise<string>((resolve) => waitingQueue.push(resolve));
  }

  isRefreshing = true;
  try {
    const newToken = await performRefresh();
    waitingQueue.forEach((cb) => cb(newToken));
    return newToken;
  } catch {
    onAuthFailure?.();
    return null;
  } finally {
    isRefreshing = false;
    waitingQueue = [];
  }
}

// ─── Instância Axios ─────────────────────────────────────────────────────────
export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
});

api.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const token = await getValidToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const newToken = await performRefresh();
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      } catch {
        onAuthFailure?.();
      }
    }
    return Promise.reject(error);
  },
);

// ─── Helper para extrair mensagem de erro ────────────────────────────────────
export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;
    if (data?.message) return data.message;
    if (data?.errors) {
      const first = Object.values(data.errors as Record<string, string[]>)[0];
      return first?.[0] ?? 'Erro desconhecido';
    }
  }
  return 'Erro de conexão';
}
