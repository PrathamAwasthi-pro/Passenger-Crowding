export interface StoredFavorite {
  key: string;
  label: string;
  mode: 'metro' | 'train' | 'airport' | 'gtfs' | 'intl';
  thresholdPct: number;
  cityId?: string;
  iata?: string;
  lineId?: string;
}

export interface SavedRoute {
  id: string;
  originId: string;
  originLabel: string;
  destId: string;
  destLabel: string;
  preference: 'balanced' | 'fastest' | 'quietest';
  savedAt: string;
}

export interface CheckInHistoryItem {
  id: string;
  targetKey: string;
  targetLabel: string;
  level: 'quiet' | 'busy' | 'packed';
  note: string;
  tags?: string[];
  createdAt: string;
}

export interface DepartureReminder {
  id: string;
  label: string;
  timeHHMM: string; // e.g. "08:15"
  cityId: string;
  mode: 'metro' | 'train' | 'airport' | 'gtfs';
  thresholdPct: number;
  enabled: boolean;
  lastTriggeredDate?: string;
}

export interface CommuterProfile {
  displayName: string;
  homeCityId: string;
  defaultThresholdPct: number;
  geofenceRadiusKm: number;
  geofenceAlertsEnabled: boolean;
  favorites: StoredFavorite[];
  savedRoutes: SavedRoute[];
  checkInHistory: CheckInHistoryItem[];
  reminders: DepartureReminder[];
  commuteTripsLogged: number;
  updatedAt: string;
}

export const PROFILE_STORAGE_KEY = 'tp_commuter_profile_v1';
const LEGACY_FAVORITES_KEY = 'tp_favorites_v1';
export const PROFILE_CHANGE_EVENT = 'passengerlens:profile-changed';

export function createDefaultProfile(): CommuterProfile {
  let legacyFavs: StoredFavorite[] = [];
  try {
    const raw = JSON.parse(localStorage.getItem(LEGACY_FAVORITES_KEY) || '[]');
    if (Array.isArray(raw)) {
      legacyFavs = raw.slice(0, 20);
    }
  } catch {
    // ignore storage errors
  }

  return {
    displayName: 'Commuter Profile',
    homeCityId: 'delhi',
    defaultThresholdPct: 80,
    geofenceRadiusKm: 3,
    geofenceAlertsEnabled: false,
    favorites: legacyFavs,
    savedRoutes: [],
    checkInHistory: [],
    reminders: [],
    commuteTripsLogged: 0,
    updatedAt: new Date().toISOString()
  };
}

function sanitizeFavorite(item: unknown): StoredFavorite | null {
  if (!item || typeof item !== 'object') return null;
  const obj = item as Record<string, unknown>;
  const key = typeof obj.key === 'string' ? obj.key.trim().slice(0, 80) : '';
  const label = typeof obj.label === 'string' ? obj.label.trim().slice(0, 80) : '';
  const mode = obj.mode;
  if (!key || !label || !['metro', 'train', 'airport', 'gtfs', 'intl'].includes(String(mode))) {
    return null;
  }
  const threshold = Number(obj.thresholdPct);
  return {
    key,
    label,
    mode: mode as StoredFavorite['mode'],
    thresholdPct: Number.isFinite(threshold) ? Math.max(30, Math.min(95, Math.round(threshold))) : 80,
    cityId: typeof obj.cityId === 'string' ? obj.cityId.slice(0, 40) : undefined,
    iata: typeof obj.iata === 'string' ? obj.iata.slice(0, 8) : undefined,
    lineId: typeof obj.lineId === 'string' ? obj.lineId.slice(0, 60) : undefined
  };
}

function sanitizeRoute(item: unknown): SavedRoute | null {
  if (!item || typeof item !== 'object') return null;
  const obj = item as Record<string, unknown>;
  const id = typeof obj.id === 'string' ? obj.id.slice(0, 60) : '';
  const originId = typeof obj.originId === 'string' ? obj.originId.slice(0, 60) : '';
  const originLabel = typeof obj.originLabel === 'string' ? obj.originLabel.slice(0, 80) : '';
  const destId = typeof obj.destId === 'string' ? obj.destId.slice(0, 60) : '';
  const destLabel = typeof obj.destLabel === 'string' ? obj.destLabel.slice(0, 80) : '';
  const pref = obj.preference;
  if (!id || !originId || !destId || !originLabel || !destLabel) return null;
  return {
    id,
    originId,
    originLabel,
    destId,
    destLabel,
    preference: pref === 'fastest' || pref === 'quietest' ? pref : 'balanced',
    savedAt: typeof obj.savedAt === 'string' ? obj.savedAt.slice(0, 40) : new Date().toISOString()
  };
}

function sanitizeCheckIn(item: unknown): CheckInHistoryItem | null {
  if (!item || typeof item !== 'object') return null;
  const obj = item as Record<string, unknown>;
  const id = typeof obj.id === 'string' ? obj.id.slice(0, 60) : '';
  const targetKey = typeof obj.targetKey === 'string' ? obj.targetKey.slice(0, 80) : '';
  const targetLabel = typeof obj.targetLabel === 'string' ? obj.targetLabel.slice(0, 80) : '';
  const level = obj.level;
  if (!id || !targetKey || !targetLabel || !['quiet', 'busy', 'packed'].includes(String(level))) {
    return null;
  }
  return {
    id,
    targetKey,
    targetLabel,
    level: level as CheckInHistoryItem['level'],
    note: typeof obj.note === 'string' ? obj.note.slice(0, 180) : '',
    tags: Array.isArray(obj.tags)
      ? obj.tags.filter((t): t is string => typeof t === 'string').map(t => t.slice(0, 24)).slice(0, 4)
      : undefined,
    createdAt: typeof obj.createdAt === 'string' ? obj.createdAt.slice(0, 40) : new Date().toISOString()
  };
}

function sanitizeReminder(item: unknown): DepartureReminder | null {
  if (!item || typeof item !== 'object') return null;
  const obj = item as Record<string, unknown>;
  const id = typeof obj.id === 'string' ? obj.id.slice(0, 60) : '';
  const label = typeof obj.label === 'string' ? obj.label.trim().slice(0, 60) : '';
  const timeHHMM = typeof obj.timeHHMM === 'string' && /^\d{2}:\d{2}$/.test(obj.timeHHMM) ? obj.timeHHMM : '';
  const cityId = typeof obj.cityId === 'string' ? obj.cityId.slice(0, 32) : 'delhi';
  const mode = String(obj.mode || 'metro');
  if (!id || !label || !timeHHMM || !['metro', 'train', 'airport', 'gtfs'].includes(mode)) {
    return null;
  }
  const threshold = Number(obj.thresholdPct);
  return {
    id,
    label,
    timeHHMM,
    cityId,
    mode: mode as DepartureReminder['mode'],
    thresholdPct: Number.isFinite(threshold) ? Math.max(40, Math.min(95, Math.round(threshold))) : 75,
    enabled: obj.enabled !== false,
    lastTriggeredDate: typeof obj.lastTriggeredDate === 'string' ? obj.lastTriggeredDate.slice(0, 16) : undefined
  };
}

export function sanitizeProfile(raw: unknown): CommuterProfile {
  const base = createDefaultProfile();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;
  const threshold = Number(obj.defaultThresholdPct);
  const radius = Number(obj.geofenceRadiusKm);

  const favorites = Array.isArray(obj.favorites)
    ? obj.favorites.map(sanitizeFavorite).filter((x): x is StoredFavorite => Boolean(x)).slice(0, 25)
    : base.favorites;

  const savedRoutes = Array.isArray(obj.savedRoutes)
    ? obj.savedRoutes.map(sanitizeRoute).filter((x): x is SavedRoute => Boolean(x)).slice(0, 25)
    : [];

  const checkInHistory = Array.isArray(obj.checkInHistory)
    ? obj.checkInHistory.map(sanitizeCheckIn).filter((x): x is CheckInHistoryItem => Boolean(x)).slice(0, 60)
    : [];

  const reminders = Array.isArray(obj.reminders)
    ? obj.reminders.map(sanitizeReminder).filter((x): x is DepartureReminder => Boolean(x)).slice(0, 15)
    : [];

  const commuteTripsLogged = Number.isFinite(Number(obj.commuteTripsLogged))
    ? Math.max(0, Math.min(10000, Math.round(Number(obj.commuteTripsLogged))))
    : 0;

  return {
    displayName:
      typeof obj.displayName === 'string' && obj.displayName.trim()
        ? obj.displayName.trim().slice(0, 40)
        : base.displayName,
    homeCityId: typeof obj.homeCityId === 'string' && obj.homeCityId.trim() ? obj.homeCityId.slice(0, 32) : 'delhi',
    defaultThresholdPct: Number.isFinite(threshold) ? Math.max(30, Math.min(95, Math.round(threshold))) : 80,
    geofenceRadiusKm: Number.isFinite(radius) ? Math.max(0.5, Math.min(25, Number(radius.toFixed(1)))) : 3,
    geofenceAlertsEnabled: Boolean(obj.geofenceAlertsEnabled),
    favorites,
    savedRoutes,
    checkInHistory,
    reminders,
    commuteTripsLogged,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt.slice(0, 40) : new Date().toISOString()
  };
}

export function loadCommuterProfile(): CommuterProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) {
      const def = createDefaultProfile();
      saveCommuterProfile(def);
      return def;
    }
    return sanitizeProfile(JSON.parse(raw));
  } catch {
    return createDefaultProfile();
  }
}

export function saveCommuterProfile(next: CommuterProfile): CommuterProfile {
  const clean: CommuterProfile = {
    ...sanitizeProfile(next),
    updatedAt: new Date().toISOString()
  };
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(clean));
    localStorage.setItem(LEGACY_FAVORITES_KEY, JSON.stringify(clean.favorites));
    window.dispatchEvent(new CustomEvent(PROFILE_CHANGE_EVENT, { detail: clean }));
  } catch {
    // ignore storage errors
  }
  return clean;
}

export function appendCheckInHistory(entry: CheckInHistoryItem): CommuterProfile {
  const current = loadCommuterProfile();
  const deduped = current.checkInHistory.filter(item => item.id !== entry.id);
  return saveCommuterProfile({
    ...current,
    checkInHistory: [entry, ...deduped].slice(0, 60)
  });
}

export function addSavedRoute(route: Omit<SavedRoute, 'id' | 'savedAt'>): CommuterProfile {
  const current = loadCommuterProfile();
  const existing = current.savedRoutes.find(
    r => r.originId === route.originId && r.destId === route.destId && r.preference === route.preference
  );
  if (existing) return current;
  const entry: SavedRoute = {
    ...route,
    id: `rt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    savedAt: new Date().toISOString()
  };
  return saveCommuterProfile({
    ...current,
    savedRoutes: [entry, ...current.savedRoutes].slice(0, 25)
  });
}

export function removeSavedRoute(routeId: string): CommuterProfile {
  const current = loadCommuterProfile();
  return saveCommuterProfile({
    ...current,
    savedRoutes: current.savedRoutes.filter(r => r.id !== routeId)
  });
}

export function addDepartureReminder(reminder: Omit<DepartureReminder, 'id'>): CommuterProfile {
  const current = loadCommuterProfile();
  const entry: DepartureReminder = {
    ...reminder,
    id: `rem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
  };
  return saveCommuterProfile({
    ...current,
    reminders: [entry, ...current.reminders].slice(0, 15)
  });
}

export function updateDepartureReminder(
  id: string,
  patch: Partial<Pick<DepartureReminder, 'enabled' | 'lastTriggeredDate' | 'thresholdPct' | 'timeHHMM'>>
): CommuterProfile {
  const current = loadCommuterProfile();
  return saveCommuterProfile({
    ...current,
    reminders: current.reminders.map(r => (r.id === id ? { ...r, ...patch } : r))
  });
}

export function removeDepartureReminder(id: string): CommuterProfile {
  const current = loadCommuterProfile();
  return saveCommuterProfile({
    ...current,
    reminders: current.reminders.filter(r => r.id !== id)
  });
}

export function incrementLoggedCommutes(count = 1): CommuterProfile {
  const current = loadCommuterProfile();
  return saveCommuterProfile({
    ...current,
    commuteTripsLogged: Math.max(0, current.commuteTripsLogged + count)
  });
}

export function exportProfileBackup(profile: CommuterProfile): string {
  return JSON.stringify(
    {
      app: 'PassengerLens India',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      profile: sanitizeProfile(profile)
    },
    null,
    2
  );
}

export function parseProfileBackup(jsonText: string): CommuterProfile | null {
  try {
    const parsed = JSON.parse(jsonText) as Record<string, unknown>;
    const candidate = parsed && typeof parsed === 'object' && 'profile' in parsed ? parsed.profile : parsed;
    if (!candidate || typeof candidate !== 'object') return null;
    return sanitizeProfile(candidate);
  } catch {
    return null;
  }
}
