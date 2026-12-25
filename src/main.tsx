import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { I18nProvider } from './i18n/I18nContext.tsx';
import { initNativeAndroid, isNativeApp } from './utils/nativePlatform.ts';
import './index.css';

initNativeAndroid();

if (typeof window !== 'undefined' && 'serviceWorker' in navigator && !isNativeApp()) {
  registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      const checkUpdate = () => {
        if (navigator.onLine) {
          registration.update().catch(() => {});
        }
      };
      // Check immediately and every 30 minutes, plus when returning to the tab
      checkUpdate();
      setInterval(checkUpdate, 30 * 60 * 1000);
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
