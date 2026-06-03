export function asArray<T>(value: unknown, keys: string[] = []): T[] {
  if (Array.isArray(value)) return value as T[];
  if (!value || typeof value !== 'object') return [];

  const object = value as Record<string, unknown>;
  if (Array.isArray(object.items)) return object.items as T[];
  if (Array.isArray(object.data)) return object.data as T[];

  for (const key of keys) {
    if (Array.isArray(object[key])) return object[key] as T[];
  }

  return [];
}

export function asObject<T extends object>(value: unknown, keys: string[] = []): T | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;

  const object = value as Record<string, unknown>;
  for (const key of keys) {
    const nested = object[key];
    if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
      return nested as T;
    }
  }

  if (object.data && typeof object.data === 'object' && !Array.isArray(object.data)) {
    return object.data as T;
  }

  return object as T;
}
