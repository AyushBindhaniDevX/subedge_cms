interface CacheEntry<T> {
  expiresAt: number;
  value: T;
}

const store = new Map<string, CacheEntry<unknown>>();
const TTL_MS = 2 * 60 * 1000;

export function getIdempotentResult<T>(key?: string): T | null {
  if (!key) return null;
  const entry = store.get(key);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    store.delete(key);
    return null;
  }
  return entry.value as T;
}

export function setIdempotentResult<T>(key: string | undefined, value: T): void {
  if (!key) return;
  store.set(key, { expiresAt: Date.now() + TTL_MS, value });
}
