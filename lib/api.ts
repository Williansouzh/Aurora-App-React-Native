import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { Platform } from 'react-native';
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
let waitingQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

function resolveWaitingQueue(token: string) {
  waitingQueue.forEach(({ resolve }) => resolve(token));
  waitingQueue = [];
}

function rejectWaitingQueue(error: unknown) {
  waitingQueue.forEach(({ reject }) => reject(error));
  waitingQueue = [];
}

async function performRefresh(): Promise<string> {
  const refreshToken = await storage.get(TOKEN_KEYS.REFRESH);

  // No web o refresh token é um cookie HttpOnly gerenciado pelo browser, então
  // não existe no SecureStore — withCredentials garante o envio. No native,
  // reenviamos manualmente o token capturado no login via header Cookie.
  if (!refreshToken && Platform.OS !== 'web') {
    throw new Error('No refresh token');
  }

  const res = await axios.post(
    `${API_BASE_URL}/api/auth/refresh`,
    {},
    {
      withCredentials: true,
      headers: refreshToken ? { Cookie: `aurora.refresh=${refreshToken}` } : undefined,
    },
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

async function refreshAccessToken(): Promise<string> {
  if (isRefreshing) {
    return new Promise<string>((resolve, reject) => waitingQueue.push({ resolve, reject }));
  }

  isRefreshing = true;
  try {
    const newToken = await performRefresh();
    resolveWaitingQueue(newToken);
    return newToken;
  } catch (error) {
    rejectWaitingQueue(error);
    onAuthFailure?.();
    throw error;
  } finally {
    isRefreshing = false;
  }
}

async function getValidToken(): Promise<string | null> {
  const token = await storage.get(TOKEN_KEYS.ACCESS);
  if (!token) return null;
  if (!isTokenExpiringSoon(token)) return token;
  return refreshAccessToken();
}

// ─── Instância Axios ─────────────────────────────────────────────────────────
export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
  withCredentials: true, // necessário p/ cookie de refresh HttpOnly no web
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
        const newToken = await refreshAccessToken();
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      } catch {
        return Promise.reject(error);
      }
    }
    return Promise.reject(error);
  },
);

// Extrai a melhor mensagem de um corpo de erro da API.
// Prioriza erros por campo (FluentValidation) sobre a mensagem genérica
// ("Validation failed"), que não diz ao usuário o que corrigir.
export function pickApiMessage(data: unknown): string | undefined {
  if (!data || typeof data !== 'object') return undefined;
  const body = data as { message?: string; errors?: Record<string, string[]> };

  if (body.errors && typeof body.errors === 'object') {
    const messages = Object.values(body.errors)
      .flat()
      .filter((m): m is string => typeof m === 'string' && m.length > 0);
    if (messages.length) return messages.join('\n');
  }

  const generic = body.message?.trim().toLowerCase();
  if (body.message && generic !== 'validation failed') return body.message;
  return body.message;
}

// ─── Helper para extrair mensagem de erro ────────────────────────────────────
export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const fromBody = pickApiMessage(error.response?.data);
    if (fromBody) return fromBody;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return 'Erro de conexão';
}
