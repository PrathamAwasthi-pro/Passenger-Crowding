export const CACHE_VERSION = 'v3';
export const CACHE_ID = `passengerlens-${CACHE_VERSION}`;

export interface RuntimeCachePolicy {
  readonly cacheName: string;
  readonly expiration: {
    readonly maxEntries: number;
    readonly maxAgeSeconds: number;
    readonly purgeOnQuotaError: true;
  };
  readonly cacheableResponse: {
    readonly statuses: number[];
  };
  readonly networkTimeoutSeconds?: number;
}

export type RuntimeCacheHandler =
  | 'CacheFirst'
  | 'StaleWhileRevalidate'
  | 'NetworkFirst'
  | 'NetworkOnly';

export interface UrlMatchContext {
  url: URL;
  request: Request;
}

export interface RuntimeCachingRule {
  urlPattern: RegExp | ((ctx: UrlMatchContext) => boolean);
  handler: RuntimeCacheHandler;
  options?: RuntimeCachePolicy;
}

const DAY_SECONDS = 60 * 60 * 24;

export const RUNTIME_CACHES = {
  googleFonts: `google-fonts-cache-${CACHE_VERSION}`,
  gstaticFonts: `gstatic-fonts-cache-${CACHE_VERSION}`,
  osmTiles: `osm-raster-tiles-${CACHE_VERSION}`,
  esriTiles: `esri-raster-tiles-${CACHE_VERSION}`,
  openFreeMap: `openfreemap-cache-${CACHE_VERSION}`,
  weatherApi: `weather-api-cache-${CACHE_VERSION}`,
  apiReports: `api-reports-cache-${CACHE_VERSION}`,
} as const;

export const CACHE_POLICIES = {
  googleFonts: {
    cacheName: RUNTIME_CACHES.googleFonts,
    expiration: { maxEntries: 10, maxAgeSeconds: DAY_SECONDS * 365, purgeOnQuotaError: true },
    cacheableResponse: { statuses: [0, 200] },
  },
  gstaticFonts: {
    cacheName: RUNTIME_CACHES.gstaticFonts,
    expiration: { maxEntries: 10, maxAgeSeconds: DAY_SECONDS * 365, purgeOnQuotaError: true },
    cacheableResponse: { statuses: [0, 200] },
  },
  osmTiles: {
    cacheName: RUNTIME_CACHES.osmTiles,
    expiration: { maxEntries: 250, maxAgeSeconds: DAY_SECONDS * 7, purgeOnQuotaError: true },
    cacheableResponse: { statuses: [0, 200] },
  },
  esriTiles: {
    cacheName: RUNTIME_CACHES.esriTiles,
    expiration: { maxEntries: 300, maxAgeSeconds: DAY_SECONDS * 14, purgeOnQuotaError: true },
    cacheableResponse: { statuses: [0, 200] },
  },
  openFreeMap: {
    cacheName: RUNTIME_CACHES.openFreeMap,
    expiration: { maxEntries: 150, maxAgeSeconds: DAY_SECONDS * 7, purgeOnQuotaError: true },
    cacheableResponse: { statuses: [0, 200] },
  },
  weatherApi: {
    cacheName: RUNTIME_CACHES.weatherApi,
    networkTimeoutSeconds: 4,
    expiration: { maxEntries: 30, maxAgeSeconds: 60 * 30, purgeOnQuotaError: true },
    cacheableResponse: { statuses: [0, 200] },
  },
  apiReports: {
    cacheName: RUNTIME_CACHES.apiReports,
    networkTimeoutSeconds: 4,
    expiration: { maxEntries: 40, maxAgeSeconds: 60 * 10, purgeOnQuotaError: true },
    cacheableResponse: { statuses: [0, 200] },
  },
} as const satisfies Record<keyof typeof RUNTIME_CACHES, RuntimeCachePolicy>;

export const NAVIGATE_FALLBACK_DENYLIST: readonly RegExp[] = [
  /^\/api\//,
  /^\/@vite\//,
  /^\/maplibre\//,
];

export const RUNTIME_CACHING_RULES: readonly RuntimeCachingRule[] = [
  {
    urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
    handler: 'CacheFirst',
    options: CACHE_POLICIES.googleFonts,
  },
  {
    urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
    handler: 'CacheFirst',
    options: CACHE_POLICIES.gstaticFonts,
  },
  {
    urlPattern: /^https:\/\/tile\.openstreetmap\.org\/.*/i,
    handler: 'StaleWhileRevalidate',
    options: CACHE_POLICIES.osmTiles,
  },
  {
    urlPattern: /^https:\/\/server\.arcgisonline\.com\/.*/i,
    handler: 'CacheFirst',
    options: CACHE_POLICIES.esriTiles,
  },
  {
    urlPattern: /^https:\/\/tiles\.openfreemap\.org\/.*/i,
    handler: 'StaleWhileRevalidate',
    options: CACHE_POLICIES.openFreeMap,
  },
  {
    urlPattern: /^https:\/\/api\.open-meteo\.com\/.*/i,
    handler: 'NetworkFirst',
    options: CACHE_POLICIES.weatherApi,
  },
  {
    urlPattern: ({ url, request }: UrlMatchContext) =>
      request.method === 'GET' && url.pathname === '/api/reports',
    handler: 'NetworkFirst',
    options: CACHE_POLICIES.apiReports,
  },
  {
    urlPattern: ({ url, request }: UrlMatchContext) =>
      url.pathname.startsWith('/api/railradar/') ||
      (url.pathname === '/api/reports' && request.method !== 'GET'),
    handler: 'NetworkOnly',
  },
];

export const ACTIVE_RUNTIME_CACHE_NAMES: ReadonlySet<string> = new Set(Object.values(RUNTIME_CACHES));

export const TILE_CACHE_NAMES: readonly string[] = [
  CACHE_POLICIES.osmTiles.cacheName,
  CACHE_POLICIES.esriTiles.cacheName,
  CACHE_POLICIES.openFreeMap.cacheName,
];

export const API_CACHE_NAMES: readonly string[] = [
  CACHE_POLICIES.weatherApi.cacheName,
  CACHE_POLICIES.apiReports.cacheName,
];

export const FONT_CACHE_NAMES: readonly string[] = [
  CACHE_POLICIES.googleFonts.cacheName,
  CACHE_POLICIES.gstaticFonts.cacheName,
];

// Base prefixes for all managed runtime caches (catches unversioned, -v1, -v2, etc.)
export const MANAGED_CACHE_BASES: readonly string[] = [
  'google-fonts-cache',
  'gstatic-fonts-cache',
  'osm-raster-tiles',
  'esri-raster-tiles',
  'openfreemap-cache',
  'weather-api-cache',
  'api-reports-cache',
  'map-tiles-cache',
];

export const STORAGE_QUOTA_THRESHOLDS = {
  warn: 0.75,
  critical: 0.88,
  emergency: 0.95,
} as const;

export const WARN_ENTRY_CAPS = {
  tiles: 80,
  api: 15,
} as const;

export const CACHE_MAINTENANCE_TIMINGS = {
  intervalMs: 10 * 60 * 1000,
  throttleMs: 60 * 1000,
  quotaErrorCooldownMs: 15 * 1000,
} as const;

export const SW_UPDATE_TIMINGS = {
  intervalMs: 30 * 60 * 1000,
  throttleMs: 60 * 1000,
} as const;

function matchesManagedBase(cacheName: string): boolean {
  return MANAGED_CACHE_BASES.some(
    (base) => cacheName === base || cacheName.startsWith(`${base}-`)
  );
}

function matchesExactCacheId(cacheName: string): boolean {
  return cacheName === CACHE_ID || cacheName.startsWith(`${CACHE_ID}-`);
}

function includesExactCacheId(cacheName: string): boolean {
  const escaped = CACHE_ID.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|-)${escaped}(?:-|$)`).test(cacheName);
}

/**
 * Returns true if the given Cache Storage key belongs to a previous cache
 * version of this app (unversioned, v1, v2, or mismatched prefix).
 */
export function isObsoleteCacheName(cacheName: string): boolean {
  if (ACTIVE_RUNTIME_CACHE_NAMES.has(cacheName)) {
    return false;
  }
  if (matchesManagedBase(cacheName)) {
    return true;
  }
  if (cacheName.startsWith('passengerlens-') && !matchesExactCacheId(cacheName)) {
    return true;
  }
  if (cacheName.startsWith('workbox-precache-') && !includesExactCacheId(cacheName)) {
    return true;
  }
  if (cacheName.startsWith('workbox-runtime-') && !includesExactCacheId(cacheName)) {
    return true;
  }
  return false;
}

export const PRECACHE_GLOB_PATTERNS: readonly string[] = [
  '**/*.{js,mjs,css,html,ico,png,svg,webp,woff,woff2}',
];

export const PRECACHE_GLOB_IGNORES: readonly string[] = [
  '**/assets/aistudio/*.html',
];

export const IGNORE_URL_PARAMETERS_MATCHING: readonly RegExp[] = [
  /^utm_/,
  /^fbclid$/,
];

export const MAX_PRECACHE_FILE_BYTES = 6 * 1024 * 1024;

export const DEV_NO_STORE_PATHS: ReadonlySet<string> = new Set([
  '/dev-sw.js',
  '/manifest.webmanifest',
]);

export const STATIC_NO_CACHE_SUFFIXES: readonly string[] = [
  '/sw.js',
  '/registerSW.js',
  '/manifest.webmanifest',
  '/index.html',
];

export const CACHE_CONTROL_HEADERS = {
  noCache: 'no-cache',
  noStore: 'no-store',
  immutableAsset: 'public, max-age=31536000, immutable',
} as const;

export function buildWorkboxConfig() {
  return {
    cacheId: CACHE_ID,
    cleanupOutdatedCaches: true,
    clientsClaim: true,
    skipWaiting: true,
    ignoreURLParametersMatching: [...IGNORE_URL_PARAMETERS_MATCHING],
    globPatterns: [...PRECACHE_GLOB_PATTERNS],
    globIgnores: [...PRECACHE_GLOB_IGNORES],
    maximumFileSizeToCacheInBytes: MAX_PRECACHE_FILE_BYTES,
    navigateFallbackDenylist: [...NAVIGATE_FALLBACK_DENYLIST],
    runtimeCaching: [...RUNTIME_CACHING_RULES],
  };
}

