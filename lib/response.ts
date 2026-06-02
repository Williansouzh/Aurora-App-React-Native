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
