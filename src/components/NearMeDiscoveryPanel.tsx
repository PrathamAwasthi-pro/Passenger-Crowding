import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BellRing, LocateFixed, MapPin, Navigation } from 'lucide-react';
import { CITIES, type GtfsFeed } from '../data/transitData';
import { type NearbyHubResult, findNearbyHubs } from '../data/commuterFeatures';
import { type CommuterProfile, saveCommuterProfile } from '../utils/profileStorage';

interface NearMeDiscoveryPanelProps {
  cityId: string;
  gtfsFeeds: GtfsFeed[];
  crowdMultiplier: number;
  profile: CommuterProfile;
  onProfileUpdated: (next: CommuterProfile) => void;
  onJumpToHub: (hub: NearbyHubResult) => void;
}

export const NearMeDiscoveryPanel: React.FC<NearMeDiscoveryPanelProps> = ({
  cityId,
  gtfsFeeds,
  crowdMultiplier,
  profile,
  onProfileUpdated,
  onJumpToHub
}) => {
  const defaultCity = CITIES.find(c => c.id === cityId) || CITIES[0];
  const [coords, setCoords] = useState<[number, number]>(defaultCity.ll);
  const [locationLabel, setLocationLabel] = useState(`Using ${defaultCity.name} city center`);
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [notifPerm, setNotifPerm] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const lastAlertedRef = useRef<string>('');

  const nearbyHubs = useMemo(
    () => findNearbyHubs(coords[0], coords[1], gtfsFeeds, crowdMultiplier, 10),
    [coords, gtfsFeeds, crowdMultiplier]
  );

  const geofenceHits = useMemo(
    () =>
      nearbyHubs.filter(
        h => h.distanceKm <= profile.geofenceRadiusKm && h.crowdPct >= profile.defaultThresholdPct
      ),
    [nearbyHubs, profile.geofenceRadiusKm, profile.defaultThresholdPct]
  );

  useEffect(() => {
    if (!profile.geofenceAlertsEnabled || geofenceHits.length === 0) return;
    const signature = geofenceHits.map(h => `${h.id}:${Math.round(h.crowdPct / 5)}`).join('|');
    if (signature === lastAlertedRef.current) return;
    lastAlertedRef.current = signature;
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification('PassengerLens Geofence Alert', {
          body: `${geofenceHits[0].label} (${geofenceHits[0].distanceKm.toFixed(1)} km away) is at ${geofenceHits[0].crowdPct}% load.`
        });
      } catch {
        // ignore notification errors in sandboxed iframes
      }
    }
  }, [profile.geofenceAlertsEnabled, geofenceHits]);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGpsError('Geolocation is unavailable on this browser. Choose a city fallback below.');
      return;
    }
    setLocating(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      pos => {
        setCoords([pos.coords.latitude, pos.coords.longitude]);
        setLocationLabel(
          `GPS fix (${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)})`
        );
        setLocating(false);
      },
      err => {
        setLocating(false);
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied. Pick a fallback city below to inspect nearby hubs.'
            : 'Could not obtain a GPS signal. Pick a fallback city below.'
        );
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    );
  };

  const handleToggleAlerts = async () => {
    const enabling = !profile.geofenceAlertsEnabled;
    if (enabling && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      try {
        const perm = await Notification.requestPermission();
        setNotifPerm(perm);
      } catch {
        // keep in-app alert working even if browser notification prompt is blocked
      }
    }
    const updated = saveCommuterProfile({
      ...profile,
      geofenceAlertsEnabled: enabling
    });
    onProfileUpdated(updated);
  };

  const updateGeofence = (nextRadius: number, nextThreshold: number) => {
    const updated = saveCommuterProfile({
      ...profile,
      geofenceRadiusKm: nextRadius,
      defaultThresholdPct: nextThreshold
    });
    onProfileUpdated(updated);
  };

  const crowdText = (pct: number) =>
    pct >= 78
      ? 'text-rose-600 dark:text-rose-400'
      : pct >= 55
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-emerald-600 dark:text-emerald-400';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleUseGps}
            disabled={locating}
            className="px-3 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <LocateFixed className="w-3.5 h-3.5" />
            <span>{locating ? 'Locating…' : 'Use My GPS'}</span>
          </button>
          <span className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            <span>{locationLabel}</span>
          </span>
        </div>

        <button
          type="button"
          onClick={handleToggleAlerts}
          className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 ${
            profile.geofenceAlertsEnabled
              ? 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
          }`}
        >
          <BellRing className="w-3.5 h-3.5" />
          <span>
            Geofence Alerts {profile.geofenceAlertsEnabled ? 'On' : 'Off'}
            {notifPerm === 'denied' ? ' (In-App)' : ''}
          </span>
        </button>
      </div>

      {gpsError && (
        <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl px-3 py-2">
          {gpsError}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1">
          Fallback city:
        </span>
        {CITIES.map(city => (
          <button
            key={city.id}
            type="button"
            onClick={() => {
              setCoords(city.ll);
              setLocationLabel(`Using ${city.name} city center`);
              setGpsError(null);
            }}
            className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-pink-400 text-[11px] font-medium text-slate-700 dark:text-slate-200"
          >
            {city.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3">
        <label className="space-y-1">
          <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 flex justify-between">
            <span>Geofence Radius</span>
            <span className="font-mono tabular-nums">{profile.geofenceRadiusKm} km</span>
          </span>
          <input
            type="range"
            min={1}
            max={25}
            step={0.5}
            value={profile.geofenceRadiusKm}
            onChange={e => updateGeofence(Number(e.target.value), profile.defaultThresholdPct)}
            className="w-full accent-pink-600"
          />
        </label>

        <label className="space-y-1">
          <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 flex justify-between">
            <span>Alert Threshold</span>
            <span className="font-mono tabular-nums">≥ {profile.defaultThresholdPct}%</span>
          </span>
          <input
            type="range"
            min={40}
            max={95}
            step={5}
            value={profile.defaultThresholdPct}
            onChange={e => updateGeofence(profile.geofenceRadiusKm, Number(e.target.value))}
            className="w-full accent-pink-600"
          />
        </label>
      </div>

      {profile.geofenceAlertsEnabled && geofenceHits.length > 0 && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-300 flex items-start gap-2">
          <BellRing className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            {geofenceHits.length} nearby {geofenceHits.length === 1 ? 'hub exceeds' : 'hubs exceed'}{' '}
            {profile.defaultThresholdPct}% within {profile.geofenceRadiusKm} km:{' '}
            {geofenceHits.map(h => `${h.label} (${h.crowdPct}%)`).join(', ')}.
          </span>
        </div>
      )}

      <ul className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
        {nearbyHubs.map(hub => {
          const insideFence = hub.distanceKm <= profile.geofenceRadiusKm;
          return (
            <li key={hub.id} className="py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {hub.label}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {hub.sublabel} ·{' '}
                  <span className="font-mono tabular-nums">
                    {hub.distanceKm < 1
                      ? `${Math.round(hub.distanceKm * 1000)} m`
                      : `${hub.distanceKm.toFixed(1)} km`}
                  </span>
                  {insideFence && (
                    <span className="text-pink-600 dark:text-pink-400 font-semibold"> · In geofence</span>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className={`font-mono tabular-nums text-xs font-bold ${crowdText(hub.crowdPct)}`}>
                  {hub.crowdPct}%
                </span>
                <button
                  type="button"
                  onClick={() => onJumpToHub(hub)}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-pink-400 text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1"
                >
                  <Navigation className="w-3 h-3" />
                  <span>Jump</span>
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
