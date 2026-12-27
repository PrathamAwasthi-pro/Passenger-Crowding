import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Accessibility,
  BellRing,
  Bus,
  Calculator,
  CalendarDays,
  Car,
  Columns3,
  Cpu,
  Globe,
  Layers,
  Leaf,
  LocateFixed,
  Mic,
  Monitor,
  Moon,
  Pause,
  PlaneTakeoff,
  Play,
  Route,
  Search,
  SlidersHorizontal,
  Sun,
  TrainFront,
  TrainTrack,
  Users,
  X
} from 'lucide-react';
import {
  ALL_AIRPORTS,
  ALL_GTFS_CATALOG,
  BASE_HUBS,
  CITIES,
  type GtfsFeed,
  type HubConfig,
  type HubKey,
  type LiveAircraft,
  type LiveRailRow
} from './data/transitData';
import {
  CROWD_STYLES,
  clockIn,
  computeHubHeadcount,
  computeVehiclePeople,
  computeZoneMetrics,
  estimateAircraftPassengers,
  formatCount,
  generateAirportFlights,
  getAirportCrowd,
  getCrossModalHeadcountSummary,
  getGtfsFeedCrowd
} from './utils/crowdMath';
import { CityMap } from './components/CityMap';
import { ZoneCrowdingPanel } from './components/ZoneCrowdingPanel';
import { ScheduleTable } from './components/ScheduleTable';
import { GtfsWorkbench } from './components/GtfsWorkbench';
import { AirportWorkbench } from './components/AirportWorkbench';
import { TrainLiveWorkbench } from './components/TrainLiveWorkbench';
import { TransitLinesWorkbench } from './components/TransitLinesWorkbench';
import { OccupancyChart } from './components/OccupancyChart';
import { LensChat } from './components/LensChat';
import { InternationalScreen } from './components/InternationalScreen';
import { LanguageSelector } from './components/LanguageSelector';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { WeatherImpactCard } from './components/WeatherImpactCard';
import { BestTimeForecast } from './components/BestTimeForecast';
import { FavoritesAlertsBar, type SavedFavorite } from './components/FavoritesAlertsBar';
import { CrowdCheckInWidget } from './components/CrowdCheckInWidget';
import { GlobalToolsDrawer } from './components/GlobalToolsDrawer';
import { VoiceJumpModal } from './components/VoiceJumpModal';
import { type VoiceMatchTarget } from './utils/voiceSearch';
import { CommuterProfileModal } from './components/CommuterProfileModal';
import { HeatmapTimelineBar } from './components/HeatmapTimelineBar';
import { SmartTripPlanner } from './components/SmartTripPlanner';
import { NearMeDiscoveryPanel } from './components/NearMeDiscoveryPanel';
import { CoachGateGuidancePanel } from './components/CoachGateGuidancePanel';
import { AccessibilityComfortPanel } from './components/AccessibilityComfortPanel';
import { EventDisruptionCalendar } from './components/EventDisruptionCalendar';
import { HubComparisonPanel } from './components/HubComparisonPanel';
import { FarePassCalculatorPanel } from './components/FarePassCalculatorPanel';
import { LastMilePanel } from './components/LastMilePanel';
import { MultiCityFloorplanPanel } from './components/MultiCityFloorplanPanel';
import { DepartureRemindersPanel } from './components/DepartureRemindersPanel';
import { QrShareModal } from './components/QrShareModal';
import { CarbonImpactPanel } from './components/CarbonImpactPanel';
import { DisruptionBanner } from './components/DisruptionBanner';
import {
  computeHourMultiplier,
  formatHourLabel,
  getActiveEventImpact,
  getTodayIso,
  getTransitCalendarEvents
} from './data/commuterFeatures';
import {
  PROFILE_CHANGE_EVENT,
  type CommuterProfile,
  type SavedRoute,
  loadCommuterProfile,
  updateDepartureReminder
} from './utils/profileStorage';
import { useI18n } from './i18n/I18nContext';
import {
  ALL_METRO_LINES,
  ALL_RAILWAY_LINES,
  ALL_TRANSIT_LINES,
  INDIA_METRO_LINES,
  type IndiaTransitLine,
  type TransitLineMode
} from './data/metroRailNetwork';

type ThemeMode = 'system' | 'light' | 'dark';

function cloneHubs(): Record<HubKey, HubConfig> {
  return JSON.parse(JSON.stringify(BASE_HUBS)) as Record<HubKey, HubConfig>;
}

function buildAirportHubFromIata(baseAirport: HubConfig, iata: string, crowdMultiplier = 0.45, delayMinutes = 0): HubConfig {
  const meta = ALL_AIRPORTS.find(a => a.iata === iata) || ALL_AIRPORTS[0];
  const cr = getAirportCrowd(meta, crowdMultiplier);
  const flights = generateAirportFlights(meta, crowdMultiplier, delayMinutes);
  return {
    ...baseAirport,
    name: meta.name,
    short: meta.terminals > 1 ? `${meta.iata} T1–T${meta.terminals}` : meta.iata,
    iata: meta.iata,
    city: meta.city,
    area: meta.country ? `${meta.city}, ${meta.country}` : `${meta.city}, ${meta.state}`,
    coords: [meta.lat, meta.lon],
    zoom: 11,
    bbox: {
      lamin: Number((meta.lat - 0.25).toFixed(4)),
      lamax: Number((meta.lat + 0.25).toFixed(4)),
      lomin: Number((meta.lon - 0.25).toFixed(4)),
      lomax: Number((meta.lon + 0.25).toFixed(4))
    },
    title: `${meta.iata} — terminal headcount, security lanes & gates`,
    passengerCount: Math.round((cr.baseDensity / 100) * meta.capacity),
    capacity: meta.capacity,
    sensorsOnline: `${Math.max(16, meta.terminals * 40)}/${Math.max(16, meta.terminals * 40)}`,
    zones: cr.zones,
    vehicles: flights.map((f, idx) => ({
      id: f.id,
      dest: f.dest,
      line: f.line,
      inMin: 12 + idx * 16,
      delay: Math.max(0, (f.delay ?? 0) - delayMinutes),
      density: f.density ?? 60,
      capacity: f.capacity ?? 186
    }))
  };
}

function buildCityHubs(cityId: string): Record<HubKey, HubConfig> {
  const hubs = cloneHubs();
  const city = CITIES.find(c => c.id === cityId);
  if (!city || city.id === 'delhi') {
    hubs.airport = buildAirportHubFromIata(hubs.airport, 'DEL');
    return hubs;
  }

  if (city.metro) {
    hubs.metro.name = city.metro.name;
    hubs.metro.short = city.metro.short;
    hubs.metro.area = city.metro.area;
    hubs.metro.coords = city.metro.coords;
    hubs.metro.zoom = 14;
    hubs.metro.system = city.metro.system;
    hubs.metro.capacity = city.metro.capacity;
    hubs.metro.passengerCount = Math.round(city.metro.capacity * 0.44);
    hubs.metro.title = `${city.metro.short} — platform zones & coach headcount`;
    hubs.metro.vehicles = city.metro.vehicles.map(v => ({
      id: v[0],
      dest: v[1],
      line: v[2],
      inMin: v[3],
      delay: v[4],
      density: v[5],
      capacity: v[6]
    }));
  }

  if (city.rail) {
    hubs.train.name = city.rail.name;
    hubs.train.short = city.rail.code;
    hubs.train.stationCode = city.rail.code;
    hubs.train.area = city.rail.area;
    hubs.train.coords = city.rail.coords;
    hubs.train.zoom = 15;
    hubs.train.capacity = city.rail.capacity;
    hubs.train.passengerCount = Math.round(city.rail.capacity * 0.56);
    hubs.train.title = `${city.rail.code} — platform zones & train coach headcount`;
    hubs.train.vehicles = city.rail.vehicles.map(v => ({
      id: v[0],
      dest: v[1],
      line: v[2],
      inMin: v[3],
      delay: v[4],
      density: v[5],
      capacity: v[6]
    }));
  }

  if (city.air) {
    hubs.airport = buildAirportHubFromIata(hubs.airport, city.air.iata);
  }

  return hubs;
}

export default function App() {
  const { t, speak } = useI18n();
  const [toolsOpen, setToolsOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [speakOnJump, setSpeakOnJump] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tp_voice_speak') !== '0';
    } catch {
      return true;
    }
  });
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('tp_theme');
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    } catch {
      // ignore storage errors
    }
    return 'dark';
  });

  const [isDark, setIsDark] = useState(true);
  const [screen, setScreen] = useState<'india' | 'international'>('india');
  const [currentHub, setCurrentHub] = useState<HubKey>('metro');
  const [cityId, setCityId] = useState('delhi');
  const [hubs, setHubs] = useState<Record<HubKey, HubConfig>>(() => buildCityHubs('delhi'));
  const [crowdMultiplier, setCrowdMultiplier] = useState(0.45);
  const [delayMinutes, setDelayMinutes] = useState(1);
  const [liveTickEnabled, setLiveTickEnabled] = useState(true);
  const [sensorPanelOpen, setSensorPanelOpen] = useState(false);
  const [indiaMode, setIndiaMode] = useState(true);
  const [worldMode, setWorldMode] = useState(false);
  const [railradarConfigured, setRailradarConfigured] = useState<boolean | null>(null);

  const [uploadedGtfs, setUploadedGtfs] = useState<GtfsFeed[]>([]);
  const [activeGtfsId, setActiveGtfsId] = useState<string>(ALL_GTFS_CATALOG[0].id);
  const [selectedAirportIata, setSelectedAirportIata] = useState<string>('DEL');
  const [tickPhase, setTickPhase] = useState<number>(0);
  const [lineDirectoryMode, setLineDirectoryMode] = useState<TransitLineMode>('metro');
  const [selectedLineId, setSelectedLineId] = useState<string | null>(INDIA_METRO_LINES[0].id);
  const [lineFocusTick, setLineFocusTick] = useState<number>(0);

  // Commuter toolkit, local profile, heatmap time-lapse & events state
  const [profileOpen, setProfileOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [reminderNotice, setReminderNotice] = useState<string | null>(null);
  const [profile, setProfile] = useState<CommuterProfile>(() => loadCommuterProfile());
  const [commuterTab, setCommuterTab] = useState<
    | 'planner'
    | 'nearby'
    | 'compare'
    | 'fares'
    | 'guidance'
    | 'lastmile'
    | 'floorplan'
    | 'comfort'
    | 'reminders'
    | 'events'
    | 'impact'
  >('planner');
  const currentHour = new Date().getHours();
  const [selectedHour, setSelectedHour] = useState<number>(() => new Date().getHours());
  const [timeLapseActive, setTimeLapseActive] = useState(false);
  const [heatmapOn, setHeatmapOn] = useState(true);
  const [eventDateIso, setEventDateIso] = useState<string>(() => getTodayIso());
  const [applyEventBoost, setApplyEventBoost] = useState(true);
  const [pendingRouteLoad, setPendingRouteLoad] = useState<SavedRoute | null>(null);
  const calendarEvents = useMemo(() => getTransitCalendarEvents(), []);

  const [liveTrain, setLiveTrain] = useState<{
    status: string;
    rows: LiveRailRow[] | null;
    error: string | null;
    updated: number | null;
  }>({ status: 'idle', rows: null, error: null, updated: null });

  const [liveAirport, setLiveAirport] = useState<{
    status: string;
    aircraft: LiveAircraft[] | null;
    error: string | null;
    updated: number | null;
  }>({ status: 'idle', aircraft: null, error: null, updated: null });

  const allGtfsFeeds = useMemo(() => [...uploadedGtfs, ...ALL_GTFS_CATALOG], [uploadedGtfs]);
  const activeGtfsFeed = useMemo(
    () => allGtfsFeeds.find(f => f.id === activeGtfsId) || allGtfsFeeds[0],
    [allGtfsFeeds, activeGtfsId]
  );

  // Sync theme to <html>
  useEffect(() => {
    try {
      localStorage.setItem('tp_theme', themeMode);
    } catch {
      // ignore
    }
    const dark =
      themeMode === 'dark' ||
      (themeMode === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    setIsDark(dark);
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  }, [themeMode]);

  // Keep local commuter profile synced across components
  useEffect(() => {
    const syncProfile = () => setProfile(loadCommuterProfile());
    window.addEventListener(PROFILE_CHANGE_EVENT, syncProfile);
    return () => window.removeEventListener(PROFILE_CHANGE_EVENT, syncProfile);
  }, []);

  // Hydrate shared QR / deep-link query params once on mount
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const qCity = params.get('city');
      const qHub = params.get('hub');
      const qIata = params.get('iata');
      const qTab = params.get('tab');
      if (qCity && CITIES.some(c => c.id === qCity)) {
        setCityId(qCity);
        setHubs(buildCityHubs(qCity));
        setIndiaMode(false);
      }
      if (qHub && ['metro', 'train', 'airport', 'gtfs'].includes(qHub)) {
        setCurrentHub(qHub as HubKey);
      }
      if (qIata && ALL_AIRPORTS.some(a => a.iata.toUpperCase() === qIata.toUpperCase())) {
        const code = qIata.toUpperCase();
        setSelectedAirportIata(code);
        setCurrentHub('airport');
        setHubs(prev => ({ ...prev, airport: buildAirportHubFromIata(BASE_HUBS.airport, code) }));
        setIndiaMode(false);
      }
      if (
        qTab &&
        ['planner', 'nearby', 'compare', 'fares', 'guidance', 'lastmile', 'floorplan', 'comfort', 'reminders', 'events', 'impact'].includes(qTab)
      ) {
        setCommuterTab(qTab as typeof commuterTab);
      }
    } catch {
      // ignore malformed URLs
    }
  }, []);

  // Check scheduled departure reminders every 30s
  useEffect(() => {
    const checkReminders = () => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const todayIso = getTodayIso();
      const currentProfile = loadCommuterProfile();
      const due = currentProfile.reminders.find(
        r => r.enabled && r.timeHHMM === hhmm && r.lastTriggeredDate !== todayIso
      );
      if (!due) return;
      const updated = updateDepartureReminder(due.id, { lastTriggeredDate: todayIso });
      setProfile(updated);
      const cityLabel = CITIES.find(c => c.id === due.cityId)?.name || due.cityId;
      const msg = `Reminder: Check ${cityLabel} ${due.mode.toUpperCase()} (${due.label}).`;
      setReminderNotice(msg);
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification('PassengerLens Departure Reminder', { body: msg });
        } catch {
          // ignore restricted notification contexts
        }
      }
    };
    const timer = window.setInterval(checkReminders, 30000);
    return () => window.clearInterval(timer);
  }, []);

  // Check whether server-side RAILRADAR_API_KEY is configured
  useEffect(() => {
    let active = true;
    fetch('/api/railradar/status')
      .then(r => r.json())
      .then(d => {
        if (active) setRailradarConfigured(Boolean(d?.configured));
      })
      .catch(() => {
        if (active) setRailradarConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Sync GTFS hub data when active feed changes
  useEffect(() => {
    const cr = getGtfsFeedCrowd(activeGtfsFeed, crowdMultiplier);
    setHubs(prev => ({
      ...prev,
      gtfs: {
        ...prev.gtfs,
        name: `${activeGtfsFeed.name} — ${cr.city}, ${cr.state}`,
        area: `${activeGtfsFeed.agency} · ${activeGtfsFeed.region}`,
        coords: activeGtfsFeed.center,
        vehicles: activeGtfsFeed.routes,
        passengerCount: Math.round(2100 + cr.pct * 45),
        capacity: 5500
      }
    }));
  }, [activeGtfsFeed, crowdMultiplier]);

  // Real-time people count & crowd jitter loop every 10 seconds across Airport, Metro, and Trains
  useEffect(() => {
    if (!liveTickEnabled) return;
    const timer = setInterval(() => {
      if (document.hidden) return;
      const t = Date.now() / 4200;
      setHubs(prev => {
        const next = { ...prev };
        (['metro', 'train', 'airport', 'gtfs'] as HubKey[]).forEach((k, hIdx) => {
          const h = prev[k];
          const deltaHub = Math.round(Math.sin(t + hIdx * 1.4) * (h.capacity * 0.008));
          const updatedCount = Math.max(
            Math.round(h.capacity * 0.08),
            Math.min(h.capacity, h.passengerCount + deltaHub)
          );
          const updatedZones = h.zones.map((z, zIdx) => {
            const wave = Math.sin(t + hIdx * 1.1 + zIdx * 0.9) * 2.5;
            return {
              ...z,
              density: Math.max(10, Math.min(96, Math.round(z.density + wave * 0.5)))
            };
          });
          next[k] = {
            ...h,
            passengerCount: updatedCount,
            zones: updatedZones
          };
        });
        return next;
      });
      setTickPhase(p => p + 1);
    }, 10000);
    return () => clearInterval(timer);
  }, [liveTickEnabled]);

  const fetchFlights = useCallback(async (airportHub: HubConfig) => {
    if (!airportHub.bbox) return;
    setLiveAirport(prev => ({ ...prev, status: 'loading' }));
    try {
      const b = airportHub.bbox;
      const url = `https://opensky-network.org/api/states/all?lamin=${b.lamin}&lomin=${b.lomin}&lamax=${b.lamax}&lomax=${b.lomax}`;
      const res = await fetch(url);
      if (res.status === 429) throw new Error('daily anonymous limit reached');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const parsed: LiveAircraft[] = (data.states || [])
        .filter((s: unknown[]) => s[5] != null && s[6] != null)
        .map((s: unknown[]) => {
          const icao24 = String(s[0] || '');
          const callsign = String(s[1] || '').trim();
          const pax = estimateAircraftPassengers(icao24, callsign, crowdMultiplier);
          return {
            icao24,
            callsign,
            country: String(s[2] || ''),
            lon: Number(s[5]),
            lat: Number(s[6]),
            alt: s[7] != null ? Number(s[7]) : s[13] != null ? Number(s[13]) : null,
            onGround: Boolean(s[8]),
            vel: s[9] != null ? Number(s[9]) : null,
            track: Number(s[10] || 0),
            vRate: Number(s[11] || 0),
            estPax: pax.estPax,
            paxCapacity: pax.paxCapacity
          };
        })
        .sort((x: LiveAircraft, y: LiveAircraft) => (x.alt ?? 0) - (y.alt ?? 0));
      setLiveAirport({ status: 'ok', aircraft: parsed, error: null, updated: Date.now() });
    } catch (e) {
      setLiveAirport(prev => ({
        ...prev,
        status: 'error',
        error: (e as Error).message === 'Failed to fetch' ? 'network/CORS unavailable' : (e as Error).message
      }));
    }
  }, [crowdMultiplier]);

  const fetchRail = useCallback(
    async (trainHub: HubConfig) => {
      if (!trainHub.stationCode) return;
      setLiveTrain(prev => ({ ...prev, status: 'loading' }));
      try {
        const res = await fetch(`/api/railradar/stations/${encodeURIComponent(trainHub.stationCode)}/trains`);
        const json = await res.json();
        if (res.status === 503 && json?.configured === false) {
          setRailradarConfigured(false);
          setLiveTrain({ status: 'idle', rows: null, error: null, updated: null });
          return;
        }
        if (!res.ok) throw new Error(json?.error || `HTTP ${res.status}`);
        const d = json.data;
        const list = Array.isArray(d) ? d : d?.trains || d?.departures || [];
        const rows: LiveRailRow[] = list.slice(0, 15).map((item: Record<string, unknown>, idx: number) => {
          const t = (item.train as Record<string, unknown>) || item;
          const stop = (item.stop as Record<string, unknown>) || {};
          const destObj = t.destination as Record<string, unknown> | undefined;
          const srcObj = t.source as Record<string, unknown> | undefined;
          const trainNum = String(t.number || t.trainNumber || '—');
          const trainName = String(t.name || t.trainName || destObj?.name || '—');
          const destLabel = destObj?.name
            ? `${trainName} → ${String(destObj.name)}`
            : trainName;
          const delay = typeof item.delay === 'number' ? Math.round(item.delay) : typeof stop.delay === 'number' ? Math.round(stop.delay) : null;
          const cap = String(t.type || '').toUpperCase().includes('EMU') ? 1850 : 1480;
          const baseLoad = 58 + ((idx * 11 + trainNum.charCodeAt(0)) % 28);
          const pct = Math.max(20, Math.min(96, Math.round(baseLoad * (0.6 + crowdMultiplier * 0.65))));
          const schedRaw = String(stop.departure || stop.arrival || t.scheduledDeparture || t.departure || '—');
          const sched = schedRaw.slice(0, 5);
          const routeTag = t.type
            ? `${String(t.type)}${srcObj?.code ? ` · ${String(srcObj.code)}` : ''}`
            : item.platform
            ? `PF ${String(item.platform)}`
            : 'Express';
          return {
            id: trainNum,
            dest: destLabel,
            line: routeTag,
            sched,
            est: sched,
            delay,
            density: pct,
            peopleCount: Math.round((pct / 100) * cap),
            capacity: cap
          };
        });
        setRailradarConfigured(true);
        setLiveTrain({ status: 'ok', rows, error: null, updated: Date.now() });
      } catch (e) {
        setLiveTrain({
          status: 'error',
          rows: null,
          error: (e as Error).message,
          updated: null
        });
      }
    },
    [crowdMultiplier]
  );

  const handleCityChange = (nextCityId: string) => {
    setScreen('india');
    setCityId(nextCityId);
    const nextHubs = buildCityHubs(nextCityId);
    const cityAirportIata = nextHubs.airport.iata || 'DEL';
    setSelectedAirportIata(cityAirportIata);
    setHubs(nextHubs);
    setIndiaMode(false);
    setWorldMode(false);
    setLiveTrain({ status: 'idle', rows: null, error: null, updated: null });
    setLiveAirport({ status: 'idle', aircraft: null, error: null, updated: null });
    if (currentHub === 'airport') fetchFlights(nextHubs.airport);
    if (currentHub === 'train' && railradarConfigured !== false) fetchRail(nextHubs.train);
  };

  const handleSelectAirport = useCallback(
    (iata: string) => {
      const code = iata.toUpperCase();
      setSelectedAirportIata(code);
      const nextAirport = buildAirportHubFromIata(BASE_HUBS.airport, code, crowdMultiplier, delayMinutes);
      setHubs(prev => ({
        ...prev,
        airport: nextAirport
      }));
      setCurrentHub('airport');
      setIndiaMode(false);
      setWorldMode(false);
      setLiveAirport({ status: 'idle', aircraft: null, error: null, updated: null });
      fetchFlights(nextAirport);
    },
    [crowdMultiplier, delayMinutes, fetchFlights]
  );

  const handleSwitchHub = (hubKey: HubKey) => {
    setScreen('india');
    setCurrentHub(hubKey);
    setIndiaMode(false);
    setWorldMode(false);
    if (hubKey === 'metro') {
      setLineDirectoryMode('metro');
      setSelectedLineId(prev =>
        ALL_METRO_LINES.some(l => l.id === prev) ? prev : ALL_METRO_LINES[0].id
      );
    } else if (hubKey === 'train') {
      setLineDirectoryMode('rail');
      setSelectedLineId(prev =>
        ALL_RAILWAY_LINES.some(l => l.id === prev) ? prev : ALL_RAILWAY_LINES[0].id
      );
    }
    if (hubKey === 'airport' && !liveAirport.aircraft) {
      fetchFlights(hubs.airport);
    }
    if (hubKey === 'train' && railradarConfigured !== false && !liveTrain.rows) {
      fetchRail(hubs.train);
    }
  };

  const handleSelectLine = useCallback(
    (line: IndiaTransitLine, focusMap = true) => {
      setLineDirectoryMode(line.mode);
      setSelectedLineId(line.id);
      setCurrentHub(line.mode === 'metro' ? 'metro' : 'train');
      if (focusMap) {
        setIndiaMode(false);
        setWorldMode(false);
        setLineFocusTick(t => t + 1);
      }
      if (line.mode === 'rail' && railradarConfigured !== false && !liveTrain.rows) {
        fetchRail(hubs.train);
      }
    },
    [fetchRail, hubs.train, liveTrain.rows, railradarConfigured]
  );

  const handleVoiceJump = useCallback(
    (target: VoiceMatchTarget, fromSpeech: boolean) => {
      if (target.scope === 'international') {
        setScreen('international');
      } else {
        setScreen('india');
        if (target.kind === 'airport' && target.iata) {
          handleSelectAirport(target.iata);
        } else if (target.line) {
          if (target.cityId && target.cityId !== cityId) {
            setCityId(target.cityId);
          }
          handleSelectLine(target.line, true);
        } else if (target.kind === 'gtfs' && target.feed) {
          setActiveGtfsId(target.feed.id);
          handleSwitchHub('gtfs');
        } else if (target.cityId) {
          handleCityChange(target.cityId);
          handleSwitchHub(target.kind);
        }
      }
      setVoiceNotice(`Jumped to ${target.label} · ${target.pct}% full`);
      if (fromSpeech && speakOnJump) {
        speak(`${target.label}: ${target.pct}% crowded.`);
      }
    },
    [cityId, handleCityChange, handleSelectAirport, handleSelectLine, handleSwitchHub, speak, speakOnJump]
  );

  useEffect(() => {
    if (!voiceNotice) return;
    const timer = window.setTimeout(() => setVoiceNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [voiceNotice]);

  const toggleSpeakOnJump = useCallback(() => {
    setSpeakOnJump(prev => {
      const next = !prev;
      try {
        localStorage.setItem('tp_voice_speak', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const selectedLine = useMemo(
    () => ALL_TRANSIT_LINES.find(l => l.id === selectedLineId) || null,
    [selectedLineId]
  );

  const activeHub = hubs[currentHub];
  const eventImpact = useMemo(
    () =>
      getActiveEventImpact(
        calendarEvents,
        cityId,
        eventDateIso === 'all' ? getTodayIso() : eventDateIso,
        currentHub
      ),
    [calendarEvents, cityId, eventDateIso, currentHub]
  );
  const activeBoostPct = applyEventBoost ? eventImpact.totalBoostPct : 0;
  const activeEventDelay = applyEventBoost ? eventImpact.extraDelayMin : 0;
  const effectiveCrowdMultiplier =
    selectedHour === currentHour && !timeLapseActive
      ? Math.max(0.12, Math.min(1, crowdMultiplier * (1 + activeBoostPct / 100)))
      : computeHourMultiplier(crowdMultiplier, selectedHour, currentHour, activeBoostPct);
  const effectiveDelayMinutes = delayMinutes + activeEventDelay;

  const activeHeadcount = computeHubHeadcount(activeHub, effectiveCrowdMultiplier);
  const activeCrowdStyle = CROWD_STYLES[activeHeadcount.severity];
  const crossModal = getCrossModalHeadcountSummary(hubs, effectiveCrowdMultiplier, liveAirport.aircraft);

  const totalCityPeople = crossModal.metro.people + crossModal.train.people + crossModal.airport.people;
  const totalCityCap = crossModal.metro.capacity + crossModal.train.capacity + crossModal.airport.capacity;

  const computedZones = activeHub.zones.map(z => ({ z, m: computeZoneMetrics(z, effectiveCrowdMultiplier) }));
  const bestZone = [...computedZones].sort((a, b) => a.m.pct - b.m.pct)[0];
  const firstVehicle = activeHub.vehicles[0]
    ? computeVehiclePeople(activeHub.vehicles[0], effectiveCrowdMultiplier, effectiveDelayMinutes)
    : null;
  const activeCityName = CITIES.find(c => c.id === cityId)?.name || 'Delhi';

  const cycleTheme = () => {
    const order: ThemeMode[] = ['system', 'light', 'dark'];
    setThemeMode(order[(order.indexOf(themeMode) + 1) % 3]);
  };

  const setSimPreset = (preset: 'offpeak' | 'rush' | 'delay') => {
    if (preset === 'offpeak') {
      setCrowdMultiplier(0.22);
      setDelayMinutes(0);
    } else if (preset === 'rush') {
      setCrowdMultiplier(0.86);
      setDelayMinutes(4);
    } else {
      setCrowdMultiplier(0.72);
      setDelayMinutes(18);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 lg:px-8 py-3 flex items-center justify-between gap-4">
        <a
          href="#top"
          onClick={e => {
            e.preventDefault();
            setWorldMode(false);
            setIndiaMode(true);
            setScreen('india');
          }}
          className="flex items-center gap-2.5 text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
        >
          <img
            src="/assets/aistudio/Screenshot_2026-12-17_7.43.23_PM_49217b90.png"
            alt="PassengerLens logo"
            className="w-8 h-8 rounded-lg object-cover shrink-0 shadow-sm"
          />
          <span>
            Passenger<span className="text-pink-600 dark:text-pink-400">Lens</span>
          </span>
        </a>

        <nav className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800" aria-label="Transit hubs">
          {(
            [
              ['metro', t('metro'), TrainFront],
              ['train', t('trains'), TrainTrack],
              ['airport', `${t('airports')} (${ALL_AIRPORTS.length})`, PlaneTakeoff],
              ['gtfs', `${t('buses')} (${allGtfsFeeds.length})`, Bus]
            ] as const
          ).map(([key, label, Icon]) => {
            const on = screen === 'india' && currentHub === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleSwitchHub(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  on
                    ? 'bg-pink-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setScreen('international')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              screen === 'international'
                ? 'bg-pink-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{t('international')}</span>
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {screen === 'india' && (
            <>
              <label htmlFor="city-select" className="sr-only">
                Select Indian city
              </label>
              <select
                id="city-select"
                value={cityId}
                onChange={e => handleCityChange(e.target.value)}
                className="px-2.5 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700"
              >
                {CITIES.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </>
          )}

          <button
            type="button"
            onClick={() => setVoiceOpen(true)}
            aria-label="Voice jump"
            title="Speak a station or airport name"
            className="p-2 xl:px-3 xl:py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:border-pink-400"
          >
            <Mic className="w-4 h-4 text-pink-600 dark:text-pink-400" />
            <span className="hidden xl:inline">Voice</span>
          </button>

          <button
            type="button"
            onClick={() => setToolsOpen(true)}
            aria-label={t('tools')}
            title={t('tools')}
            className="p-2 xl:px-3 xl:py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:border-pink-400"
          >
            <Search className="w-4 h-4 text-pink-600 dark:text-pink-400" />
            <span className="hidden xl:inline">{t('tools')}</span>
          </button>

          <button
            type="button"
            onClick={() => setLiveTickEnabled(v => !v)}
            className={`px-2.5 py-2 rounded-lg text-xs font-semibold border flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              liveTickEnabled
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-300'
                : 'bg-slate-100 border-slate-200 text-slate-600 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400'
            }`}
            title="Refreshes crowd numbers every 10 seconds"
          >
            {liveTickEnabled ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{liveTickEnabled ? t('auto10s') : t('paused')}</span>
          </button>

          <button
            type="button"
            onClick={cycleTheme}
            className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
            aria-label={`Theme: ${themeMode}`}
            title={`Theme: ${themeMode}`}
          >
            {themeMode === 'system' ? (
              <Monitor className="w-4 h-4 text-pink-600 dark:text-pink-400" />
            ) : themeMode === 'light' ? (
              <Sun className="w-4 h-4 text-amber-500" />
            ) : (
              <Moon className="w-4 h-4 text-indigo-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setSensorPanelOpen(v => !v)}
            className="p-2 sm:px-3 sm:py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4 text-pink-600 dark:text-pink-400" />
            <span className="hidden sm:inline">{t('crowdSettings')}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-6 lg:p-8 space-y-5 pb-24 md:pb-8">
        {/* Screen Switcher + Language + Voice + PWA Install Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setScreen('india')}
              className={`px-3.5 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                screen === 'india'
                  ? 'bg-pink-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t('indiaHub')}
            </button>
            <button
              type="button"
              onClick={() => setScreen('international')}
              className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                screen === 'international'
                  ? 'bg-pink-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{t('intlScreen')}</span>
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <LanguageSelector
              onSpeak={() =>
                speak(
                  `${activeHub.name}: ${formatCount(activeHeadcount.people)} ${t('of')} ${formatCount(
                    activeHeadcount.capacity
                  )}, ${activeHeadcount.pct}% ${t('full')}. ${t('leastCrowded')}: ${bestZone.z.cabin}.`
                )
              }
            />
            <PWAInstallButton />
            <span className="hidden lg:inline text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {liveTickEnabled ? t('auto10s') : t('paused')}
            </span>
          </div>
        </div>

        {/* Saved Favorites & Live Crowd Alerts */}
        <FavoritesAlertsBar
          currentKey={
            screen === 'international'
              ? 'intl:global'
              : currentHub === 'airport'
              ? `ap:${selectedAirportIata}`
              : `${cityId}:${currentHub}`
          }
          currentLabel={screen === 'international' ? t('international') : activeHub.short}
          currentMode={screen === 'international' ? 'intl' : currentHub}
          currentPct={activeHeadcount.pct}
          currentCityId={cityId}
          currentIata={currentHub === 'airport' ? selectedAirportIata : undefined}
          currentLineId={selectedLineId || undefined}
          onJump={(fav: SavedFavorite) => {
            if (fav.mode === 'intl') {
              setScreen('international');
              return;
            }
            setScreen('india');
            if (fav.cityId) handleCityChange(fav.cityId);
            if (fav.iata) handleSelectAirport(fav.iata);
            else handleSwitchHub(fav.mode);
          }}
          getLivePct={(fav: SavedFavorite) => {
            if (fav.iata) {
              const ap = ALL_AIRPORTS.find(a => a.iata === fav.iata);
              if (ap) return getAirportCrowd(ap, effectiveCrowdMultiplier).pct;
            }
            return activeHeadcount.pct;
          }}
          onOpenProfile={() => setProfileOpen(true)}
          onShare={() => setShareOpen(true)}
        />

        {voiceNotice && (
          <div className="rounded-2xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 px-4 py-2.5 flex items-center justify-between gap-3 text-xs font-medium text-emerald-800 dark:text-emerald-200">
            <span className="flex items-center gap-2">
              <Mic className="w-4 h-4 shrink-0" />
              <span>{voiceNotice}</span>
            </span>
            <button
              type="button"
              onClick={() => setVoiceNotice(null)}
              aria-label="Dismiss voice notice"
              className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {reminderNotice && (
          <div className="rounded-2xl border border-pink-200 dark:border-pink-500/30 bg-pink-50 dark:bg-pink-500/10 px-4 py-2.5 flex items-center justify-between gap-3 text-xs font-medium text-pink-800 dark:text-pink-200">
            <span className="flex items-center gap-2">
              <BellRing className="w-4 h-4 shrink-0" />
              <span>{reminderNotice}</span>
            </span>
            <button
              type="button"
              onClick={() => setReminderNotice(null)}
              aria-label="Dismiss reminder notice"
              className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {screen === 'india' && !bannerDismissed && (
          <DisruptionBanner
            events={eventImpact.matching}
            extraDelayMin={effectiveDelayMinutes}
            cityName={activeCityName}
            onInspectEvents={() => setCommuterTab('events')}
            onDismiss={() => setBannerDismissed(true)}
          />
        )}

        {/* Crowd Settings Panel (shared across both screens) */}
        {sensorPanelOpen && (
          <section className="rounded-2xl border border-pink-300 dark:border-pink-500/40 bg-white dark:bg-slate-900 p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4 border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Cpu className="w-4 h-4 text-pink-600 dark:text-pink-400" />
                <span>Test Quiet vs. Rush Hour Crowds</span>
              </h3>
              <button
                type="button"
                onClick={() => setSensorPanelOpen(false)}
                className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                aria-label="Close crowd settings"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label htmlFor="slider-crowd" className="text-xs font-semibold flex justify-between mb-2">
                  <span>Overall crowd level</span>
                  <span className="font-mono text-pink-600 dark:text-pink-400">
                    {Math.round(crowdMultiplier * 100)}%
                  </span>
                </label>
                <input
                  id="slider-crowd"
                  type="range"
                  min={15}
                  max={100}
                  value={Math.round(crowdMultiplier * 100)}
                  onChange={e => setCrowdMultiplier(Number(e.target.value) / 100)}
                  className="w-full h-2 accent-pink-600"
                />
              </div>
              <div>
                <label htmlFor="slider-delay" className="text-xs font-semibold flex justify-between mb-2">
                  <span>Added train / flight delay</span>
                  <span className="font-mono text-amber-600 dark:text-amber-400">+{delayMinutes} min</span>
                </label>
                <input
                  id="slider-delay"
                  type="range"
                  min={0}
                  max={25}
                  value={delayMinutes}
                  onChange={e => setDelayMinutes(Number(e.target.value))}
                  className="w-full h-2 accent-amber-500"
                />
              </div>
              <div>
                <span className="block text-xs font-semibold mb-2">Quick Scenarios</span>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setSimPreset('offpeak')}
                    className="py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold border border-slate-200 dark:border-slate-700"
                  >
                    Quiet Hours
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimPreset('rush')}
                    className="py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-amber-600 dark:text-amber-400 border border-slate-200 dark:border-slate-700"
                  >
                    Rush Hour
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimPreset('delay')}
                    className="py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-rose-600 dark:text-rose-400 border border-slate-200 dark:border-slate-700"
                  >
                    Delays
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {screen === 'international' ? (
          <InternationalScreen
            crowdMultiplier={crowdMultiplier}
            delayMinutes={delayMinutes}
            tickPhase={tickPhase}
            isDark={isDark}
          />
        ) : (
          <>
        {/* Top 4 Summary Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              People at {activeHub.short}
            </span>
            <h3 className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums mt-1 text-slate-900 dark:text-white">
              {formatCount(activeHeadcount.people)}
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {' '}
                of {formatCount(activeHeadcount.capacity)}
              </span>
            </h3>
            <p className={`text-xs mt-1 font-semibold ${activeCrowdStyle.text}`}>
              {activeHeadcount.pct}% full · {activeCrowdStyle.word}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              City Travel Total (All 3)
            </span>
            <h3 className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums mt-1 text-slate-900 dark:text-white">
              {formatCount(totalCityPeople)}
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {' '}
                of {formatCount(totalCityCap)}
              </span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums truncate">
              Metro {formatCount(crossModal.metro.people)} · Train {formatCount(crossModal.train.people)} · Air{' '}
              {formatCount(crossModal.airport.people)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {currentHub === 'airport' ? 'Fastest Security Lane' : 'Least Crowded Spot'}
            </span>
            <h3 className="text-base sm:text-lg font-bold mt-1 text-pink-600 dark:text-pink-400 truncate">
              {bestZone.z.cabin}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 font-mono tabular-nums truncate">
              {formatCount(bestZone.m.zonePeople)} of {formatCount(bestZone.m.zoneCapacity)} people ({bestZone.m.pct}% full)
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {currentHub === 'airport' ? 'Planes Flying Nearby' : 'Next Departure'}
            </span>
            {currentHub === 'airport' ? (
              <>
                <h3 className="text-base sm:text-lg font-bold font-mono tabular-nums mt-1 text-amber-600 dark:text-amber-400 truncate">
                  {liveAirport.aircraft
                    ? `${liveAirport.aircraft.length} planes`
                    : `${formatCount(crossModal.airport.people)} in terminal`}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums truncate">
                  {liveAirport.aircraft
                    ? `~${formatCount(crossModal.airport.airbornePax)} people in the sky`
                    : 'Checking nearby flights'}
                </p>
              </>
            ) : (
              <>
                <h3 className="text-base sm:text-lg font-bold font-mono tabular-nums mt-1 text-amber-600 dark:text-amber-400 truncate">
                  {firstVehicle ? `${firstVehicle.id} · ${clockIn(activeHub.vehicles[0].inMin + delayMinutes)}` : '—'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums truncate">
                  {firstVehicle && firstVehicle.peopleCount != null && firstVehicle.capacity != null
                    ? `${formatCount(firstVehicle.peopleCount)} of ${formatCount(firstVehicle.capacity)} people (${firstVehicle.density}% full)`
                    : '—'}
                </p>
              </>
            )}
          </div>
        </section>

        {/* All India & International Airports Directory */}
        {currentHub === 'airport' && (
          <AirportWorkbench
            selectedIata={selectedAirportIata}
            crowdMultiplier={effectiveCrowdMultiplier}
            liveAircraftCount={liveAirport.aircraft ? liveAirport.aircraft.length : null}
            onSelectAirport={handleSelectAirport}
            onRequestWorldView={() => {
              setIndiaMode(false);
              setWorldMode(true);
            }}
          />
        )}

        {/* Live RailRadar Train Status & Coach Crowding */}
        {currentHub === 'train' && (
          <TrainLiveWorkbench
            crowdMultiplier={effectiveCrowdMultiplier}
            railradarConfigured={railradarConfigured}
          />
        )}

        {/* India & International Metro & Railway Lines Exact People & Coach Crowding */}
        {(currentHub === 'metro' || currentHub === 'train') && (
          <TransitLinesWorkbench
            mode={lineDirectoryMode}
            selectedLineId={selectedLineId}
            crowdMultiplier={effectiveCrowdMultiplier}
            tickPhase={tickPhase}
            onSelectLine={handleSelectLine}
            onChangeMode={nextMode => {
              setLineDirectoryMode(nextMode);
              setSelectedLineId(
                nextMode === 'metro' ? ALL_METRO_LINES[0].id : ALL_RAILWAY_LINES[0].id
              );
            }}
            onRequestWorldView={() => {
              setIndiaMode(false);
              setWorldMode(true);
            }}
          />
        )}

        {/* Bus & GTFS Workbench */}
        {currentHub === 'gtfs' && (
          <GtfsWorkbench
            feeds={allGtfsFeeds}
            activeFeedId={activeGtfsFeed.id}
            crowdMultiplier={effectiveCrowdMultiplier}
            delayMinutes={effectiveDelayMinutes}
            tickPhase={tickPhase}
            onSelectFeed={id => {
              setActiveGtfsId(id);
              setIndiaMode(false);
              setWorldMode(false);
            }}
            onAddUploadedFeed={feed => {
              setUploadedGtfs(prev => [feed, ...prev]);
              setActiveGtfsId(feed.id);
              setIndiaMode(false);
              setWorldMode(false);
            }}
          />
        )}

        {/* Main 2-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-5">
            <CityMap
              currentHub={currentHub}
              cityId={cityId}
              hub={activeHub}
              allHubs={hubs}
              crowdMultiplier={effectiveCrowdMultiplier}
              heatmapEnabled={heatmapOn}
              heatmapHourLabel={selectedHour !== currentHour || timeLapseActive ? formatHourLabel(selectedHour) : undefined}
              tickPhase={tickPhase}
              isDark={isDark}
              aircraft={liveAirport.aircraft}
              gtfsFeeds={allGtfsFeeds}
              activeGtfsFeed={activeGtfsFeed}
              indiaMode={indiaMode}
              worldMode={worldMode}
              selectedAirportIata={selectedAirportIata}
              selectedLine={selectedLine}
              lineFocusTick={lineFocusTick}
              onSelectAirport={handleSelectAirport}
              onSelectLine={line => handleSelectLine(line, true)}
              onSetIndiaMode={v => {
                setIndiaMode(v);
                if (v) setWorldMode(false);
              }}
              onSetWorldMode={v => {
                setWorldMode(v);
                if (v) setIndiaMode(false);
              }}
            />

            <HeatmapTimelineBar
              selectedHour={selectedHour}
              currentHour={currentHour}
              isPlaying={timeLapseActive}
              heatmapEnabled={heatmapOn}
              effectiveCrowdPct={activeHeadcount.pct}
              eventBoostPct={activeBoostPct}
              onSelectHour={h => setSelectedHour(h)}
              onTogglePlay={() => setTimeLapseActive(v => !v)}
              onResetLive={() => {
                setTimeLapseActive(false);
                setSelectedHour(new Date().getHours());
              }}
              onToggleHeatmap={() => setHeatmapOn(v => !v)}
            />

            {/* Tabbed Commuter Toolkit */}
            <section
              aria-label="Commuter toolkit"
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4"
            >
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-slate-200 dark:border-slate-800 pb-3" role="tablist" aria-label="Commuter toolkit tabs">
                {(
                  [
                    ['planner', 'Trip Planner', Route],
                    ['nearby', 'Near Me', LocateFixed],
                    ['compare', 'Compare', Columns3],
                    ['fares', 'Fares & Pass', Calculator],
                    ['guidance', 'Coaches & Gates', Users],
                    ['lastmile', 'Last Mile', Car],
                    ['floorplan', 'Floorplan', Layers],
                    ['comfort', 'Accessibility', Accessibility],
                    ['reminders', 'Reminders', BellRing],
                    [
                      'events',
                      eventImpact.matching.length > 0 ? `Events (${eventImpact.matching.length})` : 'Events',
                      CalendarDays
                    ],
                    ['impact', 'Eco Impact', Leaf]
                  ] as const
                ).map(([id, label, Icon]) => {
                  const active = commuterTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setCommuterTab(id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-pink-600 text-white border-pink-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-pink-400'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              {commuterTab === 'planner' && (
                <SmartTripPlanner
                  cityId={cityId}
                  crowdMultiplier={effectiveCrowdMultiplier}
                  delayMinutes={effectiveDelayMinutes}
                  eventBoostPct={0}
                  selectedHour={selectedHour}
                  savedRoutes={profile.savedRoutes}
                  pendingRouteLoad={pendingRouteLoad}
                  onPendingRouteHandled={() => setPendingRouteLoad(null)}
                  onProfileUpdated={() => setProfile(loadCommuterProfile())}
                />
              )}

              {commuterTab === 'nearby' && (
                <NearMeDiscoveryPanel
                  cityId={cityId}
                  gtfsFeeds={allGtfsFeeds}
                  crowdMultiplier={effectiveCrowdMultiplier}
                  profile={profile}
                  onProfileUpdated={setProfile}
                  onJumpToHub={hub => {
                    setScreen('india');
                    if (hub.mode === 'airport' && hub.iata) {
                      handleSelectAirport(hub.iata);
                    } else if (hub.mode === 'gtfs' && hub.feedId) {
                      setActiveGtfsId(hub.feedId);
                      handleSwitchHub('gtfs');
                    } else {
                      if (hub.cityId) handleCityChange(hub.cityId);
                      handleSwitchHub(hub.mode);
                    }
                  }}
                />
              )}

              {commuterTab === 'compare' && (
                <HubComparisonPanel
                  cityId={cityId}
                  crowdMultiplier={effectiveCrowdMultiplier}
                  delayMinutes={effectiveDelayMinutes}
                  onJumpToOption={opt => {
                    setScreen('india');
                    if (opt.mode === 'airport' && opt.iata) {
                      handleSelectAirport(opt.iata);
                    } else {
                      handleCityChange(opt.cityId);
                      handleSwitchHub(opt.mode);
                    }
                  }}
                />
              )}

              {commuterTab === 'fares' && <FarePassCalculatorPanel />}

              {commuterTab === 'guidance' && (
                <CoachGateGuidancePanel
                  hubKey={currentHub}
                  hub={activeHub}
                  crowdMultiplier={effectiveCrowdMultiplier}
                  eventBoostPct={0}
                />
              )}

              {commuterTab === 'lastmile' && (
                <LastMilePanel
                  hubKey={currentHub}
                  hub={activeHub}
                  crowdMultiplier={effectiveCrowdMultiplier}
                />
              )}

              {commuterTab === 'floorplan' && (
                <MultiCityFloorplanPanel cityId={cityId} isDark={isDark} />
              )}

              {commuterTab === 'comfort' && (
                <AccessibilityComfortPanel
                  hubKey={currentHub}
                  hub={activeHub}
                  crowdMultiplier={effectiveCrowdMultiplier}
                  eventBoostPct={0}
                />
              )}

              {commuterTab === 'reminders' && (
                <DepartureRemindersPanel
                  profile={profile}
                  cityId={cityId}
                  currentHub={currentHub}
                  currentCrowdPct={activeHeadcount.pct}
                  activeDelayMin={effectiveDelayMinutes}
                  activeEventCount={eventImpact.matching.length}
                  onProfileUpdated={setProfile}
                />
              )}

              {commuterTab === 'events' && (
                <EventDisruptionCalendar
                  events={calendarEvents}
                  cityId={cityId}
                  cityName={activeCityName}
                  hubKey={currentHub}
                  selectedDateIso={eventDateIso}
                  applyEventBoost={applyEventBoost}
                  activeBoostPct={eventImpact.totalBoostPct}
                  activeDelayMin={eventImpact.extraDelayMin}
                  onSelectDate={setEventDateIso}
                  onToggleApplyBoost={() => setApplyEventBoost(v => !v)}
                />
              )}

              {commuterTab === 'impact' && (
                <CarbonImpactPanel profile={profile} onProfileUpdated={setProfile} />
              )}
            </section>

            <ZoneCrowdingPanel
              currentHub={currentHub}
              hub={activeHub}
              allHubs={hubs}
              crowdMultiplier={effectiveCrowdMultiplier}
              aircraft={liveAirport.aircraft}
              activeGtfsFeed={activeGtfsFeed}
              onSwitchHub={handleSwitchHub}
            />

            <ScheduleTable
              currentHub={currentHub}
              hub={activeHub}
              crowdMultiplier={effectiveCrowdMultiplier}
              delayMinutes={effectiveDelayMinutes}
              liveTrain={liveTrain}
              liveAirport={liveAirport}
              activeGtfsFeed={activeGtfsFeed}
              onRefresh={() => {
                if (currentHub === 'airport') fetchFlights(hubs.airport);
                if (currentHub === 'train') fetchRail(hubs.train);
              }}
            />
          </div>

          <div className="space-y-5">
            <OccupancyChart
              currentPct={activeHeadcount.pct}
              capacity={activeHeadcount.capacity}
              hubShort={activeHub.short}
            />

            <BestTimeForecast
              label={activeHub.short}
              capacity={activeHeadcount.capacity}
              currentPct={activeHeadcount.pct}
              seed={`${cityId}-${currentHub}-${selectedAirportIata}`}
            />

            <WeatherImpactCard
              lat={activeHub.coords[0]}
              lon={activeHub.coords[1]}
              placeLabel={activeHub.city || activeHub.short}
            />

            <CrowdCheckInWidget
              targetKey={`${cityId}:${currentHub}:${currentHub === 'airport' ? selectedAirportIata : 'hub'}`}
              targetLabel={activeHub.short}
            />

            {/* City Crowd Summary */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                City Crowd Summary
              </h3>
              <ul className="space-y-2 text-xs">
                <li className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">Metro ({hubs.metro.short})</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {formatCount(crossModal.metro.people)} / {formatCount(crossModal.metro.capacity)}
                  </span>
                </li>
                <li className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">Trains ({hubs.train.short})</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {formatCount(crossModal.train.people)} / {formatCount(crossModal.train.capacity)}
                  </span>
                </li>
                <li className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">Airport ({hubs.airport.iata})</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {formatCount(crossModal.airport.people)} / {formatCount(crossModal.airport.capacity)}
                  </span>
                </li>
                <li className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">Nearby Flights</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {liveAirport.aircraft ? `${liveAirport.aircraft.length} planes` : 'Ready on Airports tab'}
                  </span>
                </li>
                <li className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">City Bus Networks</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {allGtfsFeeds.length} networks
                  </span>
                </li>
                <li className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">Live Train Tracking</span>
                  <span
                    className={`font-semibold ${
                      liveTrain.rows || railradarConfigured
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {liveTrain.rows
                      ? 'Live now'
                      : railradarConfigured
                      ? 'Connected'
                      : 'Estimated timetable'}
                  </span>
                </li>
              </ul>
            </section>
          </div>
        </div>
          </>
        )}
      </main>

      {/* Mobile Bottom Nav */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800"
        aria-label="Mobile hub navigation"
      >
        <div className="grid grid-cols-5">
          {(
            [
              ['metro', t('metro'), TrainFront],
              ['train', t('trains'), TrainTrack],
              ['airport', t('airports'), PlaneTakeoff],
              ['gtfs', t('buses'), Bus]
            ] as const
          ).map(([key, label, Icon]) => {
            const on = screen === 'india' && currentHub === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleSwitchHub(key)}
                className={`flex flex-col items-center gap-1 py-2 text-[11px] font-semibold ${
                  on ? 'text-pink-600 dark:text-pink-400' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="truncate max-w-full px-1">{label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setScreen('international')}
            className={`flex flex-col items-center gap-1 py-2 text-[11px] font-semibold ${
              screen === 'international'
                ? 'text-pink-600 dark:text-pink-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Globe className="w-5 h-5" />
            <span className="truncate max-w-full px-1">{t('international')}</span>
          </button>
        </div>
      </nav>

      <GlobalToolsDrawer
        open={toolsOpen}
        crowdMultiplier={crowdMultiplier}
        tickPhase={tickPhase}
        gtfsFeeds={allGtfsFeeds}
        activeReportTitle={activeHub.name}
        activeReportPeople={activeHeadcount.people}
        activeReportCapacity={activeHeadcount.capacity}
        activeReportPct={activeHeadcount.pct}
        onClose={() => setToolsOpen(false)}
        onJumpToItem={item => {
          if (item.scope === 'international') {
            setScreen('international');
            return;
          }
          setScreen('india');
          if (item.kind === 'airport' && item.iata) {
            handleSelectAirport(item.iata);
          } else if ((item.kind === 'metro' || item.kind === 'rail') && item.line) {
            handleSelectLine(item.line, true);
          } else if (item.kind === 'bus' && item.feed) {
            setActiveGtfsId(item.feed.id);
            handleSwitchHub('gtfs');
          }
        }}
      />

      <VoiceJumpModal
        open={voiceOpen}
        gtfsFeeds={allGtfsFeeds}
        crowdMultiplier={effectiveCrowdMultiplier}
        tickPhase={tickPhase}
        speakOnJump={speakOnJump}
        onToggleSpeakOnJump={toggleSpeakOnJump}
        onClose={() => setVoiceOpen(false)}
        onJumpToMatch={handleVoiceJump}
      />

      <CommuterProfileModal
        open={profileOpen}
        profile={profile}
        onClose={() => setProfileOpen(false)}
        onSaveProfile={next => setProfile(next)}
        onLoadRoute={route => {
          setScreen('india');
          setCommuterTab('planner');
          setPendingRouteLoad(route);
        }}
      />

      <QrShareModal
        open={shareOpen}
        title={screen === 'international' ? 'International Transit Hub' : activeHub.name}
        subtitle={`${activeHeadcount.pct}% full · ${activeCrowdStyle.word}${
          effectiveDelayMinutes > 0 ? ` · +${effectiveDelayMinutes} min delay` : ''
        }`}
        shareUrl={(() => {
          const url = new URL(window.location.href);
          url.search = '';
          url.searchParams.set('city', cityId);
          url.searchParams.set('hub', currentHub);
          if (currentHub === 'airport') url.searchParams.set('iata', selectedAirportIata);
          url.searchParams.set('tab', commuterTab);
          return url.toString();
        })()}
        onClose={() => setShareOpen(false)}
      />

      <OfflineIndicator />

      <LensChat
        currentHub={currentHub}
        allHubs={hubs}
        crowdMultiplier={effectiveCrowdMultiplier}
        delayMinutes={effectiveDelayMinutes}
        aircraft={liveAirport.aircraft}
        gtfsFeeds={allGtfsFeeds}
        activeGtfsFeed={activeGtfsFeed}
      />
    </div>
  );
}
