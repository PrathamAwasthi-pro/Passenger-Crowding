import { ALL_AIRPORTS, CITIES, type GtfsFeed } from '../data/transitData';
import { ALL_METRO_LINES, ALL_RAILWAY_LINES, type IndiaTransitLine } from '../data/metroRailNetwork';
import {
  getAirportCrowd,
  getGtfsFeedCrowd,
  getTransitLineCrowd,
  scaleDensity
} from './crowdMath';

export interface VoiceMatchTarget {
  id: string;
  label: string;
  subtitle: string;
  kind: 'airport' | 'metro' | 'train' | 'gtfs';
  scope: 'india' | 'international';
  pct: number;
  cityId?: string;
  iata?: string;
  line?: IndiaTransitLine;
  feed?: GtfsFeed;
  score: number;
  matchReason: string;
}

interface SearchableEntry {
  target: Omit<VoiceMatchTarget, 'score' | 'matchReason'>;
  primaryTerms: string[];
  secondaryTerms: string[];
  stationTerms: string[];
}

const SPOKEN_CITY_ALIASES: Record<string, string[]> = {
  delhi: ['new delhi', 'dilli', 'del', 'igi', 'indira gandhi', 'rajiv chowk', 'connaught place', 'ndls'],
  mumbai: ['bombay', 'bom', 'chhatrapati shivaji', 'csmia', 'csmt', 'cst', 'dadar', 'bandra', 'andheri', 'mumbai central'],
  bengaluru: ['bangalore', 'blr', 'kempegowda', 'majestic', 'ksr', 'whitefield', 'indiranagar'],
  chennai: ['madras', 'maa', 'anna international', 'mgr central', 'chennai central', 'tambaram', 'guindy'],
  kolkata: ['calcutta', 'ccu', 'netaji subhash', 'dum dum', 'howrah', 'esplanade', 'sealdah', 'hwh'],
  hyderabad: ['hyd', 'rajiv gandhi', 'shamshabad', 'secunderabad', 'ameerpet', 'hitech city', 'raidurg'],
  ahmedabad: ['amd', 'sardar vallabhbhai', 'kalupur', 'sabarmati'],
  pune: ['pnq', 'lohegaon', 'shivajinagar', 'pune junction'],
  jaipur: ['jai', 'sanganer', 'sindhi camp'],
  kochi: ['cochin', 'cok', 'nedumbassery', 'ernakulam', 'aluva'],
  lucknow: ['lko', 'chaudhary charan singh', 'charbagh'],
  goa: ['goi', 'mopa', 'dabolim', 'panaji']
};

const AIRPORT_ALIASES: Record<string, string[]> = {
  DEL: ['igi', 'indira gandhi', 'delhi airport', 'palam', 'new delhi airport'],
  BOM: ['csmia', 'chhatrapati shivaji', 'mumbai airport', 'bombay airport', 'sahar'],
  BLR: ['kempegowda', 'bangalore airport', 'bengaluru airport', 'devanahalli'],
  HYD: ['rajiv gandhi', 'shamshabad', 'hyderabad airport'],
  MAA: ['chennai airport', 'madras airport', 'meenambakkam'],
  CCU: ['netaji', 'dum dum', 'kolkata airport', 'calcutta airport'],
  COK: ['cochin airport', 'kochi airport', 'nedumbassery'],
  AMD: ['ahmedabad airport', 'sardar patel', 'sardar vallabhbhai'],
  PNQ: ['pune airport', 'lohegaon'],
  GOI: ['dabolim', 'goa airport'],
  GOX: ['mopa', 'manohar international'],
  JAI: ['jaipur airport', 'sanganer'],
  LKO: ['lucknow airport', 'amausi', 'chaudhary charan singh'],
  DXB: ['dubai airport', 'dubai'],
  LHR: ['heathrow', 'london heathrow', 'london'],
  SIN: ['changi', 'singapore airport', 'singapore'],
  HND: ['haneda', 'tokyo haneda'],
  NRT: ['narita', 'tokyo narita'],
  JFK: ['kennedy', 'jfk', 'new york airport']
};

const FILLER_PATTERN =
  /\b(please|show|me|open|go|to|jump|take|check|find|search|what|is|the|live|crowd|crowded|status|at|of|in|for|how|busy|now|right|people|count|lens)\b/g;

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripFillers(normalized: string): string {
  const stripped = normalized.replace(FILLER_PATTERN, ' ').replace(/\s+/g, ' ').trim();
  return stripped || normalized;
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j += 1) prev[j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j += 1) prev[j] = curr[j];
  }
  return prev[b.length];
}

function tokenSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (b.startsWith(a) || a.startsWith(b)) {
    const ratio = Math.min(a.length, b.length) / Math.max(a.length, b.length);
    return 0.72 + ratio * 0.25;
  }
  if (Math.min(a.length, b.length) >= 4) {
    const dist = levenshtein(a, b);
    const maxLen = Math.max(a.length, b.length);
    const sim = 1 - dist / maxLen;
    if (sim >= 0.68) return sim * 0.92;
  }
  return 0;
}

function scoreQueryAgainstTerms(query: string, terms: string[]): { score: number; term: string } {
  let bestScore = 0;
  let bestTerm = '';
  const qTokens = query.split(' ').filter(Boolean);

  for (const raw of terms) {
    const term = normalizeText(raw);
    if (!term) continue;
    if (query === term) return { score: 1, term: raw };

    let score = 0;
    if (term.includes(query) && query.length >= 3) {
      const ratio = query.length / term.length;
      score = Math.max(score, 0.78 + Math.min(0.18, ratio * 0.22));
    } else if (query.includes(term) && term.length >= 3) {
      const ratio = term.length / query.length;
      score = Math.max(score, 0.72 + Math.min(0.2, ratio * 0.2));
    } else {
      const tTokens = term.split(' ').filter(Boolean);
      if (qTokens.length > 0 && tTokens.length > 0) {
        let hitSum = 0;
        for (const qt of qTokens) {
          let maxSim = 0;
          for (const tt of tTokens) {
            maxSim = Math.max(maxSim, tokenSimilarity(qt, tt));
          }
          hitSum += maxSim;
        }
        const avg = hitSum / qTokens.length;
        if (avg >= 0.62) {
          score = Math.max(score, avg * 0.88);
        }
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestTerm = raw;
    }
  }

  return { score: bestScore, term: bestTerm };
}

function buildSearchIndex(
  gtfsFeeds: GtfsFeed[],
  crowdMultiplier: number,
  tickPhase: number
): SearchableEntry[] {
  const entries: SearchableEntry[] = [];

  // Airports (domestic + international)
  ALL_AIRPORTS.forEach(ap => {
    const cr = getAirportCrowd(ap, crowdMultiplier);
    const aliases = AIRPORT_ALIASES[ap.iata.toUpperCase()] || [];
    entries.push({
      target: {
        id: `ap:${ap.iata}`,
        label: `${ap.name} (${ap.iata})`,
        subtitle: `${ap.city}, ${ap.country || ap.state} · Airport`,
        kind: 'airport',
        scope: ap.scope === 'international' ? 'international' : 'india',
        pct: cr.pct,
        iata: ap.iata
      },
      primaryTerms: [ap.iata, ap.name, `${ap.city} airport`, ...aliases],
      secondaryTerms: [ap.city, ap.state, ap.country || ''].filter(Boolean),
      stationTerms: []
    });
  });

  // City metro & railway primary hubs
  CITIES.forEach(c => {
    const aliases = SPOKEN_CITY_ALIASES[c.id] || [];
    if (c.metro) {
      const avg = Math.round(
        c.metro.vehicles.reduce((s, v) => s + scaleDensity(v[5], crowdMultiplier), 0) /
          Math.max(1, c.metro.vehicles.length)
      );
      entries.push({
        target: {
          id: `city:${c.id}:metro`,
          label: c.metro.name,
          subtitle: `${c.name} · ${c.metro.system}`,
          kind: 'metro',
          scope: 'india',
          pct: avg,
          cityId: c.id
        },
        primaryTerms: [c.metro.name, c.metro.short, `${c.name} metro`],
        secondaryTerms: [c.name, c.metro.system, c.metro.area, ...aliases],
        stationTerms: [c.metro.name]
      });
    }
    if (c.rail) {
      const avg = Math.round(
        c.rail.vehicles.reduce((s, v) => s + scaleDensity(v[5], crowdMultiplier), 0) /
          Math.max(1, c.rail.vehicles.length)
      );
      entries.push({
        target: {
          id: `city:${c.id}:train`,
          label: `${c.rail.name} (${c.rail.code})`,
          subtitle: `${c.name} · Railway Station`,
          kind: 'train',
          scope: 'india',
          pct: avg,
          cityId: c.id
        },
        primaryTerms: [c.rail.name, c.rail.code, `${c.name} railway station`, `${c.name} train station`, `${c.name} station`],
        secondaryTerms: [c.name, c.rail.area, ...aliases],
        stationTerms: [c.rail.name, c.rail.code]
      });
    }
  });

  // Metro lines + individual stations along each line
  ALL_METRO_LINES.forEach(line => {
    const cr = getTransitLineCrowd(line, crowdMultiplier, tickPhase);
    entries.push({
      target: {
        id: `ml:${line.id}`,
        label: line.name,
        subtitle: `${line.cityOrZone} · ${line.system}`,
        kind: 'metro',
        scope: line.scope === 'international' ? 'international' : 'india',
        pct: cr.pct,
        line
      },
      primaryTerms: [line.name, line.shortName],
      secondaryTerms: [line.cityOrZone, line.system],
      stationTerms: line.keyStations || []
    });
  });

  // Railway corridors + key stations along each corridor
  ALL_RAILWAY_LINES.forEach(line => {
    const cr = getTransitLineCrowd(line, crowdMultiplier, tickPhase);
    entries.push({
      target: {
        id: `rl:${line.id}`,
        label: line.name,
        subtitle: `${line.system} · ${line.states}`,
        kind: 'train',
        scope: line.scope === 'international' ? 'international' : 'india',
        pct: cr.pct,
        line
      },
      primaryTerms: [line.name, line.shortName],
      secondaryTerms: [line.system, line.states],
      stationTerms: line.keyStations || []
    });
  });

  // GTFS bus networks
  gtfsFeeds.forEach(f => {
    const cr = getGtfsFeedCrowd(f, crowdMultiplier, tickPhase);
    entries.push({
      target: {
        id: `bus:${f.id}`,
        label: f.name,
        subtitle: `${cr.city} · Bus Network`,
        kind: 'gtfs',
        scope: f.scope === 'international' ? 'international' : 'india',
        pct: cr.pct,
        feed: f
      },
      primaryTerms: [f.name, `${cr.city} bus`],
      secondaryTerms: [cr.city, f.agency, cr.state],
      stationTerms: []
    });
  });

  return entries;
}

export function matchSpokenTranscript(
  transcript: string,
  gtfsFeeds: GtfsFeed[],
  crowdMultiplier: number,
  tickPhase: number,
  maxResults = 6
): VoiceMatchTarget[] {
  const norm = normalizeText(transcript);
  if (!norm) return [];
  const clean = stripFillers(norm);
  const queryWantsAirport = /\b(airport|flight|terminal|fly|flying)\b/.test(norm);
  const queryWantsTrain = /\b(train|rail|railway|junction|express)\b/.test(norm);
  const queryWantsMetro = /\b(metro|subway|line)\b/.test(norm);
  const queryWantsBus = /\b(bus|gtfs|shuttle)\b/.test(norm);

  const index = buildSearchIndex(gtfsFeeds, crowdMultiplier, tickPhase);
  const matches: VoiceMatchTarget[] = [];

  for (const entry of index) {
    const p1 = scoreQueryAgainstTerms(clean, entry.primaryTerms);
    const pRaw = clean !== norm ? scoreQueryAgainstTerms(norm, entry.primaryTerms) : { score: 0, term: '' };
    const st = scoreQueryAgainstTerms(clean, entry.stationTerms);
    const sec = scoreQueryAgainstTerms(clean, entry.secondaryTerms);

    const bestPrimary = p1.score >= pRaw.score ? p1 : pRaw;
    let score = Math.max(bestPrimary.score, st.score * 0.96, sec.score * 0.85);
    let reason = bestPrimary.score >= st.score && bestPrimary.score >= sec.score
      ? bestPrimary.term
      : st.score >= sec.score
      ? `Station: ${st.term}`
      : sec.term;

    if (score < 0.56) continue;

    // Gentle mode intent bonus when user explicitly says "airport", "metro", "train", or "bus"
    if (queryWantsAirport && entry.target.kind === 'airport') score = Math.min(1, score + 0.08);
    if (queryWantsTrain && entry.target.kind === 'train') score = Math.min(1, score + 0.08);
    if (queryWantsMetro && entry.target.kind === 'metro') score = Math.min(1, score + 0.08);
    if (queryWantsBus && entry.target.kind === 'gtfs') score = Math.min(1, score + 0.08);

    // Prefer India domestic hubs slightly on ties
    if (entry.target.scope === 'india') score = Math.min(1, score + 0.015);

    matches.push({
      ...entry.target,
      score: Number(score.toFixed(3)),
      matchReason: reason || entry.target.label
    });
  }

  // Deduplicate exact label + kind combos keeping highest score
  const seen = new Set<string>();
  return matches
    .sort((a, b) => b.score - a.score)
    .filter(m => {
      const key = `${m.kind}:${m.label.toLowerCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, maxResults);
}

export function shouldAutoJump(matches: VoiceMatchTarget[]): boolean {
  if (matches.length === 0) return false;
  const top = matches[0];
  if (top.score >= 0.92) return true;
  if (matches.length === 1 && top.score >= 0.68) return true;
  const second = matches[1];
  return top.score >= 0.78 && top.score - second.score >= 0.1;
}
