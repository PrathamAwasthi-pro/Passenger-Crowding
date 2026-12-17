import { ALL_AIRPORTS, type GtfsFeed, type HubConfig, type HubKey, type IndiaAirport, type LiveAircraft, type LiveRailRow, type VehicleService, type ZoneMetric } from '../data/transitData';
import type { IndiaTransitLine } from '../data/metroRailNetwork';
import {
  INTERNATIONAL_AIRPORTS,
  INTERNATIONAL_BUS_NETWORKS,
  INTERNATIONAL_METRO_LINES,
  INTERNATIONAL_RAILWAY_LINES
} from '../data/internationalTransit';

export type CrowdSeverity = 'low' | 'mid' | 'high';

export const CROWD_STYLES: Record<CrowdSeverity, { tile: string; dot: string; text: string; bar: string; word: string; hex: string }> = {
  low: {
    tile: 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-500/12 dark:border-emerald-500/40 dark:text-emerald-200',
    dot: 'bg-emerald-600 dark:bg-emerald-400',
    text: 'text-emerald-700 dark:text-emerald-400',
    bar: 'bg-emerald-600 dark:bg-emerald-500',
    word: 'Quiet',
    hex: '#16a34a'
  },
  mid: {
    tile: 'bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-500/12 dark:border-amber-500/40 dark:text-amber-200',
    dot: 'bg-amber-600 dark:bg-amber-400',
    text: 'text-amber-700 dark:text-amber-400',
    bar: 'bg-amber-500 dark:bg-amber-400',
    word: 'Busy',
    hex: '#d97706'
  },
  high: {
    tile: 'bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-500/12 dark:border-rose-500/40 dark:text-rose-200',
    dot: 'bg-rose-600 dark:bg-rose-400',
    text: 'text-rose-700 dark:text-rose-400',
    bar: 'bg-rose-600 dark:bg-rose-500',
    word: 'Very Crowded',
    hex: '#dc2626'
  }
};

export function crowdSeverity(pct: number): CrowdSeverity {
  if (pct > 75) return 'high';
  if (pct > 40) return 'mid';
  return 'low';
}

export function scaleDensity(baseDensity: number, crowdMultiplier: number): number {
  return Math.max(4, Math.min(100, Math.round(baseDensity * (crowdMultiplier / 0.45))));
}

export function formatCount(n: number): string {
  return Math.round(n).toLocaleString('en-IN');
}

export function formatBytes(b: number): string {
  if (!b && b !== 0) return '—';
  if (b < 1024) return `${b} B`;
  if (b < 1048576) return `${(b / 1024).toFixed(1)} KB`;
  if (b < 1073741824) return `${(b / 1048576).toFixed(1)} MB`;
  return `${(b / 1073741824).toFixed(2)} GB`;
}

export function netHash(str: string): number {
  let h = 0;
  for (const c of String(str)) {
    h = (h * 31 + c.charCodeAt(0)) >>> 0;
  }
  return h;
}

export function clockIn(min: number): string {
  const d = new Date(Date.now() + min * 60000);
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

export function timeAgo(ts: number | null): string {
  if (!ts) return '';
  const s = Math.round((Date.now() - ts) / 1000);
  return s < 60 ? `${s}s ago` : `${Math.round(s / 60)} min ago`;
}

export function computeZoneMetrics(zone: ZoneMetric, crowdMultiplier: number) {
  const pct = scaleDensity(zone.density, crowdMultiplier);
  const zonePeople = Math.min(zone.zoneCapacity, Math.round((pct / 100) * zone.zoneCapacity));
  const cabinPeople = Math.min(zone.cabinCapacity, Math.round((pct / 100) * zone.cabinCapacity));
  const seats = zone.seats != null ? Math.max(0, Math.round(zone.seats * (0.45 / Math.max(0.1, crowdMultiplier)))) : null;
  const wait = zone.wait != null ? Math.max(1, Math.round(zone.wait * (crowdMultiplier / 0.45))) : null;
  return {
    pct,
    severity: crowdSeverity(pct),
    zonePeople,
    zoneCapacity: zone.zoneCapacity,
    cabinPeople,
    cabinCapacity: zone.cabinCapacity,
    seats,
    wait
  };
}

export function computeHubHeadcount(hub: HubConfig, crowdMultiplier: number) {
  const totalPeople = Math.min(hub.capacity, Math.round(hub.passengerCount * (crowdMultiplier / 0.45)));
  const pct = Math.min(100, Math.round((totalPeople / Math.max(1, hub.capacity)) * 100));
  return {
    people: totalPeople,
    capacity: hub.capacity,
    pct,
    severity: crowdSeverity(pct)
  };
}

export function computeVehiclePeople(v: VehicleService, crowdMultiplier: number, delayMinutes: number): LiveRailRow & { fare?: string; coords?: [number, number][] } {
  const pct = scaleDensity(v.density, crowdMultiplier);
  const peopleCount = Math.min(v.capacity, Math.round((pct / 100) * v.capacity));
  return {
    id: v.id,
    dest: v.dest,
    line: v.line,
    sched: clockIn(v.inMin),
    est: clockIn(v.inMin + v.delay + delayMinutes),
    delay: v.delay + delayMinutes,
    density: pct,
    peopleCount,
    capacity: v.capacity,
    fare: v.fare,
    coords: v.coords
  };
}

export function getGtfsFeedCrowd(feed: GtfsFeed, crowdMultiplier: number, tickPhase = 0) {
  const h = netHash(feed.id || feed.name || 'gtfs');
  const routeAvg =
    feed.routes?.length > 0
      ? Math.round(feed.routes.reduce((s, r) => s + r.density, 0) / feed.routes.length)
      : 36 + (h % 52);
  const wave = Math.sin(tickPhase * 0.42 + (h % 628) / 100) * 2.6;
  const pct = Math.max(10, Math.min(98, Math.round(scaleDensity(routeAvg, crowdMultiplier) + wave)));
  const sev = crowdSeverity(pct);
  const isIntl = feed.scope === 'international';
  const busCapacity =
    feed.routes?.[0]?.capacity && feed.routes[0].capacity > 0 && feed.routes[0].capacity <= 220
      ? feed.routes[0].capacity
      : isIntl
      ? 86
      : 64;
  const occupied = Math.max(6, Math.min(busCapacity, Math.round((pct / 100) * busCapacity)));
  const seatsTotal = Math.round(busCapacity * 0.56);
  const freeSeats = Math.max(0, Math.min(seatsTotal, Math.round(((100 - Math.min(95, pct)) / 100) * seatsTotal)));
  const standing = Math.max(0, occupied - (seatsTotal - freeSeats));
  const networkCapacity = isIntl ? 4800 + (h % 5200) : 1600 + (h % 2600);
  const estPassengers = Math.min(networkCapacity, Math.round((pct / 100) * networkCapacity));
  return {
    pct,
    severity: sev,
    style: CROWD_STYLES[sev],
    freeSeats,
    standing,
    occupied,
    estPassengers,
    networkCapacity,
    totalCap: busCapacity,
    busCapacity,
    city: feed.city || 'India',
    state: feed.state || 'Multi-State',
    country: feed.country || 'India',
    scope: (feed.scope || 'india') as 'india' | 'international'
  };
}

const AIRPORT_CAP_BY_IATA = new Map<string, number>(ALL_AIRPORTS.map(a => [a.iata, a.capacity]));

export function computeMapEntityCrowd(
  entityId: string,
  kind: 'airport' | 'metro' | 'rail',
  crowdMultiplier: number,
  iata?: string,
  isHalt?: boolean
) {
  const h = netHash(kind === 'airport' && iata ? `AIRPORT_${iata}` : entityId);
  const base = 0.35 + ((h % 1000) / 1000) * 0.5;
  const d = new Date();
  const hr = d.getHours() + d.getMinutes() / 60;
  const peak = Math.max(Math.exp(-Math.pow((hr - 9) / 1.8, 2)), Math.exp(-Math.pow((hr - 18.5) / 2, 2)));
  const tf = hr < 5 ? 0.24 : 0.38 + 0.72 * peak;
  const wob = Math.sin(Date.now() / 600000 + (h % 628) / 100) * 0.06;
  const mult = Math.max(0.55, Math.min(1.5, (crowdMultiplier || 0.45) / 0.45));
  const pct = Math.max(8, Math.min(98, Math.round((base * tf + wob) * mult * 100)));
  const sev = crowdSeverity(pct);
  const cap =
    kind === 'airport'
      ? AIRPORT_CAP_BY_IATA.get((iata || '').toUpperCase()) ?? 2400
      : kind === 'metro'
      ? 1800
      : isHalt
      ? 400
      : 4000;
  const seats = kind === 'airport' ? 186 : kind === 'metro' ? 350 : 1100;
  const sp = Math.max(8, Math.min(100, Math.round(pct * 0.9 + (h % 13))));
  return {
    pct,
    level: CROWD_STYLES[sev].word,
    col: CROWD_STYLES[sev].hex,
    people: Math.round((pct / 100) * cap),
    cap,
    seatsOcc: Math.round((sp / 100) * seats),
    seats,
    sp
  };
}

export function getAirportCrowd(airport: IndiaAirport, crowdMultiplier: number) {
  const h = netHash(`AIRPORT_${airport.iata}`);
  const tierBase =
    airport.tier === 'intl-major' ? 54 : airport.tier === 'intl' ? 46 : airport.tier === 'domestic' ? 38 : 29;
  const baseDensity = Math.max(18, Math.min(82, tierBase + ((h % 29) - 12)));
  const pct = scaleDensity(baseDensity, crowdMultiplier);
  const sev = crowdSeverity(pct);
  const people = Math.min(airport.capacity, Math.round((pct / 100) * airport.capacity));
  const digiyatraWaitMin = Math.max(2, Math.min(14, Math.round(pct * 0.08)));
  const generalSecWaitMin = Math.max(5, Math.min(42, Math.round(pct * 0.32 + (h % 5))));

  const isIntlScope = airport.scope === 'international';
  const zones: ZoneMetric[] = [
    {
      name: 'Security 1',
      cabin: isIntlScope ? 'Biometric / e-Passport Lane' : 'DigiYatra e-Gate',
      density: Math.max(10, Math.round(baseDensity * 0.42)),
      zoneCapacity: Math.max(60, Math.round(airport.capacity * 0.06)),
      cabinCapacity: Math.max(60, Math.round(airport.capacity * 0.06)),
      wait: Math.max(2, Math.round(digiyatraWaitMin * (0.45 / Math.max(0.15, crowdMultiplier))))
    },
    {
      name: 'Security 2',
      cabin: 'General Lane A',
      density: Math.min(92, Math.round(baseDensity * 1.18)),
      zoneCapacity: Math.max(80, Math.round(airport.capacity * 0.08)),
      cabinCapacity: Math.max(80, Math.round(airport.capacity * 0.08)),
      wait: Math.max(4, Math.round(generalSecWaitMin * 0.9 * (0.45 / Math.max(0.15, crowdMultiplier))))
    },
    {
      name: 'Security 3',
      cabin: 'General Lane B',
      density: Math.min(94, Math.round(baseDensity * 1.24)),
      zoneCapacity: Math.max(80, Math.round(airport.capacity * 0.08)),
      cabinCapacity: Math.max(80, Math.round(airport.capacity * 0.08)),
      wait: Math.max(5, Math.round(generalSecWaitMin * 1.1 * (0.45 / Math.max(0.15, crowdMultiplier))))
    },
    {
      name: 'Check-in Hall',
      cabin: `T1–T${airport.terminals} Baggage & Kiosks`,
      density: Math.max(16, Math.round(baseDensity * 0.92)),
      zoneCapacity: Math.max(180, Math.round(airport.capacity * 0.3)),
      cabinCapacity: Math.max(180, Math.round(airport.capacity * 0.3)),
      seats: Math.max(4, Math.round((airport.capacity / 180) * 0.9))
    },
    {
      name: 'Pier A Gates',
      cabin: isIntlScope ? 'Domestic & Regional Gates' : airport.tier === 'regional' ? 'Regional Apron & Bus' : 'Domestic Boarding Gates',
      density: Math.min(95, Math.round(baseDensity * 1.15)),
      zoneCapacity: Math.max(140, Math.round(airport.capacity * 0.28)),
      cabinCapacity: Math.max(140, Math.round(airport.capacity * 0.28)),
      seats: Math.max(2, Math.round(airport.capacity / 280))
    },
    {
      name: 'Pier B / Arrivals',
      cabin: isIntlScope || airport.tier === 'intl-major' || airport.tier === 'intl' ? 'Intl. Immigration & Concourse' : 'Baggage Claim & Arrival',
      density: Math.max(14, Math.round(baseDensity * 0.72)),
      zoneCapacity: Math.max(100, Math.round(airport.capacity * 0.2)),
      cabinCapacity: Math.max(100, Math.round(airport.capacity * 0.2)),
      seats: Math.max(6, Math.round(airport.capacity / 160))
    }
  ];

  const checkinPeople = Math.round(people * 0.29);
  const securityPeople = Math.round(people * 0.23);
  const airsidePeople = Math.round(people * 0.34);
  const baggagePeople = Math.max(0, people - checkinPeople - securityPeople - airsidePeople);

  return {
    pct,
    severity: sev,
    style: CROWD_STYLES[sev],
    people,
    capacity: airport.capacity,
    baseDensity,
    digiyatraWaitMin,
    generalSecWaitMin,
    checkinPeople,
    securityPeople,
    airsidePeople,
    baggagePeople,
    zones
  };
}

export function generateAirportFlights(airport: IndiaAirport, crowdMultiplier: number, delayMinutes: number) {
  const h = netHash(`FLT_${airport.iata}`);
  const isIntlScope = airport.scope === 'international';
  const carriers = isIntlScope
    ? [
        { prefix: 'EK', airline: 'Emirates', cap: 360 },
        { prefix: 'SQ', airline: 'Singapore Airlines', cap: 320 },
        { prefix: 'BA', airline: 'British Airways', cap: 295 },
        { prefix: 'LH', airline: 'Lufthansa', cap: 280 },
        { prefix: 'UA', airline: 'United Airlines', cap: 270 },
        { prefix: 'NH', airline: 'ANA', cap: 285 },
        { prefix: 'QR', airline: 'Qatar Airways', cap: 310 }
      ]
    : [
        { prefix: '6E', airline: 'IndiGo', cap: 186 },
        { prefix: 'AI', airline: 'Air India', cap: airport.tier === 'intl-major' ? 256 : 180 },
        { prefix: 'QP', airline: 'Akasa Air', cap: 189 },
        { prefix: 'IX', airline: 'AI Express', cap: 186 },
        { prefix: 'SG', airline: 'SpiceJet', cap: 189 }
      ];
  const hubs = isIntlScope
    ? ['LHR · London Heathrow', 'DXB · Dubai', 'SIN · Singapore', 'JFK · New York', 'HND · Tokyo Haneda', 'CDG · Paris', 'FRA · Frankfurt', 'SYD · Sydney', 'DEL · New Delhi', 'BOM · Mumbai']
    : ['DEL · New Delhi', 'BOM · Mumbai', 'BLR · Bengaluru', 'HYD · Hyderabad', 'MAA · Chennai', 'CCU · Kolkata', 'AMD · Ahmedabad', 'GOX · Goa Mopa'];
  const destinations = hubs.filter(d => !d.startsWith(airport.iata));
  const count = airport.tier === 'intl-major' ? 6 : airport.tier === 'intl' ? 5 : 4;

  const list: LiveRailRow[] = [];
  for (let i = 0; i < count; i++) {
    const carrier = carriers[(h + i) % carriers.length];
    const num = 104 + ((h * (i + 3) + i * 73) % 880);
    const dest = destinations[(h + i * 3) % destinations.length];
    const gateNum = ((h + i * 5) % Math.max(2, Math.round(airport.capacity / 350))) + 1;
    const inMin = 12 + i * 16;
    const dly = (h + i) % 4 === 0 ? 5 : 0;
    const baseLoad = airport.tier === 'intl-major' ? 76 : airport.tier === 'intl' ? 68 : 58;
    const density = scaleDensity(Math.min(92, baseLoad + ((h + i * 11) % 21) - 8), crowdMultiplier);
    const pax = Math.min(carrier.cap, Math.round((density / 100) * carrier.cap));

    list.push({
      id: `${carrier.prefix}-${num}`,
      dest,
      line: `Gate A${gateNum} · ${carrier.airline}`,
      sched: clockIn(inMin),
      est: clockIn(inMin + dly + delayMinutes),
      delay: dly + delayMinutes,
      density,
      peopleCount: pax,
      capacity: carrier.cap
    });
  }
  return list;
}

export function estimateAircraftPassengers(icao24: string, callsign: string, crowdMultiplier: number): { estPax: number; paxCapacity: number } {
  const h = netHash(callsign || icao24);
  const isWide = /^(AI1|AI3|EK|QR|BA|LH|SQ|EY|TK)/.test(callsign.toUpperCase());
  const paxCapacity = isWide ? 310 : 186;
  const load = Math.min(98, Math.max(42, Math.round((58 + (h % 32)) * (0.85 + crowdMultiplier * 0.3))));
  return {
    estPax: Math.round((load / 100) * paxCapacity),
    paxCapacity
  };
}

export function getCrossModalHeadcountSummary(
  hubs: Record<HubKey, HubConfig>,
  crowdMultiplier: number,
  aircraft: LiveAircraft[] | null
) {
  const metro = computeHubHeadcount(hubs.metro, crowdMultiplier);
  const train = computeHubHeadcount(hubs.train, crowdMultiplier);
  const airport = computeHubHeadcount(hubs.airport, crowdMultiplier);
  const airbornePax = aircraft ? aircraft.reduce((acc, a) => acc + a.estPax, 0) : 0;
  return {
    metro,
    train,
    airport: {
      ...airport,
      airbornePax,
      totalWithAirborne: airport.people + airbornePax
    }
  };
}

export interface LineUnitBreakdown {
  label: string;
  people: number;
  capacity: number;
  pct: number;
}

export function getTransitLineCrowd(line: IndiaTransitLine, crowdMultiplier: number, tickPhase = 0) {
  const h = netHash(`LINE_${line.id}`);
  const wave = Math.sin(tickPhase * 0.45 + (h % 628) / 100) * 3.2;
  const pct = Math.max(12, Math.min(98, Math.round(scaleDensity(line.baseDensity, crowdMultiplier) + wave)));
  const severity = crowdSeverity(pct);
  const style = CROWD_STYLES[severity];
  const people = Math.min(line.capacity, Math.round((pct / 100) * line.capacity));
  const avgPerTrain = Math.round(people / Math.max(1, line.activeTrains));
  const trainCapacity = Math.round(line.capacity / Math.max(1, line.activeTrains));

  const isIntlLine = line.scope === 'international';
  let units: LineUnitBreakdown[];
  if (line.mode === 'metro') {
    const coachCap = Math.max(220, Math.round(trainCapacity / 6));
    const weights = [0.68, 0.96, 1.15, 1.18, 1.04, 0.99];
    units = weights.map((w, idx) => {
      const cPct = Math.max(14, Math.min(98, Math.round(pct * w)));
      const cPeople = Math.min(coachCap, Math.round((cPct / 100) * coachCap));
      const label = isIntlLine
        ? idx === 0
          ? 'Car 1 (Front)'
          : idx === 5
          ? 'Car 6 (Rear)'
          : `Car ${idx + 1}`
        : idx === 0
        ? 'Coach 1 (Women)'
        : `Coach ${idx + 1}`;
      return {
        label,
        people: cPeople,
        capacity: coachCap,
        pct: cPct
      };
    });
  } else if (isIntlLine) {
    const specs = [
      { label: 'Standard / Open', share: 0.44, w: 1.15 },
      { label: 'Reserved Economy', share: 0.32, w: 0.98 },
      { label: 'Business / Quiet Car', share: 0.16, w: 0.78 },
      { label: 'First Class Lounge', share: 0.08, w: 0.58 }
    ];
    units = specs.map(sp => {
      const uCap = Math.max(100, Math.round(line.capacity * sp.share));
      const uPct = Math.max(16, Math.min(99, Math.round(pct * sp.w)));
      return {
        label: sp.label,
        people: Math.min(uCap, Math.round((uPct / 100) * uCap)),
        capacity: uCap,
        pct: uPct
      };
    });
  } else {
    const isSuburban = line.id.includes('suburban');
    if (isSuburban) {
      const secCap = Math.max(240, Math.round(trainCapacity / 4));
      const specs = [
        { label: 'Ladies Coach', w: 0.72 },
        { label: 'First Class (FC)', w: 0.64 },
        { label: 'General Mid', w: 1.18 },
        { label: 'General End', w: 1.24 }
      ];
      units = specs.map(sp => {
        const sPct = Math.max(18, Math.min(99, Math.round(pct * sp.w)));
        return {
          label: sp.label,
          people: Math.min(secCap, Math.round((sPct / 100) * secCap)),
          capacity: secCap,
          pct: sPct
        };
      });
    } else {
      const specs = [
        { label: 'General (GEN)', share: 0.34, w: 1.24 },
        { label: 'Sleeper (SL)', share: 0.36, w: 1.08 },
        { label: 'AC 3-Tier (3A/3E)', share: 0.22, w: 0.86 },
        { label: 'AC 2A / 1A', share: 0.08, w: 0.68 }
      ];
      units = specs.map(sp => {
        const uCap = Math.max(100, Math.round(line.capacity * sp.share));
        const uPct = Math.max(16, Math.min(99, Math.round(pct * sp.w)));
        return {
          label: sp.label,
          people: Math.min(uCap, Math.round((uPct / 100) * uCap)),
          capacity: uCap,
          pct: uPct
        };
      });
    }
  }

  return {
    pct,
    severity,
    style,
    people,
    capacity: line.capacity,
    avgPerTrain,
    trainCapacity,
    units
  };
}

export function getInternationalModalSummary(crowdMultiplier: number, tickPhase = 0) {
  const metroPeople = INTERNATIONAL_METRO_LINES.reduce(
    (sum, line) => sum + getTransitLineCrowd(line, crowdMultiplier, tickPhase).people,
    0
  );
  const metroCap = INTERNATIONAL_METRO_LINES.reduce((sum, line) => sum + line.capacity, 0);
  const metroTrains = INTERNATIONAL_METRO_LINES.reduce((sum, line) => sum + line.activeTrains, 0);

  const railPeople = INTERNATIONAL_RAILWAY_LINES.reduce(
    (sum, line) => sum + getTransitLineCrowd(line, crowdMultiplier, tickPhase).people,
    0
  );
  const railCap = INTERNATIONAL_RAILWAY_LINES.reduce((sum, line) => sum + line.capacity, 0);
  const railTrains = INTERNATIONAL_RAILWAY_LINES.reduce((sum, line) => sum + line.activeTrains, 0);

  const airportPeople = INTERNATIONAL_AIRPORTS.reduce(
    (sum, ap) => sum + getAirportCrowd(ap, crowdMultiplier).people,
    0
  );
  const airportCap = INTERNATIONAL_AIRPORTS.reduce((sum, ap) => sum + ap.capacity, 0);

  const busPeople = INTERNATIONAL_BUS_NETWORKS.reduce(
    (sum, feed) => sum + getGtfsFeedCrowd(feed, crowdMultiplier, tickPhase).estPassengers,
    0
  );
  const busCap = INTERNATIONAL_BUS_NETWORKS.reduce(
    (sum, feed) => sum + getGtfsFeedCrowd(feed, crowdMultiplier, tickPhase).networkCapacity,
    0
  );

  const totalPeople = metroPeople + railPeople + airportPeople + busPeople;
  const totalCapacity = metroCap + railCap + airportCap + busCap;

  return {
    metro: {
      lines: INTERNATIONAL_METRO_LINES.length,
      trains: metroTrains,
      people: metroPeople,
      capacity: metroCap,
      pct: Math.round((metroPeople / Math.max(1, metroCap)) * 100)
    },
    rail: {
      lines: INTERNATIONAL_RAILWAY_LINES.length,
      trains: railTrains,
      people: railPeople,
      capacity: railCap,
      pct: Math.round((railPeople / Math.max(1, railCap)) * 100)
    },
    airport: {
      airports: INTERNATIONAL_AIRPORTS.length,
      people: airportPeople,
      capacity: airportCap,
      pct: Math.round((airportPeople / Math.max(1, airportCap)) * 100)
    },
    bus: {
      networks: INTERNATIONAL_BUS_NETWORKS.length,
      people: busPeople,
      capacity: busCap,
      pct: Math.round((busPeople / Math.max(1, busCap)) * 100)
    },
    total: {
      people: totalPeople,
      capacity: totalCapacity,
      pct: Math.round((totalPeople / Math.max(1, totalCapacity)) * 100)
    }
  };
}
