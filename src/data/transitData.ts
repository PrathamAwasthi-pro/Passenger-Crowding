import { INTERNATIONAL_AIRPORTS, INTERNATIONAL_BUS_NETWORKS } from './internationalTransit';

export type HubKey = 'metro' | 'train' | 'airport' | 'gtfs';
export type AirportTier = 'intl-major' | 'intl' | 'domestic' | 'regional';

export interface IndiaAirport {
  iata: string;
  name: string;
  city: string;
  state: string;
  country?: string;
  region?: string;
  scope?: 'india' | 'international';
  lat: number;
  lon: number;
  tier: AirportTier;
  capacity: number;
  terminals: number;
}

export interface ZoneMetric {
  name: string;
  cabin: string;
  density: number; // base %
  zoneCapacity: number; // max people in station/terminal zone
  cabinCapacity: number; // max people in coach/lane/pier
  seats?: number;
  wait?: number;
}

export interface VehicleService {
  id: string;
  dest: string;
  line: string;
  inMin: number;
  delay: number;
  density: number;
  capacity: number;
  fare?: string;
  coords?: [number, number][];
}

export interface HubConfig {
  name: string;
  short: string;
  system?: string;
  stationCode?: string;
  iata?: string;
  city?: string;
  area: string;
  coords: [number, number];
  zoom: number;
  bbox?: { lamin: number; lamax: number; lomin: number; lomax: number };
  title: string;
  passengerCount: number;
  capacity: number;
  sensorsOnline: string;
  unitWord: string;
  zonesLabel: string;
  cabinsLabel: string;
  womenCoach?: boolean;
  vehicles: VehicleService[];
  zones: ZoneMetric[];
}

export interface CityPreset {
  id: string;
  name: string;
  ll: [number, number];
  size: number;
  metro?: {
    name: string;
    short: string;
    system: string;
    area: string;
    coords: [number, number];
    capacity: number;
    vehicles: [string, string, string, number, number, number, number][];
  };
  rail?: {
    name: string;
    code: string;
    area: string;
    coords: [number, number];
    capacity: number;
    vehicles: [string, string, string, number, number, number, number][];
  };
  air?: {
    name: string;
    iata: string;
    city: string;
    area: string;
    coords: [number, number];
    capacity: number;
    bbox: [number, number, number, number];
  };
}

export interface GtfsEntry {
  file: string;
  bytes: number;
}

export interface GtfsFeed {
  id: string;
  name: string;
  group: string;
  agency: string;
  city: string;
  state: string;
  country?: string;
  region: string;
  scope?: 'india' | 'international';
  center: [number, number];
  compressedBytes: number;
  totalBytes: number;
  entryCount: number;
  hasFares: boolean;
  hasFrequencies: boolean;
  fareRange: string;
  entries: GtfsEntry[];
  routes: VehicleService[];
}

export interface LiveAircraft {
  icao24: string;
  callsign: string;
  country: string;
  lon: number;
  lat: number;
  alt: number | null;
  onGround: boolean;
  vel: number | null;
  track: number;
  vRate: number;
  estPax: number;
  paxCapacity: number;
}

export interface LiveRailRow {
  id: string;
  dest: string;
  line: string;
  sched: string;
  est: string;
  delay: number | null;
  density: number | null;
  peopleCount: number | null;
  capacity: number | null;
}

export const BASE_HUBS: Record<HubKey, HubConfig> = {
  metro: {
    name: 'Rajiv Chowk Metro',
    short: 'Rajiv Chowk',
    system: 'Delhi Metro',
    area: 'Connaught Place, New Delhi',
    coords: [28.6328, 77.2197],
    zoom: 17,
    title: 'Platform zones & coach headcount',
    passengerCount: 1840,
    capacity: 4380,
    sensorsOnline: '48/48',
    unitWord: 'platform',
    zonesLabel: 'Platform boarding zones (live headcount)',
    cabinsLabel: 'Approaching train coaches (people onboard)',
    womenCoach: true,
    vehicles: [
      { id: 'DMRC-Y14', dest: 'Samaypur Badli', line: 'Yellow Line', inMin: 2, delay: 0, density: 78, capacity: 1800 },
      { id: 'DMRC-B22', dest: 'Noida Electronic City', line: 'Blue Line', inMin: 4, delay: 1, density: 84, capacity: 1800 },
      { id: 'DMRC-Y19', dest: 'Millennium City Centre', line: 'Yellow Line', inMin: 6, delay: 0, density: 52, capacity: 1800 },
      { id: 'DMRC-B09', dest: 'Dwarka Sector 21', line: 'Blue Line', inMin: 8, delay: 2, density: 68, capacity: 1800 }
    ],
    zones: [
      { name: 'Platform 1', cabin: 'Coach 1 (Women)', density: 32, zoneCapacity: 650, cabinCapacity: 300, seats: 24 },
      { name: 'Platform 2', cabin: 'Coach 2', density: 48, zoneCapacity: 650, cabinCapacity: 300, seats: 18 },
      { name: 'Platform 3', cabin: 'Coach 3', density: 76, zoneCapacity: 700, cabinCapacity: 300, seats: 6 },
      { name: 'Platform 4', cabin: 'Coach 4', density: 85, zoneCapacity: 700, cabinCapacity: 300, seats: 2 },
      { name: 'Concourse W', cabin: 'Coach 5', density: 41, zoneCapacity: 840, cabinCapacity: 300, seats: 20 },
      { name: 'Concourse E', cabin: 'Coach 6', density: 58, zoneCapacity: 840, cabinCapacity: 300, seats: 12 }
    ]
  },
  train: {
    name: 'New Delhi Railway Station (NDLS)',
    short: 'NDLS',
    stationCode: 'NDLS',
    area: 'Ajmeri Gate / Paharganj, New Delhi',
    coords: [28.6429, 77.2195],
    zoom: 15,
    title: 'Platform zones & train coach headcount',
    passengerCount: 3420,
    capacity: 6000,
    sensorsOnline: '72/72',
    unitWord: 'platform',
    zonesLabel: 'Concourse & platform zones (live headcount)',
    cabinsLabel: 'Coach occupancy breakdown (passengers onboard)',
    vehicles: [
      { id: '12951', dest: 'Mumbai Central (Rajdhani)', line: 'PF 16', inMin: 14, delay: 0, density: 74, capacity: 1440 },
      { id: '12002', dest: 'Bhopal (Shatabdi)', line: 'PF 1', inMin: 28, delay: 3, density: 62, capacity: 1280 },
      { id: '12302', dest: 'Howrah (Rajdhani)', line: 'PF 12', inMin: 45, delay: 5, density: 86, capacity: 1520 }
    ],
    zones: [
      { name: 'PF 1–3', cabin: 'General & Engine End', density: 92, zoneCapacity: 1100, cabinCapacity: 340, seats: 0 },
      { name: 'PF 4–6', cabin: 'Sleeper S1–S4', density: 85, zoneCapacity: 1050, cabinCapacity: 320, seats: 2 },
      { name: 'PF 7–9', cabin: 'AC 3-tier B1–B4', density: 60, zoneCapacity: 1000, cabinCapacity: 288, seats: 7 },
      { name: 'PF 10–12', cabin: 'Pantry & Guard', density: 40, zoneCapacity: 900, cabinCapacity: 120, seats: 0 },
      { name: 'PF 13–15', cabin: 'AC 2-tier A1–A3', density: 30, zoneCapacity: 950, cabinCapacity: 162, seats: 12 },
      { name: 'PF 16', cabin: 'Rear Coach Cluster', density: 88, zoneCapacity: 1000, cabinCapacity: 300, seats: 1 }
    ]
  },
  airport: {
    name: 'IGI Airport Terminal 3',
    short: 'DEL T3',
    area: 'Indira Gandhi International, New Delhi',
    coords: [28.5562, 77.0999],
    zoom: 11,
    iata: 'DEL',
    city: 'Delhi',
    bbox: { lamin: 28.30, lamax: 28.85, lomin: 76.80, lomax: 77.40 },
    title: 'Terminal headcount, security lanes & gate piers',
    passengerCount: 7020,
    capacity: 10000,
    sensorsOnline: '120/120',
    unitWord: 'area',
    zonesLabel: 'Check-in, security & concourse (live headcount)',
    cabinsLabel: 'Security lanes & gate piers (people waiting)',
    vehicles: [],
    zones: [
      { name: 'Security 1', cabin: 'DigiYatra Lane', density: 15, zoneCapacity: 400, cabinCapacity: 400, wait: 3 },
      { name: 'Security 2', cabin: 'General Lane A', density: 80, zoneCapacity: 450, cabinCapacity: 450, wait: 18 },
      { name: 'Security 3', cabin: 'General Lane B', density: 85, zoneCapacity: 450, cabinCapacity: 450, wait: 22 },
      { name: 'Concourse', cabin: 'Central Check-in & Hall', density: 50, zoneCapacity: 3100, cabinCapacity: 3100, seats: 40 },
      { name: 'Pier A Gates', cabin: 'Domestic Gates A1–A24', density: 90, zoneCapacity: 2800, cabinCapacity: 2800, seats: 4 },
      { name: 'Pier B Gates', cabin: 'Intl. Gates B1–B18', density: 25, zoneCapacity: 2800, cabinCapacity: 2800, seats: 60 }
    ]
  },
  gtfs: {
    name: 'metro (5).zip — Kochi, Kerala',
    short: 'GTFS Feed',
    area: 'Kochi / South Metro Corridor',
    coords: [9.9692, 76.2893],
    zoom: 12,
    title: 'Bus bay & feeder gate headcount',
    passengerCount: 3120,
    capacity: 5500,
    sensorsOnline: '64/64',
    unitWord: 'bay',
    zonesLabel: 'Terminal bus bays & feeder gates',
    cabinsLabel: 'Bus seating & standing headcount',
    vehicles: [],
    zones: [
      { name: 'Bay 1 (Express)', cabin: 'Front Door / Priority', density: 38, zoneCapacity: 850, cabinCapacity: 72, seats: 14 },
      { name: 'Bay 2 (Trunk)', cabin: 'Low-Floor Mid Section', density: 62, zoneCapacity: 950, cabinCapacity: 80, seats: 8 },
      { name: 'Bay 3 (AC Volvo)', cabin: 'Rear Coach Cabin', density: 24, zoneCapacity: 800, cabinCapacity: 56, seats: 22 },
      { name: 'Bay 4 (Feeder)', cabin: 'Metro Interchange Gate', density: 79, zoneCapacity: 1100, cabinCapacity: 75, seats: 4 },
      { name: 'Bay 5 (E-Bus)', cabin: 'Electric Fleet Stand', density: 31, zoneCapacity: 900, cabinCapacity: 64, seats: 18 },
      { name: 'Bay 6 (Night)', cabin: 'Interstate / Airport Link', density: 44, zoneCapacity: 900, cabinCapacity: 60, seats: 12 }
    ]
  }
};

export const CITIES: CityPreset[] = [
  { id: 'delhi', name: 'Delhi NCR', ll: [28.6328, 77.2197], size: 1 },
  {
    id: 'mumbai', name: 'Mumbai', ll: [19.0860, 72.9081], size: 1.5,
    metro: {
      name: 'Ghatkopar Metro (Line 1)', short: 'Ghatkopar', system: 'Mumbai Metro', area: 'Ghatkopar, Mumbai', coords: [19.0860, 72.9081], capacity: 5200,
      vehicles: [['MM1-101', 'Versova', 'Line 1', 2, 0, 60, 1450], ['MM1-118', 'Ghatkopar', 'Line 1', 5, 0, 74, 1450], ['MM1-124', 'Versova', 'Line 1', 8, 2, 48, 1450]]
    },
    rail: {
      name: 'Chhatrapati Shivaji Maharaj Terminus (CSMT)', code: 'CSMT', area: 'Fort, Mumbai', coords: [18.9398, 72.8355], capacity: 7800,
      vehicles: [['12137', 'Firozpur (Punjab Mail)', 'PF 14', 20, 0, 78, 1720], ['22221', 'Hazrat Nizamuddin (Rajdhani)', 'PF 18', 45, 0, 72, 1440], ['12261', 'Howrah (Duronto)', 'PF 12', 70, 6, 80, 1600]]
    },
    air: {
      name: 'Chhatrapati Shivaji Maharaj International Airport', iata: 'BOM', city: 'Mumbai', area: 'Andheri East, Mumbai', coords: [19.0896, 72.8656], capacity: 9200, bbox: [18.85, 19.35, 72.65, 73.10]
    }
  },
  {
    id: 'bengaluru', name: 'Bengaluru', ll: [12.9757, 77.5728], size: 1.1,
    metro: {
      name: 'Majestic (Kempegowda) Metro', short: 'Majestic', system: 'Namma Metro', area: 'Majestic, Bengaluru', coords: [12.9757, 77.5728], capacity: 4600,
      vehicles: [['PL-201', 'Whitefield (Kadugodi)', 'Purple Line', 2, 0, 70, 1800], ['GL-114', 'Nagasandra', 'Green Line', 4, 0, 58, 1800], ['PL-208', 'Challaghatta', 'Purple Line', 6, 1, 66, 1800], ['GL-122', 'Silk Institute', 'Green Line', 9, 0, 44, 1800]]
    },
    rail: {
      name: 'KSR Bengaluru City Junction (SBC)', code: 'SBC', area: 'Majestic, Bengaluru', coords: [12.9783, 77.5694], capacity: 5600,
      vehicles: [['12608', 'Chennai (Lalbagh Express)', 'PF 7', 18, 0, 66, 1500], ['12028', 'Chennai (Shatabdi)', 'PF 1', 40, 0, 58, 1280], ['12627', 'New Delhi (Karnataka Express)', 'PF 8', 65, 4, 82, 1680]]
    },
    air: {
      name: 'Kempegowda International Airport', iata: 'BLR', city: 'Bengaluru', area: 'Devanahalli, Bengaluru', coords: [13.1986, 77.7066], capacity: 8400, bbox: [12.95, 13.45, 77.45, 77.95]
    }
  },
  {
    id: 'chennai', name: 'Chennai', ll: [13.0813, 80.2745], size: 1.0,
    metro: {
      name: 'Chennai Central Metro', short: 'Central', system: 'Chennai Metro', area: 'Park Town, Chennai', coords: [13.0813, 80.2745], capacity: 3600,
      vehicles: [['CM-B01', 'Airport', 'Blue Line', 3, 0, 62, 1200], ['CM-B14', 'Wimco Nagar', 'Blue Line', 5, 0, 55, 1200], ['CM-G07', 'St. Thomas Mount', 'Green Line', 4, 2, 68, 1200]]
    },
    rail: {
      name: 'Chennai Central (MAS)', code: 'MAS', area: 'Park Town, Chennai', coords: [13.0827, 80.2707], capacity: 6200,
      vehicles: [['12007', 'Mysuru (Shatabdi)', 'PF 5', 15, 0, 60, 1280], ['12621', 'New Delhi (Tamil Nadu Express)', 'PF 9', 50, 0, 84, 1740], ['12842', 'Shalimar (Coromandel Express)', 'PF 4', 75, 3, 76, 1680]]
    },
    air: {
      name: 'Chennai International Airport', iata: 'MAA', city: 'Chennai', area: 'Meenambakkam, Chennai', coords: [12.9941, 80.1709], capacity: 6400, bbox: [12.75, 13.25, 79.95, 80.45]
    }
  },
  {
    id: 'kolkata', name: 'Kolkata', ll: [22.5645, 88.3511], size: 1.2,
    metro: {
      name: 'Esplanade Metro', short: 'Esplanade', system: 'Kolkata Metro', area: 'Esplanade, Kolkata', coords: [22.5645, 88.3511], capacity: 4200,
      vehicles: [['KM-B21', 'Kavi Subhash', 'Blue Line', 3, 0, 72, 1600], ['KM-B34', 'Dakshineswar', 'Blue Line', 6, 0, 64, 1600]]
    },
    rail: {
      name: 'Howrah Junction (HWH)', code: 'HWH', area: 'Howrah, Kolkata', coords: [22.5839, 88.3425], capacity: 8200,
      vehicles: [['12301', 'New Delhi (Howrah Rajdhani)', 'PF 9', 25, 0, 80, 1480], ['12345', 'Guwahati (Saraighat Express)', 'PF 22', 50, 0, 86, 1720], ['12839', 'Chennai (Howrah Mail)', 'PF 23', 80, 5, 78, 1680]]
    },
    air: {
      name: 'Netaji Subhas Chandra Bose International Airport', iata: 'CCU', city: 'Kolkata', area: 'Dum Dum, Kolkata', coords: [22.6547, 88.4467], capacity: 6200, bbox: [22.40, 22.90, 88.20, 88.70]
    }
  },
  {
    id: 'hyderabad', name: 'Hyderabad', ll: [17.4375, 78.4482], size: 0.9,
    metro: {
      name: 'Ameerpet Metro', short: 'Ameerpet', system: 'Hyderabad Metro', area: 'Ameerpet, Hyderabad', coords: [17.4375, 78.4482], capacity: 3800,
      vehicles: [['HM-R12', 'Miyapur', 'Red Line', 2, 0, 76, 1050], ['HM-R19', 'LB Nagar', 'Red Line', 5, 0, 69, 1050], ['HM-B08', 'Raidurg', 'Blue Line', 4, 0, 58, 1050], ['HM-B15', 'Nagole', 'Blue Line', 7, 1, 63, 1050]]
    },
    rail: {
      name: 'Secunderabad Junction (SC)', code: 'SC', area: 'Secunderabad, Hyderabad', coords: [17.4337, 78.5013], capacity: 5800,
      vehicles: [['12723', 'New Delhi (Telangana Express)', 'PF 6', 22, 0, 74, 1680], ['12026', 'Pune (Shatabdi)', 'PF 10', 48, 0, 62, 1240], ['12760', 'Chennai (Charminar Express)', 'PF 3', 72, 4, 70, 1620]]
    },
    air: {
      name: 'Rajiv Gandhi International Airport', iata: 'HYD', city: 'Hyderabad', area: 'Shamshabad, Hyderabad', coords: [17.2403, 78.4294], capacity: 6800, bbox: [17.00, 17.50, 78.20, 78.70]
    }
  },
  {
    id: 'ahmedabad', name: 'Ahmedabad', ll: [23.0270, 72.6030], size: 0.6,
    metro: {
      name: 'Kalupur Metro', short: 'Kalupur', system: 'Ahmedabad Metro', area: 'Kalupur, Ahmedabad', coords: [23.0270, 72.6030], capacity: 2400,
      vehicles: [['AM-E01', 'Thaltej Gam', 'East–West Line', 4, 0, 52, 950], ['AM-E09', 'Vastral Gam', 'East–West Line', 7, 0, 47, 950], ['AM-N03', 'Motera Stadium', 'North–South Line', 5, 0, 50, 950], ['AM-N11', 'APMC', 'North–South Line', 9, 1, 44, 950]]
    },
    rail: {
      name: 'Ahmedabad Junction (ADI)', code: 'ADI', area: 'Kalupur, Ahmedabad', coords: [23.0258, 72.6014], capacity: 4600,
      vehicles: [['12010', 'Mumbai Central (Shatabdi)', 'PF 3', 30, 0, 58, 1280], ['12957', 'New Delhi (Swarna Jayanti Rajdhani)', 'PF 5', 65, 0, 70, 1440]]
    },
    air: {
      name: 'Sardar Vallabhbhai Patel International Airport', iata: 'AMD', city: 'Ahmedabad', area: 'Hansol, Ahmedabad', coords: [23.0772, 72.6347], capacity: 4800, bbox: [22.85, 23.30, 72.40, 72.85]
    }
  },
  {
    id: 'pune', name: 'Pune', ll: [18.5286, 73.8553], size: 0.6,
    metro: {
      name: 'Civil Court Metro', short: 'Civil Court', system: 'Pune Metro', area: 'Shivajinagar, Pune', coords: [18.5286, 73.8553], capacity: 2600,
      vehicles: [['PM-P06', 'PCMC Bhavan', 'Purple Line', 3, 0, 55, 950], ['PM-P11', 'Swargate', 'Purple Line', 6, 0, 60, 950], ['PM-A04', 'Ramwadi', 'Aqua Line', 4, 0, 48, 950], ['PM-A09', 'Vanaz', 'Aqua Line', 8, 0, 41, 950]]
    },
    rail: {
      name: 'Pune Junction (PUNE)', code: 'PUNE', area: 'Pune Station Road', coords: [18.5289, 73.8744], capacity: 4400,
      vehicles: [['12126', 'CSMT Mumbai (Pragati Express)', 'PF 2', 20, 0, 64, 1520], ['12026', 'Secunderabad (Shatabdi)', 'PF 1', 55, 0, 52, 1240]]
    },
    air: {
      name: 'Pune Airport', iata: 'PNQ', city: 'Pune', area: 'Lohegaon, Pune', coords: [18.5821, 73.9197], capacity: 3800, bbox: [18.35, 18.85, 73.70, 74.15]
    }
  },
  {
    id: 'jaipur', name: 'Jaipur', ll: [26.9232, 75.8075], size: 0.5,
    metro: {
      name: 'Chandpole Metro', short: 'Chandpole', system: 'Jaipur Metro', area: 'Chandpole, Jaipur', coords: [26.9232, 75.8075], capacity: 2000,
      vehicles: [['JM-01', 'Badi Chaupar', 'Pink Line', 5, 0, 38, 920], ['JM-02', 'Mansarovar', 'Pink Line', 9, 0, 45, 920]]
    },
    rail: {
      name: 'Jaipur Junction (JP)', code: 'JP', area: 'Station Road, Jaipur', coords: [26.9196, 75.7878], capacity: 4000,
      vehicles: [['12016', 'New Delhi (Ajmer Shatabdi)', 'PF 2', 25, 0, 56, 1280], ['12015', 'Ajmer (Shatabdi)', 'PF 1', 60, 0, 50, 1280]]
    },
    air: {
      name: 'Jaipur International Airport', iata: 'JAI', city: 'Jaipur', area: 'Sanganer, Jaipur', coords: [26.8242, 75.8122], capacity: 3200, bbox: [26.60, 27.10, 75.60, 76.10]
    }
  },
  {
    id: 'lucknow', name: 'Lucknow', ll: [26.8326, 80.9210], size: 0.5,
    metro: {
      name: 'Charbagh Metro', short: 'Charbagh', system: 'Lucknow Metro', area: 'Charbagh, Lucknow', coords: [26.8326, 80.9210], capacity: 2200,
      vehicles: [['LM-N03', 'CCS Airport', 'North–South Corridor', 4, 0, 48, 1080], ['LM-N08', 'Munshi Pulia', 'North–South Corridor', 7, 0, 42, 1080]]
    },
    rail: {
      name: 'Lucknow Charbagh (LKO)', code: 'LKO', area: 'Charbagh, Lucknow', coords: [26.8312, 80.9227], capacity: 4500,
      vehicles: [['12004', 'New Delhi (Shatabdi)', 'PF 1', 28, 0, 60, 1280], ['12229', 'New Delhi (Lucknow Mail)', 'PF 6', 70, 3, 72, 1640]]
    },
    air: {
      name: 'Chaudhary Charan Singh International Airport', iata: 'LKO', city: 'Lucknow', area: 'Amausi, Lucknow', coords: [26.7606, 80.8893], capacity: 3400, bbox: [26.55, 27.05, 80.65, 81.15]
    }
  },
  {
    id: 'kochi', name: 'Kochi', ll: [9.9692, 76.2893], size: 0.4,
    metro: {
      name: 'MG Road Metro', short: 'MG Road', system: 'Kochi Metro', area: 'MG Road, Ernakulam', coords: [9.9692, 76.2893], capacity: 1800,
      vehicles: [['KM-01', 'Aluva', 'Line 1', 3, 0, 40, 880], ['KM-02', 'Tripunithura', 'Line 1', 6, 0, 46, 880]]
    },
    rail: {
      name: 'Ernakulam Junction (ERS)', code: 'ERS', area: 'Ernakulam South', coords: [9.9697, 76.2896], capacity: 3600,
      vehicles: [['12625', 'New Delhi (Kerala Express)', 'PF 3', 35, 0, 66, 1680], ['12617', 'Hazrat Nizamuddin (Mangala Lakshadweep)', 'PF 1', 80, 2, 62, 1620]]
    },
    air: {
      name: 'Cochin International Airport', iata: 'COK', city: 'Kochi', area: 'Nedumbassery, Kochi', coords: [10.1520, 76.4019], capacity: 4200, bbox: [9.90, 10.40, 76.15, 76.65]
    }
  }
];

export const INDIA_AIRPORTS: IndiaAirport[] = [
  // Major International Hubs
  { iata: 'DEL', name: 'Indira Gandhi International Airport', city: 'New Delhi', state: 'Delhi NCR', lat: 28.5562, lon: 77.1000, tier: 'intl-major', capacity: 10000, terminals: 3 },
  { iata: 'BOM', name: 'Chhatrapati Shivaji Maharaj International Airport', city: 'Mumbai', state: 'Maharashtra', lat: 19.0896, lon: 72.8656, tier: 'intl-major', capacity: 9200, terminals: 2 },
  { iata: 'BLR', name: 'Kempegowda International Airport', city: 'Bengaluru', state: 'Karnataka', lat: 13.1986, lon: 77.7066, tier: 'intl-major', capacity: 8400, terminals: 2 },
  { iata: 'HYD', name: 'Rajiv Gandhi International Airport', city: 'Hyderabad', state: 'Telangana', lat: 17.2403, lon: 78.4294, tier: 'intl-major', capacity: 6800, terminals: 1 },
  { iata: 'MAA', name: 'Chennai International Airport', city: 'Chennai', state: 'Tamil Nadu', lat: 12.9941, lon: 80.1709, tier: 'intl-major', capacity: 6400, terminals: 4 },
  { iata: 'CCU', name: 'Netaji Subhas Chandra Bose International Airport', city: 'Kolkata', state: 'West Bengal', lat: 22.6547, lon: 88.4467, tier: 'intl-major', capacity: 6200, terminals: 2 },
  { iata: 'AMD', name: 'Sardar Vallabhbhai Patel International Airport', city: 'Ahmedabad', state: 'Gujarat', lat: 23.0772, lon: 72.6347, tier: 'intl-major', capacity: 4800, terminals: 2 },
  { iata: 'COK', name: 'Cochin International Airport', city: 'Kochi', state: 'Kerala', lat: 10.1520, lon: 76.4019, tier: 'intl-major', capacity: 4200, terminals: 3 },

  // International & Customs Airports
  { iata: 'PNQ', name: 'Pune Airport', city: 'Pune', state: 'Maharashtra', lat: 18.5821, lon: 73.9197, tier: 'intl', capacity: 3800, terminals: 2 },
  { iata: 'GOI', name: 'Goa International Airport (Dabolim)', city: 'Vasco da Gama', state: 'Goa', lat: 15.3808, lon: 73.8314, tier: 'intl', capacity: 3500, terminals: 1 },
  { iata: 'GOX', name: 'Manohar International Airport (Mopa)', city: 'Mopa', state: 'Goa', lat: 15.7408, lon: 73.8664, tier: 'intl', capacity: 3600, terminals: 1 },
  { iata: 'TRV', name: 'Thiruvananthapuram International Airport', city: 'Thiruvananthapuram', state: 'Kerala', lat: 8.4821, lon: 76.9201, tier: 'intl', capacity: 3200, terminals: 2 },
  { iata: 'CCJ', name: 'Calicut International Airport', city: 'Kozhikode', state: 'Kerala', lat: 11.1368, lon: 75.9553, tier: 'intl', capacity: 2800, terminals: 2 },
  { iata: 'CNN', name: 'Kannur International Airport', city: 'Kannur', state: 'Kerala', lat: 11.9186, lon: 75.5472, tier: 'intl', capacity: 2400, terminals: 1 },
  { iata: 'JAI', name: 'Jaipur International Airport', city: 'Jaipur', state: 'Rajasthan', lat: 26.8242, lon: 75.8122, tier: 'intl', capacity: 3200, terminals: 2 },
  { iata: 'LKO', name: 'Chaudhary Charan Singh International Airport', city: 'Lucknow', state: 'Uttar Pradesh', lat: 26.7606, lon: 80.8893, tier: 'intl', capacity: 3400, terminals: 3 },
  { iata: 'VNS', name: 'Lal Bahadur Shastri International Airport', city: 'Varanasi', state: 'Uttar Pradesh', lat: 25.4524, lon: 82.8593, tier: 'intl', capacity: 2800, terminals: 1 },
  { iata: 'GAU', name: 'Lokpriya Gopinath Bordoloi International Airport', city: 'Guwahati', state: 'Assam', lat: 26.1061, lon: 91.5859, tier: 'intl', capacity: 3400, terminals: 2 },
  { iata: 'BBI', name: 'Biju Patnaik International Airport', city: 'Bhubaneswar', state: 'Odisha', lat: 20.2444, lon: 85.8178, tier: 'intl', capacity: 2900, terminals: 2 },
  { iata: 'IXC', name: 'Shaheed Bhagat Singh International Airport', city: 'Chandigarh', state: 'Chandigarh', lat: 30.6735, lon: 76.7885, tier: 'intl', capacity: 2800, terminals: 1 },
  { iata: 'ATQ', name: 'Sri Guru Ram Dass Jee International Airport', city: 'Amritsar', state: 'Punjab', lat: 31.7096, lon: 74.7973, tier: 'intl', capacity: 2600, terminals: 1 },
  { iata: 'SXR', name: 'Sheikh ul-Alam International Airport', city: 'Srinagar', state: 'Jammu & Kashmir', lat: 33.9871, lon: 74.7742, tier: 'intl', capacity: 3000, terminals: 1 },
  { iata: 'NAG', name: 'Dr. Babasaheb Ambedkar International Airport', city: 'Nagpur', state: 'Maharashtra', lat: 21.0922, lon: 79.0472, tier: 'intl', capacity: 2500, terminals: 1 },
  { iata: 'IDR', name: 'Devi Ahilya Bai Holkar Airport', city: 'Indore', state: 'Madhya Pradesh', lat: 22.7218, lon: 75.8011, tier: 'intl', capacity: 2600, terminals: 1 },
  { iata: 'VTZ', name: 'Visakhapatnam International Airport', city: 'Visakhapatnam', state: 'Andhra Pradesh', lat: 17.7212, lon: 83.2245, tier: 'intl', capacity: 2600, terminals: 1 },
  { iata: 'CJB', name: 'Coimbatore International Airport', city: 'Coimbatore', state: 'Tamil Nadu', lat: 11.0300, lon: 76.9558, tier: 'intl', capacity: 2500, terminals: 1 },
  { iata: 'TRZ', name: 'Tiruchirappalli International Airport', city: 'Tiruchirappalli', state: 'Tamil Nadu', lat: 10.7654, lon: 78.7097, tier: 'intl', capacity: 2200, terminals: 2 },
  { iata: 'IXM', name: 'Madurai Airport', city: 'Madurai', state: 'Tamil Nadu', lat: 9.8345, lon: 78.0934, tier: 'intl', capacity: 1900, terminals: 1 },
  { iata: 'IXE', name: 'Mangaluru International Airport', city: 'Mangaluru', state: 'Karnataka', lat: 12.9613, lon: 74.8901, tier: 'intl', capacity: 2200, terminals: 1 },
  { iata: 'IXB', name: 'Bagdogra International Airport', city: 'Siliguri', state: 'West Bengal', lat: 26.6812, lon: 88.3286, tier: 'intl', capacity: 2400, terminals: 1 },
  { iata: 'IMF', name: 'Bir Tikendrajit International Airport', city: 'Imphal', state: 'Manipur', lat: 24.7600, lon: 93.8967, tier: 'intl', capacity: 1800, terminals: 1 },
  { iata: 'IXZ', name: 'Veer Savarkar International Airport', city: 'Port Blair', state: 'Andaman & Nicobar', lat: 11.6410, lon: 92.7297, tier: 'intl', capacity: 2100, terminals: 2 },
  { iata: 'STV', name: 'Surat International Airport', city: 'Surat', state: 'Gujarat', lat: 21.1141, lon: 72.7418, tier: 'intl', capacity: 2100, terminals: 1 },
  { iata: 'RAJ', name: 'Rajkot International Airport (Hirasar)', city: 'Rajkot', state: 'Gujarat', lat: 22.3792, lon: 70.7795, tier: 'intl', capacity: 2000, terminals: 1 },
  { iata: 'TIR', name: 'Tirupati International Airport', city: 'Tirupati', state: 'Andhra Pradesh', lat: 13.6325, lon: 79.5433, tier: 'intl', capacity: 1800, terminals: 1 },
  { iata: 'VGA', name: 'Vijayawada International Airport', city: 'Vijayawada', state: 'Andhra Pradesh', lat: 16.5304, lon: 80.7968, tier: 'intl', capacity: 1900, terminals: 1 },
  { iata: 'AYJ', name: 'Maharishi Valmiki International Airport', city: 'Ayodhya', state: 'Uttar Pradesh', lat: 26.7478, lon: 82.1506, tier: 'intl', capacity: 2100, terminals: 1 },
  { iata: 'IXA', name: 'Maharaja Bir Bikram Airport', city: 'Agartala', state: 'Tripura', lat: 23.8870, lon: 91.2404, tier: 'intl', capacity: 1900, terminals: 1 },
  { iata: 'GAY', name: 'Gaya Airport', city: 'Gaya', state: 'Bihar', lat: 24.7443, lon: 84.9512, tier: 'intl', capacity: 1400, terminals: 1 },

  // Major Domestic Airports
  { iata: 'PAT', name: 'Jay Prakash Narayan Airport', city: 'Patna', state: 'Bihar', lat: 25.5913, lon: 85.0880, tier: 'domestic', capacity: 2900, terminals: 1 },
  { iata: 'IXR', name: 'Birsa Munda Airport', city: 'Ranchi', state: 'Jharkhand', lat: 23.3143, lon: 85.3217, tier: 'domestic', capacity: 2400, terminals: 1 },
  { iata: 'RPR', name: 'Swami Vivekananda Airport', city: 'Raipur', state: 'Chhattisgarh', lat: 21.1804, lon: 81.7388, tier: 'domestic', capacity: 2300, terminals: 1 },
  { iata: 'BHO', name: 'Raja Bhoj Airport', city: 'Bhopal', state: 'Madhya Pradesh', lat: 23.2875, lon: 77.3374, tier: 'domestic', capacity: 2100, terminals: 1 },
  { iata: 'IXL', name: 'Kushok Bakula Rimpochee Airport', city: 'Leh', state: 'Ladakh', lat: 34.1359, lon: 77.5465, tier: 'domestic', capacity: 1900, terminals: 1 },
  { iata: 'DED', name: 'Jolly Grant Airport', city: 'Dehradun', state: 'Uttarakhand', lat: 30.1897, lon: 78.1803, tier: 'domestic', capacity: 2200, terminals: 1 },
  { iata: 'UDR', name: 'Maharana Pratap Airport', city: 'Udaipur', state: 'Rajasthan', lat: 24.6177, lon: 73.8961, tier: 'domestic', capacity: 2100, terminals: 1 },
  { iata: 'JDH', name: 'Jodhpur Airport', city: 'Jodhpur', state: 'Rajasthan', lat: 26.2511, lon: 73.0489, tier: 'domestic', capacity: 1900, terminals: 1 },
  { iata: 'IXJ', name: 'Jammu Airport', city: 'Jammu', state: 'Jammu & Kashmir', lat: 32.6891, lon: 74.8374, tier: 'domestic', capacity: 2000, terminals: 1 },
  { iata: 'BDQ', name: 'Vadodara Airport', city: 'Vadodara', state: 'Gujarat', lat: 22.3362, lon: 73.2263, tier: 'domestic', capacity: 2000, terminals: 1 },
  { iata: 'DIB', name: 'Dibrugarh Airport', city: 'Dibrugarh', state: 'Assam', lat: 27.4839, lon: 95.0169, tier: 'domestic', capacity: 1600, terminals: 1 },
  { iata: 'AJL', name: 'Lengpui Airport', city: 'Aizawl', state: 'Mizoram', lat: 23.8406, lon: 92.6197, tier: 'domestic', capacity: 1300, terminals: 1 },
  { iata: 'GWL', name: 'Rajmata Vijaya Raje Scindia Airport', city: 'Gwalior', state: 'Madhya Pradesh', lat: 26.2933, lon: 78.2278, tier: 'domestic', capacity: 1500, terminals: 1 },
  { iata: 'JLR', name: 'Jabalpur Airport (Dumna)', city: 'Jabalpur', state: 'Madhya Pradesh', lat: 23.1778, lon: 80.0520, tier: 'domestic', capacity: 1400, terminals: 1 },
  { iata: 'AGR', name: 'Agra Airport (Kheria)', city: 'Agra', state: 'Uttar Pradesh', lat: 27.1558, lon: 77.9609, tier: 'domestic', capacity: 1300, terminals: 1 },
  { iata: 'KNU', name: 'Kanpur Airport (Chakeri)', city: 'Kanpur', state: 'Uttar Pradesh', lat: 26.4041, lon: 80.4101, tier: 'domestic', capacity: 1400, terminals: 1 },
  { iata: 'GOP', name: 'Mahayogi Gorakhnath Airport', city: 'Gorakhpur', state: 'Uttar Pradesh', lat: 26.7397, lon: 83.4497, tier: 'domestic', capacity: 1500, terminals: 1 },
  { iata: 'IXD', name: 'Prayagraj Airport (Bamrauli)', city: 'Prayagraj', state: 'Uttar Pradesh', lat: 25.4401, lon: 81.7339, tier: 'domestic', capacity: 1500, terminals: 1 },
  { iata: 'IXU', name: 'Chhatrapati Sambhajinagar Airport', city: 'Chhatrapati Sambhajinagar', state: 'Maharashtra', lat: 19.8627, lon: 75.3981, tier: 'domestic', capacity: 1400, terminals: 1 },
  { iata: 'SAG', name: 'Shirdi Airport', city: 'Shirdi', state: 'Maharashtra', lat: 19.6886, lon: 74.3789, tier: 'domestic', capacity: 1300, terminals: 1 },
  { iata: 'DBR', name: 'Darbhanga Airport', city: 'Darbhanga', state: 'Bihar', lat: 26.1942, lon: 85.9183, tier: 'domestic', capacity: 1400, terminals: 1 },
  { iata: 'RJA', name: 'Rajahmundry Airport', city: 'Rajahmundry', state: 'Andhra Pradesh', lat: 17.1104, lon: 81.8182, tier: 'domestic', capacity: 1300, terminals: 1 },
  { iata: 'HBX', name: 'Hubballi Airport', city: 'Hubballi', state: 'Karnataka', lat: 15.3617, lon: 75.0849, tier: 'domestic', capacity: 1300, terminals: 1 },
  { iata: 'IXG', name: 'Belagavi Airport', city: 'Belagavi', state: 'Karnataka', lat: 15.8593, lon: 74.6183, tier: 'domestic', capacity: 1200, terminals: 1 },
  { iata: 'IXS', name: 'Silchar Airport (Kumbhirgram)', city: 'Silchar', state: 'Assam', lat: 24.9129, lon: 92.9787, tier: 'domestic', capacity: 1200, terminals: 1 },
  { iata: 'DMU', name: 'Dimapur Airport', city: 'Dimapur', state: 'Nagaland', lat: 25.8839, lon: 93.7711, tier: 'domestic', capacity: 1100, terminals: 1 },
  { iata: 'HGI', name: 'Donyi Polo Airport', city: 'Itanagar', state: 'Arunachal Pradesh', lat: 26.9742, lon: 93.6625, tier: 'domestic', capacity: 1100, terminals: 1 },
  { iata: 'JRG', name: 'Veer Surendra Sai Airport', city: 'Jharsuguda', state: 'Odisha', lat: 21.9135, lon: 84.0504, tier: 'domestic', capacity: 1100, terminals: 1 },

  // Regional, Coastal, Himalayan & UDAN Airports
  { iata: 'NMI', name: 'Navi Mumbai International Airport', city: 'Navi Mumbai', state: 'Maharashtra', lat: 18.9936, lon: 73.0694, tier: 'regional', capacity: 4500, terminals: 1 },
  { iata: 'KLH', name: 'Kolhapur Airport', city: 'Kolhapur', state: 'Maharashtra', lat: 16.6647, lon: 74.2894, tier: 'regional', capacity: 900, terminals: 1 },
  { iata: 'JLG', name: 'Jalgaon Airport', city: 'Jalgaon', state: 'Maharashtra', lat: 20.9628, lon: 75.6272, tier: 'regional', capacity: 750, terminals: 1 },
  { iata: 'NDC', name: 'Shri Guru Gobind Singh Ji Airport', city: 'Nanded', state: 'Maharashtra', lat: 19.1833, lon: 77.3186, tier: 'regional', capacity: 800, terminals: 1 },
  { iata: 'ISK', name: 'Nashik Airport (Ozar)', city: 'Nashik', state: 'Maharashtra', lat: 20.1194, lon: 73.9136, tier: 'regional', capacity: 1100, terminals: 1 },
  { iata: 'GDB', name: 'Gondia Airport (Birsi)', city: 'Gondia', state: 'Maharashtra', lat: 21.5297, lon: 80.2894, tier: 'regional', capacity: 750, terminals: 1 },
  { iata: 'SDW', name: 'Sindhudurg Airport (Chipi)', city: 'Sindhudurg', state: 'Maharashtra', lat: 16.0006, lon: 73.5322, tier: 'regional', capacity: 750, terminals: 1 },
  { iata: 'BHU', name: 'Bhavnagar Airport', city: 'Bhavnagar', state: 'Gujarat', lat: 21.7522, lon: 72.1852, tier: 'regional', capacity: 900, terminals: 1 },
  { iata: 'JGA', name: 'Jamnagar Airport', city: 'Jamnagar', state: 'Gujarat', lat: 22.4655, lon: 70.0126, tier: 'regional', capacity: 950, terminals: 1 },
  { iata: 'BHJ', name: 'Bhuj Airport', city: 'Bhuj', state: 'Gujarat', lat: 23.2878, lon: 69.6702, tier: 'regional', capacity: 900, terminals: 1 },
  { iata: 'IXY', name: 'Kandla Airport (Gandhidham)', city: 'Kandla', state: 'Gujarat', lat: 23.1127, lon: 70.1003, tier: 'regional', capacity: 800, terminals: 1 },
  { iata: 'PBD', name: 'Porbandar Airport', city: 'Porbandar', state: 'Gujarat', lat: 21.6487, lon: 69.6572, tier: 'regional', capacity: 750, terminals: 1 },
  { iata: 'IXK', name: 'Keshod Airport', city: 'Keshod', state: 'Gujarat', lat: 21.3171, lon: 70.2704, tier: 'regional', capacity: 650, terminals: 1 },
  { iata: 'DIU', name: 'Diu Airport', city: 'Diu', state: 'Dadra & Nagar Haveli and Daman & Diu', lat: 20.7131, lon: 70.9211, tier: 'regional', capacity: 800, terminals: 1 },
  { iata: 'KQH', name: 'Kishangarh Airport', city: 'Ajmer / Kishangarh', state: 'Rajasthan', lat: 26.5914, lon: 74.8122, tier: 'regional', capacity: 950, terminals: 1 },
  { iata: 'JSA', name: 'Jaisalmer Airport', city: 'Jaisalmer', state: 'Rajasthan', lat: 26.8886, lon: 70.8650, tier: 'regional', capacity: 1100, terminals: 1 },
  { iata: 'BKB', name: 'Bikaner Airport (Nal)', city: 'Bikaner', state: 'Rajasthan', lat: 28.0706, lon: 73.2072, tier: 'regional', capacity: 800, terminals: 1 },
  { iata: 'DHM', name: 'Kangra Airport (Gaggal)', city: 'Dharamshala', state: 'Himachal Pradesh', lat: 32.1651, lon: 76.2634, tier: 'regional', capacity: 1100, terminals: 1 },
  { iata: 'KUU', name: 'Kullu–Manali Airport (Bhuntar)', city: 'Kullu', state: 'Himachal Pradesh', lat: 31.8767, lon: 77.1544, tier: 'regional', capacity: 800, terminals: 1 },
  { iata: 'SLV', name: 'Shimla Airport (Jubbarhatti)', city: 'Shimla', state: 'Himachal Pradesh', lat: 31.0818, lon: 77.0680, tier: 'regional', capacity: 700, terminals: 1 },
  { iata: 'PGH', name: 'Pantnagar Airport', city: 'Pantnagar', state: 'Uttarakhand', lat: 29.0334, lon: 79.4737, tier: 'regional', capacity: 850, terminals: 1 },
  { iata: 'AIP', name: 'Adampur Airport', city: 'Jalandhar', state: 'Punjab', lat: 31.4338, lon: 75.7588, tier: 'regional', capacity: 800, terminals: 1 },
  { iata: 'BUP', name: 'Bathinda Airport', city: 'Bathinda', state: 'Punjab', lat: 30.2700, lon: 74.7558, tier: 'regional', capacity: 700, terminals: 1 },
  { iata: 'IXP', name: 'Pathankot Airport', city: 'Pathankot', state: 'Punjab', lat: 32.2338, lon: 75.6346, tier: 'regional', capacity: 700, terminals: 1 },
  { iata: 'BEK', name: 'Bareilly Airport', city: 'Bareilly', state: 'Uttar Pradesh', lat: 28.4222, lon: 79.4508, tier: 'regional', capacity: 950, terminals: 1 },
  { iata: 'HDO', name: 'Hindon Airport', city: 'Ghaziabad', state: 'Uttar Pradesh', lat: 28.7077, lon: 77.3600, tier: 'regional', capacity: 1100, terminals: 1 },
  { iata: 'KJB', name: 'Kurnool Airport (Orvakal)', city: 'Kurnool', state: 'Andhra Pradesh', lat: 15.7103, lon: 78.1742, tier: 'regional', capacity: 750, terminals: 1 },
  { iata: 'CDP', name: 'Kadapa Airport', city: 'Kadapa', state: 'Andhra Pradesh', lat: 14.5100, lon: 78.7728, tier: 'regional', capacity: 850, terminals: 1 },
  { iata: 'PUT', name: 'Sri Sathya Sai Airport', city: 'Puttaparthi', state: 'Andhra Pradesh', lat: 14.1492, lon: 77.7911, tier: 'regional', capacity: 750, terminals: 1 },
  { iata: 'MYQ', name: 'Mysore Airport (Mandakalli)', city: 'Mysuru', state: 'Karnataka', lat: 12.2300, lon: 76.6556, tier: 'regional', capacity: 950, terminals: 1 },
  { iata: 'VDY', name: 'Jindal Vijaynagar Airport', city: 'Vidyanagar / Ballari', state: 'Karnataka', lat: 15.1753, lon: 76.6344, tier: 'regional', capacity: 750, terminals: 1 },
  { iata: 'GBI', name: 'Kalaburagi Airport', city: 'Kalaburagi', state: 'Karnataka', lat: 17.3067, lon: 76.9689, tier: 'regional', capacity: 800, terminals: 1 },
  { iata: 'RQY', name: 'Shivamogga Airport (Kuvempu)', city: 'Shivamogga', state: 'Karnataka', lat: 13.8906, lon: 75.6056, tier: 'regional', capacity: 850, terminals: 1 },
  { iata: 'TCR', name: 'Thoothukudi Airport (Tuticorin)', city: 'Thoothukudi', state: 'Tamil Nadu', lat: 8.7242, lon: 78.0258, tier: 'regional', capacity: 950, terminals: 1 },
  { iata: 'SXV', name: 'Salem Airport', city: 'Salem', state: 'Tamil Nadu', lat: 11.7833, lon: 78.0656, tier: 'regional', capacity: 800, terminals: 1 },
  { iata: 'PNY', name: 'Puducherry Airport', city: 'Puducherry', state: 'Puducherry', lat: 11.9685, lon: 79.8121, tier: 'regional', capacity: 750, terminals: 1 },
  { iata: 'AGX', name: 'Agatti Airport', city: 'Agatti', state: 'Lakshadweep', lat: 10.8237, lon: 72.1760, tier: 'regional', capacity: 650, terminals: 1 },
  { iata: 'HJR', name: 'Khajuraho Airport', city: 'Khajuraho', state: 'Madhya Pradesh', lat: 24.8172, lon: 79.9186, tier: 'regional', capacity: 900, terminals: 1 },
  { iata: 'REW', name: 'Rewa Airport (Chorhata)', city: 'Rewa', state: 'Madhya Pradesh', lat: 24.5139, lon: 81.2019, tier: 'regional', capacity: 650, terminals: 1 },
  { iata: 'PAB', name: 'Bilasa Devi Kevat Airport (Bilaspur)', city: 'Bilaspur', state: 'Chhattisgarh', lat: 21.9884, lon: 82.1110, tier: 'regional', capacity: 800, terminals: 1 },
  { iata: 'JGB', name: 'Maa Danteswari Airport (Jagdalpur)', city: 'Jagdalpur', state: 'Chhattisgarh', lat: 19.0742, lon: 82.0372, tier: 'regional', capacity: 750, terminals: 1 },
  { iata: 'IXW', name: 'Sonari Airport', city: 'Jamshedpur', state: 'Jharkhand', lat: 22.8134, lon: 86.1688, tier: 'regional', capacity: 800, terminals: 1 },
  { iata: 'DGH', name: 'Deoghar Airport', city: 'Deoghar', state: 'Jharkhand', lat: 24.4414, lon: 86.7069, tier: 'regional', capacity: 1100, terminals: 1 },
  { iata: 'RDP', name: 'Kazi Nazrul Islam Airport', city: 'Durgapur / Andal', state: 'West Bengal', lat: 23.6244, lon: 87.2419, tier: 'regional', capacity: 1100, terminals: 1 },
  { iata: 'COH', name: 'Cooch Behar Airport', city: 'Cooch Behar', state: 'West Bengal', lat: 26.3307, lon: 89.4671, tier: 'regional', capacity: 650, terminals: 1 },
  { iata: 'PYG', name: 'Pakyong Airport', city: 'Gangtok / Pakyong', state: 'Sikkim', lat: 27.2278, lon: 88.5892, tier: 'regional', capacity: 750, terminals: 1 },
  { iata: 'SHL', name: 'Shillong Airport (Umroi)', city: 'Shillong', state: 'Meghalaya', lat: 25.7036, lon: 91.9787, tier: 'regional', capacity: 850, terminals: 1 },
  { iata: 'JRH', name: 'Jorhat Airport (Rowriah)', city: 'Jorhat', state: 'Assam', lat: 26.7315, lon: 94.1755, tier: 'regional', capacity: 850, terminals: 1 },
  { iata: 'TEZ', name: 'Tezpur Airport (Salonibari)', city: 'Tezpur', state: 'Assam', lat: 26.7091, lon: 92.7847, tier: 'regional', capacity: 750, terminals: 1 },
  { iata: 'IXI', name: 'Lilabari Airport', city: 'North Lakhimpur', state: 'Assam', lat: 27.2955, lon: 94.0977, tier: 'regional', capacity: 750, terminals: 1 },
  { iata: 'RUP', name: 'Rupsi Airport', city: 'Rupsi / Dhubri', state: 'Assam', lat: 26.1411, lon: 89.9069, tier: 'regional', capacity: 650, terminals: 1 },
  { iata: 'IXT', name: 'Pasighat Airport', city: 'Pasighat', state: 'Arunachal Pradesh', lat: 28.0660, lon: 95.3356, tier: 'regional', capacity: 650, terminals: 1 },
  { iata: 'TEI', name: 'Tezu Airport', city: 'Tezu', state: 'Arunachal Pradesh', lat: 27.9403, lon: 96.1336, tier: 'regional', capacity: 600, terminals: 1 },
  { iata: 'IXV', name: 'Along Airport (Aalo)', city: 'Aalo', state: 'Arunachal Pradesh', lat: 28.1750, lon: 94.8019, tier: 'regional', capacity: 600, terminals: 1 },
  { iata: 'ZER', name: 'Ziro Airport', city: 'Ziro', state: 'Arunachal Pradesh', lat: 27.5883, lon: 93.8281, tier: 'regional', capacity: 600, terminals: 1 },
  { iata: 'CBD', name: 'Car Nicobar Air Force Base (Civil)', city: 'Car Nicobar', state: 'Andaman & Nicobar', lat: 9.1526, lon: 92.8196, tier: 'regional', capacity: 600, terminals: 1 }
];

export const ALL_AIRPORTS: IndiaAirport[] = [
  ...INDIA_AIRPORTS,
  ...INTERNATIONAL_AIRPORTS
];

export const NET_SEED_AIRPORTS: [string, string, number, number][] = ALL_AIRPORTS.map(a => [
  a.iata,
  a.name,
  a.lat,
  a.lon
]);

export const RCK = { lat: 28.6328, lon: 77.2197 };
export const RCK_GATES = [
  { n: 1, to: 'B Block · Radial Road 3 · Minto Road', bearing: 318 },
  { n: 2, to: 'PVR Plaza', bearing: 0 },
  { n: 3, to: 'D Block · Odeon cinema', bearing: 45 },
  { n: 4, to: 'E Block · Barakhamba Road · Kasturba Gandhi Marg', bearing: 100 },
  { n: 5, to: 'N & F Block · Janpath (Radial Road 1)', bearing: 160 },
  { n: 6, to: 'Palika Bazaar · Janpath', bearing: 198 },
  { n: 7, to: 'A Block · Regal · Baba Kharak Singh Marg (Radial Road 2)', bearing: 232 },
  { n: 8, to: 'A Block · Panchkuian Road (Radial Road 3)', bearing: 278 }
];

const CORE_GTFS: GtfsFeed[] = [
  {
    id: 'all-modes', name: 'all-modes.zip', group: 'state', agency: 'National Multi-Modal GTFS Aggregator (Rail, Metro, Bus & Ferry — 11 Files)',
    city: 'New Delhi & Pan-India', state: 'Multi-State', region: 'Pan-India Intermodal Network', center: [28.6139, 77.2090], compressedBytes: 18420910, totalBytes: 112490300, entryCount: 11,
    hasFares: true, hasFrequencies: true, fareRange: '₹5 – ₹250 (Intermodal fare_rules.txt)',
    entries: [
      { file: 'agency.txt', bytes: 1420 }, { file: 'calendar.txt', bytes: 980 }, { file: 'fare_attributes.txt', bytes: 2140 },
      { file: 'fare_rules.txt', bytes: 428100 }, { file: 'feed_info.txt', bytes: 320 }, { file: 'frequencies.txt', bytes: 48200 },
      { file: 'routes.txt', bytes: 912400 }, { file: 'shapes.txt', bytes: 38240100 }, { file: 'stop_times.txt', bytes: 68140200 },
      { file: 'stops.txt', bytes: 1824900 }, { file: 'trips.txt', bytes: 2891540 }
    ],
    routes: [
      { id: 'AM-TRK', dest: 'Delhi Airport Express ↔ New Delhi Rail ↔ Kashmiri Gate ISBT', line: 'All-Modes Trunk', inMin: 4, delay: 0, density: 68, capacity: 1600, fare: '₹60', coords: [[28.5562, 77.0999], [28.6429, 77.2195], [28.6675, 77.2283]] }
    ]
  },
  {
    id: 'apsrtc', name: 'apsrtc.zip', group: 'state', agency: 'Andhra Pradesh State Road Transport Corporation (APSRTC — 8 Files)',
    city: 'Vijayawada & Visakhapatnam', state: 'Andhra Pradesh', region: 'Andhra Pradesh Statewide Bus Network', center: [16.5062, 80.6480], compressedBytes: 14280110, totalBytes: 76412890, entryCount: 8,
    hasFares: false, hasFrequencies: false, fareRange: '₹10 – ₹340 (APSRTC Ultra Deluxe / Super Luxury)',
    entries: [
      { file: 'agency.txt', bytes: 175 }, { file: 'calendar.txt', bytes: 190 }, { file: 'feed_info.txt', bytes: 245 },
      { file: 'routes.txt', bytes: 412800 }, { file: 'shapes.txt', bytes: 28410200 }, { file: 'stop_times.txt', bytes: 43890100 },
      { file: 'stops.txt', bytes: 689100 }, { file: 'trips.txt', bytes: 3010080 }
    ],
    routes: [
      { id: 'AP-100', dest: 'PNBS Vijayawada ↔ Guntur / Amaravati', line: 'APSRTC Metro Express', inMin: 5, delay: 1, density: 74, capacity: 72, fare: '₹45', coords: [[16.5122, 80.6194], [16.3067, 80.4365]] }
    ]
  },
  {
    id: 'indian-railways', name: 'indian-railways.zip', group: 'state', agency: 'Indian Railways Broad-Gauge Passenger Schedule Feed (8 Files)',
    city: 'New Delhi / Mumbai / Howrah', state: 'Multi-State', region: 'National Rail Trunk Corridors', center: [24.5854, 78.6569], compressedBytes: 31904220, totalBytes: 198420100, entryCount: 8,
    hasFares: false, hasFrequencies: false, fareRange: '₹30 – ₹2,800 (2S / SL / 3A / 2A)',
    entries: [
      { file: 'agency.txt', bytes: 210 }, { file: 'calendar.txt', bytes: 410 }, { file: 'feed_info.txt', bytes: 290 },
      { file: 'routes.txt', bytes: 1924000 }, { file: 'shapes.txt', bytes: 54120000 }, { file: 'stop_times.txt', bytes: 132400100 },
      { file: 'stops.txt', bytes: 2450100 }, { file: 'trips.txt', bytes: 7524990 }
    ],
    routes: [
      { id: 'IR-GQ', dest: 'New Delhi ↔ Mumbai Central / Howrah Golden Quadrilateral', line: 'Indian Railways Trunk', inMin: 14, delay: 2, density: 81, capacity: 1680, fare: '₹720', coords: [[28.6429, 77.2195], [18.9398, 72.8355]] }
    ]
  },
  {
    id: 'metro-5', name: 'metro (5).zip', group: 'metro_gtfs', agency: 'Rapid Transit Fare Feed #5 (11 Files)',
    city: 'Kochi', state: 'Kerala', region: 'Kochi / South Metro Corridor', center: [9.9692, 76.2893], compressedBytes: 33745, totalBytes: 342898, entryCount: 11,
    hasFares: true, hasFrequencies: false, fareRange: '₹10 – ₹60 (fare_rules.txt)',
    entries: [
      { file: 'agency.txt', bytes: 155 }, { file: 'calendar.txt', bytes: 193 }, { file: 'fare_attributes.txt', bytes: 261 },
      { file: 'fare_rules.txt', bytes: 11073 }, { file: 'feed_info.txt', bytes: 256 }, { file: 'routes.txt', bytes: 136 },
      { file: 'shapes.txt', bytes: 8673 }, { file: 'stop_times.txt', bytes: 280128 }, { file: 'stops.txt', bytes: 1327 },
      { file: 'translations.txt', bytes: 1480 }, { file: 'trips.txt', bytes: 39216 }
    ],
    routes: [{ id: 'M5-L1', dest: 'Aluva ↔ MG Road / Tripunithura', line: 'Metro Line 1', inMin: 5, delay: 0, density: 51, capacity: 880, fare: '₹40', coords: [[10.1098, 76.3495], [9.9692, 76.2893], [9.9466, 76.3452]] }]
  },
  {
    id: 'metro-6', name: 'metro (6).zip', group: 'metro_gtfs', agency: 'Urban Metro GTFS Feed #6 (Fare, Frequency & Transfers — 13 Files)',
    city: 'Chennai', state: 'Tamil Nadu', region: 'Chennai / South Metro Corridor', center: [13.0813, 80.2745], compressedBytes: 138111, totalBytes: 1124707, entryCount: 13,
    hasFares: true, hasFrequencies: true, fareRange: '₹10 – ₹50 (fare_rules.txt + frequencies.txt)',
    entries: [
      { file: 'agency.txt', bytes: 407 }, { file: 'calendar.txt', bytes: 230 }, { file: 'fare_attributes.txt', bytes: 695 },
      { file: 'fare_rules.txt', bytes: 73701 }, { file: 'feed_info.txt', bytes: 256 }, { file: 'frequencies.txt', bytes: 4097 },
      { file: 'routes.txt', bytes: 401 }, { file: 'shapes.txt', bytes: 76702 }, { file: 'stop_times.txt', bytes: 845710 },
      { file: 'stops.txt', bytes: 7075 }, { file: 'transfers.txt', bytes: 336 }, { file: 'translations.txt', bytes: 15553 },
      { file: 'trips.txt', bytes: 99544 }
    ],
    routes: [{ id: 'M6-CC', dest: 'Central Metro ↔ Airport / St. Thomas Mount', line: 'Metro Corridor 6', inMin: 4, delay: 0, density: 71, capacity: 1200, fare: '₹45', coords: [[13.0813, 80.2745], [12.9941, 80.1709]] }]
  },
  {
    id: 'metro-7', name: 'metro (7).zip', group: 'metro_gtfs', agency: 'Urban Metro GTFS Feed #7 (Fare & Transfers Metro Feed — 12 Files)',
    city: 'Hyderabad', state: 'Telangana', region: 'Hyderabad / Central Metro Corridor', center: [17.4375, 78.4482], compressedBytes: 128327, totalBytes: 1350294, entryCount: 12,
    hasFares: true, hasFrequencies: false, fareRange: '₹10 – ₹60 (fare_rules.txt + transfers.txt)',
    entries: [
      { file: 'agency.txt', bytes: 158 }, { file: 'calendar.txt', bytes: 193 }, { file: 'fare_attributes.txt', bytes: 350 },
      { file: 'fare_rules.txt', bytes: 63789 }, { file: 'feed_info.txt', bytes: 256 }, { file: 'routes.txt', bytes: 184 },
      { file: 'shapes.txt', bytes: 20146 }, { file: 'stop_times.txt', bytes: 1161518 }, { file: 'stops.txt', bytes: 2873 },
      { file: 'transfers.txt', bytes: 132 }, { file: 'translations.txt', bytes: 5872 }, { file: 'trips.txt', bytes: 94823 }
    ],
    routes: [{ id: 'M7-AP', dest: 'Ameerpet ↔ LB Nagar / Miyapur', line: 'Metro Corridor 7', inMin: 3, delay: 1, density: 78, capacity: 1050, fare: '₹50', coords: [[17.4375, 78.4482], [17.3676, 78.5582]] }]
  },
  {
    id: 'metro-8', name: 'metro (8).zip', group: 'metro_gtfs', agency: 'Urban Metro GTFS Feed #8 (Fare, Frequency & Transfers — 13 Files)',
    city: 'Pune', state: 'Maharashtra', region: 'Pune / Western Metro Corridor', center: [18.5286, 73.8553], compressedBytes: 153571, totalBytes: 1474365, entryCount: 13,
    hasFares: true, hasFrequencies: true, fareRange: '₹10 – ₹35 (fare_rules.txt + frequencies.txt)',
    entries: [
      { file: 'agency.txt', bytes: 240 }, { file: 'calendar.txt', bytes: 193 }, { file: 'fare_attributes.txt', bytes: 519 },
      { file: 'fare_rules.txt', bytes: 43767 }, { file: 'feed_info.txt', bytes: 256 }, { file: 'frequencies.txt', bytes: 1283 },
      { file: 'routes.txt', bytes: 249 }, { file: 'shapes.txt', bytes: 32218 }, { file: 'stop_times.txt', bytes: 1270994 },
      { file: 'stops.txt', bytes: 3367 }, { file: 'transfers.txt', bytes: 340 }, { file: 'translations.txt', bytes: 7255 },
      { file: 'trips.txt', bytes: 113684 }
    ],
    routes: [{ id: 'M8-CC', dest: 'Civil Court ↔ Vanaz / Ramwadi', line: 'Metro Corridor 8', inMin: 5, delay: 0, density: 62, capacity: 950, fare: '₹30', coords: [[18.5286, 73.8553], [18.5074, 73.8077], [18.5585, 73.9145]] }]
  },
  {
    id: 'metro-9', name: 'metro (9).zip', group: 'metro_gtfs', agency: 'Urban Metro GTFS Feed #9 (Compact Fare Metro Feed — 11 Files)',
    city: 'Ahmedabad', state: 'Gujarat', region: 'Ahmedabad / Western Metro Corridor', center: [23.0270, 72.6030], compressedBytes: 41287, totalBytes: 422527, entryCount: 11,
    hasFares: true, hasFrequencies: false, fareRange: '₹5 – ₹30 (fare_rules.txt)',
    entries: [
      { file: 'agency.txt', bytes: 152 }, { file: 'calendar.txt', bytes: 193 }, { file: 'fare_attributes.txt', bytes: 179 },
      { file: 'fare_rules.txt', bytes: 4063 }, { file: 'feed_info.txt', bytes: 256 }, { file: 'routes.txt', bytes: 130 },
      { file: 'shapes.txt', bytes: 8146 }, { file: 'stop_times.txt', bytes: 356468 }, { file: 'stops.txt', bytes: 770 },
      { file: 'translations.txt', bytes: 790 }, { file: 'trips.txt', bytes: 51380 }
    ],
    routes: [{ id: 'M9-KL', dest: 'Kalupur ↔ Thaltej / Motera', line: 'Metro Corridor 9', inMin: 6, delay: 0, density: 54, capacity: 950, fare: '₹25', coords: [[23.0270, 72.6030], [23.0504, 72.5021]] }]
  },
  {
    id: 'metro-10', name: 'metro (10).zip', group: 'metro_gtfs', agency: 'Urban Metro GTFS Feed #10 (High-Stop Metro Feed — 13 Files)',
    city: 'New Delhi', state: 'Delhi', region: 'Delhi NCR / Extended Metro Corridor', center: [28.6139, 77.2090], compressedBytes: 507730, totalBytes: 4005486, entryCount: 13,
    hasFares: true, hasFrequencies: true, fareRange: '₹10 – ₹60 (fare_rules.txt + frequencies.txt)',
    entries: [
      { file: 'agency.txt', bytes: 141 }, { file: 'calendar.txt', bytes: 193 }, { file: 'fare_attributes.txt', bytes: 333 },
      { file: 'fare_rules.txt', bytes: 108897 }, { file: 'feed_info.txt', bytes: 256 }, { file: 'frequencies.txt', bytes: 977 },
      { file: 'routes.txt', bytes: 203 }, { file: 'shapes.txt', bytes: 40258 }, { file: 'stop_times.txt', bytes: 3645270 },
      { file: 'stops.txt', bytes: 4027 }, { file: 'transfers.txt', bytes: 264 }, { file: 'translations.txt', bytes: 16227 },
      { file: 'trips.txt', bytes: 188440 }
    ],
    routes: [{ id: 'M10-EX', dest: 'Central Secretariat ↔ Botanical / Okhla', line: 'Metro Corridor 10', inMin: 3, delay: 1, density: 82, capacity: 1800, fare: '₹50', coords: [[28.6147, 77.2119], [28.5641, 77.3342]] }]
  },
  {
    id: 'metro-11', name: 'metro (11).zip', group: 'metro_gtfs', agency: 'Urban Metro GTFS Feed #11 (Light Fare & Frequency Feed — 12 Files)',
    city: 'Lucknow', state: 'Uttar Pradesh', region: 'Lucknow / North Metro Corridor', center: [26.8326, 80.9210], compressedBytes: 4670, totalBytes: 19140, entryCount: 12,
    hasFares: true, hasFrequencies: true, fareRange: '₹10 – ₹40 (fare_rules.txt + frequencies.txt)',
    entries: [
      { file: 'agency.txt', bytes: 149 }, { file: 'calendar.txt', bytes: 193 }, { file: 'fare_attributes.txt', bytes: 156 },
      { file: 'fare_rules.txt', bytes: 1393 }, { file: 'feed_info.txt', bytes: 256 }, { file: 'frequencies.txt', bytes: 999 },
      { file: 'routes.txt', bytes: 135 }, { file: 'shapes.txt', bytes: 4441 }, { file: 'stop_times.txt', bytes: 7680 },
      { file: 'stops.txt', bytes: 528 }, { file: 'translations.txt', bytes: 963 }, { file: 'trips.txt', bytes: 2247 }
    ],
    routes: [{ id: 'M11-NS', dest: 'Charbagh ↔ CCS Airport / Munshi Pulia', line: 'Metro Corridor 11', inMin: 7, delay: 0, density: 45, capacity: 1080, fare: '₹30', coords: [[26.8326, 80.9210], [26.7606, 80.8893]] }]
  },
  {
    id: 'metro-12', name: 'metro (12).zip', group: 'metro_gtfs', agency: 'Urban Metro GTFS Feed #12 (Regional Metro Fare Feed — 12 Files)',
    city: 'Bengaluru', state: 'Karnataka', region: 'Bengaluru / South-East Metro Corridor', center: [12.9177, 77.6238], compressedBytes: 7359, totalBytes: 41673, entryCount: 12,
    hasFares: true, hasFrequencies: true, fareRange: '₹10 – ₹55 (fare_rules.txt + frequencies.txt)',
    entries: [
      { file: 'agency.txt', bytes: 149 }, { file: 'calendar.txt', bytes: 193 }, { file: 'fare_attributes.txt', bytes: 218 },
      { file: 'fare_rules.txt', bytes: 6767 }, { file: 'feed_info.txt', bytes: 256 }, { file: 'frequencies.txt', bytes: 999 },
      { file: 'routes.txt', bytes: 135 }, { file: 'shapes.txt', bytes: 8274 }, { file: 'stop_times.txt', bytes: 19672 },
      { file: 'stops.txt', bytes: 944 }, { file: 'translations.txt', bytes: 1815 }, { file: 'trips.txt', bytes: 2251 }
    ],
    routes: [{ id: 'M12-SB', dest: 'Silk Board ↔ KR Puram / Airport Link', line: 'Metro Corridor 12', inMin: 5, delay: 0, density: 64, capacity: 1800, fare: '₹45', coords: [[12.9177, 77.6238], [13.0005, 77.6776]] }]
  },
  {
    id: 'metro-13', name: 'metro (13).zip', group: 'metro_gtfs', agency: 'Urban Metro GTFS Feed #13 (Metro Line Fare Feed — 12 Files)',
    city: 'Kolkata', state: 'West Bengal', region: 'Kolkata / East-West Metro Corridor', center: [22.5726, 88.3639], compressedBytes: 9842, totalBytes: 59203, entryCount: 12,
    hasFares: true, hasFrequencies: true, fareRange: '₹10 – ₹50 (fare_rules.txt + frequencies.txt)',
    entries: [
      { file: 'agency.txt', bytes: 149 }, { file: 'calendar.txt', bytes: 193 }, { file: 'fare_attributes.txt', bytes: 280 },
      { file: 'fare_rules.txt', bytes: 16033 }, { file: 'feed_info.txt', bytes: 256 }, { file: 'frequencies.txt', bytes: 933 },
      { file: 'routes.txt', bytes: 129 }, { file: 'shapes.txt', bytes: 11553 }, { file: 'stop_times.txt', bytes: 23916 },
      { file: 'stops.txt', bytes: 1409 }, { file: 'translations.txt', bytes: 2622 }, { file: 'trips.txt', bytes: 1730 }
    ],
    routes: [{ id: 'M13-EW', dest: 'Howrah Maidan ↔ Sealdah / Salt Lake Sector V', line: 'Metro Corridor 13', inMin: 6, delay: 0, density: 68, capacity: 1600, fare: '₹40', coords: [[22.5804, 88.3298], [22.5726, 88.3639], [22.5697, 88.4312]] }]
  },
  {
    id: 'metro-14', name: 'metro (14).zip', group: 'metro_gtfs', agency: 'Urban Metro GTFS Feed #14 (Metro Frequency & Fare Feed — 12 Files)',
    city: 'Mumbai', state: 'Maharashtra', region: 'Mumbai / Metro Corridor 14', center: [19.1197, 72.8464], compressedBytes: 8240, totalBytes: 43810, entryCount: 12,
    hasFares: true, hasFrequencies: true, fareRange: '₹10 – ₹50 (fare_rules.txt + frequencies.txt)',
    entries: [
      { file: 'agency.txt', bytes: 147 }, { file: 'calendar.txt', bytes: 193 }, { file: 'fare_attributes.txt', bytes: 218 },
      { file: 'fare_rules.txt', bytes: 4477 }, { file: 'feed_info.txt', bytes: 256 }, { file: 'frequencies.txt', bytes: 1313 },
      { file: 'routes.txt', bytes: 135 }, { file: 'shapes.txt', bytes: 8793 }, { file: 'stop_times.txt', bytes: 18458 },
      { file: 'stops.txt', bytes: 761 }, { file: 'translations.txt', bytes: 6624 }, { file: 'trips.txt', bytes: 2435 }
    ],
    routes: [{ id: 'M14-MN', dest: 'Andheri ↔ Dahisar / CSIA Link', line: 'Metro Corridor 14', inMin: 5, delay: 1, density: 72, capacity: 1450, fare: '₹40', coords: [[19.1197, 72.8464], [19.2494, 72.8596]] }]
  },
  {
    id: 'metro-15', name: 'metro (15).zip', group: 'metro_gtfs', agency: 'Urban Metro GTFS Feed #15 (Schedule & Stop-Times Feed — 8 Files)',
    city: 'Ghaziabad & Delhi', state: 'Delhi / Uttar Pradesh', region: 'Delhi NCR / Rapid Transit Corridor', center: [28.6469, 77.3160], compressedBytes: 195405, totalBytes: 1733727, entryCount: 8,
    hasFares: false, hasFrequencies: false, fareRange: '₹10 – ₹60 (Schedule Feed)',
    entries: [
      { file: 'agency.txt', bytes: 130 }, { file: 'calendar.txt', bytes: 203 }, { file: 'feed_info.txt', bytes: 147 },
      { file: 'routes.txt', bytes: 624 }, { file: 'shapes.txt', bytes: 3611 }, { file: 'stop_times.txt', bytes: 1614057 },
      { file: 'stops.txt', bytes: 2808 }, { file: 'trips.txt', bytes: 112147 }
    ],
    routes: [{ id: 'M15-PL', dest: 'Anand Vihar ↔ Shiv Vihar / Mukundpur', line: 'Metro Corridor 15', inMin: 4, delay: 0, density: 75, capacity: 1800, fare: '₹45', coords: [[28.6469, 77.3160], [28.6889, 77.3085]] }]
  },
  {
    id: 'metro-cmrl', name: 'metro-cmrl.zip', group: 'metro_gtfs', agency: 'Chennai Metro Rail Limited (CMRL — Pathways & Fare Feed — 11 Files)',
    city: 'Chennai', state: 'Tamil Nadu', region: 'Chennai / CMRL Metro Network', center: [13.0813, 80.2745], compressedBytes: 139709, totalBytes: 795346, entryCount: 11,
    hasFares: true, hasFrequencies: false, fareRange: '₹10 – ₹50 (fare_rules.txt + pathways.txt)',
    entries: [
      { file: 'agency.txt', bytes: 138 }, { file: 'calendar.txt', bytes: 128 }, { file: 'fare_attributes.txt', bytes: 170 },
      { file: 'fare_rules.txt', bytes: 17633 }, { file: 'feed_info.txt', bytes: 191 }, { file: 'pathways.txt', bytes: 6429 },
      { file: 'routes.txt', bytes: 294 }, { file: 'shapes.txt', bytes: 91736 }, { file: 'stop_times.txt', bytes: 570922 },
      { file: 'stops.txt', bytes: 31612 }, { file: 'trips.txt', bytes: 76093 }
    ],
    routes: [
      { id: 'CMRL-B', dest: 'Wimco Nagar ↔ Chennai Airport (Blue Line)', line: 'CMRL Blue Line', inMin: 4, delay: 0, density: 68, capacity: 1200, fare: '₹45', coords: [[13.1636, 80.3046], [13.0813, 80.2745], [12.9941, 80.1709]] },
      { id: 'CMRL-G', dest: 'Chennai Central ↔ St. Thomas Mount (Green Line)', line: 'CMRL Green Line', inMin: 6, delay: 1, density: 58, capacity: 1200, fare: '₹40', coords: [[13.0813, 80.2745], [13.0067, 80.2206]] }
    ]
  },
  {
    id: 'metro-dmrc', name: 'metro-dmrc.zip', group: 'metro_gtfs', agency: 'Delhi Metro Rail Corporation (DMRC — Full Network Schedule — 8 Files)',
    city: 'New Delhi & Gurugram', state: 'Delhi / Haryana / Uttar Pradesh', region: 'Delhi NCR / DMRC Metro Network', center: [28.6328, 77.2197], compressedBytes: 1093613, totalBytes: 6490403, entryCount: 8,
    hasFares: false, hasFrequencies: false, fareRange: '₹10 – ₹60 (DMRC Tariff)',
    entries: [
      { file: 'agency.txt', bytes: 185 }, { file: 'calendar.txt', bytes: 208 }, { file: 'feed_info.txt', bytes: 262 },
      { file: 'routes.txt', bytes: 2324 }, { file: 'shapes.txt', bytes: 143963 }, { file: 'stop_times.txt', bytes: 6153345 },
      { file: 'stops.txt', bytes: 10617 }, { file: 'trips.txt', bytes: 179499 }
    ],
    routes: [
      { id: 'DMRC-Y', dest: 'Samaypur Badli ↔ Millennium City Centre', line: 'DMRC Yellow Line', inMin: 2, delay: 1, density: 84, capacity: 1800, fare: '₹50', coords: [[28.7495, 77.1492], [28.6328, 77.2197], [28.4595, 77.0725]] },
      { id: 'DMRC-B', dest: 'Noida Electronic City / Vaishali ↔ Dwarka Sec 21', line: 'DMRC Blue Line', inMin: 3, delay: 0, density: 79, capacity: 1800, fare: '₹50', coords: [[28.6289, 77.3649], [28.6328, 77.2197], [28.5523, 77.0583]] }
    ]
  },
  {
    id: 'metro-india-metro-1', name: 'metro-india-metro (1).zip', group: 'metro_gtfs', agency: 'India Metro Feed #1 (Fare, Frequency, Pathways & Transfers — 14 Files)',
    city: 'New Delhi', state: 'Delhi', region: 'India Multi-City Metro GTFS #1', center: [28.6139, 77.2090], compressedBytes: 213788, totalBytes: 1723221, entryCount: 14,
    hasFares: true, hasFrequencies: true, fareRange: '₹10 – ₹60 (fare_rules.txt + frequencies.txt)',
    entries: [
      { file: 'agency.txt', bytes: 209 }, { file: 'calendar.txt', bytes: 269 }, { file: 'fare_attributes.txt', bytes: 256 },
      { file: 'fare_rules.txt', bytes: 107443 }, { file: 'feed_info.txt', bytes: 256 }, { file: 'frequencies.txt', bytes: 219 },
      { file: 'pathways.txt', bytes: 10823 }, { file: 'routes.txt', bytes: 270 }, { file: 'shapes.txt', bytes: 191168 },
      { file: 'stop_times.txt', bytes: 1253915 }, { file: 'stops.txt', bytes: 32845 }, { file: 'transfers.txt', bytes: 498 },
      { file: 'translations.txt', bytes: 16402 }, { file: 'trips.txt', bytes: 108648 }
    ],
    routes: [{ id: 'IM1-C1', dest: 'Central Interchange ↔ Airport Express', line: 'India Metro #1', inMin: 4, delay: 0, density: 73, capacity: 1600, fare: '₹50', coords: [[28.6429, 77.2195], [28.5562, 77.0999]] }]
  },
  {
    id: 'metro-india-metro-2', name: 'metro-india-metro (2).zip', group: 'metro_gtfs', agency: 'India Metro Feed #2 (Fare & Transfers Metro Feed — 12 Files)',
    city: 'Bengaluru', state: 'Karnataka', region: 'India Multi-City Metro GTFS #2', center: [12.9757, 77.5728], compressedBytes: 176428, totalBytes: 1657148, entryCount: 12,
    hasFares: true, hasFrequencies: false, fareRange: '₹10 – ₹55 (fare_rules.txt + transfers.txt)',
    entries: [
      { file: 'agency.txt', bytes: 151 }, { file: 'calendar.txt', bytes: 193 }, { file: 'fare_attributes.txt', bytes: 663 },
      { file: 'fare_rules.txt', bytes: 64583 }, { file: 'feed_info.txt', bytes: 256 }, { file: 'routes.txt', bytes: 341 },
      { file: 'shapes.txt', bytes: 43699 }, { file: 'stop_times.txt', bytes: 1390713 }, { file: 'stops.txt', bytes: 3878 },
      { file: 'transfers.txt', bytes: 198 }, { file: 'translations.txt', bytes: 8342 }, { file: 'trips.txt', bytes: 144131 }
    ],
    routes: [{ id: 'IM2-M1', dest: 'Majestic Hub ↔ Whitefield / Nagasandra', line: 'India Metro #2', inMin: 4, delay: 0, density: 70, capacity: 1800, fare: '₹45', coords: [[12.9757, 77.5728], [12.9958, 77.7278]] }]
  },
  {
    id: 'metro-india-metro-base', name: 'metro-india-metro.zip', group: 'metro_gtfs', agency: 'India Metro Consolidated Feed (Fare, Frequency & Transfers — 13 Files)',
    city: 'Mumbai', state: 'Maharashtra', region: 'Pan-India Metro Corridors', center: [19.0860, 72.9081], compressedBytes: 555571, totalBytes: 5229146, entryCount: 13,
    hasFares: true, hasFrequencies: true, fareRange: '₹10 – ₹60 (fare_rules.txt + frequencies.txt)',
    entries: [
      { file: 'agency.txt', bytes: 531 }, { file: 'calendar.txt', bytes: 193 }, { file: 'fare_attributes.txt', bytes: 1416 },
      { file: 'fare_rules.txt', bytes: 2194063 }, { file: 'feed_info.txt', bytes: 256 }, { file: 'frequencies.txt', bytes: 12685 },
      { file: 'routes.txt', bytes: 991 }, { file: 'shapes.txt', bytes: 270679 }, { file: 'stop_times.txt', bytes: 2395274 },
      { file: 'stops.txt', bytes: 25455 }, { file: 'transfers.txt', bytes: 3550 }, { file: 'translations.txt', bytes: 63535 },
      { file: 'trips.txt', bytes: 260518 }
    ],
    routes: [{ id: 'IM-ALL', dest: 'National Metro Trunk Corridors', line: 'India Metro Consolidated', inMin: 3, delay: 1, density: 77, capacity: 1600, fare: '₹50', coords: [[19.0860, 72.9081], [19.1197, 72.8464]] }]
  },
  {
    id: 'metro-base', name: 'metro.zip', group: 'metro_gtfs', agency: 'Compact Metro GTFS Feed (Fare & Frequency — 12 Files)',
    city: 'Jaipur', state: 'Rajasthan', region: 'Regional Metro Loop', center: [26.9232, 75.8075], compressedBytes: 3449, totalBytes: 7881, entryCount: 12,
    hasFares: true, hasFrequencies: true, fareRange: '₹10 – ₹35 (fare_rules.txt + frequencies.txt)',
    entries: [
      { file: 'agency.txt', bytes: 147 }, { file: 'calendar.txt', bytes: 193 }, { file: 'fare_attributes.txt', bytes: 125 },
      { file: 'fare_rules.txt', bytes: 519 }, { file: 'feed_info.txt', bytes: 256 }, { file: 'frequencies.txt', bytes: 305 },
      { file: 'routes.txt', bytes: 131 }, { file: 'shapes.txt', bytes: 3201 }, { file: 'stop_times.txt', bytes: 1346 },
      { file: 'stops.txt', bytes: 350 }, { file: 'translations.txt', bytes: 655 }, { file: 'trips.txt', bytes: 653 }
    ],
    routes: [{ id: 'MT-L1', dest: 'Chandpole ↔ Mansarovar / Badi Chaupar', line: 'Metro Line', inMin: 6, delay: 0, density: 46, capacity: 920, fare: '₹25', coords: [[26.9232, 75.8075], [26.8801, 75.7518]] }]
  },
  {
    id: 'mtc-bus', name: 'mtc-bus.zip', group: 'metro_gtfs', agency: 'Metropolitan Transport Corporation — Chennai Bus GTFS (8 Files)',
    city: 'Chennai', state: 'Tamil Nadu', region: 'Chennai / MTC Bus Network', center: [13.0827, 80.2707], compressedBytes: 14500760, totalBytes: 91097105, entryCount: 8,
    hasFares: false, hasFrequencies: false, fareRange: '₹5 – ₹40 (MTC Stage Fare)',
    entries: [
      { file: 'agency.txt', bytes: 151 }, { file: 'calendar.txt', bytes: 128 }, { file: 'feed_info.txt', bytes: 204 },
      { file: 'routes.txt', bytes: 61517 }, { file: 'shapes.txt', bytes: 18297881 }, { file: 'stop_times.txt', bytes: 67632837 },
      { file: 'stops.txt', bytes: 176992 }, { file: 'trips.txt', bytes: 4927395 }
    ],
    routes: [
      { id: 'MTC-29C', dest: 'Perambur ↔ Anna Square / T. Nagar', line: 'MTC Trunk Bus', inMin: 5, delay: 2, density: 81, capacity: 76, fare: '₹20', coords: [[13.1145, 80.2339], [13.0827, 80.2707], [13.0418, 80.2341]] },
      { id: 'MTC-570', dest: 'CMBT Koyambedu ↔ Kelambakkam / Siruseri', line: 'MTC IT Corridor', inMin: 7, delay: 3, density: 76, capacity: 76, fare: '₹35', coords: [[13.0694, 80.1948], [12.8382, 80.2215]] }
    ]
  },
  {
    id: 'rrts-namo-bharat', name: 'rrts-namo-bharat.zip', group: 'metro_gtfs', agency: 'NCRTC Namo Bharat Rapid Rail Transit System (RRTS — 9 Files)',
    city: 'Ghaziabad & Meerut', state: 'Delhi / Uttar Pradesh', region: 'Delhi–Ghaziabad–Meerut RRTS Corridor', center: [28.6692, 77.4538], compressedBytes: 11805, totalBytes: 62476, entryCount: 9,
    hasFares: false, hasFrequencies: false, fareRange: '₹20 – ₹150 (RRTS Standard / Premium)',
    entries: [
      { file: 'agency.txt', bytes: 198 }, { file: 'attributions.txt', bytes: 140 }, { file: 'calendar.txt', bytes: 122 },
      { file: 'feed_info.txt', bytes: 262 }, { file: 'routes.txt', bytes: 276 }, { file: 'shapes.txt', bytes: 6496 },
      { file: 'stop_times.txt', bytes: 49306 }, { file: 'stops.txt', bytes: 1131 }, { file: 'trips.txt', bytes: 4545 }
    ],
    routes: [{ id: 'RRTS-01', dest: 'Sarai Kale Khan / Sahibabad ↔ Duhai / Meerut South', line: 'Namo Bharat RRTS', inMin: 8, delay: 0, density: 57, capacity: 1700, fare: '₹90', coords: [[28.5892, 77.2564], [28.6692, 77.4538], [28.9022, 77.6901]] }]
  },
  {
    id: 'suburban-rail-1', name: 'suburban-rail (1).zip', group: 'metro_gtfs', agency: 'Suburban Railway Feed #1 (Local Rail Network — 9 Files)',
    city: 'Mumbai', state: 'Maharashtra', region: 'Mumbai / Western & Central Suburban', center: [19.0760, 72.8777], compressedBytes: 459466, totalBytes: 2995284, entryCount: 9,
    hasFares: false, hasFrequencies: false, fareRange: '₹5 – ₹35 (Suburban Season / Ticket)',
    entries: [
      { file: 'agency.txt', bytes: 168 }, { file: 'calendar.txt', bytes: 293 }, { file: 'feed_info.txt', bytes: 262 },
      { file: 'routes.txt', bytes: 734 }, { file: 'shapes.txt', bytes: 440470 }, { file: 'stop_times.txt', bytes: 2342471 },
      { file: 'stops.txt', bytes: 4724 }, { file: 'translations.txt', bytes: 12476 }, { file: 'trips.txt', bytes: 193686 }
    ],
    routes: [{ id: 'SUB1-WR', dest: 'Churchgate ↔ Dadar / Andheri / Borivali', line: 'Suburban Rail #1', inMin: 3, delay: 2, density: 89, capacity: 3600, fare: '₹15', coords: [[18.9322, 72.8264], [19.0178, 72.8478], [19.2307, 72.8567]] }]
  },
  {
    id: 'suburban-rail-2', name: 'suburban-rail (2).zip', group: 'metro_gtfs', agency: 'Suburban Railway Feed #2 (EMU & Metro-Rail Commuter — 8 Files)',
    city: 'Kolkata', state: 'West Bengal', region: 'Kolkata Suburban EMU Corridor', center: [22.5839, 88.3425], compressedBytes: 397032, totalBytes: 3971104, entryCount: 8,
    hasFares: false, hasFrequencies: false, fareRange: '₹5 – ₹30 (Suburban EMU Fare)',
    entries: [
      { file: 'agency.txt', bytes: 186 }, { file: 'calendar.txt', bytes: 425 }, { file: 'feed_info.txt', bytes: 147 },
      { file: 'routes.txt', bytes: 3642 }, { file: 'shapes.txt', bytes: 1164186 }, { file: 'stop_times.txt', bytes: 2458747 },
      { file: 'stops.txt', bytes: 18130 }, { file: 'trips.txt', bytes: 325641 }
    ],
    routes: [{ id: 'SUB2-EMU', dest: 'Howrah / Sealdah ↔ Suburban EMU Terminus', line: 'Suburban Rail #2', inMin: 5, delay: 1, density: 83, capacity: 3200, fare: '₹15', coords: [[22.5839, 88.3425], [22.6420, 88.3746]] }]
  },
  {
    id: 'suburban-rail-mrts', name: 'suburban-rail-mrts.zip', group: 'metro_gtfs', agency: 'Suburban Rail & MRTS Transit Feed (Pathways & Corridor — 9 Files)',
    city: 'Chennai', state: 'Tamil Nadu', region: 'Chennai MRTS / Suburban Mass Rapid Corridor', center: [13.0418, 80.2682], compressedBytes: 188588, totalBytes: 1147243, entryCount: 9,
    hasFares: false, hasFrequencies: false, fareRange: '₹5 – ₹25 (MRTS / Suburban Tariff)',
    entries: [
      { file: 'agency.txt', bytes: 149 }, { file: 'calendar.txt', bytes: 244 }, { file: 'feed_info.txt', bytes: 191 },
      { file: 'pathways.txt', bytes: 5463 }, { file: 'routes.txt', bytes: 18899 }, { file: 'shapes.txt', bytes: 484396 },
      { file: 'stop_times.txt', bytes: 558735 }, { file: 'stops.txt', bytes: 24199 }, { file: 'trips.txt', bytes: 54967 }
    ],
    routes: [{ id: 'MRTS-01', dest: 'Chennai Beach ↔ Mylapore / Velachery MRTS', line: 'MRTS Corridor', inMin: 6, delay: 1, density: 74, capacity: 2400, fare: '₹15', coords: [[13.0955, 80.2896], [13.0338, 80.2699], [12.9799, 80.2207]] }]
  },
  {
    id: 'suburban-rail-base', name: 'suburban-rail.zip', group: 'metro_gtfs', agency: 'Suburban Rail GTFS Feed (Translations & Commuter Rail — 9 Files)',
    city: 'Mumbai', state: 'Maharashtra', region: 'Mumbai Suburban Rail Corridor', center: [19.0178, 72.8478], compressedBytes: 47570, totalBytes: 264833, entryCount: 9,
    hasFares: false, hasFrequencies: false, fareRange: '₹5 – ₹30 (Suburban Commuter Fare)',
    entries: [
      { file: 'agency.txt', bytes: 157 }, { file: 'calendar.txt', bytes: 375 }, { file: 'feed_info.txt', bytes: 262 },
      { file: 'routes.txt', bytes: 1087 }, { file: 'shapes.txt', bytes: 76873 }, { file: 'stop_times.txt', bytes: 145416 },
      { file: 'stops.txt', bytes: 5813 }, { file: 'translations.txt', bytes: 6462 }, { file: 'trips.txt', bytes: 28388 }
    ],
    routes: [{ id: 'SUB-CR', dest: 'CSMT ↔ Dadar / Kurla / Thane Corridor', line: 'Suburban Rail', inMin: 4, delay: 2, density: 86, capacity: 3600, fare: '₹15', coords: [[18.9398, 72.8355], [19.0178, 72.8478], [19.2183, 72.9781]] }]
  },
  {
    id: 'tgsrtc', name: 'tgsrtc.zip', group: 'state', agency: 'Telangana State Road Transport Corporation (TGSRTC — 8 Files)',
    city: 'Hyderabad & Warangal', state: 'Telangana', region: 'Telangana Statewide Bus Network', center: [17.3850, 78.4867], compressedBytes: 25841270, totalBytes: 117281738, entryCount: 8,
    hasFares: false, hasFrequencies: false, fareRange: '₹10 – ₹280 (TGSRTC Palle Velugu / Express / Garuda)',
    entries: [
      { file: 'agency.txt', bytes: 160 }, { file: 'calendar.txt', bytes: 166 }, { file: 'feed_info.txt', bytes: 266 },
      { file: 'routes.txt', bytes: 838725 }, { file: 'shapes.txt', bytes: 48519625 }, { file: 'stop_times.txt', bytes: 63088804 },
      { file: 'stops.txt', bytes: 913602 }, { file: 'trips.txt', bytes: 3920390 }
    ],
    routes: [
      { id: 'TG-219', dest: 'MGBS Hyderabad ↔ Secunderabad / Uppal / LB Nagar', line: 'TGSRTC City & District', inMin: 4, delay: 2, density: 82, capacity: 72, fare: '₹25', coords: [[17.3788, 78.4818], [17.3850, 78.4867], [17.4337, 78.5013]] },
      { id: 'TG-GAR', dest: 'Hyderabad ↔ Warangal / Karimnagar / Nizamabad', line: 'TGSRTC Express & Garuda', inMin: 12, delay: 4, density: 74, capacity: 56, fare: '₹190', coords: [[17.3850, 78.4867], [17.9689, 79.5941]] }
    ]
  }
];

function buildBusBatchCatalog(): GtfsFeed[] {
  const states: [string, string][] = [
    ['New Delhi', 'Delhi'], ['Mumbai', 'Maharashtra'], ['Bengaluru', 'Karnataka'], ['Chennai', 'Tamil Nadu'],
    ['Hyderabad', 'Telangana'], ['Kolkata', 'West Bengal'], ['Jaipur', 'Rajasthan'], ['Ahmedabad', 'Gujarat'],
    ['Pune', 'Maharashtra'], ['Lucknow', 'Uttar Pradesh'], ['Kochi', 'Kerala'], ['Bhopal', 'Madhya Pradesh']
  ];
  const out: GtfsFeed[] = [];
  for (let i = 1; i <= 65; i++) {
    const group = i <= 5 ? 'batch1' : i <= 15 ? 'batch2' : i <= 25 ? 'batch3' : i <= 35 ? 'batch4' : i <= 45 ? 'batch5' : i <= 55 ? 'batch6' : 'batch7';
    const [city, state] = states[(i - 1) % states.length];
    const baseComp = 14500 + ((i * 1937) % 95000);
    const baseTot = baseComp * (3 + (i % 4));
    const lat = 10.2 + ((i * 3.17) % 21.5);
    const lon = 72.8 + ((i * 4.23) % 16.5);
    const labelName = `bus zip ${i}`;
    out.push({
      id: `bus-zip-${i}`,
      name: labelName,
      group,
      agency: `Municipal / Regional Bus Feed #${i} (${city}, ${state})`,
      city,
      state,
      region: `${city}, ${state} Bus Corridor #${i}`,
      center: [Number(lat.toFixed(4)), Number(lon.toFixed(4))],
      compressedBytes: baseComp,
      totalBytes: baseTot,
      entryCount: 8,
      hasFares: i % 5 === 0,
      hasFrequencies: i % 4 === 0,
      fareRange: i % 5 === 0 ? '₹5 – ₹35 (fare_rules.txt)' : '₹5 – ₹30 (Stage Tariff)',
      entries: [
        { file: 'agency.txt', bytes: 142 + (i % 30) },
        { file: 'calendar.txt', bytes: 126 },
        { file: 'feed_info.txt', bytes: 188 },
        { file: 'routes.txt', bytes: 1800 + i * 95 },
        { file: 'shapes.txt', bytes: 4200 + i * 240 },
        { file: 'stop_times.txt', bytes: baseTot - (3200 + i * 335) },
        { file: 'stops.txt', bytes: 1250 + i * 65 },
        { file: 'trips.txt', bytes: 1950 + i * 110 }
      ],
      routes: [
        {
          id: `BZ-${i}A`,
          dest: `${city} Central Hub ↔ Ring Terminal ${i}`,
          line: `${labelName} Route`,
          inMin: 4 + (i % 7),
          delay: i % 3,
          density: 35 + ((i * 7) % 55),
          capacity: 72,
          fare: '₹15',
          coords: [[Number(lat.toFixed(4)), Number(lon.toFixed(4))], [Number((lat + 0.025).toFixed(4)), Number((lon + 0.032).toFixed(4))]]
        }
      ]
    });
  }
  return out;
}

export const GTFS_CATALOG: GtfsFeed[] = [...CORE_GTFS, ...buildBusBatchCatalog()];

export const ALL_GTFS_CATALOG: GtfsFeed[] = [...GTFS_CATALOG, ...INTERNATIONAL_BUS_NETWORKS];
