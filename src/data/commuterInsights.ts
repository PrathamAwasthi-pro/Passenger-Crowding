import { ALL_AIRPORTS, CITIES, type HubConfig, type HubKey } from './transitData';
import { getAirportCrowd, scaleDensity } from '../utils/crowdMath';
import type { CommuterProfile } from '../utils/profileStorage';

// ---------------------------------------------------------------------------
// 1. Multi-City & Side-by-Side Hub Comparison
// ---------------------------------------------------------------------------
export interface ComparisonHubOption {
  id: string;
  label: string;
  cityId: string;
  cityName: string;
  mode: HubKey;
  iata?: string;
}

export interface ComparisonMetrics {
  option: ComparisonHubOption;
  crowdPct: number;
  waitMin: number;
  bestZone: string;
  peakWindow: string;
  fareFromInr: number;
  accessibility: string;
}

export function buildComparisonOptions(): ComparisonHubOption[] {
  const options: ComparisonHubOption[] = [];
  CITIES.forEach(c => {
    if (c.metro) {
      options.push({
        id: `${c.id}:metro`,
        label: `${c.name} Metro (${c.metro.short})`,
        cityId: c.id,
        cityName: c.name,
        mode: 'metro'
      });
    }
    if (c.rail) {
      options.push({
        id: `${c.id}:train`,
        label: `${c.name} Rail (${c.rail.code})`,
        cityId: c.id,
        cityName: c.name,
        mode: 'train'
      });
    }
    if (c.air) {
      const ap = ALL_AIRPORTS.find(a => a.iata === c.air?.iata);
      if (ap) {
        options.push({
          id: `${c.id}:airport:${ap.iata}`,
          label: `${c.name} Airport (${ap.iata})`,
          cityId: c.id,
          cityName: c.name,
          mode: 'airport',
          iata: ap.iata
        });
      }
    }
  });
  return options;
}

export function getComparisonMetrics(
  option: ComparisonHubOption,
  crowdMultiplier: number,
  delayMinutes: number
): ComparisonMetrics {
  const city = CITIES.find(c => c.id === option.cityId);

  if (option.mode === 'airport' && option.iata) {
    const ap = ALL_AIRPORTS.find(a => a.iata === option.iata) || ALL_AIRPORTS[0];
    const cr = getAirportCrowd(ap, crowdMultiplier);
    return {
      option,
      crowdPct: cr.pct,
      waitMin: Math.round(cr.digiyatraWaitMin + delayMinutes * 0.4),
      bestZone: 'DigiYatra Lane 1',
      peakWindow: '06:30–09:30, 18:00–21:00',
      fareFromInr: 120,
      accessibility: 'PRM lane & buggy'
    };
  }

  if (option.mode === 'train' && city?.rail) {
    const avg = Math.round(
      city.rail.vehicles.reduce((sum, v) => sum + scaleDensity(v[5], crowdMultiplier), 0) /
        Math.max(1, city.rail.vehicles.length)
    );
    return {
      option,
      crowdPct: avg,
      waitMin: Math.max(4, Math.round(7 + (avg / 100) * 8 + delayMinutes * 0.6)),
      bestZone: 'AC Coach A1 / B2',
      peakWindow: '08:00–10:30, 17:30–20:30',
      fareFromInr: 15,
      accessibility: 'Ramps & lifts on main PF'
    };
  }

  const avg = city?.metro
    ? Math.round(
        city.metro.vehicles.reduce((sum, v) => sum + scaleDensity(v[5], crowdMultiplier), 0) /
          Math.max(1, city.metro.vehicles.length)
      )
    : Math.round(45 + crowdMultiplier * 40);

  return {
    option,
    crowdPct: avg,
    waitMin: Math.max(2, Math.round(3 + (avg / 100) * 5 + delayMinutes * 0.35)),
    bestZone: 'Coach C7 / C8 (Rear)',
    peakWindow: '08:30–10:30, 17:45–20:15',
    fareFromInr: 20,
    accessibility: 'Step-free lifts & tactile'
  };
}

// ---------------------------------------------------------------------------
// 2. Fare & Pass Break-Even Calculator
// ---------------------------------------------------------------------------
export interface FareCalculationResult {
  mode: 'metro' | 'rail' | 'bus';
  singleFareInr: number;
  dailyCostInr: number;
  monthlySingleCostInr: number;
  dailyPassInr: number;
  weeklyPassInr: number;
  monthlyPassInr: number;
  recommended: 'Single / Smart Card' | 'Daily Pass' | 'Monthly Pass';
  monthlySavingsInr: number;
  breakEvenTripsPerMonth: number;
}

export function calculateFareAndPassOptions(
  mode: 'metro' | 'rail' | 'bus',
  distanceKm: number,
  tripsPerWeek: number,
  hasSmartCard: boolean
): FareCalculationResult {
  const safeDist = Math.max(1, Math.min(80, distanceKm));
  const safeTrips = Math.max(1, Math.min(30, tripsPerWeek));

  let baseSingle = 20;
  let dailyPassInr = 150;
  let weeklyPassInr = 650;
  let monthlyPassInr = 1950;

  if (mode === 'metro') {
    baseSingle =
      safeDist <= 2 ? 10 : safeDist <= 5 ? 20 : safeDist <= 12 ? 30 : safeDist <= 21 ? 40 : safeDist <= 32 ? 50 : 60;
    dailyPassInr = 150;
    weeklyPassInr = 680;
    monthlyPassInr = 1900;
  } else if (mode === 'rail') {
    baseSingle = safeDist <= 10 ? 10 : safeDist <= 25 ? 15 : safeDist <= 45 ? 20 : 30;
    dailyPassInr = 90;
    weeklyPassInr = 380;
    monthlyPassInr = Math.round(safeDist <= 15 ? 420 : safeDist <= 30 ? 640 : 920);
  } else {
    baseSingle = safeDist <= 4 ? 10 : safeDist <= 10 ? 15 : safeDist <= 18 ? 25 : 35;
    dailyPassInr = 65;
    weeklyPassInr = 320;
    monthlyPassInr = 1000;
  }

  const singleFareInr = hasSmartCard && mode === 'metro' ? Math.max(10, Math.round(baseSingle * 0.9)) : baseSingle;
  const tripsPerMonth = Math.round(safeTrips * 4.33);
  const monthlySingleCostInr = tripsPerMonth * singleFareInr;
  const dailyCostInr = Math.round(singleFareInr * Math.max(1, safeTrips / 5));

  const recommended: FareCalculationResult['recommended'] =
    monthlyPassInr < monthlySingleCostInr
      ? 'Monthly Pass'
      : dailyPassInr < singleFareInr * 4 && safeTrips >= 18
      ? 'Daily Pass'
      : 'Single / Smart Card';

  const monthlySavingsInr = Math.max(0, monthlySingleCostInr - monthlyPassInr);
  const breakEvenTripsPerMonth = Math.ceil(monthlyPassInr / Math.max(1, singleFareInr));

  return {
    mode,
    singleFareInr,
    dailyCostInr,
    monthlySingleCostInr,
    dailyPassInr,
    weeklyPassInr,
    monthlyPassInr,
    recommended,
    monthlySavingsInr,
    breakEvenTripsPerMonth
  };
}

// ---------------------------------------------------------------------------
// 3. Parking, Feeder & Last-Mile Availability
// ---------------------------------------------------------------------------
export interface LastMileOption {
  id: string;
  label: string;
  kind: 'Parking' | 'Auto / E-Rickshaw' | 'Cab Pickup' | 'Bike Dock' | 'Feeder Bus';
  status: string;
  waitOrFill: string;
  pct: number;
  note: string;
}

export function getLastMileSnapshot(hubKey: HubKey, hub: HubConfig, crowdMultiplier: number): LastMileOption[] {
  const seed = hub.short.split('').reduce((a, ch) => a + ch.charCodeAt(0), 0);
  const load = Math.max(0.15, Math.min(1, crowdMultiplier));
  const jitter = (offset: number) => (((seed + offset * 7) % 9) - 4) * 2;
  const clamp = (v: number) => Math.max(12, Math.min(97, Math.round(v)));

  const carFill = clamp(42 + load * 48 + jitter(1));
  const twoWheelerFill = clamp(48 + load * 46 + jitter(2));
  const autoWait = Math.max(2, Math.round(2 + load * 8));
  const cabWait = Math.max(3, Math.round(4 + load * 12));
  const bikeFree = Math.max(2, Math.round(18 - load * 11));
  const feederFill = clamp(32 + load * 52 + jitter(3));

  return [
    {
      id: 'lm-parking-car',
      label: hubKey === 'airport' ? 'Multi-Level Car Park (MLCP)' : 'Metro Park & Ride (4-Wheeler)',
      kind: 'Parking',
      status: carFill >= 85 ? 'Nearly Full' : carFill >= 60 ? 'Filling Fast' : 'Available',
      waitOrFill: `${carFill}% full`,
      pct: carFill,
      note: hubKey === 'airport' ? 'Level 2 & 3 usually clear fastest.' : 'Fastest entry via north service lane.'
    },
    {
      id: 'lm-parking-2w',
      label: 'Two-Wheeler & EV Charging Bays',
      kind: 'Parking',
      status: twoWheelerFill >= 88 ? 'Limited' : 'Available',
      waitOrFill: `${twoWheelerFill}% full`,
      pct: twoWheelerFill,
      note: 'Dedicated EV charging slots near Gate B.'
    },
    {
      id: 'lm-auto',
      label: 'Prepaid Auto / E-Rickshaw Stand',
      kind: 'Auto / E-Rickshaw',
      status: autoWait >= 7 ? 'Queueing' : 'Moving Fast',
      waitOrFill: `~${autoWait} min wait`,
      pct: clamp(autoWait * 9),
      note: 'Use prepaid kiosk during evening peak to skip surge pricing.'
    },
    {
      id: 'lm-cab',
      label: 'App Cab & Taxi Pickup Zone',
      kind: 'Cab Pickup',
      status: cabWait >= 11 ? 'High Surge' : 'Moderate',
      waitOrFill: `~${cabWait} min pickup`,
      pct: clamp(cabWait * 6),
      note: 'Walk 80 m past main exit to beat lane congestion.'
    },
    {
      id: 'lm-bike',
      label: 'Shared Cycle & E-Bike Dock',
      kind: 'Bike Dock',
      status: bikeFree <= 4 ? 'Low Bikes' : 'Ready',
      waitOrFill: `${bikeFree} bikes free`,
      pct: clamp(100 - bikeFree * 5),
      note: 'Best option for 1–3 km last-mile hops.'
    },
    {
      id: 'lm-feeder',
      label: 'Electric Feeder Bus Loop',
      kind: 'Feeder Bus',
      status: feederFill >= 78 ? 'Standing Only' : 'Seats Open',
      waitOrFill: `${feederFill}% load`,
      pct: feederFill,
      note: 'Low-floor step-free buses every 6–10 minutes.'
    }
  ];
}

// ---------------------------------------------------------------------------
// 4. Expanded Multi-City Station & Terminal Floorplans
// ---------------------------------------------------------------------------
export interface FloorplanAmenity {
  id: string;
  label: string;
  kind: 'lift' | 'washroom' | 'help' | 'exit' | 'quiet';
  level: string;
  x: number;
  y: number;
  status: string;
  detail: string;
}

export interface CityFloorplan {
  cityId: string;
  cityName: string;
  stationName: string;
  linesLabel: string;
  levels: { id: string; label: string; summary: string; y: number; h: number }[];
  amenities: FloorplanAmenity[];
}

export const CITY_FLOORPLANS: CityFloorplan[] = [
  {
    cityId: 'delhi',
    cityName: 'Delhi',
    stationName: 'Rajiv Chowk Interchange',
    linesLabel: 'Blue Line (UG-2) · Yellow Line (UG-3)',
    levels: [
      { id: 'street', label: 'Street · Gates 1–8', summary: 'Connaught Place Inner Circle & Central Park', y: 24, h: 64 },
      { id: 'concourse', label: 'UG-1 · Concourse', summary: 'AFC gates, ticket counters, customer care & galleries', y: 108, h: 86 },
      { id: 'blue', label: 'UG-2 · Blue Line', summary: 'Side platforms · Dwarka ↔ Noida/Vaishali', y: 214, h: 82 },
      { id: 'yellow', label: 'UG-3 · Yellow Line', summary: 'Island platform · Samaypur Badli ↔ Gurugram', y: 316, h: 82 }
    ],
    amenities: [
      { id: 'del-exit1', label: 'Gate 2 / 3 Exit', kind: 'exit', level: 'Street', x: 118, y: 56, status: 'Open', detail: 'Fastest access to PVR Plaza & D Block.' },
      { id: 'del-lift1', label: 'Main Lift A', kind: 'lift', level: 'Concourse', x: 220, y: 150, status: 'Operational', detail: 'Step-free lift linking Street → Concourse → Yellow Line.' },
      { id: 'del-help', label: 'Help Desk', kind: 'help', level: 'Concourse', x: 370, y: 150, status: 'Staffed', detail: 'Lost & found, wheelchair loan & smart-card top-up.' },
      { id: 'del-wc', label: 'Washrooms', kind: 'washroom', level: 'Concourse', x: 520, y: 150, status: 'Open', detail: 'Accessible restroom & drinking water station.' },
      { id: 'del-quiet', label: 'Quiet Bay C7–C8', kind: 'quiet', level: 'Blue Line', x: 560, y: 256, status: 'Low crowd', detail: 'Rear coach boarding zone away from main escalator.' },
      { id: 'del-lift2', label: 'Interchange Lift B', kind: 'lift', level: 'Yellow Line', x: 180, y: 356, status: 'Operational', detail: 'Direct transfer to Yellow Line island platform.' }
    ]
  },
  {
    cityId: 'mumbai',
    cityName: 'Mumbai',
    stationName: 'Dadar / Ghatkopar Interchange',
    linesLabel: 'Central / Western Suburban · Metro Line 1',
    levels: [
      { id: 'fob', label: 'Skywalk & FOB', summary: 'Elevated footbridges connecting East–West concourses', y: 24, h: 64 },
      { id: 'concourse', label: 'Metro Concourse', summary: 'AFC smart gates, luggage scan & feeder bus bridge', y: 108, h: 86 },
      { id: 'suburban', label: 'Platform Level', summary: 'Fast & Slow suburban bays · Ladies coach markers', y: 214, h: 82 },
      { id: 'street', label: 'Street Exit', summary: 'Prepaid taxi stand, BEST bus bays & auto queue', y: 316, h: 82 }
    ],
    amenities: [
      { id: 'bom-exit', label: 'West Exit FOB', kind: 'exit', level: 'Skywalk', x: 130, y: 56, status: 'Open', detail: 'Direct skywalk to BEST bus depot & cabs.' },
      { id: 'bom-lift', label: 'Metro Lift 1', kind: 'lift', level: 'Concourse', x: 250, y: 150, status: 'Operational', detail: 'Step-free bridge elevator to elevated Metro Line 1.' },
      { id: 'bom-help', label: 'RPF / Help Booth', kind: 'help', level: 'Concourse', x: 400, y: 150, status: 'Staffed', detail: '24/7 commuter assistance & medical desk.' },
      { id: 'bom-wc', label: 'Restroom', kind: 'washroom', level: 'Platform', x: 540, y: 256, status: 'Open', detail: 'Paid & accessible washroom near PF 3 north.' },
      { id: 'bom-quiet', label: 'First Class / Quiet', kind: 'quiet', level: 'Platform', x: 210, y: 256, status: 'Moderate', detail: 'Marked boarding zone away from central stair rush.' },
      { id: 'bom-feeder', label: 'BEST Bus Bay', kind: 'exit', level: 'Street', x: 440, y: 356, status: 'Active', detail: 'AC Chalo feeder buses departing every 8 min.' }
    ]
  },
  {
    cityId: 'bengaluru',
    cityName: 'Bengaluru',
    stationName: 'Majestic (Nadaprabhu Kempegowda)',
    linesLabel: 'Purple Line (Level -1) · Green Line (Level -2)',
    levels: [
      { id: 'street', label: 'Street & Bus Stand', summary: 'Direct subway to KSR Railway & BMTC Terminal', y: 24, h: 64 },
      { id: 'concourse', label: 'Concourse', summary: 'UPI/QR kiosks, baggage check & wide exits', y: 108, h: 86 },
      { id: 'purple', label: 'UG-1 · Purple Line', summary: 'Whitefield ↔ Challaghatta platforms', y: 214, h: 82 },
      { id: 'green', label: 'UG-2 · Green Line', summary: 'Madavara ↔ Silk Institute platforms', y: 316, h: 82 }
    ],
    amenities: [
      { id: 'blr-exit', label: 'BMTC Tunnel Exit', kind: 'exit', level: 'Street', x: 145, y: 56, status: 'Open', detail: 'Covered walkway to Kempegowda Bus Station.' },
      { id: 'blr-lift', label: 'Glass Elevator', kind: 'lift', level: 'Concourse', x: 280, y: 150, status: 'Operational', detail: 'Full wheelchair access across both metro lines.' },
      { id: 'blr-help', label: 'Customer Care', kind: 'help', level: 'Concourse', x: 430, y: 150, status: 'Staffed', detail: 'NCMC smart card desk & tourist directions.' },
      { id: 'blr-wc', label: 'Washrooms', kind: 'washroom', level: 'Concourse', x: 560, y: 150, status: 'Open', detail: 'Clean restrooms near Exit B.' },
      { id: 'blr-quiet', label: 'Rear Bay C5–C6', kind: 'quiet', level: 'Purple Line', x: 490, y: 256, status: 'Low crowd', detail: 'Lower rush past central interchange stairs.' },
      { id: 'blr-lift2', label: 'Green Line Lift', kind: 'lift', level: 'Green Line', x: 210, y: 356, status: 'Operational', detail: 'Step-free link to south-bound trains.' }
    ]
  },
  {
    cityId: 'chennai',
    cityName: 'Chennai',
    stationName: 'Chennai Central Metro & Rail',
    linesLabel: 'Blue & Green Lines · Suburban Terminal',
    levels: [
      { id: 'street', label: 'Street Plaza', summary: 'Subway links to MGR Central Rail & MTC buses', y: 24, h: 64 },
      { id: 'concourse', label: 'Concourse', summary: 'Ticketing, retail corridor & security hall', y: 108, h: 86 },
      { id: 'blue', label: 'UG-1 · Blue Line', summary: 'Wimco Nagar ↔ Airport direct line', y: 214, h: 82 },
      { id: 'green', label: 'UG-2 · Green Line', summary: 'Central ↔ St. Thomas Mount', y: 316, h: 82 }
    ],
    amenities: [
      { id: 'maa-exit', label: 'Rail Subway Link', kind: 'exit', level: 'Street', x: 160, y: 56, status: 'Open', detail: 'Air-conditioned pedestrian tunnel to rail concourse.' },
      { id: 'maa-lift', label: 'PRM Lift A', kind: 'lift', level: 'Concourse', x: 300, y: 150, status: 'Operational', detail: 'Wide luggage-friendly elevator for airport flyers.' },
      { id: 'maa-help', label: 'Airport Info Desk', kind: 'help', level: 'Concourse', x: 440, y: 150, status: 'Staffed', detail: 'Check-in guidance for Blue Line Airport Express.' },
      { id: 'maa-wc', label: 'Restrooms', kind: 'washroom', level: 'Concourse', x: 560, y: 150, status: 'Open', detail: 'Accessible restroom & baby-care room.' },
      { id: 'maa-quiet', label: 'Quiet Seating Zone', kind: 'quiet', level: 'Blue Line', x: 470, y: 256, status: 'Low crowd', detail: 'Wait benches near Coach 4 for airport trains.' }
    ]
  },
  {
    cityId: 'kolkata',
    cityName: 'Kolkata',
    stationName: 'Esplanade / Howrah Metro Hub',
    linesLabel: 'Blue Line (N–S) · Green Line (E–W)',
    levels: [
      { id: 'street', label: 'Street Plaza', summary: 'Direct exits to Dharmatala / bus & tram stops', y: 24, h: 64 },
      { id: 'concourse', label: 'Concourse', summary: 'UPI QR gates, interchange ramp & help desk', y: 108, h: 86 },
      { id: 'blue', label: 'UG-1 · Blue Line', summary: 'Dakshineswar ↔ Kavi Subhash', y: 214, h: 82 },
      { id: 'green', label: 'UG-2 · Green Line', summary: 'Howrah Maidan ↔ Salt Lake Sector V', y: 316, h: 82 }
    ],
    amenities: [
      { id: 'ccu-exit', label: 'Gate 4 Bus Plaza', kind: 'exit', level: 'Street', x: 150, y: 56, status: 'Open', detail: 'Closest exit for state buses & taxis.' },
      { id: 'ccu-lift', label: 'Interchange Lift', kind: 'lift', level: 'Concourse', x: 270, y: 150, status: 'Operational', detail: 'Connects Green Line deep level to concourse.' },
      { id: 'ccu-help', label: 'Commuter Help', kind: 'help', level: 'Concourse', x: 420, y: 150, status: 'Staffed', detail: 'Smart card assistance & medical first-aid.' },
      { id: 'ccu-wc', label: 'Washrooms', kind: 'washroom', level: 'Concourse', x: 555, y: 150, status: 'Open', detail: 'Accessible restroom on unpaid side.' },
      { id: 'ccu-quiet', label: 'End Coach Zone', kind: 'quiet', level: 'Green Line', x: 350, y: 356, status: 'Low crowd', detail: 'Evenly spaced waiting zone near north shaft.' }
    ]
  },
  {
    cityId: 'hyderabad',
    cityName: 'Hyderabad',
    stationName: 'Ameerpet Interchange Hub',
    linesLabel: 'Red Line (Level 2) · Blue Line (Level 3)',
    levels: [
      { id: 'street', label: 'Street & Feeder', summary: 'TSRTC bus bays, auto stand & bike rental dock', y: 24, h: 64 },
      { id: 'concourse', label: 'L1 · Concourse', summary: 'Retail concourse, smart-card gates & lifts', y: 108, h: 86 },
      { id: 'red', label: 'L2 · Red Line', summary: 'Miyapur ↔ LB Nagar elevated platform', y: 214, h: 82 },
      { id: 'blue', label: 'L3 · Blue Line', summary: 'Nagole ↔ Raidurg elevated platform', y: 316, h: 82 }
    ],
    amenities: [
      { id: 'hyd-exit', label: 'Arm B Street Exit', kind: 'exit', level: 'Street', x: 165, y: 56, status: 'Open', detail: 'Shaded pickup area for cabs & autos.' },
      { id: 'hyd-lift', label: 'Elevator Bank', kind: 'lift', level: 'Concourse', x: 295, y: 150, status: 'Operational', detail: 'Dedicated lifts serving both elevated decks.' },
      { id: 'hyd-help', label: 'Control Desk', kind: 'help', level: 'Concourse', x: 435, y: 150, status: 'Staffed', detail: 'Assistance for transfers & wheelchair escort.' },
      { id: 'hyd-wc', label: 'Washrooms', kind: 'washroom', level: 'Concourse', x: 560, y: 150, status: 'Open', detail: 'Restrooms near L1 south wing.' },
      { id: 'hyd-quiet', label: 'Raidurg Quiet Zone', kind: 'quiet', level: 'Blue Line', x: 510, y: 356, status: 'Low crowd', detail: 'Lighter boarding past center footbridge.' }
    ]
  }
];

export function getCityFloorplan(cityId: string): CityFloorplan {
  return CITY_FLOORPLANS.find(fp => fp.cityId === cityId) || CITY_FLOORPLANS[0];
}

// ---------------------------------------------------------------------------
// 5. Carbon, Money & Time Saved Tracker
// ---------------------------------------------------------------------------
export interface ImpactSummary {
  totalTrips: number;
  estimatedKm: number;
  co2SavedKg: number;
  moneySavedInr: number;
  peakMinutesAvoided: number;
  treesEquivalent: number;
}

export function computeImpactSummary(profile: CommuterProfile): ImpactSummary {
  // Combine explicitly logged commutes, saved route usage baseline, and check-ins
  const quietCheckIns = profile.checkInHistory.filter(c => c.level === 'quiet').length;
  const totalTrips = Math.max(
    0,
    profile.commuteTripsLogged + profile.checkInHistory.length + profile.savedRoutes.length * 2
  );
  const avgTripKm = 9.5;
  const estimatedKm = Math.round(totalTrips * avgTripKm);
  // Private car ~0.19 kg CO2/km vs metro/rail ~0.04 kg CO2/km -> ~0.15 kg saved per km
  const co2SavedKg = Number((estimatedKm * 0.15).toFixed(1));
  // Driving/cab vs public transit avg saving ~INR 8.5 per km
  const moneySavedInr = Math.round(estimatedKm * 8.5);
  // Avoiding peak congestion saves ~6 min per quiet check-in & ~4 min per planned trip
  const peakMinutesAvoided = Math.round(quietCheckIns * 6 + profile.commuteTripsLogged * 4 + profile.savedRoutes.length * 5);
  const treesEquivalent = Number((co2SavedKg / 21).toFixed(2));

  return {
    totalTrips,
    estimatedKm,
    co2SavedKg,
    moneySavedInr,
    peakMinutesAvoided,
    treesEquivalent
  };
}
