import * as SecureStore from 'expo-secure-store';

export const storage = {
  get: async (key: string): Promise<string | null> => {
    const val = await SecureStore.getItemAsync(key);
    return val === '' ? null : val;
  },
  set: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  // deleteItemAsync chama deleteValueWithKeyAsync no nativo — não disponível em
  // algumas versões do Expo Go. Fallback: sobrescreve com string vazia.
  delete: async (key: string): Promise<void> => {
    try {
      await SecureStore.deleteItemAsync(key);
    } catch {
      try { await SecureStore.setItemAsync(key, ''); } catch {}
    }
  },
};

export const TOKEN_KEYS = {
  ACCESS: 'aurora_access_token',
  REFRESH: 'aurora_refresh_token',
} as const;
