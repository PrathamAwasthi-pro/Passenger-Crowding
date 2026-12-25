import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { I18nProvider } from './i18n/I18nContext.tsx';
import { runCacheMaintenance, startCacheMaintenance } from './utils/cacheManager.ts';
import { initNativeAndroid, isNativeApp } from './utils/nativePlatform.ts';
import './index.css';

initNativeAndroid();

if (typeof window !== 'undefined' && 'serviceWorker' in navigator && !isNativeApp()) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let refreshing = false;
  let lastUpdateCheck = 0;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    void runCacheMaintenance(true);
    // Only reload when replacing an already-active worker (skip first-time install)
    if (hadController && !refreshing) {
      refreshing = true;
      window.location.reload();
    }
  });

  startCacheMaintenance();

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
      void runCacheMaintenance(true);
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
