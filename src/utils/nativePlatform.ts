import { Capacitor } from '@capacitor/core';

export function isNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function isNativeAndroid(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

export function initNativeAndroid(): void {
  if (typeof document === 'undefined') return;
  if (!isNativeAndroid()) return;

  document.documentElement.classList.add('native-android');
  document.documentElement.dataset.platform = 'android';
}
