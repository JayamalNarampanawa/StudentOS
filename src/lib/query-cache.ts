import { apiFetch } from "@/lib/api-client";

interface CacheEntry<T> {
  data: T;
  updatedAt: number;
}

const MAX_STALE_MS = 5 * 60 * 1000; // 5 minutes max stale lifetime
const store = new Map<string, CacheEntry<unknown>>();
const inflightPrefetches = new Set<string>();

export function getCached<T>(key: string): T | null {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() - entry.updatedAt > MAX_STALE_MS) {
    store.delete(key);
    return null;
  }
  return entry.data as T;
}

export function setCached<T>(key: string, data: T): void {
  store.set(key, { data, updatedAt: Date.now() });
}

export function invalidateCache(...prefixes: string[]): void {
  if (prefixes.length === 0) {
    store.clear();
    return;
  }
  for (const key of store.keys()) {
    if (prefixes.some((prefix) => key.startsWith(prefix))) {
      store.delete(key);
    }
  }
}

export function clearAllCache(): void {
  store.clear();
  inflightPrefetches.clear();
}

export function prefetchCached<T>(key: string): void {
  if (typeof window === "undefined") return;
  if (getCached<T>(key) !== null || inflightPrefetches.has(key)) return;

  inflightPrefetches.add(key);
  void apiFetch<T>(key)
    .then((data) => {
      setCached(key, data);
    })
    .catch(() => {
      // Prefetch failures are non-fatal
    })
    .finally(() => {
      inflightPrefetches.delete(key);
    });
}
