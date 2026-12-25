import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Route, Trash2, Upload, User, X } from 'lucide-react';
import { CITIES } from '../data/transitData';
import {
  type CommuterProfile,
  type SavedRoute,
  createDefaultProfile,
  exportProfileBackup,
  parseProfileBackup,
  removeSavedRoute,
  saveCommuterProfile
} from '../utils/profileStorage';
import { computeImpactSummary } from '../data/commuterInsights';

interface CommuterProfileModalProps {
  open: boolean;
  profile: CommuterProfile;
  onClose: () => void;
  onSaveProfile: (next: CommuterProfile) => void;
  onLoadRoute?: (route: SavedRoute) => void;
}

export const CommuterProfileModal: React.FC<CommuterProfileModalProps> = ({
  open,
  profile,
  onClose,
  onSaveProfile,
  onLoadRoute
}) => {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [homeCityId, setHomeCityId] = useState(profile.homeCityId);
  const [defaultThresholdPct, setDefaultThresholdPct] = useState(profile.defaultThresholdPct);
  const [geofenceRadiusKm, setGeofenceRadiusKm] = useState(profile.geofenceRadiusKm);
  const [geofenceAlertsEnabled, setGeofenceAlertsEnabled] = useState(profile.geofenceAlertsEnabled);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const flash = (msg: string, isError = false) => {
    if (isError) {
      setErrorMessage(msg);
      setStatusMessage(null);
    } else {
      setStatusMessage(msg);
      setErrorMessage(null);
    }
    window.setTimeout(() => {
      setStatusMessage(null);
      setErrorMessage(null);
    }, 3200);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = saveCommuterProfile({
      ...profile,
      displayName: displayName.trim() || 'Commuter Profile',
      homeCityId,
      defaultThresholdPct,
      geofenceRadiusKm,
      geofenceAlertsEnabled
    });
    onSaveProfile(updated);
    flash('Profile preferences saved locally on this device.');
  };

  const handleExportBackup = () => {
    const json = exportProfileBackup(profile);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `passengerlens-profile-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    flash('JSON backup downloaded.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseProfileBackup(text);
      if (!parsed) {
        flash('Invalid backup file format. Choose a PassengerLens JSON export.', true);
        return;
      }
      const saved = saveCommuterProfile(parsed);
      onSaveProfile(saved);
      setDisplayName(saved.displayName);
      setHomeCityId(saved.homeCityId);
      setDefaultThresholdPct(saved.defaultThresholdPct);
      setGeofenceRadiusKm(saved.geofenceRadiusKm);
      setGeofenceAlertsEnabled(saved.geofenceAlertsEnabled);
      flash('Backup restored successfully.');
    } catch {
      flash('Could not read the selected file.', true);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteRoute = (routeId: string) => {
    const updated = removeSavedRoute(routeId);
    onSaveProfile(updated);
  };

  const handleClearProfile = () => {
    const fresh = saveCommuterProfile({
      ...createDefaultProfile(),
      favorites: [],
      savedRoutes: [],
      checkInHistory: []
    });
    onSaveProfile(fresh);
    setDisplayName(fresh.displayName);
    setHomeCityId(fresh.homeCityId);
    setDefaultThresholdPct(fresh.defaultThresholdPct);
    setGeofenceRadiusKm(fresh.geofenceRadiusKm);
    setGeofenceAlertsEnabled(fresh.geofenceAlertsEnabled);
    setConfirmClear(false);
    flash('Local profile cleared.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Commuter profile and backup"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <User className="w-5 h-5 text-pink-600 dark:text-pink-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                Commuter Profile & Backup
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Saved locally on this device · Live check-ins sync via /api/reports
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-6">
          {(statusMessage || errorMessage) && (
            <div
              className={`rounded-xl border px-3 py-2 text-xs font-medium ${
                errorMessage
                  ? 'border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300'
                  : 'border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {errorMessage || statusMessage}
            </div>
          )}

          {(() => {
            const impact = computeImpactSummary(profile);
            return (
              <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3 text-center">
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">CO₂ Saved</p>
                  <p className="text-sm font-extrabold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                    {impact.co2SavedKg} kg
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Money Saved</p>
                  <p className="text-sm font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                    ₹{impact.moneySavedInr}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Peak Avoided</p>
                  <p className="text-sm font-extrabold font-mono tabular-nums text-pink-600 dark:text-pink-400">
                    {impact.peakMinutesAvoided} min
                  </p>
                </div>
              </div>
            );
          })()}

          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Display Name
                </span>
                <input
                  type="text"
                  value={displayName}
                  maxLength={40}
                  onChange={e => setDisplayName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Home City
                </span>
                <select
                  value={homeCityId}
                  onChange={e => setHomeCityId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                >
                  {CITIES.map(city => (
                    <option key={city.id} value={city.id}>
                      {city.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Default Crowd Alert ({defaultThresholdPct}%)
                </span>
                <input
                  type="range"
                  min={40}
                  max={95}
                  step={5}
                  value={defaultThresholdPct}
                  onChange={e => setDefaultThresholdPct(Number(e.target.value))}
                  className="w-full accent-pink-600"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Geofence Radius ({geofenceRadiusKm} km)
                </span>
                <input
                  type="range"
                  min={1}
                  max={20}
                  step={0.5}
                  value={geofenceRadiusKm}
                  onChange={e => setGeofenceRadiusKm(Number(e.target.value))}
                  className="w-full accent-pink-600"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={geofenceAlertsEnabled}
                  onChange={e => setGeofenceAlertsEnabled(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-600 accent-pink-600"
                />
                <span>Enable geofence crowd alerts for nearby hubs</span>
              </label>

              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-semibold transition-colors"
              >
                Save Preferences
              </button>
            </div>
          </form>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Route className="w-4 h-4 text-pink-600 dark:text-pink-400" />
                <span>Saved Commutes</span>
              </h3>
              <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {profile.savedRoutes.length} routes · {profile.favorites.length} pinned
              </span>
            </div>

            {profile.savedRoutes.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No saved routes yet. Save a comparison from the Trip Planner tab to revisit it here.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
                {profile.savedRoutes.map(rt => (
                  <li key={rt.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {rt.originLabel} → {rt.destLabel}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {rt.preference.charAt(0).toUpperCase() + rt.preference.slice(1)} ·{' '}
                        {new Date(rt.savedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {onLoadRoute && (
                        <button
                          type="button"
                          onClick={() => {
                            onLoadRoute(rt);
                            onClose();
                          }}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-pink-50 dark:hover:bg-pink-500/10 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                        >
                          Open
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteRoute(rt.id)}
                        aria-label={`Delete saved route ${rt.originLabel} to ${rt.destLabel}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Recent Check-In History
              </h3>
              <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {profile.checkInHistory.length} logged
              </span>
            </div>

            {profile.checkInHistory.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Your crowd check-ins will appear here automatically after you submit one.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800 max-h-44 overflow-y-auto border-y border-slate-200 dark:border-slate-800">
                {profile.checkInHistory.slice(0, 12).map(item => (
                  <li key={item.id} className="py-2 flex items-start justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {item.targetLabel}
                      </span>
                      <span
                        className={`ml-2 font-mono text-[11px] uppercase ${
                          item.level === 'quiet'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : item.level === 'packed'
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {item.level}
                      </span>
                      {item.note && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {item.note}
                        </p>
                      )}
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                      {new Date(item.createdAt).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportBackup}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-pink-400 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export JSON Backup</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-pink-400 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import JSON Backup</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>

            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear Local Data</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClearProfile}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
