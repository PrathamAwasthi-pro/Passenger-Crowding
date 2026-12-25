import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { I18nProvider } from './i18n/I18nContext.tsx';
import { initNativeAndroid, isNativeApp } from './utils/nativePlatform.ts';
import './index.css';

initNativeAndroid();

const ACTIVE_CACHE_PREFIX = 'passengerlens-v3';
const ACTIVE_RUNTIME_CACHES = new Set([
  'google-fonts-cache-v2',
  'gstatic-fonts-cache-v2',
  'osm-raster-tiles-v2',
  'esri-raster-tiles-v2',
  'openfreemap-cache-v2',
  'weather-api-cache-v2',
  'api-reports-cache-v2'
]);
const OBSOLETE_CACHE_NAMES = new Set([
  'map-tiles-cache',
  'google-fonts-cache',
  'gstatic-fonts-cache',
  'osm-raster-tiles',
  'esri-raster-tiles',
  'openfreemap-cache',
  'weather-api-cache',
  'api-reports-cache'
]);
const TILE_CACHES = ['osm-raster-tiles-v2', 'esri-raster-tiles-v2', 'openfreemap-cache-v2'];

async function pruneCachesAndQuota(): Promise<void> {
  if (!('caches' in window)) return;
  try {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((name) => {
          if (OBSOLETE_CACHE_NAMES.has(name)) return true;
          if (name.startsWith('passengerlens-') && !name.startsWith(ACTIVE_CACHE_PREFIX)) return true;
          if (name.startsWith('workbox-precache-') && !name.includes(ACTIVE_CACHE_PREFIX)) return true;
          return false;
        })
        .map((name) => caches.delete(name))
    );

    if (navigator.storage?.estimate) {
      const { usage = 0, quota = 0 } = await navigator.storage.estimate();
      if (quota > 0 && usage / quota >= 0.85) {
        await Promise.all(
          TILE_CACHES.filter((name) => ACTIVE_RUNTIME_CACHES.has(name) && keys.includes(name)).map((name) =>
            caches.delete(name)
          )
        );
      }
    }
  } catch {
    // Ignore storage API failures on restricted browser contexts
  }
}

if (typeof window !== 'undefined' && 'serviceWorker' in navigator && !isNativeApp()) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let refreshing = false;
  let lastUpdateCheck = 0;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // Only reload when replacing an already-active worker (skip first-time install)
    if (hadController && !refreshing) {
      refreshing = true;
      window.location.reload();
    }
  });

  pruneCachesAndQuota();

  let updateSW: ((reloadPage?: boolean) => Promise<void>) | undefined;
  updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      updateSW?.(true).catch(() => {});
    },
    onRegisterError() {
      // Silently ignore registration issues on restricted browser contexts
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      const checkUpdate = (force = false) => {
        if (!navigator.onLine) return;
        const now = Date.now();
        if (!force && now - lastUpdateCheck < 60 * 1000) return;
        lastUpdateCheck = now;
        registration.update().catch(() => {});
      };
      checkUpdate(true);
      window.setInterval(() => checkUpdate(true), 30 * 60 * 1000);
      window.addEventListener('online', () => checkUpdate(false));
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') checkUpdate(false);
      });
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <I18nProvider>
    <App />
  </I18nProvider>
);
