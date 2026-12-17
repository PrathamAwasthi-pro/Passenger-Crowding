import { INTERNATIONAL_METRO_LINES, INTERNATIONAL_RAILWAY_LINES } from './internationalTransit';

export type TransitLineMode = 'metro' | 'rail';

export interface IndiaTransitLine {
  id: string;
  mode: TransitLineMode;
  scope?: 'india' | 'international';
  region?: string;
  name: string;
  shortName: string;
  system: string; // e.g., "Delhi Metro (DMRC)" or "London Underground"
  cityOrZone: string; // City for metro, Zone/Country code for railways
  states: string;
  colorHex: string;
  lengthKm: number;
  stationsCount: number;
  activeTrains: number;
  capacity: number; // peak corridor people capacity across active trains & platforms
  baseDensity: number; // baseline % load
  keyStations: string[];
  coords: [number, number][]; // multi-stop geographic alignment
}

export const INDIA_METRO_LINES: IndiaTransitLine[] = [
  // Delhi NCR — DMRC, Rapid Metro, Aqua Line & Namo Bharat RRTS
  {
    id: 'dmrc-yellow',
    mode: 'metro',
    name: 'Yellow Line (Samaypur Badli – Millennium City Centre)',
    shortName: 'Yellow Line',
    system: 'Delhi Metro (DMRC)',
    cityOrZone: 'Delhi NCR',
    states: 'Delhi NCR / Haryana',
    colorHex: '#eab308',
    lengthKm: 49.3,
    stationsCount: 37,
    activeTrains: 34,
    capacity: 61200,
    baseDensity: 78,
    keyStations: ['Samaypur Badli', 'Kashmere Gate', 'New Delhi', 'Rajiv Chowk', 'Hauz Khas', 'Millennium City Centre'],
    coords: [
      [28.7446, 77.1382],
      [28.6675, 77.2282],
      [28.6431, 77.2219],
      [28.6328, 77.2197],
      [28.5434, 77.2067],
      [28.4593, 77.0727]
    ]
  },
  {
    id: 'dmrc-blue',
    mode: 'metro',
    name: 'Blue Line (Dwarka Sec 21 – Noida Electronic City / Vaishali)',
    shortName: 'Blue Line',
    system: 'Delhi Metro (DMRC)',
    cityOrZone: 'Delhi NCR',
    states: 'Delhi NCR / Uttar Pradesh',
    colorHex: '#2563eb',
    lengthKm: 65.4,
    stationsCount: 58,
    activeTrains: 40,
    capacity: 72000,
    baseDensity: 82,
    keyStations: ['Dwarka Sec 21', 'Janakpuri West', 'Rajouri Garden', 'Rajiv Chowk', 'Mandi House', 'Noida Sec 62'],
    coords: [
      [28.5522, 77.0586],
      [28.6291, 77.0777],
      [28.6491, 77.1225],
      [28.6328, 77.2197],
      [28.6257, 77.2341],
      [28.6279, 77.3724]
    ]
  },
  {
    id: 'dmrc-red',
    mode: 'metro',
    name: 'Red Line (Rithala – Shaheed Sthal)',
    shortName: 'Red Line',
    system: 'Delhi Metro (DMRC)',
    cityOrZone: 'Delhi NCR',
    states: 'Delhi NCR / Uttar Pradesh',
    colorHex: '#dc2626',
    lengthKm: 34.6,
    stationsCount: 29,
    activeTrains: 24,
    capacity: 43200,
    baseDensity: 71,
    keyStations: ['Rithala', 'Netaji Subhash Place', 'Inderlok', 'Kashmere Gate', 'Welcome', 'Shaheed Sthal'],
    coords: [
      [28.7208, 77.1072],
      [28.6959, 77.1526],
      [28.6675, 77.2282],
      [28.6718, 77.2775],
      [28.6793, 77.4126]
    ]
  },
  {
    id: 'dmrc-magenta',
    mode: 'metro',
    name: 'Magenta Line (Janakpuri West – Botanical Garden)',
    shortName: 'Magenta Line',
    system: 'Delhi Metro (DMRC)',
    cityOrZone: 'Delhi NCR',
    states: 'Delhi NCR / Uttar Pradesh',
    colorHex: '#c026d3',
    lengthKm: 37.5,
    stationsCount: 25,
    activeTrains: 24,
    capacity: 38400,
    baseDensity: 67,
    keyStations: ['Janakpuri West', 'IGI Terminal 1', 'Hauz Khas', 'Kalkaji Mandir', 'Botanical Garden'],
    coords: [
      [28.6291, 77.0777],
      [28.5621, 77.1187],
      [28.5434, 77.2067],
      [28.5502, 77.2591],
      [28.5641, 77.3342]
    ]
  },
  {
    id: 'dmrc-pink',
    mode: 'metro',
    name: 'Pink Line (Majlis Park – Shiv Vihar)',
    shortName: 'Pink Line',
    system: 'Delhi Metro (DMRC)',
    cityOrZone: 'Delhi NCR',
    states: 'Delhi NCR',
    colorHex: '#ec4899',
    lengthKm: 59.2,
    stationsCount: 38,
    activeTrains: 30,
    capacity: 48000,
    baseDensity: 69,
    keyStations: ['Majlis Park', 'Azadpur', 'INA', 'Lajpat Nagar', 'Anand Vihar', 'Shiv Vihar'],
    coords: [
      [28.7244, 77.1819],
      [28.6491, 77.1225],
      [28.5752, 77.2094],
      [28.5677, 77.2367],
      [28.6469, 77.3160],
      [28.7294, 77.2856]
    ]
  },
  {
    id: 'dmrc-violet',
    mode: 'metro',
    name: 'Violet Line (Kashmere Gate – Raja Nahar Singh)',
    shortName: 'Violet Line',
    system: 'Delhi Metro (DMRC)',
    cityOrZone: 'Delhi NCR',
    states: 'Delhi NCR / Haryana',
    colorHex: '#7c3aed',
    lengthKm: 46.6,
    stationsCount: 34,
    activeTrains: 26,
    capacity: 41600,
    baseDensity: 73,
    keyStations: ['Kashmere Gate', 'Mandi House', 'Central Secretariat', 'Kalkaji Mandir', 'Faridabad', 'Ballabgarh'],
    coords: [
      [28.6675, 77.2282],
      [28.6149, 77.2119],
      [28.5502, 77.2591],
      [28.4212, 77.3103],
      [28.3404, 77.3168]
    ]
  },
  {
    id: 'dmrc-green',
    mode: 'metro',
    name: 'Green Line (Inderlok – Brigadier Hoshiar Singh)',
    shortName: 'Green Line',
    system: 'Delhi Metro (DMRC)',
    cityOrZone: 'Delhi NCR',
    states: 'Delhi NCR / Haryana',
    colorHex: '#16a34a',
    lengthKm: 28.8,
    stationsCount: 24,
    activeTrains: 16,
    capacity: 22400,
    baseDensity: 61,
    keyStations: ['Inderlok', 'Ashok Park Main', 'Punjabi Bagh West', 'Mundka', 'Bahadurgarh'],
    coords: [
      [28.6733, 77.1704],
      [28.6730, 77.1434],
      [28.6824, 77.0306],
      [28.6987, 76.9194]
    ]
  },
  {
    id: 'dmrc-airport',
    mode: 'metro',
    name: 'Airport Express Line (New Delhi – Yashobhoomi Dwarka Sec 25)',
    shortName: 'Orange Airport',
    system: 'Delhi Metro (DMRC)',
    cityOrZone: 'Delhi NCR',
    states: 'Delhi NCR',
    colorHex: '#f97316',
    lengthKm: 24.9,
    stationsCount: 7,
    activeTrains: 10,
    capacity: 15000,
    baseDensity: 56,
    keyStations: ['New Delhi', 'Shivaji Stadium', 'Dhaula Kuan', 'IGI Terminal 3', 'Dwarka Sec 21', 'Yashobhoomi'],
    coords: [
      [28.6431, 77.2219],
      [28.5917, 77.1616],
      [28.5566, 77.0867],
      [28.5522, 77.0586],
      [28.5453, 77.0439]
    ]
  },
  {
    id: 'ncrtc-rrts',
    mode: 'metro',
    name: 'Namo Bharat RRTS (New Ashok Nagar – Meerut South)',
    shortName: 'Namo Bharat RRTS',
    system: 'NCRTC RapidX',
    cityOrZone: 'Delhi NCR',
    states: 'Delhi NCR / Uttar Pradesh',
    colorHex: '#0ea5e9',
    lengthKm: 55.0,
    stationsCount: 11,
    activeTrains: 14,
    capacity: 25200,
    baseDensity: 54,
    keyStations: ['New Ashok Nagar', 'Anand Vihar', 'Sahibabad', 'Ghaziabad', 'Modinagar', 'Meerut South'],
    coords: [
      [28.5886, 77.3025],
      [28.6469, 77.3160],
      [28.6692, 77.4538],
      [28.8321, 77.5812],
      [28.9189, 77.6410]
    ]
  },
  {
    id: 'noida-aqua',
    mode: 'metro',
    name: 'Aqua Line (Noida Sector 51 – Depot Station)',
    shortName: 'Aqua Line',
    system: 'Noida Metro (NMRC)',
    cityOrZone: 'Delhi NCR',
    states: 'Uttar Pradesh',
    colorHex: '#06b6d4',
    lengthKm: 29.7,
    stationsCount: 21,
    activeTrains: 14,
    capacity: 15400,
    baseDensity: 58,
    keyStations: ['Noida Sec 51', 'Noida Sec 137', 'Pari Chowk', 'Knowledge Park II', 'Depot Station'],
    coords: [
      [28.5861, 77.3728],
      [28.5082, 77.4083],
      [28.4651, 77.5096],
      [28.4550, 77.5396]
    ]
  },
  {
    id: 'gurugram-rapid',
    mode: 'metro',
    name: 'Rapid Metro Gurugram (Sikanderpur – CyberHub Loop)',
    shortName: 'Rapid Metro',
    system: 'Rapid Metro Gurugram',
    cityOrZone: 'Delhi NCR',
    states: 'Haryana',
    colorHex: '#38bdf8',
    lengthKm: 12.8,
    stationsCount: 11,
    activeTrains: 8,
    capacity: 8800,
    baseDensity: 63,
    keyStations: ['Sikanderpur', 'DLF Phase 2', 'Cyber City', 'Moulsari Ave', 'Sector 55-56'],
    coords: [
      [28.4818, 77.0924],
      [28.4946, 77.0888],
      [28.4581, 77.1030],
      [28.4271, 77.1016]
    ]
  },

  // Mumbai Metropolitan Region
  {
    id: 'mumbai-line1',
    mode: 'metro',
    name: 'Mumbai Metro Line 1 (Versova – Andheri – Ghatkopar)',
    shortName: 'Line 1 Blue',
    system: 'Mumbai Metro',
    cityOrZone: 'Mumbai',
    states: 'Maharashtra',
    colorHex: '#2563eb',
    lengthKm: 11.4,
    stationsCount: 12,
    activeTrains: 16,
    capacity: 23200,
    baseDensity: 84,
    keyStations: ['Versova', 'DN Nagar', 'Andheri', 'WEH', 'Saki Naka', 'Ghatkopar'],
    coords: [
      [19.1297, 72.8211],
      [19.1197, 72.8464],
      [19.1083, 72.8856],
      [19.0860, 72.9081]
    ]
  },
  {
    id: 'mumbai-line2a-7',
    mode: 'metro',
    name: 'Mumbai Metro Lines 2A & 7 (Dahisar E – Andheri W – Gundavali)',
    shortName: 'Lines 2A / 7',
    system: 'Mumbai Metro',
    cityOrZone: 'Mumbai',
    states: 'Maharashtra',
    colorHex: '#eab308',
    lengthKm: 35.1,
    stationsCount: 30,
    activeTrains: 24,
    capacity: 36000,
    baseDensity: 66,
    keyStations: ['Dahisar East', 'Kandivali West', 'Malad West', 'Andheri West', 'Goregaon East', 'Gundavali'],
    coords: [
      [19.2504, 72.8594],
      [19.2055, 72.8384],
      [19.1295, 72.8318],
      [19.1642, 72.8548],
      [19.1158, 72.8549]
    ]
  },
  {
    id: 'mumbai-line3',
    mode: 'metro',
    name: 'Mumbai Metro Line 3 Aqua (Aarey JVLR – BKC – Worli – Cuffe Parade)',
    shortName: 'Line 3 Aqua',
    system: 'Mumbai Metro',
    cityOrZone: 'Mumbai',
    states: 'Maharashtra',
    colorHex: '#06b6d4',
    lengthKm: 33.5,
    stationsCount: 27,
    activeTrains: 20,
    capacity: 34000,
    baseDensity: 59,
    keyStations: ['Aarey JVLR', 'CSMIA T2', 'BKC', 'Dadar', 'Worli', 'CSMT / Cuffe Parade'],
    coords: [
      [19.1422, 72.8781],
      [19.0990, 72.8744],
      [19.0642, 72.8673],
      [19.0176, 72.8428],
      [18.9142, 72.8214]
    ]
  },
  {
    id: 'navi-mumbai-1',
    mode: 'metro',
    name: 'Navi Mumbai Metro Line 1 (Belapur – Kharghar – Pendhar)',
    shortName: 'Navi Mumbai L1',
    system: 'Navi Mumbai Metro',
    cityOrZone: 'Mumbai',
    states: 'Maharashtra',
    colorHex: '#10b981',
    lengthKm: 11.1,
    stationsCount: 11,
    activeTrains: 8,
    capacity: 9600,
    baseDensity: 44,
    keyStations: ['Belapur Terminal', 'CBD Belapur', 'Kharghar', 'Central Park', 'Taloja', 'Pendhar'],
    coords: [
      [19.0191, 73.0389],
      [19.0485, 73.0652],
      [19.0695, 73.0906],
      [19.0801, 73.1112]
    ]
  },

  // Bengaluru Namma Metro
  {
    id: 'blr-purple',
    mode: 'metro',
    name: 'Purple Line (Whitefield Kadugodi – Challaghatta)',
    shortName: 'Purple Line',
    system: 'Namma Metro (BMRCL)',
    cityOrZone: 'Bengaluru',
    states: 'Karnataka',
    colorHex: '#9333ea',
    lengthKm: 43.5,
    stationsCount: 37,
    activeTrains: 28,
    capacity: 50400,
    baseDensity: 76,
    keyStations: ['Whitefield', 'KR Puram', 'Indiranagar', 'MG Road', 'Majestic', 'Challaghatta'],
    coords: [
      [12.9956, 77.7576],
      [12.9999, 77.6776],
      [12.9783, 77.6408],
      [12.9757, 77.5728],
      [12.9221, 77.4754]
    ]
  },
  {
    id: 'blr-green',
    mode: 'metro',
    name: 'Green Line (Madavara – Silk Institute)',
    shortName: 'Green Line',
    system: 'Namma Metro (BMRCL)',
    cityOrZone: 'Bengaluru',
    states: 'Karnataka',
    colorHex: '#16a34a',
    lengthKm: 33.5,
    stationsCount: 32,
    activeTrains: 22,
    capacity: 39600,
    baseDensity: 68,
    keyStations: ['Madavara', 'Nagasandra', 'Yeshwanthpur', 'Majestic', 'Jayanagar', 'Silk Institute'],
    coords: [
      [13.0631, 77.4793],
      [13.0285, 77.5409],
      [12.9757, 77.5728],
      [12.9298, 77.5801],
      [12.8617, 77.5448]
    ]
  },

  // Hyderabad Metro
  {
    id: 'hyd-red',
    mode: 'metro',
    name: 'Red Line (Miyapur – Ameerpet – LB Nagar)',
    shortName: 'Red Line',
    system: 'Hyderabad Metro (HMRL)',
    cityOrZone: 'Hyderabad',
    states: 'Telangana',
    colorHex: '#ef4444',
    lengthKm: 29.2,
    stationsCount: 27,
    activeTrains: 22,
    capacity: 23100,
    baseDensity: 75,
    keyStations: ['Miyapur', 'KPHB', 'Ameerpet', 'Nampally', 'MG Bus Station', 'LB Nagar'],
    coords: [
      [17.4966, 78.3728],
      [17.4375, 78.4482],
      [17.3787, 78.4804],
      [17.3496, 78.5484]
    ]
  },
  {
    id: 'hyd-blue',
    mode: 'metro',
    name: 'Blue Line (Raidurg HITEC – Ameerpet – Nagole)',
    shortName: 'Blue Line',
    system: 'Hyderabad Metro (HMRL)',
    cityOrZone: 'Hyderabad',
    states: 'Telangana',
    colorHex: '#3b82f6',
    lengthKm: 27.0,
    stationsCount: 23,
    activeTrains: 20,
    capacity: 21000,
    baseDensity: 72,
    keyStations: ['Raidurg', 'Hitec City', 'Ameerpet', 'Secunderabad East', 'Uppal', 'Nagole'],
    coords: [
      [17.4422, 78.3772],
      [17.4375, 78.4482],
      [17.4357, 78.5016],
      [17.3908, 78.5588]
    ]
  },
  {
    id: 'hyd-green',
    mode: 'metro',
    name: 'Green Line (JBS Parade Ground – MG Bus Station)',
    shortName: 'Green Line',
    system: 'Hyderabad Metro (HMRL)',
    cityOrZone: 'Hyderabad',
    states: 'Telangana',
    colorHex: '#22c55e',
    lengthKm: 11.0,
    stationsCount: 9,
    activeTrains: 8,
    capacity: 8400,
    baseDensity: 54,
    keyStations: ['JBS Parade Ground', 'Secunderabad West', 'Sultan Bazar', 'MG Bus Station'],
    coords: [
      [17.4443, 78.4976],
      [17.4106, 78.4892],
      [17.3787, 78.4804]
    ]
  },

  // Chennai Metro
  {
    id: 'maa-blue',
    mode: 'metro',
    name: 'Blue Line (Wimco Nagar – Chennai Central – Airport)',
    shortName: 'Blue Line',
    system: 'Chennai Metro (CMRL)',
    cityOrZone: 'Chennai',
    states: 'Tamil Nadu',
    colorHex: '#2563eb',
    lengthKm: 32.6,
    stationsCount: 26,
    activeTrains: 18,
    capacity: 21600,
    baseDensity: 65,
    keyStations: ['Wimco Nagar', 'Washermanpet', 'Chennai Central', 'Guindy', 'Chennai Airport'],
    coords: [
      [13.1782, 80.3068],
      [13.0813, 80.2745],
      [13.0091, 80.2131],
      [12.9814, 80.1642]
    ]
  },
  {
    id: 'maa-green',
    mode: 'metro',
    name: 'Green Line (Chennai Central – Koyambedu – St. Thomas Mount)',
    shortName: 'Green Line',
    system: 'Chennai Metro (CMRL)',
    cityOrZone: 'Chennai',
    states: 'Tamil Nadu',
    colorHex: '#16a34a',
    lengthKm: 22.0,
    stationsCount: 17,
    activeTrains: 14,
    capacity: 16800,
    baseDensity: 62,
    keyStations: ['Chennai Central', 'Egmore', 'CMBT Koyambedu', 'Alandur', 'St. Thomas Mount'],
    coords: [
      [13.0813, 80.2745],
      [13.0736, 80.2059],
      [13.0044, 80.2016],
      [12.9949, 80.1986]
    ]
  },

  // Kolkata Metro
  {
    id: 'ccu-blue',
    mode: 'metro',
    name: 'Blue Line (Dakshineswar – Esplanade – Kavi Subhash)',
    shortName: 'Blue Line',
    system: 'Kolkata Metro',
    cityOrZone: 'Kolkata',
    states: 'West Bengal',
    colorHex: '#2563eb',
    lengthKm: 32.3,
    stationsCount: 26,
    activeTrains: 22,
    capacity: 35200,
    baseDensity: 79,
    keyStations: ['Dakshineswar', 'Dum Dum', 'Esplanade', 'Park Street', 'Kalighat', 'Kavi Subhash'],
    coords: [
      [22.6524, 88.3578],
      [22.6212, 88.3929],
      [22.5645, 88.3511],
      [22.5150, 88.3463],
      [22.4721, 88.3982]
    ]
  },
  {
    id: 'ccu-green',
    mode: 'metro',
    name: 'Green Line East–West (Howrah Maidan – Esplanade / Sealdah – Salt Lake V)',
    shortName: 'Green Line',
    system: 'Kolkata Metro',
    cityOrZone: 'Kolkata',
    states: 'West Bengal',
    colorHex: '#16a34a',
    lengthKm: 16.6,
    stationsCount: 12,
    activeTrains: 14,
    capacity: 22400,
    baseDensity: 71,
    keyStations: ['Howrah Maidan', 'Howrah Station', 'Esplanade', 'Sealdah', 'Salt Lake Stadium', 'Sector V'],
    coords: [
      [22.5835, 88.3292],
      [22.5839, 88.3425],
      [22.5645, 88.3511],
      [22.5663, 88.3712],
      [22.5789, 88.4317]
    ]
  },
  {
    id: 'ccu-purple-orange',
    mode: 'metro',
    name: 'Purple & Orange Lines (Joka – Majerhat & Kavi Subhash – Ruby)',
    shortName: 'Purple / Orange',
    system: 'Kolkata Metro',
    cityOrZone: 'Kolkata',
    states: 'West Bengal',
    colorHex: '#f97316',
    lengthKm: 13.4,
    stationsCount: 12,
    activeTrains: 10,
    capacity: 11200,
    baseDensity: 46,
    keyStations: ['Joka', 'Taratala', 'Majerhat', 'Kavi Subhash', 'Hemanta Mukhopadhyay (Ruby)'],
    coords: [
      [22.4494, 88.3016],
      [22.5121, 88.3249],
      [22.5142, 88.4018],
      [22.4721, 88.3982]
    ]
  },

  // Pune Metro
  {
    id: 'pnq-purple',
    mode: 'metro',
    name: 'Purple Line (PCMC Bhavan – Civil Court – Swargate)',
    shortName: 'Purple Line',
    system: 'Pune Metro',
    cityOrZone: 'Pune',
    states: 'Maharashtra',
    colorHex: '#9333ea',
    lengthKm: 16.6,
    stationsCount: 14,
    activeTrains: 12,
    capacity: 11400,
    baseDensity: 61,
    keyStations: ['PCMC Bhavan', 'Bhosari', 'Khadki', 'Shivajinagar', 'Civil Court', 'Swargate'],
    coords: [
      [18.6285, 73.8035],
      [18.5679, 73.8384],
      [18.5286, 73.8553],
      [18.5018, 73.8636]
    ]
  },
  {
    id: 'pnq-aqua',
    mode: 'metro',
    name: 'Aqua Line (Vanaz – Civil Court – Pune Station – Ramwadi)',
    shortName: 'Aqua Line',
    system: 'Pune Metro',
    cityOrZone: 'Pune',
    states: 'Maharashtra',
    colorHex: '#06b6d4',
    lengthKm: 14.7,
    stationsCount: 16,
    activeTrains: 12,
    capacity: 11400,
    baseDensity: 57,
    keyStations: ['Vanaz', 'Deccan Gymkhana', 'Civil Court', 'Pune Railway Station', 'Yerwada', 'Ramwadi'],
    coords: [
      [18.5105, 73.8047],
      [18.5286, 73.8553],
      [18.5289, 73.8744],
      [18.5546, 73.9082]
    ]
  },

  // Ahmedabad – Gandhinagar Metro
  {
    id: 'amd-blue-red',
    mode: 'metro',
    name: 'Ahmedabad–Gandhinagar Metro (Thaltej–Vastral & APMC–Motera–GNLU)',
    shortName: 'Blue & Red Lines',
    system: 'Ahmedabad Metro (GMRC)',
    cityOrZone: 'Ahmedabad',
    states: 'Gujarat',
    colorHex: '#3b82f6',
    lengthKm: 58.6,
    stationsCount: 40,
    activeTrains: 18,
    capacity: 17100,
    baseDensity: 53,
    keyStations: ['Thaltej Gam', 'Old High Court', 'Kalupur', 'Vastral Gam', 'Motera Stadium', 'GNLU / GIFT'],
    coords: [
      [23.0497, 72.5021],
      [23.0270, 72.6030],
      [23.0054, 72.6623],
      [23.0916, 72.5975],
      [23.1604, 72.6836]
    ]
  },

  // Lucknow, Kanpur, Agra, Jaipur, Kochi, Nagpur, Indore, Bhopal, Patna, Surat
  {
    id: 'lko-red',
    mode: 'metro',
    name: 'Lucknow Metro Red Line (CCS Airport – Charbagh – Munshi Pulia)',
    shortName: 'Red Line',
    system: 'Lucknow Metro (UPMRC)',
    cityOrZone: 'Lucknow',
    states: 'Uttar Pradesh',
    colorHex: '#ef4444',
    lengthKm: 22.9,
    stationsCount: 21,
    activeTrains: 14,
    capacity: 15120,
    baseDensity: 55,
    keyStations: ['CCS Airport', 'Transport Nagar', 'Charbagh', 'Hazratganj', 'Indira Nagar', 'Munshi Pulia'],
    coords: [
      [26.7606, 80.8893],
      [26.8326, 80.9210],
      [26.8467, 80.9462],
      [26.8892, 80.9964]
    ]
  },
  {
    id: 'cok-line1',
    mode: 'metro',
    name: 'Kochi Metro Line 1 (Aluva – MG Road – Pettah – Tripunithura)',
    shortName: 'Line 1 Aqua',
    system: 'Kochi Metro (KMRL)',
    cityOrZone: 'Kochi',
    states: 'Kerala',
    colorHex: '#06b6d4',
    lengthKm: 28.1,
    stationsCount: 25,
    activeTrains: 14,
    capacity: 12320,
    baseDensity: 49,
    keyStations: ['Aluva', 'CUSAT', 'Edappally', 'MG Road', 'Vyttila Mobility Hub', 'Tripunithura'],
    coords: [
      [10.1098, 76.3496],
      [10.0258, 76.3081],
      [9.9692, 76.2893],
      [9.9469, 76.3496]
    ]
  },
  {
    id: 'jai-pink',
    mode: 'metro',
    name: 'Jaipur Metro Pink Line (Mansarovar – Sindhi Camp – Badi Chaupar)',
    shortName: 'Pink Line',
    system: 'Jaipur Metro (JMRC)',
    cityOrZone: 'Jaipur',
    states: 'Rajasthan',
    colorHex: '#ec4899',
    lengthKm: 12.0,
    stationsCount: 11,
    activeTrains: 8,
    capacity: 7360,
    baseDensity: 45,
    keyStations: ['Mansarovar', 'Civil Lines', 'Railway Station', 'Sindhi Camp', 'Choti Chaupar', 'Badi Chaupar'],
    coords: [
      [26.8794, 75.7501],
      [26.9196, 75.7878],
      [26.9232, 75.8075],
      [26.9239, 75.8267]
    ]
  },
  {
    id: 'nag-orange-aqua',
    mode: 'metro',
    name: 'Nagpur Metro (Orange Khapri–Automotive Sq & Aqua Lokmanya–Prajapati)',
    shortName: 'Orange & Aqua',
    system: 'Nagpur Metro (MahaMetro)',
    cityOrZone: 'Nagpur',
    states: 'Maharashtra',
    colorHex: '#f97316',
    lengthKm: 38.2,
    stationsCount: 36,
    activeTrains: 16,
    capacity: 14400,
    baseDensity: 51,
    keyStations: ['Khapri', 'Airport', 'Sitabuldi Interchange', 'Nagpur Railway Station', 'Lokmanya Nagar', 'Prajapati Nagar'],
    coords: [
      [21.0598, 79.0512],
      [21.1433, 79.0806],
      [21.1869, 79.1045],
      [21.1173, 78.9991],
      [21.1502, 79.1462]
    ]
  },
  {
    id: 'knu-orange',
    mode: 'metro',
    name: 'Kanpur Metro Priority Corridor (IIT Kanpur – Motijheel – Kanpur Central)',
    shortName: 'Orange Line',
    system: 'Kanpur Metro (UPMRC)',
    cityOrZone: 'Kanpur',
    states: 'Uttar Pradesh',
    colorHex: '#f97316',
    lengthKm: 16.0,
    stationsCount: 14,
    activeTrains: 10,
    capacity: 9000,
    baseDensity: 47,
    keyStations: ['IIT Kanpur', 'Kalyanpur', 'Rawatpur', 'Motijheel', 'Naveen Market', 'Kanpur Central'],
    coords: [
      [26.5123, 80.2329],
      [26.4801, 80.3045],
      [26.4547, 80.3514]
    ]
  },
  {
    id: 'agr-yellow',
    mode: 'metro',
    name: 'Agra Metro Priority Corridor (Taj East Gate – Taj Mahal – Mankameshwar)',
    shortName: 'Yellow Line',
    system: 'Agra Metro (UPMRC)',
    cityOrZone: 'Agra',
    states: 'Uttar Pradesh',
    colorHex: '#eab308',
    lengthKm: 6.0,
    stationsCount: 6,
    activeTrains: 6,
    capacity: 5400,
    baseDensity: 43,
    keyStations: ['Taj East Gate', 'Shaheed Captain Shubham Gupta', 'Fatehabad Rd', 'Taj Mahal', 'Agra Fort', 'Mankameshwar'],
    coords: [
      [27.1592, 78.0672],
      [27.1704, 78.0370],
      [27.1815, 78.0211]
    ]
  },
  {
    id: 'idr-yellow',
    mode: 'metro',
    name: 'Indore Metro Yellow Line (Gandhi Nagar – Super Corridor – Vijay Nagar)',
    shortName: 'Yellow Line',
    system: 'Indore Metro (MPMRCL)',
    cityOrZone: 'Indore',
    states: 'Madhya Pradesh',
    colorHex: '#eab308',
    lengthKm: 17.0,
    stationsCount: 16,
    activeTrains: 8,
    capacity: 7200,
    baseDensity: 41,
    keyStations: ['Gandhi Nagar', 'Super Corridor 1–6', 'MR-10', 'Vijay Nagar', 'Radisson Square'],
    coords: [
      [22.7484, 75.8142],
      [22.7621, 75.8647],
      [22.7533, 75.8937]
    ]
  },
  {
    id: 'bho-orange',
    mode: 'metro',
    name: 'Bhopal Metro Priority Line (Subhash Nagar – Rani Kamalapati – AIIMS)',
    shortName: 'Orange Line',
    system: 'Bhopal Metro (MPMRCL)',
    cityOrZone: 'Bhopal',
    states: 'Madhya Pradesh',
    colorHex: '#f97316',
    lengthKm: 7.0,
    stationsCount: 8,
    activeTrains: 6,
    capacity: 5400,
    baseDensity: 40,
    keyStations: ['Subhash Nagar', 'Kendriya Vidyalaya', 'MP Nagar', 'Rani Kamalapati Station', 'AIIMS Bhopal'],
    coords: [
      [23.2494, 77.4418],
      [23.2216, 77.4388],
      [23.2089, 77.4601]
    ]
  }
];

export const INDIA_RAILWAY_LINES: IndiaTransitLine[] = [
  // Golden Quadrilateral, Diagonals & All 18 Zonal Mainlines
  {
    id: 'ir-dlh-hwh',
    mode: 'rail',
    name: 'Delhi – Kanpur – Prayagraj – Pt. DD Upadhyaya – Howrah Grand Chord',
    shortName: 'Delhi–Howrah Trunk',
    system: 'Indian Railways (NR · NCR · ECR · ER)',
    cityOrZone: 'NR / NCR / ECR / ER',
    states: 'Delhi · UP · Bihar · Jharkhand · West Bengal',
    colorHex: '#38bdf8',
    lengthKm: 1450,
    stationsCount: 68,
    activeTrains: 46,
    capacity: 69000,
    baseDensity: 84,
    keyStations: ['New Delhi (NDLS)', 'Kanpur Central', 'Prayagraj Jn', 'Pt. DD Upadhyaya', 'Gaya', 'Dhanbad', 'Howrah (HWH)'],
    coords: [
      [28.6429, 77.2195],
      [27.8974, 78.0880],
      [26.4539, 80.3512],
      [25.4358, 81.8463],
      [25.2804, 83.1243],
      [24.7955, 85.0002],
      [23.7957, 86.4304],
      [22.5839, 88.3425]
    ]
  },
  {
    id: 'ir-dlh-bom',
    mode: 'rail',
    name: 'Delhi – Mathura – Kota – Vadodara – Mumbai Central Western Trunk',
    shortName: 'Delhi–Mumbai Trunk',
    system: 'Indian Railways (NCR · WCR · WR)',
    cityOrZone: 'WR / WCR / NCR',
    states: 'Delhi · UP · Rajasthan · MP · Gujarat · Maharashtra',
    colorHex: '#f43f5e',
    lengthKm: 1384,
    stationsCount: 54,
    activeTrains: 42,
    capacity: 63000,
    baseDensity: 81,
    keyStations: ['New Delhi', 'Mathura Jn', 'Kota Jn', 'Ratlam', 'Vadodara', 'Surat', 'Mumbai Central (MMCT)'],
    coords: [
      [28.6429, 77.2195],
      [27.4924, 77.6737],
      [25.2138, 75.8648],
      [23.3315, 75.0367],
      [22.3072, 73.1812],
      [21.1702, 72.8311],
      [18.9690, 72.8193]
    ]
  },
  {
    id: 'ir-dlh-mas',
    mode: 'rail',
    name: 'Delhi – Agra – Bhopal – Nagpur – Vijayawada – Chennai Grand Trunk',
    shortName: 'Delhi–Chennai GT',
    system: 'Indian Railways (NCR · WCR · CR · SCR · SR)',
    cityOrZone: 'SCR / CR / SR',
    states: 'Delhi · UP · MP · Maharashtra · Telangana · AP · Tamil Nadu',
    colorHex: '#f59e0b',
    lengthKm: 2182,
    stationsCount: 78,
    activeTrains: 38,
    capacity: 57000,
    baseDensity: 78,
    keyStations: ['Hazrat Nizamuddin', 'Agra Cantt', 'Bhopal', 'Nagpur', 'Kazipet', 'Vijayawada', 'Chennai Central (MAS)'],
    coords: [
      [28.5880, 77.2512],
      [27.1578, 77.9912],
      [23.2689, 77.4126],
      [21.1500, 79.0882],
      [17.9784, 79.5094],
      [16.5186, 80.6198],
      [13.0827, 80.2707]
    ]
  },
  {
    id: 'ir-hwh-csmt',
    mode: 'rail',
    name: 'Howrah – Kharagpur – Bilaspur – Nagpur – Bhusawal – Mumbai CSMT',
    shortName: 'Howrah–Mumbai Trunk',
    system: 'Indian Railways (SER · SECR · CR)',
    cityOrZone: 'SER / SECR / CR',
    states: 'West Bengal · Odisha · Chhattisgarh · Maharashtra',
    colorHex: '#a855f7',
    lengthKm: 1968,
    stationsCount: 64,
    activeTrains: 36,
    capacity: 54000,
    baseDensity: 76,
    keyStations: ['Howrah', 'Tatanagar', 'Rourkela', 'Bilaspur', 'Raipur', 'Nagpur', 'Bhusawal', 'Mumbai CSMT'],
    coords: [
      [22.5839, 88.3425],
      [22.8046, 86.2029],
      [22.0797, 82.1409],
      [21.2514, 81.6296],
      [21.1500, 79.0882],
      [21.0418, 75.7876],
      [18.9398, 72.8355]
    ]
  },
  {
    id: 'ir-hwh-mas',
    mode: 'rail',
    name: 'Howrah – Bhubaneswar – Visakhapatnam – Vijayawada – Chennai Coromandel',
    shortName: 'East Coast Mainline',
    system: 'Indian Railways (SER · ECoR · SCR · SR)',
    cityOrZone: 'ECoR / SCR',
    states: 'West Bengal · Odisha · Andhra Pradesh · Tamil Nadu',
    colorHex: '#10b981',
    lengthKm: 1662,
    stationsCount: 58,
    activeTrains: 34,
    capacity: 51000,
    baseDensity: 75,
    keyStations: ['Howrah', 'Kharagpur', 'Bhubaneswar', 'Visakhapatnam', 'Vijayawada', 'Gudur', 'Chennai Central'],
    coords: [
      [22.5839, 88.3425],
      [22.3460, 87.2320],
      [20.2666, 85.8436],
      [17.7219, 83.2896],
      [16.5186, 80.6198],
      [13.0827, 80.2707]
    ]
  },
  {
    id: 'ir-bom-mas',
    mode: 'rail',
    name: 'Mumbai CSMT – Pune – Solapur – Kalaburagi – Arakkonam – Chennai Central',
    shortName: 'Mumbai–Chennai Trunk',
    system: 'Indian Railways (CR · SCR · SR)',
    cityOrZone: 'CR / SCR',
    states: 'Maharashtra · Karnataka · Andhra Pradesh · Tamil Nadu',
    colorHex: '#ec4899',
    lengthKm: 1280,
    stationsCount: 44,
    activeTrains: 28,
    capacity: 42000,
    baseDensity: 70,
    keyStations: ['Mumbai CSMT', 'Pune Jn', 'Solapur', 'Kalaburagi', 'Guntakal', 'Renigunta', 'Chennai Central'],
    coords: [
      [18.9398, 72.8355],
      [18.5289, 73.8744],
      [17.6599, 75.9064],
      [17.3297, 76.8343],
      [15.1667, 77.3667],
      [13.6331, 79.5067],
      [13.0827, 80.2707]
    ]
  },
  {
    id: 'ir-konkan-west',
    mode: 'rail',
    name: 'Konkan Railway & West Coast (Mumbai – Madgaon – Mangaluru – Kochi – Thiruvananthapuram)',
    shortName: 'Konkan & West Coast',
    system: 'Konkan Railway (KR) · Southern Railway (SR)',
    cityOrZone: 'KR / SR',
    states: 'Maharashtra · Goa · Karnataka · Kerala',
    colorHex: '#14b8a6',
    lengthKm: 1390,
    stationsCount: 74,
    activeTrains: 26,
    capacity: 39000,
    baseDensity: 73,
    keyStations: ['Mumbai LTT', 'Ratnagiri', 'Madgaon (Goa)', 'Mangaluru Jn', 'Kozhikode', 'Ernakulam', 'Thiruvananthapuram'],
    coords: [
      [19.0697, 72.8914],
      [16.9902, 73.3120],
      [15.2699, 73.9687],
      [12.8794, 74.8809],
      [11.2471, 75.7815],
      [9.9697, 76.2896],
      [8.4875, 76.9525]
    ]
  },
  {
    id: 'ir-dlh-svdk-usbrl',
    mode: 'rail',
    name: 'Northern Mainline & USBRL Kashmir Rail (Delhi – Ambala – Jammu – Katra – Srinagar – Baramulla)',
    shortName: 'Delhi–Jammu–Kashmir',
    system: 'Northern Railway (NR · Firozpur Div)',
    cityOrZone: 'NR · Northern Railway',
    states: 'Delhi · Haryana · Punjab · Jammu & Kashmir',
    colorHex: '#0ea5e9',
    lengthKm: 920,
    stationsCount: 48,
    activeTrains: 32,
    capacity: 48000,
    baseDensity: 77,
    keyStations: ['New Delhi', 'Ambala Cantt', 'Ludhiana', 'Jammu Tawi', 'Shri Mata Vaishno Devi Katra', 'Srinagar', 'Baramulla'],
    coords: [
      [28.6429, 77.2195],
      [30.3398, 76.8315],
      [30.9120, 75.8538],
      [32.7073, 74.8781],
      [32.9820, 74.9354],
      [34.0176, 74.8122],
      [34.2059, 74.3436]
    ]
  },
  {
    id: 'ir-dlh-amritsar',
    mode: 'rail',
    name: 'Delhi – Chandigarh / Ambala – Jalandhar – Amritsar Express Corridor',
    shortName: 'Delhi–Amritsar / Kalka',
    system: 'Northern Railway (NR)',
    cityOrZone: 'NR · Northern Railway',
    states: 'Delhi · Haryana · Chandigarh · Punjab · Himachal',
    colorHex: '#6366f1',
    lengthKm: 448,
    stationsCount: 28,
    activeTrains: 26,
    capacity: 39000,
    baseDensity: 72,
    keyStations: ['New Delhi', 'Ambala Cantt', 'Chandigarh', 'Ludhiana', 'Jalandhar City', 'Amritsar Jn'],
    coords: [
      [28.6429, 77.2195],
      [30.3398, 76.8315],
      [30.7016, 76.8211],
      [31.3260, 75.5762],
      [31.6339, 74.8672]
    ]
  },
  {
    id: 'ir-nwr-rajasthan',
    mode: 'rail',
    name: 'Delhi – Jaipur – Ajmer – Jodhpur – Jaisalmer & Ahmedabad Desert Mainline',
    shortName: 'NWR Rajasthan Trunk',
    system: 'North Western Railway (NWR)',
    cityOrZone: 'NWR · North Western Railway',
    states: 'Delhi · Haryana · Rajasthan · Gujarat',
    colorHex: '#eab308',
    lengthKm: 1120,
    stationsCount: 44,
    activeTrains: 24,
    capacity: 36000,
    baseDensity: 66,
    keyStations: ['Delhi Sarai Rohilla', 'Gurugram', 'Jaipur', 'Ajmer', 'Jodhpur', 'Jaisalmer', 'Ahmedabad'],
    coords: [
      [28.6626, 77.1818],
      [26.9196, 75.7878],
      [26.4499, 74.6399],
      [26.2837, 73.0226],
      [26.9157, 70.9083]
    ]
  },
  {
    id: 'ir-lko-pat-ghy',
    mode: 'rail',
    name: 'Lucknow – Gorakhpur – Patna – New Jalpaiguri – Guwahati Gangetic–Brahmaputra Line',
    shortName: 'Gangetic–NE Mainline',
    system: 'NER · ECR · NFR',
    cityOrZone: 'NER / ECR / NFR',
    states: 'Uttar Pradesh · Bihar · West Bengal · Assam',
    colorHex: '#22c55e',
    lengthKm: 1350,
    stationsCount: 56,
    activeTrains: 34,
    capacity: 52000,
    baseDensity: 83,
    keyStations: ['Lucknow Charbagh', 'Gorakhpur Jn', 'Patna Jn', 'Katihar', 'New Jalpaiguri (NJP)', 'Guwahati (GHY)'],
    coords: [
      [26.8312, 80.9227],
      [26.7606, 83.3732],
      [25.6039, 85.1376],
      [26.6869, 88.4426],
      [26.1823, 91.7501]
    ]
  },
  {
    id: 'ir-nfr-northeast',
    mode: 'rail',
    name: 'Northeast Frontier Trunk (Guwahati – Lumding – Agartala / Silchar / Dibrugarh)',
    shortName: 'NFR Northeast Trunk',
    system: 'Northeast Frontier Railway (NFR)',
    cityOrZone: 'NFR · Northeast Frontier',
    states: 'Assam · Tripura · Nagaland · Arunachal Pradesh',
    colorHex: '#10b981',
    lengthKm: 860,
    stationsCount: 42,
    activeTrains: 18,
    capacity: 24000,
    baseDensity: 64,
    keyStations: ['Guwahati', 'Lumding', 'Dimapur', 'Dibrugarh', 'Silchar', 'Agartala'],
    coords: [
      [26.1823, 91.7501],
      [25.7524, 93.1731],
      [25.9046, 93.7294],
      [27.4728, 94.9120],
      [25.7524, 93.1731],
      [24.8333, 92.7789],
      [23.8103, 91.2816]
    ]
  },
  {
    id: 'ir-blr-hyd-pune',
    mode: 'rail',
    name: 'Deccan Trunk (KSR Bengaluru – Dharmavaram – Secunderabad – Kazipet / Pune)',
    shortName: 'Bengaluru–Hyderabad',
    system: 'South Western · South Central Railway (SWR · SCR)',
    cityOrZone: 'SWR / SCR',
    states: 'Karnataka · Andhra Pradesh · Telangana',
    colorHex: '#8b5cf6',
    lengthKm: 635,
    stationsCount: 24,
    activeTrains: 22,
    capacity: 33000,
    baseDensity: 71,
    keyStations: ['KSR Bengaluru (SBC)', 'Yelahanka', 'Dharmavaram', 'Kurnool City', 'Kacheguda', 'Secunderabad (SC)'],
    coords: [
      [12.9783, 77.5694],
      [14.4126, 77.7219],
      [15.8281, 78.0373],
      [17.4337, 78.5013]
    ]
  },
  {
    id: 'ir-sbc-mas-tvc',
    mode: 'rail',
    name: 'South India Peninsula Line (Chennai Central – Bengaluru – Coimbatore – Kochi – Kanyakumari)',
    shortName: 'Southern Peninsula Trunk',
    system: 'Southern Railway · South Western Railway (SR · SWR)',
    cityOrZone: 'SR · Southern Railway',
    states: 'Tamil Nadu · Karnataka · Kerala',
    colorHex: '#f43f5e',
    lengthKm: 980,
    stationsCount: 42,
    activeTrains: 30,
    capacity: 45000,
    baseDensity: 74,
    keyStations: ['Chennai Central', 'Katpadi', 'Salem', 'Coimbatore', 'Palakkad', 'Ernakulam', 'Kanyakumari'],
    coords: [
      [13.0827, 80.2707],
      [12.9698, 79.1380],
      [11.6643, 78.1460],
      [11.0018, 76.9628],
      [9.9697, 76.2896],
      [8.0883, 77.5385]
    ]
  },
  {
    id: 'ir-mumbai-suburban',
    mode: 'rail',
    name: 'Mumbai Suburban Railway (WR Churchgate–Virar & CR CSMT–Kalyan–Karjat/Kasara)',
    shortName: 'Mumbai Local (WR/CR)',
    system: 'Western & Central Railway Suburban',
    cityOrZone: 'WR / CR Suburban',
    states: 'Maharashtra',
    colorHex: '#ef4444',
    lengthKm: 465,
    stationsCount: 150,
    activeTrains: 185,
    capacity: 222000,
    baseDensity: 91,
    keyStations: ['Churchgate', 'Mumbai CSMT', 'Dadar', 'Bandra', 'Andheri', 'Thane', 'Kalyan', 'Virar'],
    coords: [
      [18.9355, 72.8273],
      [19.0176, 72.8428],
      [19.1197, 72.8464],
      [19.4559, 72.8113],
      [19.0176, 72.8428],
      [19.1860, 72.9759],
      [19.2403, 73.1305]
    ]
  },
  {
    id: 'ir-kolkata-suburban',
    mode: 'rail',
    name: 'Kolkata Suburban Railway (Howrah · Sealdah · Dankuni · Barasat · Baruipur)',
    shortName: 'Kolkata Suburban',
    system: 'Eastern & South Eastern Railway (ER · SER)',
    cityOrZone: 'ER / SER Suburban',
    states: 'West Bengal',
    colorHex: '#0284c7',
    lengthKm: 1250,
    stationsCount: 380,
    activeTrains: 120,
    capacity: 144000,
    baseDensity: 85,
    keyStations: ['Howrah (HWH)', 'Sealdah (SDAH)', 'Dum Dum', 'Bandel', 'Kharagpur', 'Baruipur'],
    coords: [
      [22.5839, 88.3425],
      [22.5663, 88.3712],
      [22.6212, 88.3929],
      [22.9277, 88.3788],
      [22.3460, 87.2320]
    ]
  },
  {
    id: 'ir-chennai-suburban',
    mode: 'rail',
    name: 'Chennai Suburban & MRTS (Moore Market – Tambaram – Chengalpattu / Arakkonam / Velachery)',
    shortName: 'Chennai Suburban',
    system: 'Southern Railway Suburban (SR)',
    cityOrZone: 'SR Suburban',
    states: 'Tamil Nadu',
    colorHex: '#f59e0b',
    lengthKm: 900,
    stationsCount: 250,
    activeTrains: 72,
    capacity: 86400,
    baseDensity: 76,
    keyStations: ['Chennai Central MMC', 'Egmore', 'Guindy', 'Tambaram', 'Velachery MRTS', 'Arakkonam'],
    coords: [
      [13.0827, 80.2707],
      [13.0091, 80.2131],
      [12.9249, 80.1173],
      [12.6918, 79.9765],
      [13.0827, 80.2707],
      [13.0837, 79.6699]
    ]
  },
  {
    id: 'ir-wcr-jbp-ngp',
    mode: 'rail',
    name: 'Central India East–West Link (Vadodara – Ahmedabad – Bhuj & Bhopal – Jabalpur – Varanasi)',
    shortName: 'WCR & Gujarat Mainline',
    system: 'West Central & Western Railway (WCR · WR)',
    cityOrZone: 'WCR / WR',
    states: 'Gujarat · Madhya Pradesh · Uttar Pradesh',
    colorHex: '#14b8a6',
    lengthKm: 1180,
    stationsCount: 46,
    activeTrains: 24,
    capacity: 36000,
    baseDensity: 68,
    keyStations: ['Bhuj', 'Ahmedabad', 'Indore', 'Bhopal', 'Itarsi', 'Jabalpur', 'Katni', 'Prayagraj'],
    coords: [
      [23.2419, 69.6669],
      [23.0258, 72.6014],
      [22.7196, 75.8577],
      [23.2689, 77.4126],
      [23.1686, 79.9339],
      [25.4358, 81.8463]
    ]
  }
];

export const ALL_INDIA_TRANSIT_LINES: IndiaTransitLine[] = [
  ...INDIA_METRO_LINES,
  ...INDIA_RAILWAY_LINES
];

export const ALL_METRO_LINES: IndiaTransitLine[] = [
  ...INDIA_METRO_LINES,
  ...INTERNATIONAL_METRO_LINES
];

export const ALL_RAILWAY_LINES: IndiaTransitLine[] = [
  ...INDIA_RAILWAY_LINES,
  ...INTERNATIONAL_RAILWAY_LINES
];

export const ALL_TRANSIT_LINES: IndiaTransitLine[] = [
  ...ALL_METRO_LINES,
  ...ALL_RAILWAY_LINES
];

