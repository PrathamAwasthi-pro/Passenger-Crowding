import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { I18nProvider } from './i18n/I18nContext.tsx';
import { initNativeAndroid, isNativeApp } from './utils/nativePlatform.ts';
import './index.css';

initNativeAndroid();

if (typeof window !== 'undefined' && 'serviceWorker' in navigator && !isNativeApp()) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let refreshing = false;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // Only reload when replacing an already-active worker (skip first-time install)
    if (hadController && !refreshing) {
      refreshing = true;
      window.location.reload();
    }
  });

  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      updateSW(true).catch(() => {});
    },
    onRegisterError() {
      // Silently ignore registration issues on restricted browser contexts
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      const checkUpdate = () => {
        if (navigator.onLine) {
          registration.update().catch(() => {});
        }
      };
      checkUpdate();
      window.setInterval(checkUpdate, 30 * 60 * 1000);
      window.addEventListener('online', checkUpdate);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') checkUpdate();
      });
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <I18nProvider>
    <App />
  </I18nProvider>
);
