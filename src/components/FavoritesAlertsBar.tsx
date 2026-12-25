import React, { useEffect, useState } from 'react';
import { Bell, BellRing, Bookmark, QrCode, Trash2, User } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import {
  PROFILE_CHANGE_EVENT,
  type StoredFavorite,
  loadCommuterProfile,
  saveCommuterProfile
} from '../utils/profileStorage';

export type SavedFavorite = StoredFavorite;

interface FavoritesAlertsBarProps {
  currentKey: string;
  currentLabel: string;
  currentMode: SavedFavorite['mode'];
  currentPct: number;
  currentCityId?: string;
  currentIata?: string;
  currentLineId?: string;
  onJump: (fav: SavedFavorite) => void;
  getLivePct: (fav: SavedFavorite) => number;
  onOpenProfile?: () => void;
  onShare?: () => void;
}

export const FavoritesAlertsBar: React.FC<FavoritesAlertsBarProps> = ({
  currentKey,
  currentLabel,
  currentMode,
  currentPct,
  currentCityId,
  currentIata,
  currentLineId,
  onJump,
  getLivePct,
  onOpenProfile,
  onShare
}) => {
  const { t } = useI18n();
  const [favorites, setFavorites] = useState<SavedFavorite[]>(() => loadCommuterProfile().favorites);
  const [notifEnabled, setNotifEnabled] = useState(
    typeof Notification !== 'undefined' && Notification.permission === 'granted'
  );
  const [alertLimit, setAlertLimit] = useState<number>(() => loadCommuterProfile().defaultThresholdPct);

  useEffect(() => {
    const sync = () => {
      const profile = loadCommuterProfile();
      setFavorites(profile.favorites);
      setAlertLimit(profile.defaultThresholdPct);
    };
    window.addEventListener(PROFILE_CHANGE_EVENT, sync);
    return () => window.removeEventListener(PROFILE_CHANGE_EVENT, sync);
  }, []);

  const persistFavorites = (nextFavs: SavedFavorite[], nextLimit = alertLimit) => {
    const profile = loadCommuterProfile();
    saveCommuterProfile({
      ...profile,
      defaultThresholdPct: nextLimit,
      favorites: nextFavs
    });
    setFavorites(nextFavs);
    setAlertLimit(nextLimit);
  };

  const isPinned = favorites.some(f => f.key === currentKey);

  const togglePin = () => {
    if (isPinned) {
      persistFavorites(favorites.filter(f => f.key !== currentKey));
    } else {
      persistFavorites(
        [
          {
            key: currentKey,
            label: currentLabel,
            mode: currentMode,
            thresholdPct: alertLimit,
            cityId: currentCityId,
            iata: currentIata,
            lineId: currentLineId
          },
          ...favorites
        ].slice(0, 12)
      );
    }
  };

  const triggeredAlerts = favorites
    .map(fav => ({ fav, pct: getLivePct(fav) }))
    .filter(item => item.pct >= item.fav.thresholdPct);

  const requestNotif = async () => {
    if (typeof Notification === 'undefined') return;
    try {
      const perm = await Notification.requestPermission();
      setNotifEnabled(perm === 'granted');
      if (perm === 'granted' && triggeredAlerts.length > 0) {
        new Notification('PassengerLens Crowd Alert', {
          body: `${triggeredAlerts[0].fav.label} is at ${triggeredAlerts[0].pct}% crowding.`
        });
      }
    } catch {
      // ignore notification errors in restricted iframes
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={togglePin}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors whitespace-nowrap shrink-0 ${
              isPinned
                ? 'bg-pink-600 text-white border-pink-600'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-pink-400'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>{isPinned ? t('pinned') : t('pinCurrent')}</span>
          </button>

          <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[14rem]">
            {currentLabel} · <strong className="font-mono tabular-nums">{currentPct}%</strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 text-[11px]">
          <label className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
            <span>{t('alerts')} ≥</span>
            <select
              value={alertLimit}
              onChange={e => persistFavorites(favorites, Number(e.target.value))}
              className="px-1.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-slate-900 dark:text-slate-100"
            >
              {[50, 65, 75, 80, 85, 90].map(v => (
                <option key={v} value={v}>
                  {v}%
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={requestNotif}
            className={`px-2 py-1 rounded-lg font-semibold flex items-center gap-1 border whitespace-nowrap ${
              notifEnabled
                ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {notifEnabled ? <BellRing className="w-3 h-3" /> : <Bell className="w-3 h-3" />}
            <span className="hidden sm:inline">{notifEnabled ? t('enableNotifications') : 'Notify'}</span>
          </button>
          {onShare && (
            <button
              type="button"
              onClick={onShare}
              className="px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 border whitespace-nowrap bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-pink-400"
            >
              <QrCode className="w-3 h-3 text-pink-600 dark:text-pink-400" />
              <span className="hidden sm:inline">Share QR</span>
            </button>
          )}
          {onOpenProfile && (
            <button
              type="button"
              onClick={onOpenProfile}
              className="px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 border whitespace-nowrap bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-pink-400"
            >
              <User className="w-3 h-3 text-pink-600 dark:text-pink-400" />
              <span>Profile & Backup</span>
            </button>
          )}
        </div>
      </div>

      {favorites.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {favorites.map(fav => {
            const pct = getLivePct(fav);
            const hot = pct >= fav.thresholdPct;
            return (
              <div
                key={fav.key}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] border shrink-0 ${
                  hot
                    ? 'bg-rose-50 dark:bg-rose-500/10 border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <button type="button" onClick={() => onJump(fav)} className="font-semibold hover:underline flex items-center gap-1.5">
                  <span className="truncate max-w-[10rem]">{fav.label}</span>
                  <span className="font-mono tabular-nums font-bold">{pct}%</span>
                  {hot && <BellRing className="w-3 h-3 shrink-0" />}
                </button>
                <button
                  type="button"
                  onClick={() => persistFavorites(favorites.filter(x => x.key !== fav.key))}
                  aria-label={`Remove ${fav.label}`}
                  className="text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {triggeredAlerts.length > 0 && (
        <div className="px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-[11px] font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
          <BellRing className="w-3.5 h-3.5 shrink-0" />
          <span>
            High crowd alert: {triggeredAlerts.map(x => `${x.fav.label} (${x.pct}%)`).join(', ')}
          </span>
        </div>
      )}
    </section>
  );
};
