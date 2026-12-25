import {
  API_CACHE_NAMES,
  CACHE_MAINTENANCE_TIMINGS,
  FONT_CACHE_NAMES,
  STORAGE_QUOTA_THRESHOLDS,
  TILE_CACHE_NAMES,
  WARN_ENTRY_CAPS,
  isObsoleteCacheName,
} from './cacheConfig.ts';

let activeMaintenance: Promise<void> | null = null;
let lastMaintenanceAt = 0;
let lastQuotaPurgeAt = 0;

/**
 * Deletes all caches from older versions (unversioned, v1, v2, or mismatched
 * workbox precache/runtime prefixes).
 */
export async function pruneObsoleteCaches(): Promise<number> {
  if (typeof window === 'undefined' || !('caches' in window)) return 0;
  try {
    const keys = await caches.keys();
    const obsolete = keys.filter(isObsoleteCacheName);
    const results = await Promise.all(obsolete.map((name) => caches.delete(name)));
    return results.filter(Boolean).length;
  } catch {
    return 0;
  }
}

/**
 * Trims a named cache down to at most `maxEntries`, deleting the oldest keys first.
 */
export async function trimCacheEntries(cacheName: string, maxEntries: number): Promise<number> {
  if (typeof window === 'undefined' || !('caches' in window)) return 0;
  try {
    const hasCache = await caches.has(cacheName);
    if (!hasCache) return 0;
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    const excess = keys.length - maxEntries;
    if (excess <= 0) return 0;
    const toDelete = keys.slice(0, excess);
    const results = await Promise.all(toDelete.map((req) => cache.delete(req)));
    return results.filter(Boolean).length;
  } catch {
    return 0;
  }
}

async function deleteCachesIfPresent(names: readonly string[]): Promise<void> {
  if (!('caches' in window)) return;
  const existing = new Set(await caches.keys());
  await Promise.all(
    names.filter((name) => existing.has(name)).map((name) => caches.delete(name))
  );
}

/**
 * Applies tiered storage quota management based on `navigator.storage.estimate()`:
 * - Emergency (>= 95%): clear all non-precache runtime caches (tiles, APIs, fonts).
 * - Critical  (>= 88%): delete heavy map tile caches and clear volatile API caches.
 * - Warning   (>= 75%): trim map tile and API caches down to recent entries.
 */
export async function enforceStorageQuota(): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  if (!navigator.storage?.estimate) return;
  try {
    const { usage = 0, quota = 0 } = await navigator.storage.estimate();
    if (quota <= 0) return;
    const ratio = usage / quota;

    if (ratio >= STORAGE_QUOTA_THRESHOLDS.emergency) {
      await deleteCachesIfPresent([...TILE_CACHE_NAMES, ...API_CACHE_NAMES, ...FONT_CACHE_NAMES]);
      return;
    }

    if (ratio >= STORAGE_QUOTA_THRESHOLDS.critical) {
      await deleteCachesIfPresent([...TILE_CACHE_NAMES, ...API_CACHE_NAMES]);
      return;
    }

    if (ratio >= STORAGE_QUOTA_THRESHOLDS.warn) {
      await Promise.all([
        ...TILE_CACHE_NAMES.map((name) => trimCacheEntries(name, WARN_ENTRY_CAPS.tiles)),
        ...API_CACHE_NAMES.map((name) => trimCacheEntries(name, WARN_ENTRY_CAPS.api)),
      ]);
    }
  } catch {
    // Ignore storage estimate/cache errors in restricted contexts
  }
}

/**
 * Runs obsolete-version pruning followed by tiered quota enforcement.
 * Deduplicates overlapping runs and throttles non-forced checks.
 */
export function runCacheMaintenance(force = false): Promise<void> {
  if (activeMaintenance) {
    return activeMaintenance;
  }
  const now = Date.now();
  if (!force && now - lastMaintenanceAt < CACHE_MAINTENANCE_TIMINGS.throttleMs) {
    return Promise.resolve();
  }
  lastMaintenanceAt = now;

  activeMaintenance = (async () => {
    try {
      await pruneObsoleteCaches();
      await enforceStorageQuota();
    } finally {
      activeMaintenance = null;
    }
  })();

  return activeMaintenance;
}

/**
 * Starts automatic background cache pruning and quota enforcement.
 * Runs immediately on startup, on periodic interval, when returning to foreground,
 * and (with cooldown) if a QuotaExceededError rejection occurs.
 */
export function startCacheMaintenance(): () => void {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return () => {};
  }

  void runCacheMaintenance(true);

  const intervalId = window.setInterval(() => {
    void runCacheMaintenance(true);
  }, CACHE_MAINTENANCE_TIMINGS.intervalMs);

  const handleVisibility = () => {
    if (document.visibilityState === 'visible') {
      void runCacheMaintenance(false);
    }
  };

  const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
    const reason = event.reason as { name?: string } | undefined;
    if (reason?.name !== 'QuotaExceededError') return;
    const now = Date.now();
    if (now - lastQuotaPurgeAt < CACHE_MAINTENANCE_TIMINGS.quotaErrorCooldownMs) return;
    lastQuotaPurgeAt = now;
    void deleteCachesIfPresent([...TILE_CACHE_NAMES, ...API_CACHE_NAMES]).catch(() => {});
  };

  document.addEventListener('visibilitychange', handleVisibility);
  window.addEventListener('unhandledrejection', handleUnhandledRejection);

  return () => {
    window.clearInterval(intervalId);
    document.removeEventListener('visibilitychange', handleVisibility);
    window.removeEventListener('unhandledrejection', handleUnhandledRejection);
  };
}
