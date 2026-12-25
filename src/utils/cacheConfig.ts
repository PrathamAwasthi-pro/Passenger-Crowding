export const CACHE_VERSION = 'v3';
export const CACHE_ID = `passengerlens-${CACHE_VERSION}`;

export const RUNTIME_CACHES = {
  googleFonts: `google-fonts-cache-${CACHE_VERSION}`,
  gstaticFonts: `gstatic-fonts-cache-${CACHE_VERSION}`,
  osmTiles: `osm-raster-tiles-${CACHE_VERSION}`,
  esriTiles: `esri-raster-tiles-${CACHE_VERSION}`,
  openFreeMap: `openfreemap-cache-${CACHE_VERSION}`,
  weatherApi: `weather-api-cache-${CACHE_VERSION}`,
  apiReports: `api-reports-cache-${CACHE_VERSION}`,
} as const;

export const ACTIVE_RUNTIME_CACHE_NAMES: ReadonlySet<string> = new Set(Object.values(RUNTIME_CACHES));

export const TILE_CACHE_NAMES: readonly string[] = [
  RUNTIME_CACHES.osmTiles,
  RUNTIME_CACHES.esriTiles,
  RUNTIME_CACHES.openFreeMap,
];

export const API_CACHE_NAMES: readonly string[] = [
  RUNTIME_CACHES.weatherApi,
  RUNTIME_CACHES.apiReports,
];

export const FONT_CACHE_NAMES: readonly string[] = [
  RUNTIME_CACHES.googleFonts,
  RUNTIME_CACHES.gstaticFonts,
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

export const STORAGE_WARN_RATIO = 0.75;
export const STORAGE_CRITICAL_RATIO = 0.88;
export const STORAGE_EMERGENCY_RATIO = 0.95;

export const WARN_TILE_MAX_ENTRIES = 80;
export const WARN_API_MAX_ENTRIES = 15;

export const CACHE_MAINTENANCE_INTERVAL_MS = 10 * 60 * 1000;
export const CACHE_MAINTENANCE_THROTTLE_MS = 60 * 1000;

function matchesManagedBase(cacheName: string): boolean {
  return MANAGED_CACHE_BASES.some(
    (base) => cacheName === base || cacheName.startsWith(`${base}-`)
  );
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
  if (cacheName.startsWith('passengerlens-') && !cacheName.startsWith(`${CACHE_ID}`)) {
    return true;
  }
  if (cacheName.startsWith('workbox-precache-') && !cacheName.includes(CACHE_ID)) {
    return true;
  }
  if (cacheName.startsWith('workbox-runtime-') && !cacheName.includes(CACHE_ID)) {
    return true;
  }
  return false;
}
