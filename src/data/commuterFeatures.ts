import { ALL_AIRPORTS, CITIES, type GtfsFeed, type HubConfig, type HubKey } from './transitData';
import { getAirportCrowd, getGtfsFeedCrowd, scaleDensity } from '../utils/crowdMath';

// ---------------------------------------------------------------------------
// 1. 24-Hour Time-Lapse Demand Profile
// ---------------------------------------------------------------------------
export const HOURLY_DEMAND_PROFILE: readonly number[] = [
  0.14, 0.09, 0.07, 0.08, 0.12, 0.24, 0.44, 0.68, 0.9, 0.94, 0.72, 0.56,
  0.54, 0.52, 0.5, 0.58, 0.74, 0.92, 0.96, 0.84, 0.62, 0.44, 0.3, 0.2
];

export function computeHourMultiplier(
  baseMultiplier: number,
  selectedHour: number,
  currentHour: number,
  eventBoostPct = 0
): number {
  const safeBase = HOURLY_DEMAND_PROFILE[currentHour] || 0.55;
  const target = HOURLY_DEMAND_PROFILE[Math.max(0, Math.min(23, selectedHour))] || safeBase;
  const ratio = target / safeBase;
  const eventFactor = 1 + eventBoostPct / 100;
  return Math.max(0.12, Math.min(1.0, baseMultiplier * ratio * eventFactor));
}

export function formatHourLabel(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  return `${String(h).padStart(2, '0')}:00`;
}

// ---------------------------------------------------------------------------
// 2. Indian Festival, Match, Monsoon & Disruption Calendar
// ---------------------------------------------------------------------------
export type EventCategory = 'festival' | 'sports' | 'concert' | 'monsoon' | 'disruption';

export interface TransitCalendarEvent {
  id: string;
  title: string;
  dateIso: string; // YYYY-MM-DD
  windowLabel: string;
  category: EventCategory;
  cities: string[]; // city IDs or 'all'
  modes: HubKey[];
  crowdBoostPct: number;
  delayImpactMin: number;
  severity: 'info' | 'elevated' | 'high';
  advisory: string;
}

export function getTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDaysIso(baseIso: string, days: number): string {
  const d = new Date(`${baseIso}T12:00:00`);
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getTransitCalendarEvents(): TransitCalendarEvent[] {
  const today = getTodayIso();
  return [
    {
      id: 'evt-today-match',
      title: 'Evening T20 Cricket Match & Stadium Dispersal',
      dateIso: today,
      windowLabel: '17:30 – 23:15',
      category: 'sports',
      cities: ['delhi', 'mumbai', 'bengaluru', 'chennai', 'kolkata', 'hyderabad', 'ahmedabad', 'jaipur'],
      modes: ['metro', 'gtfs'],
      crowdBoostPct: 22,
      delayImpactMin: 6,
      severity: 'high',
      advisory: 'Expect extra queuing on interchange metro lines and stadium feeder buses after the match ends.'
    },
    {
      id: 'evt-signal-maintenance',
      title: 'Planned Track Signaling Check (Off-Peak Headway)',
      dateIso: today,
      windowLabel: '11:00 – 14:30',
      category: 'disruption',
      cities: ['all'],
      modes: ['metro', 'train'],
      crowdBoostPct: 8,
      delayImpactMin: 5,
      severity: 'elevated',
      advisory: 'Trains may hold 2–4 minutes longer at major interchange junctions; prefer middle or rear coaches.'
    },
    {
      id: 'evt-weekend-concert',
      title: 'Arena Concert & Cultural Festival Night',
      dateIso: addDaysIso(today, 2),
      windowLabel: '18:00 – 23:30',
      category: 'concert',
      cities: ['mumbai', 'delhi', 'bengaluru', 'hyderabad', 'pune'],
      modes: ['metro', 'gtfs', 'airport'],
      crowdBoostPct: 18,
      delayImpactMin: 4,
      severity: 'elevated',
      advisory: 'Inbound metro traffic peaks around 18:30; return trains fill fastest from 22:15 onward.'
    },
    {
      id: 'evt-republic-day',
      title: 'Republic Day Rehearsal & Security Screening',
      dateIso: addDaysIso(today, 5),
      windowLabel: '06:00 – 12:30',
      category: 'festival',
      cities: ['delhi', 'mumbai', 'kolkata', 'chennai'],
      modes: ['metro', 'airport', 'train'],
      crowdBoostPct: 24,
      delayImpactMin: 12,
      severity: 'high',
      advisory: 'Enhanced baggage and ID checks at major terminals and central metro stations. Arrive 20 minutes early.'
    },
    {
      id: 'evt-monsoon-advisory',
      title: 'Heavy Rain & Waterlogging Advisory',
      dateIso: addDaysIso(today, 7),
      windowLabel: 'All Day',
      category: 'monsoon',
      cities: ['mumbai', 'chennai', 'kolkata', 'bengaluru', 'kochi'],
      modes: ['train', 'gtfs', 'airport'],
      crowdBoostPct: 16,
      delayImpactMin: 15,
      severity: 'high',
      advisory: 'Road feeder buses slow down significantly; suburban rail and metro carry diverted commuter volume.'
    },
    {
      id: 'evt-holiday-surge',
      title: 'Long-Weekend Holiday Travel Surge',
      dateIso: addDaysIso(today, 10),
      windowLabel: '07:00 – 22:00',
      category: 'festival',
      cities: ['all'],
      modes: ['train', 'airport', 'gtfs'],
      crowdBoostPct: 28,
      delayImpactMin: 10,
      severity: 'high',
      advisory: 'Peak outbound rush across railway terminals and airports. Use DigiYatra / web check-in where available.'
    },
    {
      id: 'evt-cricket-derby',
      title: 'IPL League Double-Header',
      dateIso: addDaysIso(today, 14),
      windowLabel: '14:00 – 23:30',
      category: 'sports',
      cities: ['mumbai', 'bengaluru', 'chennai', 'kolkata', 'delhi', 'ahmedabad'],
      modes: ['metro', 'train', 'gtfs'],
      crowdBoostPct: 25,
      delayImpactMin: 8,
      severity: 'high',
      advisory: 'Both afternoon and evening interchange waves overlap with regular commuter hours.'
    }
  ];
}

export function getActiveEventImpact(
  events: TransitCalendarEvent[],
  cityId: string,
  dateIso: string,
  hub: HubKey
): {
  matching: TransitCalendarEvent[];
  totalBoostPct: number;
  extraDelayMin: number;
} {
  const matching = events.filter(
    ev =>
      ev.dateIso === dateIso &&
      (ev.cities.includes('all') || ev.cities.includes(cityId)) &&
      ev.modes.includes(hub)
  );
  const rawBoost = matching.reduce((acc, ev) => acc + ev.crowdBoostPct, 0);
  const extraDelayMin = matching.reduce((acc, ev) => acc + ev.delayImpactMin, 0);
  return {
    matching,
    totalBoostPct: Math.min(45, rawBoost),
    extraDelayMin: Math.min(30, extraDelayMin)
  };
}

// ---------------------------------------------------------------------------
// 3. Smart Crowd-Avoidance Trip Planner
// ---------------------------------------------------------------------------
export interface TripNode {
  id: string;
  label: string;
  cityId: string;
  cityName: string;
  mode: HubKey;
  coords: [number, number];
}

export interface PlannedRouteOption {
  id: string;
  label: 'Fastest' | 'Least Crowded' | 'Balanced';
  modes: string[];
  totalMin: number;
  waitMin: number;
  crowdPct: number;
  transfers: number;
  fareEstimateInr: number;
  bestWindow: string;
  steps: string[];
}

export function haversineKm(a: [number, number], b: [number, number]): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b[0] - a[0]);
  const dLon = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function buildTripNodes(): TripNode[] {
  const nodes: TripNode[] = [];
  CITIES.forEach(c => {
    if (c.metro) {
      nodes.push({
        id: `${c.id}:metro`,
        label: `${c.name} — ${c.metro.short}`,
        cityId: c.id,
        cityName: c.name,
        mode: 'metro',
        coords: c.metro.coords
      });
    }
    if (c.rail) {
      nodes.push({
        id: `${c.id}:train`,
        label: `${c.name} — ${c.rail.name} (${c.rail.code})`,
        cityId: c.id,
        cityName: c.name,
        mode: 'train',
        coords: c.rail.coords
      });
    }
    if (c.air) {
      const ap = ALL_AIRPORTS.find(a => a.iata === c.air?.iata);
      if (ap) {
        nodes.push({
          id: `${c.id}:airport:${ap.iata}`,
          label: `${c.name} — ${ap.iata} Airport`,
          cityId: c.id,
          cityName: c.name,
          mode: 'airport',
          coords: [ap.lat, ap.lon]
        });
      }
    }
  });
  return nodes;
}

export function buildRouteOptions(
  origin: TripNode,
  dest: TripNode,
  crowdMultiplier: number,
  delayMinutes: number,
  eventBoostPct: number,
  selectedHour: number
): PlannedRouteOption[] {
  const distKm = Math.max(4, haversineKm(origin.coords, dest.coords));
  const interCity = origin.cityId !== dest.cityId && distKm > 65;
  const effLoad = Math.min(1, crowdMultiplier * (1 + eventBoostPct / 100));

  const clampPct = (v: number) => Math.max(12, Math.min(97, Math.round(v)));
  const offPeakHour = selectedHour >= 16 && selectedHour <= 20 ? 21 : selectedHour >= 7 && selectedHour <= 10 ? 11 : selectedHour;
  const windowStr = `${formatHourLabel(offPeakHour)} – ${formatHourLabel(offPeakHour + 1)}`;

  if (interCity) {
    const flightMin = Math.round(85 + distKm / 12 + delayMinutes);
    const railMin = Math.round(45 + distKm / 1.15 + delayMinutes * 1.4);
    const hybridMin = Math.round(flightMin + 28);
    return [
      {
        id: 'rt-fastest',
        label: 'Fastest',
        modes: ['Airport Express', 'Flight', 'Metro'],
        totalMin: flightMin,
        waitMin: Math.round(14 + effLoad * 18),
        crowdPct: clampPct(58 + effLoad * 26),
        transfers: 2,
        fareEstimateInr: Math.round(2800 + distKm * 2.4),
        bestWindow: windowStr,
        steps: [
          `Reach ${origin.cityName} Airport via express connector`,
          `Security screening (~${Math.round(10 + effLoad * 16)} min, faster via DigiYatra)`,
          `Direct flight to ${dest.cityName} (${Math.round(distKm)} km)`
        ]
      },
      {
        id: 'rt-quietest',
        label: 'Least Crowded',
        modes: ['AC Chair Car Rail', 'Feeder Bus'],
        totalMin: railMin,
        waitMin: Math.round(8 + effLoad * 10),
        crowdPct: clampPct(34 + effLoad * 28),
        transfers: 1,
        fareEstimateInr: Math.round(620 + distKm * 1.05),
        bestWindow: formatHourLabel((selectedHour + 2) % 24) + ' – ' + formatHourLabel((selectedHour + 3) % 24),
        steps: [
          `Board reserved AC coach from ${origin.cityName} rail terminal`,
          `Direct inter-city rail corridor (${Math.round(distKm)} km)`,
          `Transfer to local metro / bus at ${dest.cityName}`
        ]
      },
      {
        id: 'rt-balanced',
        label: 'Balanced',
        modes: ['Metro', 'Off-Peak Flight', 'Bus'],
        totalMin: hybridMin,
        waitMin: Math.round(10 + effLoad * 12),
        crowdPct: clampPct(46 + effLoad * 24),
        transfers: 2,
        fareEstimateInr: Math.round(2550 + distKm * 2.15),
        bestWindow: windowStr,
        steps: [
          `Take less-crowded metro line to ${origin.cityName} Airport`,
          `Board off-peak departure to ${dest.cityName}`,
          `Direct city shuttle to ${dest.label}`
        ]
      }
    ];
  }

  // Intra-city multi-modal routes
  const metroBase = Math.round(14 + distKm * 2.2 + delayMinutes * 0.6);
  const busBase = Math.round(18 + distKm * 3.1 + delayMinutes * 1.1);
  const mixBase = Math.round(16 + distKm * 2.5 + delayMinutes * 0.7);
  return [
    {
      id: 'rt-fastest',
      label: 'Fastest',
      modes: ['Metro Express', 'Walk'],
      totalMin: metroBase,
      waitMin: Math.round(3 + effLoad * 6),
      crowdPct: clampPct(56 + effLoad * 34),
      transfers: distKm > 14 ? 1 : 0,
      fareEstimateInr: Math.round(20 + distKm * 2.1),
      bestWindow: windowStr,
      steps: [
        `Board direct metro toward ${dest.label}`,
        `Stand near Coach 3 or Coach 6 for quicker interchange exit`,
        `Arrive in ~${metroBase} min`
      ]
    },
    {
      id: 'rt-quietest',
      label: 'Least Crowded',
      modes: ['AC Feeder Bus', 'Rear Metro Coach'],
      totalMin: busBase,
      waitMin: Math.round(5 + effLoad * 7),
      crowdPct: clampPct(28 + effLoad * 32),
      transfers: 1,
      fareEstimateInr: Math.round(15 + distKm * 1.6),
      bestWindow: `${formatHourLabel(offPeakHour)} – ${formatHourLabel(offPeakHour + 1)}`,
      steps: [
        `Start on parallel AC feeder route to skip central interchange`,
        `Switch to outer metro station in quieter coach bay`,
        `Arrive with ~${Math.max(12, Math.round(22 + effLoad * 18))}% less standing load`
      ]
    },
    {
      id: 'rt-balanced',
      label: 'Balanced',
      modes: ['Metro', 'Local Rail / Bus'],
      totalMin: mixBase,
      waitMin: Math.round(4 + effLoad * 6),
      crowdPct: clampPct(42 + effLoad * 30),
      transfers: 1,
      fareEstimateInr: Math.round(20 + distKm * 1.85),
      bestWindow: windowStr,
      steps: [
        `Depart ${origin.label} via secondary entrance gate`,
        `Use middle platform connector to bypass main escalator queue`,
        `Reach ${dest.label} in ~${mixBase} min`
      ]
    }
  ];
}

// ---------------------------------------------------------------------------
// 4. Near-Me GPS Discovery
// ---------------------------------------------------------------------------
export interface NearbyHubResult {
  id: string;
  label: string;
  sublabel: string;
  mode: HubKey;
  cityId?: string;
  iata?: string;
  feedId?: string;
  coords: [number, number];
  distanceKm: number;
  crowdPct: number;
}

export function findNearbyHubs(
  lat: number,
  lon: number,
  gtfsFeeds: GtfsFeed[],
  crowdMultiplier: number,
  maxItems = 8
): NearbyHubResult[] {
  const candidates: NearbyHubResult[] = [];

  CITIES.forEach(c => {
    if (c.metro) {
      const avg = Math.round(
        c.metro.vehicles.reduce((sum, v) => sum + scaleDensity(v[5], crowdMultiplier), 0) /
          Math.max(1, c.metro.vehicles.length)
      );
      candidates.push({
        id: `near:${c.id}:metro`,
        label: c.metro.name,
        sublabel: `${c.name} · ${c.metro.system}`,
        mode: 'metro',
        cityId: c.id,
        coords: c.metro.coords,
        distanceKm: haversineKm([lat, lon], c.metro.coords),
        crowdPct: avg
      });
    }
    if (c.rail) {
      const avg = Math.round(
        c.rail.vehicles.reduce((sum, v) => sum + scaleDensity(v[5], crowdMultiplier), 0) /
          Math.max(1, c.rail.vehicles.length)
      );
      candidates.push({
        id: `near:${c.id}:train`,
        label: `${c.rail.name} (${c.rail.code})`,
        sublabel: `${c.name} · Railway Station`,
        mode: 'train',
        cityId: c.id,
        coords: c.rail.coords,
        distanceKm: haversineKm([lat, lon], c.rail.coords),
        crowdPct: avg
      });
    }
  });

  ALL_AIRPORTS.filter(a => a.scope !== 'international').forEach(ap => {
    const cr = getAirportCrowd(ap, crowdMultiplier);
    candidates.push({
      id: `near:ap:${ap.iata}`,
      label: `${ap.name} (${ap.iata})`,
      sublabel: `${ap.city}, ${ap.state} · Airport`,
      mode: 'airport',
      iata: ap.iata,
      coords: [ap.lat, ap.lon],
      distanceKm: haversineKm([lat, lon], [ap.lat, ap.lon]),
      crowdPct: cr.pct
    });
  });

  gtfsFeeds.filter(f => f.scope !== 'international' && f.center?.length === 2).forEach(f => {
    const cr = getGtfsFeedCrowd(f, crowdMultiplier);
    candidates.push({
      id: `near:bus:${f.id}`,
      label: f.name,
      sublabel: `${cr.city} · Bus Network`,
      mode: 'gtfs',
      feedId: f.id,
      coords: f.center,
      distanceKm: haversineKm([lat, lon], f.center),
      crowdPct: cr.pct
    });
  });

  return candidates.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, maxItems);
}

// ---------------------------------------------------------------------------
// 5. Platform, Coach & Gate Guidance
// ---------------------------------------------------------------------------
export interface GuidanceUnit {
  code: string;
  label: string;
  kind: string;
  occupancyPct: number;
  waitMin?: number;
  note: string;
  recommended: boolean;
}

export function getCoachOrGateGuidance(
  hubKey: HubKey,
  hub: HubConfig,
  crowdMultiplier: number,
  eventBoostPct = 0
): { heading: string; units: GuidanceUnit[]; tip: string } {
  const factor = Math.min(1.0, crowdMultiplier * (1 + eventBoostPct / 100));
  const seed = hub.short.split('').reduce((a, ch) => a + ch.charCodeAt(0), 0);

  if (hubKey === 'airport') {
    const lanes = [
      { code: 'DY-1', label: 'DigiYatra Lane 1', kind: 'Fast-Track', base: 0.42, wait: 3, note: 'Face-scan entry · cabin bag priority' },
      { code: 'DY-2', label: 'DigiYatra Lane 2', kind: 'Fast-Track', base: 0.5, wait: 4, note: 'Best for domestic carry-on only' },
      { code: 'SEC-A', label: 'Security A (Main)', kind: 'General', base: 0.88, wait: 15, note: 'Peak queue near center check-in' },
      { code: 'SEC-B', label: 'Security B (South)', kind: 'General', base: 0.64, wait: 9, note: 'Walk 2 min past counter 14' },
      { code: 'SEC-P', label: 'Priority / PRM Lane', kind: 'Assisted', base: 0.36, wait: 3, note: 'Seniors, families & wheelchair access' },
      { code: 'G-12', label: 'Gate Pier B (10–18)', kind: 'Boarding', base: 0.58, wait: 6, note: 'Extra seating near café lounge' }
    ];
    const units: GuidanceUnit[] = lanes.map((l, idx) => {
      const wobble = (((seed + idx * 13) % 9) - 4) * 2;
      const pct = Math.max(12, Math.min(97, Math.round(l.base * (40 + factor * 65) + wobble)));
      return {
        code: l.code,
        label: l.label,
        kind: l.kind,
        occupancyPct: pct,
        waitMin: Math.max(2, Math.round(l.wait * (0.6 + factor * 0.9))),
        note: l.note,
        recommended: false
      };
    });
    const best = [...units].sort((a, b) => a.occupancyPct - b.occupancyPct)[0];
    best.recommended = true;
    return {
      heading: 'Security Lanes & Boarding Gates',
      units,
      tip: `Fastest option right now: ${best.label} (~${best.waitMin} min wait, ${best.occupancyPct}% busy).`
    };
  }

  if (hubKey === 'gtfs') {
    const bays = [
      { code: 'B1', label: 'Bay 1 · Express', kind: 'AC Low-Floor', base: 0.72, wait: 4, note: 'Direct corridor bay' },
      { code: 'B2', label: 'Bay 2 · Ring Line', kind: 'Non-AC', base: 0.85, wait: 6, note: 'High office commuter demand' },
      { code: 'B3', label: 'Bay 3 · Feeder', kind: 'Electric AC', base: 0.48, wait: 3, note: 'Step-free ramp boarding' },
      { code: 'B4', label: 'Bay 4 · Night/Off-Peak', kind: 'AC', base: 0.41, wait: 7, note: 'Seats usually available' },
      { code: 'B5', label: 'Bay 5 · Airport Shuttle', kind: 'Luggage AC', base: 0.56, wait: 5, note: 'Dedicated baggage racks' }
    ];
    const units: GuidanceUnit[] = bays.map((b, idx) => {
      const wobble = (((seed + idx * 11) % 7) - 3) * 2;
      const pct = Math.max(10, Math.min(96, Math.round(b.base * (38 + factor * 68) + wobble)));
      return {
        code: b.code,
        label: b.label,
        kind: b.kind,
        occupancyPct: pct,
        waitMin: Math.max(2, Math.round(b.wait * (0.65 + factor * 0.8))),
        note: b.note,
        recommended: false
      };
    });
    const best = [...units].sort((a, b) => a.occupancyPct - b.occupancyPct)[0];
    best.recommended = true;
    return {
      heading: 'Bus Bays & Boarding Zones',
      units,
      tip: `Quietest bay: ${best.label} (${best.occupancyPct}% full, ~${best.waitMin} min wait).`
    };
  }

  // Metro & Rail coaches C1..C8
  const coaches =
    hubKey === 'metro'
      ? [
          { code: 'C1', label: 'Women Only', kind: 'Front · AC', base: 0.62, note: 'Reserved ladies coach at front of train' },
          { code: 'C2', label: 'Coach 2', kind: 'AC · General', base: 0.78, note: 'Close to front escalator' },
          { code: 'C3', label: 'Coach 3', kind: 'AC · Quiet', base: 0.54, note: 'Usually lighter than center interchange' },
          { code: 'C4', label: 'Coach 4', kind: 'AC · Center', base: 0.94, note: 'Directly opposite main footbridge' },
          { code: 'C5', label: 'Coach 5', kind: 'AC · Center', base: 0.9, note: 'Heavy boarding near lifts' },
          { code: 'C6', label: 'Coach 6', kind: 'AC · General', base: 0.58, note: 'Balanced seating & standing room' },
          { code: 'C7', label: 'Coach 7', kind: 'AC · Quiet', base: 0.44, note: 'Lower crowding · best seat odds' },
          { code: 'C8', label: 'Coach 8', kind: 'Rear · AC', base: 0.48, note: 'Quietest boarding past south pillar' }
        ]
      : [
          { code: 'SL1', label: 'Sleeper S1', kind: 'Non-AC', base: 0.92, note: 'High unreserved spillover on peak days' },
          { code: 'SL2', label: 'Sleeper S2', kind: 'Non-AC', base: 0.86, note: 'Near main overbridge stairs' },
          { code: 'B1', label: '3A Coach B1', kind: 'AC 3-Tier', base: 0.68, note: 'Reserved berths · moderate aisle load' },
          { code: 'B2', label: '3A Coach B2', kind: 'AC 3-Tier', base: 0.58, note: 'Smoother boarding near PF center' },
          { code: 'A1', label: '2A Coach A1', kind: 'AC 2-Tier', base: 0.44, note: 'Spacious berths & quiet cabin' },
          { code: 'H1', label: '1A First AC', kind: 'AC First', base: 0.34, note: 'Lowest density · coupe cabins' },
          { code: 'CC', label: 'AC Chair Car', kind: 'AC Seating', base: 0.62, note: 'Best on short intercity legs' },
          { code: 'LD', label: 'Ladies / Senior', kind: 'Reserved', base: 0.49, note: 'Lower-berth priority & step access' }
        ];

  const units: GuidanceUnit[] = coaches.map((c, idx) => {
    const wobble = (((seed + idx * 17) % 9) - 4) * 2;
    const pct = Math.max(10, Math.min(98, Math.round(c.base * (36 + factor * 70) + wobble)));
    return {
      code: c.code,
      label: c.label,
      kind: c.kind,
      occupancyPct: pct,
      note: c.note,
      recommended: false
    };
  });
  const best = [...units].sort((a, b) => a.occupancyPct - b.occupancyPct)[0];
  best.recommended = true;

  return {
    heading: hubKey === 'metro' ? 'Platform Position & Metro Coach Load' : 'Platform & Train Coach Guidance',
    units,
    tip: `Stand near ${best.code} (${best.label}) — lowest load at ${best.occupancyPct}%.`
  };
}

// ---------------------------------------------------------------------------
// 6. Accessibility & Commuter Comfort Layer
// ---------------------------------------------------------------------------
export interface ComfortItem {
  id: string;
  category: 'step-free' | 'comfort' | 'safety';
  title: string;
  status: 'Operational' | 'Partial' | 'Crowded' | 'Advisory';
  detail: string;
}

export function getAccessibilitySnapshot(
  hubKey: HubKey,
  hub: HubConfig,
  crowdMultiplier: number,
  eventBoostPct = 0
): {
  items: ComfortItem[];
  acLoadPct: number;
  nonAcLoadPct: number;
} {
  const factor = Math.min(1, crowdMultiplier * (1 + eventBoostPct / 100));
  const acLoadPct = Math.max(14, Math.min(94, Math.round(28 + factor * 56)));
  const nonAcLoadPct = Math.max(22, Math.min(98, Math.round(42 + factor * 58)));
  const seed = hub.short.length + hub.capacity % 7;
  const liftOutage = seed % 5 === 0;

  const items: ComfortItem[] = [
    {
      id: 'lift-status',
      category: 'step-free',
      title: 'Elevators & Escalators',
      status: liftOutage ? 'Partial' : 'Operational',
      detail: liftOutage
        ? 'Main concourse lift under scheduled check; use secondary north-side elevator for platform access.'
        : 'All primary platform elevators, ramps, and bidirectional escalators operating normally.'
    },
    {
      id: 'wheelchair-path',
      category: 'step-free',
      title: 'Wheelchair-Friendly Path',
      status: 'Operational',
      detail:
        hubKey === 'airport'
          ? 'Level boarding bridges, wide PRM security lane, and curb-to-gate buggy assistance available.'
          : 'Step-free tactile route from primary entrance to low-floor boarding zone and reserved seating.'
    },
    {
      id: 'ac-vs-nonac',
      category: 'comfort',
      title: 'AC vs. Non-AC Crowd Comparison',
      status: nonAcLoadPct >= 82 ? 'Crowded' : 'Operational',
      detail: `Estimated AC load ${acLoadPct}% vs. Non-AC ${nonAcLoadPct}%. ${
        hubKey === 'metro' ? 'All metro coaches are climate-controlled.' : 'AC coaches offer ~14–18% more standing room during peak waves.'
      }`
    },
    {
      id: 'women-quiet',
      category: 'comfort',
      title: hubKey === 'airport' ? 'Quiet Lounge & Family Zones' : "Women's & Quiet Coach Availability",
      status: 'Operational',
      detail:
        hubKey === 'airport'
          ? 'Quiet seating area near end-pier gates; nursing rooms and family fast-track counters signed clearly.'
          : 'Dedicated women-only coach at front of consist; lower ambient noise typically in rear two coaches.'
    },
    {
      id: 'tactile-audio',
      category: 'step-free',
      title: 'Audio & Tactile Guidance',
      status: 'Operational',
      detail: 'Braille signage, tactile floor strips, and multilingual arrival announcements active.'
    },
    {
      id: 'peak-safety',
      category: 'safety',
      title: 'Peak-Hour Safety Notes',
      status: factor >= 0.72 ? 'Advisory' : 'Operational',
      detail:
        factor >= 0.72
          ? 'Platform edge crowding elevated — stay behind the yellow safety line, keep bags in front, and use security help points if needed.'
          : 'Comfortable platform clearance. Security desk and CCTV-monitored waiting bays are staffed.'
    }
  ];

  return { items, acLoadPct, nonAcLoadPct };
}
