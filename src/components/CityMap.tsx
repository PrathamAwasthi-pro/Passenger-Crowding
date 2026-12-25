import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Layers, MapPinned } from 'lucide-react';
import {
  ALL_AIRPORTS,
  CITIES,
  NET_SEED_AIRPORTS,
  RCK,
  RCK_GATES,
  type GtfsFeed,
  type HubConfig,
  type HubKey,
  type LiveAircraft
} from '../data/transitData';
import {
  ALL_METRO_LINES,
  ALL_RAILWAY_LINES,
  ALL_TRANSIT_LINES,
  type IndiaTransitLine
} from '../data/metroRailNetwork';
import {
  computeHubHeadcount,
  computeMapEntityCrowd,
  formatCount,
  getAirportCrowd,
  getGtfsFeedCrowd,
  getTransitLineCrowd,
  netHash,
  scaleDensity
} from '../utils/crowdMath';
import { StationLevelsSvg } from './StationLevelsSvg';
import { MapViewSwitcher } from './MapViewSwitcher';
import { MapLibre3DView } from './MapLibre3DView';
import {
  DEFAULT_PERSPECTIVE,
  computePerspectiveTransform,
  createBasemapLayer,
  isImageryStyle,
  type BaseTileStyle,
  type MapViewMode,
  type PerspectiveState
} from '../utils/mapViews';

interface CityMapProps {
  currentHub: HubKey;
  cityId: string;
  hub: HubConfig;
  allHubs: Record<HubKey, HubConfig>;
  crowdMultiplier: number;
  heatmapEnabled?: boolean;
  heatmapHourLabel?: string;
  tickPhase?: number;
  isDark: boolean;
  aircraft: LiveAircraft[] | null;
  gtfsFeeds: GtfsFeed[];
  activeGtfsFeed: GtfsFeed;
  indiaMode: boolean;
  worldMode?: boolean;
  selectedAirportIata?: string;
  selectedLine?: IndiaTransitLine | null;
  lineFocusTick?: number;
  onSelectAirport?: (iata: string) => void;
  onSelectLine?: (line: IndiaTransitLine) => void;
  onSetIndiaMode: (v: boolean) => void;
  onSetWorldMode?: (v: boolean) => void;
}

interface OsmElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
  geometry?: { lat: number; lon: number }[];
  members?: { type: string; ref: number; role?: string; geometry?: { lat: number; lon: number }[] }[];
}

const INDIA_BOUNDS: L.LatLngBoundsExpression = [
  [6.4, 68.0],
  [35.8, 97.6]
];

const WORLD_BOUNDS: L.LatLngBoundsExpression = [
  [-45, -135],
  [62, 160]
];

const NET_Z = { aptName: 5, stnHover: 6, metroLbl: 10, stnLbl: 10, railMain: 6, railAll: 9 };
const METRO_COLORS = ['#ef4444', '#3b82f6', '#eab308', '#22c55e', '#a855f7', '#f97316', '#06b6d4', '#ec4899', '#84cc16', '#14b8a6'];
const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter'
];

const RCK_NEIGHBOURS = {
  yellow: [
    { name: 'New Delhi', ll: [28.643, 77.2215] as [number, number] },
    { name: 'Patel Chowk', ll: [28.6229, 77.214] as [number, number] }
  ],
  blue: [
    { name: 'Ramakrishna Ashram Marg', ll: [28.6392, 77.2085] as [number, number] },
    { name: 'Barakhamba Road', ll: [28.6298, 77.2244] as [number, number] }
  ]
};

const FALLBACK_TILE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><rect width="256" height="256" fill="none"/><path d="M 0 64 H 256 M 0 128 H 256 M 0 192 H 256 M 64 0 V 256 M 128 0 V 256 M 192 0 V 256" stroke="#334155" stroke-opacity="0.22" stroke-width="1"/></svg>'
  );

const SUB_MAPS: Record<HubKey, { id: string; label: string }[]> = {
  metro: [
    { id: 'station', label: 'Station & gates' },
    { id: 'lines', label: 'Lines' },
    { id: 'fare', label: 'Fare zones' }
  ],
  train: [
    { id: 'station', label: 'Station' },
    { id: 'platforms', label: 'Platforms' },
    { id: 'catchment', label: 'Catchment' }
  ],
  airport: [
    { id: 'terminals', label: 'Terminals' },
    { id: 'airspace', label: 'Airspace' },
    { id: 'access', label: 'Road & Metro' }
  ],
  gtfs: [
    { id: 'corridors', label: 'Corridors' },
    { id: 'depots', label: 'Depots & Hubs' },
    { id: 'crowding', label: 'Fleet Load' }
  ]
};

function escapeHtml(t: unknown): string {
  return String(t ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function bearingPoint(b: number, m: number): [number, number] {
  const r = (b * Math.PI) / 180;
  return [
    RCK.lat + (m * Math.cos(r)) / 111320,
    RCK.lon + (m * Math.sin(r)) / (111320 * Math.cos((RCK.lat * Math.PI) / 180))
  ];
}

function isMetroStn(t: Record<string, string>) {
  return /^(subway|light_rail|monorail)$/.test(t.station || '') || t.subway === 'yes';
}

function netName(t: Record<string, string>) {
  return t['name:en'] || t.name || t.ref || '';
}

function lineColour(t: Record<string, string>) {
  const s = `${t.colour || ''} ${t.name || ''} ${t.ref || ''}`.toLowerCase();
  if (/yellow|#ff0|#fc0|#ffd|#ffcc|#ffff/.test(s)) return '#facc15';
  if (/blue|#00f|#0055|#2b6|#3b8/.test(s)) return '#3b82f6';
  return t.colour && /^#?[0-9a-f]{3,6}$/i.test(t.colour) ? (t.colour[0] === '#' ? t.colour : `#${t.colour}`) : '#a78bfa';
}

async function queryOverpass(query: string, signal?: AbortSignal): Promise<OsmElement[]> {
  let lastErr: unknown;
  for (const url of OVERPASS_ENDPOINTS) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 18000);
    if (signal) signal.addEventListener('abort', () => ctl.abort(), { once: true });
    try {
      const res = await fetch(url, {
        method: 'POST',
        body: `data=${encodeURIComponent(query)}`,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        signal: ctl.signal
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      clearTimeout(timer);
      return (json.elements || []) as OsmElement[];
    } catch (err) {
      clearTimeout(timer);
      lastErr = err;
      if (signal?.aborted) throw err;
    }
  }
  throw lastErr;
}

export const CityMap: React.FC<CityMapProps> = ({
  currentHub,
  cityId,
  hub,
  crowdMultiplier,
  heatmapEnabled = true,
  heatmapHourLabel,
  tickPhase = 0,
  isDark,
  aircraft,
  gtfsFeeds,
  activeGtfsFeed,
  indiaMode,
  worldMode = false,
  selectedAirportIata,
  selectedLine = null,
  lineFocusTick = 0,
  onSelectAirport,
  onSelectLine,
  onSetIndiaMode,
  onSetWorldMode
}) => {
  const mapElRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.Layer | null>(null);
  const outlineLayerRef = useRef<L.LayerGroup | null>(null);
  const hubLayerRef = useRef<L.LayerGroup | null>(null);
  const customPinLayerRef = useRef<L.LayerGroup | null>(null);
  const canvasRef = useRef<L.Canvas | null>(null);
  const popupOpenRef = useRef(false);

  const netLayersRef = useRef<{
    heatmap: L.LayerGroup;
    railLines: L.LayerGroup;
    metroLines: L.LayerGroup;
    railStn: L.LayerGroup;
    metroStn: L.LayerGroup;
    airports: L.LayerGroup;
    gtfs: L.LayerGroup;
  } | null>(null);

  const netStoreRef = useRef<{
    airports: Map<string, OsmElement>;
    metro: Map<string, OsmElement>;
    metroStn: Map<string, OsmElement>;
    railStn: Map<string, OsmElement>;
    cells: Record<string, boolean>;
    errAt: Record<string, number>;
    loading: boolean;
    rail: { lines: OsmElement[] | null; box: L.LatLngBounds | null; tier: string; ctl: AbortController | null; busy: boolean };
  }>({
    airports: new Map(),
    metro: new Map(),
    metroStn: new Map(),
    railStn: new Map(),
    cells: {},
    errAt: {},
    loading: false,
    rail: { lines: null, box: null, tier: '', ctl: null, busy: false }
  });

  const rckRef = useRef<{
    layer: L.LayerGroup | null;
    control: L.Control.Layers | null;
    gates: Record<number, L.Marker>;
    source: 'none' | 'fallback' | 'osm';
    loading: boolean;
    els: OsmElement[] | null;
  }>({
    layer: null,
    control: null,
    gates: {},
    source: 'none',
    loading: false,
    els: null
  });

  const [metroView, setMetroView] = useState<'map' | 'levels'>('map');
  const [levelFocus, setLevelFocus] = useState<string>('all');
  const [subMapByHub, setSubMapByHub] = useState<Record<HubKey, string>>({
    metro: 'station',
    train: 'station',
    airport: 'terminals',
    gtfs: 'corridors'
  });
  const [mapView, setMapView] = useState<MapViewMode>('roadmap');
  const [perspectiveBase, setPerspectiveBase] = useState<BaseTileStyle>('roadmap');
  const [perspective, setPerspective] = useState<PerspectiveState>(DEFAULT_PERSPECTIVE);
  const [useWebgl3d, setUseWebgl3d] = useState(false);
  const [mapCenter, setMapCenter] = useState<[number, number]>([20.5937, 78.9629]);
  const [mapZoom, setMapZoom] = useState<number>(5);
  const [tileFallbackOsm, setTileFallbackOsm] = useState(false);
  const [netOn, setNetOn] = useState({
    airports: true,
    metro: true,
    rail: true,
    stations: true,
    gtfs: true,
    crowd: true,
    heatmap: true
  });
  const [netStatus, setNetStatus] = useState<string>('');
  const [rckNote, setRckNote] = useState<string>('');
  const [rckBadge, setRckBadge] = useState<string>('OSM + schematic');
  const [subNote, setSubNote] = useState<string>('');
  const [mapError, setMapError] = useState<string | null>(null);

  const hubRef = useRef(hub);
  hubRef.current = hub;
  const crowdMultRef = useRef(crowdMultiplier);
  crowdMultRef.current = crowdMultiplier;
  const isDarkRef = useRef(isDark);
  isDarkRef.current = isDark;
  const netOnRef = useRef(netOn);
  netOnRef.current = netOn;
  const indiaModeRef = useRef(indiaMode);
  indiaModeRef.current = indiaMode;
  const worldModeRef = useRef(worldMode);
  worldModeRef.current = worldMode;
  const gtfsFeedsRef = useRef(gtfsFeeds);
  gtfsFeedsRef.current = gtfsFeeds;
  const activeGtfsIdRef = useRef(activeGtfsFeed.id);
  activeGtfsIdRef.current = activeGtfsFeed.id;
  const currentHubRef = useRef(currentHub);
  currentHubRef.current = currentHub;
  const selectedAirportIataRef = useRef(selectedAirportIata || '');
  selectedAirportIataRef.current = selectedAirportIata || '';
  const selectedLineIdRef = useRef(selectedLine?.id || '');
  selectedLineIdRef.current = selectedLine?.id || '';
  const tickPhaseRef = useRef(tickPhase);
  tickPhaseRef.current = tickPhase;
  const heatmapEnabledPropRef = useRef(heatmapEnabled);
  heatmapEnabledPropRef.current = heatmapEnabled;
  const onSelectAirportRef = useRef(onSelectAirport);
  onSelectAirportRef.current = onSelectAirport;
  const onSelectLineRef = useRef(onSelectLine);
  onSelectLineRef.current = onSelectLine;
  const unmountAbortRef = useRef<AbortController | null>(null);

  const isDelhiMetro = currentHub === 'metro' && cityId === 'delhi';
  const activeSub = subMapByHub[currentHub] || SUB_MAPS[currentHub][0].id;

  const updateNetStatusText = () => {
    const map = mapRef.current;
    const store = netStoreRef.current;
    if (!map) return;
    let z = 5;
    try {
      z = map.getZoom();
    } catch {
      return;
    }
    const on = netOnRef.current;
    const bits: string[] = [];
    if (on.airports) bits.push(`${Math.max(store.airports.size, NET_SEED_AIRPORTS.length)} airports`);
    if (on.metro) bits.push(`${ALL_METRO_LINES.length} metro lines${store.metroStn.size ? ` · ${store.metroStn.size} stations` : ''}`);
    if (on.rail) bits.push(`${ALL_RAILWAY_LINES.length} railway lines`);
    if (on.stations && store.railStn.size) bits.push(`${store.railStn.size} train stations`);
    if (on.gtfs) bits.push(`${gtfsFeedsRef.current.length} bus networks`);
    let msg = bits.join(' · ');
    const done = Object.keys(store.cells).length;
    if (store.loading || store.rail.busy) {
      msg = `Loading nearby stations${done ? ` (${done} areas)` : ''}… ${msg}`;
    } else if (on.rail && z < NET_Z.railAll) {
      msg += ' · Zoom in to see local stations & street-level tracks';
    }
    if (z < NET_Z.stnLbl) msg += ' · Click any line or dot to check people counts';
    setNetStatus(msg.trim());
  };

  const renderNetworkLayers = () => {
    const map = mapRef.current;
    const layers = netLayersRef.current;
    const cv = canvasRef.current;
    if (!map || !layers || !cv) return;

    let z = 5;
    let vb: L.LatLngBounds;
    try {
      z = map.getZoom();
      vb = map.getBounds().pad(0.35);
    } catch {
      return;
    }

    const dark = isDarkRef.current;
    const on = netOnRef.current;
    const mult = crowdMultRef.current;
    const store = netStoreRef.current;

    Object.values(layers).forEach(g => g.clearLayers());

    const pos = (e: OsmElement) => e.center || (e.lat != null && e.lon != null ? { lat: e.lat, lon: e.lon } : null);
    const inView = (ll: { lat: number; lon: number } | null) => !!ll && vb.contains([ll.lat, ll.lon]);
    const row = (k: string, v?: string) => (v ? `<br><span style="color:#94a3b8">${k}: ${escapeHtml(v)}</span>` : '');
    const crowdPopupHtml = (c: ReturnType<typeof computeMapEntityCrowd>, kind: 'airport' | 'metro' | 'rail') => {
      const seatLbl = kind === 'airport' ? 'Next flight seats' : kind === 'metro' ? 'Next train seats' : 'Next train berths/seats';
      return (
        `<br><b style="color:${c.col}">${c.level} · ${c.pct}% crowded</b>` +
        `<br><b>${formatCount(c.people)} of ${formatCount(c.cap)} people</b>` +
        `<br>${seatLbl}: ${formatCount(c.seatsOcc)}/${formatCount(c.seats)} occupied (${c.sp}%)`
      );
    };

    // Crowd Heatmap Halos (rendered under markers and lines)
    if (on.heatmap && heatmapEnabledPropRef.current) {
      const heatColor = (pct: number) =>
        pct >= 80 ? '#ef4444' : pct >= 60 ? '#f97316' : pct >= 40 ? '#eab308' : '#10b981';
      const baseRadiusM = z <= 5 ? 95000 : z <= 7 ? 42000 : z <= 10 ? 12000 : z <= 13 ? 3500 : 850;
      const drawn = new Set<string>();
      const addHalo = (lat: number, lon: number, pct: number, weight = 1) => {
        const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
        if (drawn.has(key) || !inView({ lat, lon })) return;
        drawn.add(key);
        const col = heatColor(pct);
        const intensity = Math.max(0.28, Math.min(1, pct / 100));
        L.circle([lat, lon], {
          renderer: cv,
          radius: baseRadiusM * weight * (0.75 + intensity * 0.6),
          stroke: false,
          fillColor: col,
          fillOpacity: dark ? 0.14 + intensity * 0.16 : 0.12 + intensity * 0.14,
          interactive: false
        }).addTo(layers.heatmap);
        L.circle([lat, lon], {
          renderer: cv,
          radius: baseRadiusM * weight * 0.45 * (0.75 + intensity * 0.5),
          stroke: false,
          fillColor: col,
          fillOpacity: dark ? 0.18 + intensity * 0.2 : 0.15 + intensity * 0.18,
          interactive: false
        }).addTo(layers.heatmap);
      };

      CITIES.forEach(c => {
        if (c.metro) {
          const avg = Math.round(
            c.metro.vehicles.reduce((s, v) => s + scaleDensity(v[5], mult), 0) / Math.max(1, c.metro.vehicles.length)
          );
          addHalo(c.metro.coords[0], c.metro.coords[1], avg, 1.2);
        }
        if (c.rail) {
          const avg = Math.round(
            c.rail.vehicles.reduce((s, v) => s + scaleDensity(v[5], mult), 0) / Math.max(1, c.rail.vehicles.length)
          );
          addHalo(c.rail.coords[0], c.rail.coords[1], avg, 1.05);
        }
      });

      ALL_AIRPORTS.forEach(ap => {
        const cr = getAirportCrowd(ap, mult);
        addHalo(ap.lat, ap.lon, cr.pct, 0.95);
      });

      gtfsFeedsRef.current.forEach(f => {
        if (f.center?.length === 2) {
          const cr = getGtfsFeedCrowd(f, mult, tickPhaseRef.current);
          addHalo(f.center[0], f.center[1], cr.pct, 0.9);
        }
      });
    }

    // Airports
    if (on.airports) {
      const have = new Set<string>();
      store.airports.forEach(e => {
        if (e.tags?.iata) have.add(e.tags.iata);
      });
      const seedEls: OsmElement[] = NET_SEED_AIRPORTS.filter(a => !have.has(a[0])).map(a => ({
        type: 'node',
        id: netHash(a[0]),
        lat: a[2],
        lon: a[3],
        tags: { iata: a[0], name: a[1] }
      }));

      const airportMetaByIata = new Map(ALL_AIRPORTS.map(a => [a.iata, a]));

      [...store.airports.values(), ...seedEls].forEach(e => {
        const t = e.tags || {};
        const ll = pos(e);
        if (!inView(ll) || !ll) return;
        const nm = netName(t);
        const iata = (t.iata || '').toUpperCase();
        const meta = airportMetaByIata.get(iata);
        const apCrowd = meta ? getAirportCrowd(meta, mult) : null;
        const c = on.crowd
          ? apCrowd
            ? {
                pct: apCrowd.pct,
                level: apCrowd.style.word,
                col: apCrowd.style.hex,
                people: apCrowd.people,
                cap: apCrowd.capacity,
                seatsOcc: Math.round((apCrowd.pct / 100) * 186),
                seats: 186,
                sp: apCrowd.pct
              }
            : computeMapEntityCrowd(String(e.type) + e.id, 'airport', mult, iata)
          : null;
        const isActiveAirport = currentHubRef.current === 'airport' && selectedAirportIataRef.current === iata;
        const sizePx = isActiveAirport ? 26 : z <= 5 ? 18 : 22;
        const icon = L.divIcon({
          className: '',
          html: `<div class="net-apt" style="width:${sizePx}px;height:${sizePx}px;font-size:${z <= 5 && !isActiveAirport ? 10 : 12}px;${
            c ? `background:${c.col};box-shadow:0 0 0 ${isActiveAirport ? '4px #ec4899' : `2px ${c.col}55`}` : ''
          }">✈</div>`,
          iconSize: [sizePx, sizePx],
          iconAnchor: [sizePx / 2, sizePx / 2],
          popupAnchor: [0, -10]
        });
        const fastLbl = meta?.scope === 'international' ? 'e-Passport' : 'DigiYatra';
        const waitHtml = apCrowd
          ? `<br><span style="color:#94a3b8">Security queue: ~${apCrowd.generalSecWaitMin} min · ${fastLbl}: ~${apCrowd.digiyatraWaitMin} min</span>`
          : '';
        const actionHtml = meta
          ? `<br><button type="button" data-airport-select="${escapeHtml(iata)}" style="margin-top:6px;padding:4px 8px;border-radius:6px;background:#db2777;color:#fff;font-size:11px;font-weight:700;border:none;cursor:pointer;">Inspect terminal crowding →</button>`
          : '';
        const locStr = meta ? `${meta.city}, ${meta.country || meta.state}` : '';
        const mk = L.marker([ll.lat, ll.lon], { icon })
          .addTo(layers.airports)
          .bindPopup(
            `<b>${escapeHtml(nm)}</b>${locStr ? `<br><span style="color:#94a3b8">${escapeHtml(locStr)}</span>` : ''}${row('IATA', iata)}${row('ICAO', t.icao)}${c ? crowdPopupHtml(c, 'airport') : ''}${waitHtml}${actionHtml}`
          );
        const label = (z >= NET_Z.aptName || isActiveAirport ? `${nm} (${iata})` : iata) + (c ? ` · ${formatCount(c.people)} ppl (${c.pct}%)` : '');
        if (label) {
          mk.bindTooltip(escapeHtml(label), {
            permanent: z >= 7 || isActiveAirport,
            direction: 'right',
            offset: [8, 0],
            className: 'stn-label',
            opacity: 0.95
          });
        }
      });
    }

    // Built-in India & International Metro Lines + Overpass detailed metro relations & stations
    if (on.metro) {
      ALL_METRO_LINES.forEach(line => {
        const cr = getTransitLineCrowd(line, mult, tickPhaseRef.current);
        const isSel = selectedLineIdRef.current === line.id;
        const strokeCol = on.crowd && !isSel ? cr.style.hex : line.colorHex;
        const poly = L.polyline(line.coords, {
          color: isSel ? '#ec4899' : strokeCol,
          weight: isSel ? 6 : z >= 9 ? 4.2 : 2.8,
          opacity: isSel ? 1 : 0.9
        })
          .addTo(layers.metroLines)
          .bindPopup(
            `<b>${escapeHtml(line.name)}</b>` +
              `<br><span style="color:#94a3b8">${escapeHtml(line.cityOrZone)} · ${escapeHtml(line.system)} · ${line.lengthKm} km</span>` +
              `<br><b style="color:${cr.style.hex}">${cr.style.word} · ${cr.pct}% crowded</b>` +
              `<br><b>${formatCount(cr.people)} of ${formatCount(cr.capacity)} people</b> (${line.activeTrains} trains · ~${formatCount(cr.avgPerTrain)} ppl/train)` +
              `<br><button type="button" data-line-select="${escapeHtml(line.id)}" style="margin-top:6px;padding:4px 8px;border-radius:6px;background:#db2777;color:#fff;font-size:11px;font-weight:700;border:none;cursor:pointer;">Inspect line crowding →</button>`
          );

        if (isSel || z >= 10) {
          poly.bindTooltip(`${line.shortName} · ${formatCount(cr.people)} ppl (${cr.pct}%)`, {
            permanent: isSel,
            sticky: true,
            className: 'stn-label'
          });
        }

        if (isSel || z >= 9) {
          line.coords.forEach((pt, idx) => {
            if (!inView({ lat: pt[0], lon: pt[1] })) return;
            const stName = line.keyStations[idx] || `${line.shortName} Hub ${idx + 1}`;
            L.circleMarker(pt, {
              renderer: cv,
              radius: isSel ? 5 : 3.5,
              color: '#ffffff',
              weight: 1.5,
              fillColor: strokeCol,
              fillOpacity: 1
            })
              .addTo(layers.metroStn)
              .bindPopup(
                `<b>${escapeHtml(stName)}</b><br><span style="color:#94a3b8">${escapeHtml(line.shortName)} · ${escapeHtml(line.system)}</span><br><b style="color:${cr.style.hex}">${formatCount(cr.people)} ppl on line (${cr.pct}%)</b>`
              );
          });
        }
      });

      const seenWays = new Set<number>();
      store.metro.forEach(r => {
        const t = r.tags || {};
        let col = t.colour || t.color || '';
        if (!/^(#[0-9a-f]{3,8}|[a-z]+)$/i.test(col)) {
          col = METRO_COLORS[netHash(t.name || t.ref || String(r.id)) % METRO_COLORS.length];
        }
        (r.members || []).forEach(mem => {
          if (mem.type !== 'way' || !mem.geometry || seenWays.has(mem.ref) || /platform|stop/.test(mem.role || '')) return;
          seenWays.add(mem.ref);
          L.polyline(
            mem.geometry.map(p => [p.lat, p.lon] as [number, number]),
            { color: col, weight: z >= 10 ? 4 : 3, opacity: 0.95 }
          )
            .addTo(layers.metroLines)
            .bindPopup(`<b>${escapeHtml(netName(t))}</b>${row('Network', t.network)}${row('Operator', t.operator)}`);
        });
      });

      store.metroStn.forEach(e => {
        const t = e.tags || {};
        const ll = pos(e);
        const nm = netName(t);
        if (!nm || !inView(ll) || !ll) return;
        const c = on.crowd ? computeMapEntityCrowd(String(e.type) + e.id, 'metro', mult) : null;
        const mk = L.circleMarker([ll.lat, ll.lon], {
          renderer: cv,
          radius: z >= 12 ? 6 : z >= 8 ? 4 : 3,
          color: c ? '#ffffff' : '#ec4899',
          weight: 2,
          fillColor: c ? c.col : dark ? '#f8fafc' : '#ffffff',
          fillOpacity: 1
        })
          .addTo(layers.metroStn)
          .bindPopup(() => `<b>${escapeHtml(nm)}</b>${row('Network', t.network)}${row('Line', t.line)}${row('Operator', t.operator)}${c ? crowdPopupHtml(c, 'metro') : ''}`);
        mk.bindTooltip(escapeHtml(nm + (c ? ` · ${formatCount(c.people)} ppl (${c.pct}%)` : '')), {
          permanent: z >= NET_Z.metroLbl,
          direction: 'right',
          offset: [8, 0],
          className: 'stn-label'
        });
      });
    }

    // Built-in India & International Railway Corridors + Overpass detailed tracks
    if (on.rail) {
      ALL_RAILWAY_LINES.forEach(line => {
        const cr = getTransitLineCrowd(line, mult, tickPhaseRef.current);
        const isSel = selectedLineIdRef.current === line.id;
        const strokeCol = on.crowd && !isSel ? cr.style.hex : line.colorHex;
        const poly = L.polyline(line.coords, {
          color: isSel ? '#ec4899' : strokeCol,
          weight: isSel ? 5.5 : z >= 8 ? 3.2 : 2.2,
          opacity: isSel ? 1 : z >= 8 ? 0.85 : 0.72,
          dashArray: isSel ? undefined : z >= 8 ? undefined : '6 4'
        })
          .addTo(layers.railLines)
          .bindPopup(
            `<b>${escapeHtml(line.name)}</b>` +
              `<br><span style="color:#94a3b8">${escapeHtml(line.system)} · ${escapeHtml(line.states)}</span>` +
              `<br><b style="color:${cr.style.hex}">${cr.style.word} · ${cr.pct}% crowded</b>` +
              `<br><b>${formatCount(cr.people)} of ${formatCount(cr.capacity)} people</b> (${line.activeTrains} active trains · ~${formatCount(cr.avgPerTrain)} ppl/train)` +
              `<br><button type="button" data-line-select="${escapeHtml(line.id)}" style="margin-top:6px;padding:4px 8px;border-radius:6px;background:#db2777;color:#fff;font-size:11px;font-weight:700;border:none;cursor:pointer;">Inspect line crowding →</button>`
          );

        if (isSel) {
          poly.bindTooltip(`${line.shortName} · ${formatCount(cr.people)} ppl (${cr.pct}%)`, {
            permanent: true,
            sticky: true,
            className: 'stn-label'
          });
        }
      });

      if (store.rail.lines && z >= NET_Z.railMain) {
        const col = dark ? '#cbd5e1' : '#475569';
        const w = z >= 11 ? 2.5 : z >= 8 ? 1.8 : 1.2;
        store.rail.lines.forEach(wy => {
          if (wy.geometry) {
            L.polyline(
              wy.geometry.map(p => [p.lat, p.lon] as [number, number]),
              { renderer: cv, color: col, weight: w, opacity: 0.75, interactive: false }
            ).addTo(layers.railLines);
          }
        });
      }
    }

    // Railway stations from Overpass
    if (on.stations) {
      const fill = dark ? '#38bdf8' : '#0369a1';
      const edge = dark ? '#0b1220' : '#ffffff';
      store.railStn.forEach(e => {
        const t = e.tags || {};
        const ll = pos(e);
        const nm = netName(t);
        if (!nm || !inView(ll) || !ll) return;
        const halt = t.railway === 'halt';
        const r = z >= 12 ? (halt ? 3 : 5) : z >= 8 ? (halt ? 2 : 3.5) : halt ? 1.2 : 2;
        const c = on.crowd ? computeMapEntityCrowd(String(e.type) + e.id, 'rail', mult, undefined, halt) : null;
        const mk = L.circleMarker([ll.lat, ll.lon], {
          renderer: cv,
          radius: r,
          color: edge,
          weight: z >= 8 ? 1 : 0.5,
          fillColor: c ? c.col : halt ? '#94a3b8' : fill,
          fillOpacity: 1
        })
          .addTo(layers.railStn)
          .bindPopup(() => `<b>${escapeHtml(nm)}</b>${row('Code', t.ref)}${row('Hindi', t['name:hi'])}${row('Operator', t.operator)}${halt ? row('Type', 'Halt') : ''}${c ? crowdPopupHtml(c, 'rail') : ''}`);
        if (z >= NET_Z.stnHover) {
          mk.bindTooltip(escapeHtml(nm + (c ? ` · ${formatCount(c.people)} ppl (${c.pct}%)` : '')), {
            permanent: z >= NET_Z.stnLbl,
            direction: 'right',
            offset: [8, 0],
            className: 'stn-label'
          });
        }
      });
    }

    // GTFS & International Bus feeds (cull to visible viewport unless active feed)
    if (on.gtfs) {
      gtfsFeedsRef.current.forEach(f => {
        if (!f.center || f.center.length < 2) return;
        const isAct = f.id === activeGtfsIdRef.current;
        if (!isAct && !inView({ lat: f.center[0], lon: f.center[1] })) return;
        const cr = getGtfsFeedCrowd(f, mult, tickPhaseRef.current);
        const col = on.crowd ? cr.style.hex : isAct ? '#ec4899' : '#10b981';

        if (isAct || z >= 7 || f.scope === 'international') {
          (f.routes || []).forEach(rt => {
            if (rt.coords && rt.coords.length >= 2) {
              const rd = scaleDensity(rt.density, mult);
              const rPax = Math.round((rd / 100) * (rt.capacity || 72));
              const rCol = on.crowd ? (rd >= 85 ? '#ef4444' : rd >= 65 ? '#f97316' : rd >= 40 ? '#eab308' : '#22c55e') : col;
              L.polyline(rt.coords, {
                color: rCol,
                weight: isAct ? 4.5 : 2.5,
                opacity: isAct ? 0.95 : 0.72,
                dashArray: isAct ? undefined : '5 4'
              })
                .addTo(layers.gtfs)
                .bindPopup(
                  `<b>${escapeHtml(f.name)} · ${escapeHtml(rt.id)}</b><br>${escapeHtml(rt.dest)}<br><b>${formatCount(rPax)} of ${formatCount(rt.capacity || 72)} people</b> (${rd}%) · Fare: ${escapeHtml(rt.fare || '—')}`
                );
            }
          });
        }

        const cm = L.circleMarker(f.center, {
          renderer: cv,
          radius: isAct ? 8 : z >= 7 || f.scope === 'international' ? 5.5 : 4,
          color: isAct ? '#ffffff' : '#020617',
          weight: isAct ? 2.5 : 1.5,
          fillColor: col,
          fillOpacity: 0.95
        })
          .addTo(layers.gtfs)
          .bindPopup(
            `<b>${escapeHtml(f.name)}</b><br><b>Location:</b> ${escapeHtml(cr.city)}, ${escapeHtml(f.scope === 'international' ? cr.country : cr.state)}<br>${escapeHtml(f.agency)}<br><b style="color:${col}">${formatCount(cr.estPassengers)} of ${formatCount(cr.networkCapacity)} riders · ${cr.pct}% (${cr.style.word})</b><br>${cr.freeSeats} free seats · ${cr.standing} standing`
          );

        if (isAct || z >= 7) {
          cm.bindTooltip(`${f.name} · ${cr.city} (${formatCount(cr.estPassengers)} ppl · ${cr.pct}%)`, {
            permanent: isAct || z >= 8,
            direction: 'right',
            offset: [8, 0],
            className: 'stn-label'
          });
        }
      });
    }

    updateNetStatusText();
  };

  const loadNationalNetwork = async (force = false) => {
    const map = mapRef.current;
    const store = netStoreRef.current;
    const on = netOnRef.current;
    if (!map || store.loading || !(on.airports || on.metro || on.stations)) return;

    let z = 5;
    let vb: L.LatLngBounds;
    try {
      z = map.getZoom();
      vb = map.getBounds().pad(0.25);
    } catch {
      return;
    }
    if (z < 8 && !force) {
      updateNetStatusText();
      return;
    }

    store.loading = true;
    updateNetStatusText();
    try {
      const cells: { k: string; s: number; w: number; n: number; e: number }[] = [];
      for (let la = 6; la < 36; la += 6) {
        for (let lo = 68; lo < 98; lo += 6) {
          const cellBounds = L.latLngBounds([la, lo], [la + 6, lo + 6]);
          if (vb.intersects(cellBounds)) {
            cells.push({ k: `${la}_${lo}`, s: la, w: lo, n: la + 6, e: lo + 6 });
          }
        }
      }
      const c = map.getCenter();
      cells.sort(
        (x, y) =>
          Math.hypot((x.s + x.n) / 2 - c.lat, (x.w + x.e) / 2 - c.lng) -
          Math.hypot((y.s + y.n) / 2 - c.lat, (y.w + y.e) / 2 - c.lng)
      );

      let consecutiveFailures = 0;
      for (const cell of cells.slice(0, 2)) {
        if (!mapRef.current) break;
        if (store.cells[cell.k]) continue;
        if (!force && store.errAt[cell.k] && Date.now() - store.errAt[cell.k] < 60000) continue;
        const bx = `(${cell.s},${cell.w},${cell.n},${cell.e})`;
        const q =
          '[out:json][timeout:25];area["ISO3166-1"="IN"][admin_level=2]->.in;' +
          `nwr["aeroway"="aerodrome"]["iata"](area.in)${bx};out center tags;` +
          `rel["route"~"^(subway|light_rail|monorail)$"](area.in)${bx};out geom;` +
          `nwr["railway"~"^(station|halt)$"]["name"](area.in)${bx};out center tags;`;
        try {
          const els = await queryOverpass(q, unmountAbortRef.current?.signal);
          els.forEach(e => {
            const t = e.tags || {};
            const id = String(e.type) + e.id;
            if (e.type === 'relation') store.metro.set(id, e);
            else if (t.aeroway) store.airports.set(id, e);
            else if (isMetroStn(t)) store.metroStn.set(id, e);
            else store.railStn.set(id, e);
          });
          store.cells[cell.k] = true;
          delete store.errAt[cell.k];
          consecutiveFailures = 0;
        } catch {
          if (unmountAbortRef.current?.signal.aborted) break;
          store.errAt[cell.k] = Date.now();
          consecutiveFailures += 1;
          if (consecutiveFailures >= 2) break;
        }
        renderNetworkLayers();
      }
    } finally {
      store.loading = false;
      updateNetStatusText();
    }
  };

  const loadRailTracks = async (force = false) => {
    const map = mapRef.current;
    const store = netStoreRef.current;
    const R = store.rail;
    if (!map || !netOnRef.current.rail || R.busy) return;
    let z = 5;
    let view: L.LatLngBounds;
    try {
      z = map.getZoom();
      view = map.getBounds();
    } catch {
      return;
    }
    if (z < NET_Z.railMain) return;
    if (!force && store.errAt.rail && Date.now() - store.errAt.rail < 30000) return;
    const tier = z >= NET_Z.railAll ? 'all' : 'main';
    if (R.box && R.tier === tier && R.box.contains(view) && R.lines) return;

    const bb = view.pad(0.4);
    const b = [bb.getSouth(), bb.getWest(), bb.getNorth(), bb.getEast()].map(v => v.toFixed(4)).join(',');
    const sel = tier === 'all' ? '["railway"="rail"][!"service"]' : '["railway"="rail"]["usage"="main"]';
    if (R.ctl) R.ctl.abort();
    const ctl = (R.ctl = new AbortController());
    R.busy = true;
    updateNetStatusText();
    try {
      const els = await queryOverpass(`[out:json][timeout:25][bbox:${b}];way${sel};out geom qt 8000;`, ctl.signal);
      R.lines = els;
      R.box = bb;
      R.tier = tier;
      delete store.errAt.rail;
    } catch {
      if (!ctl.signal.aborted) store.errAt.rail = Date.now();
    }
    R.busy = false;
    renderNetworkLayers();
  };

  const clearRck = () => {
    const map = mapRef.current;
    if (!map) return;
    if (rckRef.current.layer) {
      try {
        map.removeLayer(rckRef.current.layer);
      } catch {
        // ignore detached layer
      }
      rckRef.current.layer = null;
    }
    if (rckRef.current.control) {
      try {
        map.removeControl(rckRef.current.control);
      } catch {
        // ignore detached control
      }
      rckRef.current.control = null;
    }
    rckRef.current.gates = {};
  };

  const drawRckFallback = () => {
    const map = mapRef.current;
    if (!map) return;
    clearRck();
    const dark = isDarkRef.current;
    const mp = dark
      ? { park: '#065f46', road: '#334155', node: '#0f172a', nodeStroke: '#e2e8f0' }
      : { park: '#86efac', road: '#ffffff', node: '#ffffff', nodeStroke: '#0f172a' };

    const g = { gates: L.layerGroup(), tracks: L.layerGroup(), park: L.layerGroup() };
    L.circle([RCK.lat, RCK.lon], { radius: 140, color: '#10b981', weight: 1, fillColor: mp.park, fillOpacity: 0.35 })
      .addTo(g.park)
      .bindPopup('Central Park (Connaught Place)');
    L.circle([RCK.lat, RCK.lon], { radius: 195, color: mp.road, weight: 10, opacity: 0.6, fill: false })
      .addTo(g.park)
      .bindPopup('Inner Circle');

    const y = RCK_NEIGHBOURS.yellow;
    const b = RCK_NEIGHBOURS.blue;
    L.polyline([y[0].ll, [RCK.lat, RCK.lon], y[1].ll], { color: '#facc15', weight: 4, dashArray: '8 6' })
      .addTo(g.tracks)
      .bindPopup('Yellow Line alignment');
    L.polyline([b[0].ll, [RCK.lat + 0.0002, RCK.lon], b[1].ll], { color: '#3b82f6', weight: 4, dashArray: '8 6' })
      .addTo(g.tracks)
      .bindPopup('Blue Line alignment');

    [...y, ...b].forEach(s =>
      L.circleMarker(s.ll, { radius: 5, color: mp.nodeStroke, weight: 2, fillColor: mp.node, fillOpacity: 1 })
        .addTo(g.tracks)
        .bindTooltip(s.name, { permanent: true, direction: 'right', className: 'stn-label' })
    );

    RCK_GATES.forEach(x => {
      const icon = L.divIcon({
        className: '',
        html: `<div class="gate-marker approx">${x.n}</div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
        popupAnchor: [0, -12]
      });
      rckRef.current.gates[x.n] = L.marker(bearingPoint(x.bearing, 175), { icon })
        .addTo(g.gates)
        .bindPopup(() => {
          const head = computeHubHeadcount(hubRef.current, crowdMultRef.current);
          const gatePeople = Math.round((head.people / 8) * (0.85 + (x.n % 3) * 0.12));
          return `<b>Gate ${x.n}</b><br>${escapeHtml(x.to)}<br>Est. throughput: <b>~${formatCount(gatePeople)} people</b>`;
        });
    });

    rckRef.current.layer = L.layerGroup([g.park, g.tracks, g.gates]).addTo(map);
    rckRef.current.control = L.control
      .layers(undefined, { Gates: g.gates, 'Metro alignment': g.tracks, 'Park / Inner Circle': g.park }, { collapsed: true })
      .addTo(map);
    rckRef.current.source = 'fallback';
    setRckNote('Showing schematic layout while loading detailed OpenStreetMap building & gate geometry…');
    setRckBadge('Loading OSM');
  };

  const drawRckOSM = (els: OsmElement[]) => {
    const map = mapRef.current;
    if (!map) return;
    clearRck();
    rckRef.current.els = els;
    const dark = isDarkRef.current;
    const mp = dark
      ? { bFill: '#1e293b', bStroke: '#475569', road: '#334155', ped: '#57534e', park: '#065f46', node: '#0f172a', nodeStroke: '#e2e8f0', stationBldg: '#500724' }
      : { bFill: '#e5e7eb', bStroke: '#9ca3af', road: '#ffffff', ped: '#e7e5e4', park: '#86efac', node: '#ffffff', nodeStroke: '#0f172a', stationBldg: '#fbcfe8' };

    const g = {
      buildings: L.layerGroup(),
      park: L.layerGroup(),
      roads: L.layerGroup(),
      tracks: L.layerGroup(),
      platforms: L.layerGroup(),
      gates: L.layerGroup(),
      poi: L.layerGroup(),
      stations: L.layerGroup()
    };

    const ll = (el: OsmElement) => (el.geometry || []).map(p => [p.lat, p.lon] as [number, number]);
    const closed = (c: [number, number][]) =>
      c.length > 3 && c[0][0] === c[c.length - 1][0] && c[0][1] === c[c.length - 1][1];

    let gateCount = 0;

    els.forEach(el => {
      const t = el.tags || {};
      if (el.type === 'way') {
        const c = ll(el);
        if (c.length < 2) return;
        if (t.railway === 'subway') {
          const col = lineColour(t);
          const tunnel = t.tunnel === 'yes' || Number(t.layer) < 0;
          L.polyline(c, { color: col, weight: 4, opacity: 0.95, dashArray: tunnel ? undefined : '6 4' })
            .addTo(g.tracks)
            .bindPopup(`<b>${escapeHtml(t.name || 'Metro track')}</b>${t.tunnel ? '<br>Tunnel' : ''}`);
        } else if (t.railway === 'platform' || t.public_transport === 'platform') {
          const lbl = `<b>${escapeHtml(t.name || 'Platform')}</b>${t.ref ? `<br>Platform ${escapeHtml(t.ref)}` : ''}`;
          (closed(c)
            ? L.polygon(c, { color: '#f59e0b', weight: 1.5, fillColor: '#f59e0b', fillOpacity: 0.45 })
            : L.polyline(c, { color: '#f59e0b', weight: 5 })
          )
            .addTo(g.platforms)
            .bindPopup(lbl);
        } else if (t.leisure === 'park') {
          if (closed(c)) {
            L.polygon(c, { color: '#10b981', weight: 1, fillColor: mp.park, fillOpacity: 0.45 })
              .addTo(g.park)
              .bindPopup(escapeHtml(t.name || 'Park'));
          }
        } else if (t.building) {
          if (!closed(c)) return;
          const named = t.name || t['addr:housename'];
          L.polygon(c, {
            color: mp.bStroke,
            weight: 0.7,
            fillColor: t.building === 'train_station' ? mp.stationBldg : mp.bFill,
            fillOpacity: 0.9
          })
            .addTo(g.buildings)
            .bindPopup(named ? `<b>${escapeHtml(named)}</b>` : 'Building');
        } else if (t.highway) {
          const widths: Record<string, number> = {
            trunk: 6,
            primary: 5,
            secondary: 4,
            tertiary: 3.5,
            unclassified: 2.5,
            residential: 2,
            pedestrian: 2,
            service: 1.2
          };
          L.polyline(c, { color: t.highway === 'pedestrian' ? mp.ped : mp.road, weight: widths[t.highway] || 2, opacity: 0.9 }).addTo(
            g.roads
          );
        }
      } else if (el.type === 'node' && el.lat != null && el.lon != null) {
        if (t.railway === 'subway_entrance' || (t.entrance && t.railway)) {
          const m = String(t.ref || t['ref:gate'] || t.name || '').match(/(\d+)/);
          const n = m ? parseInt(m[1], 10) : null;
          const icon = L.divIcon({
            className: '',
            html: `<div class="gate-marker${n == null ? ' approx' : ''}">${n ?? '•'}</div>`,
            iconSize: [24, 24],
            iconAnchor: [12, 12],
            popupAnchor: [0, -12]
          });
          const gateObj = n ? RCK_GATES.find(x => x.n === n) : null;
          const mk = L.marker([el.lat, el.lon], { icon })
            .addTo(g.gates)
            .bindPopup(() => {
              const head = computeHubHeadcount(hubRef.current, crowdMultRef.current);
              const gatePeople = n ? Math.round((head.people / 8) * (0.85 + (n % 3) * 0.12)) : Math.round(head.people / 10);
              return `<b>${n ? `Gate ${n}` : 'Entrance'}</b>${gateObj ? `<br>${escapeHtml(gateObj.to)}` : ''}<br>Est. throughput: <b>~${formatCount(gatePeople)} people</b>`;
            });
          if (n) {
            rckRef.current.gates[n] = rckRef.current.gates[n] || mk;
            gateCount++;
          }
        } else if (t.railway === 'station') {
          L.circleMarker([el.lat, el.lon], {
            radius: 6,
            color: mp.nodeStroke,
            weight: 2,
            fillColor: mp.node,
            fillOpacity: 1
          })
            .addTo(g.stations)
            .bindTooltip(escapeHtml(t.name || 'Station'), { permanent: true, direction: 'right', className: 'stn-label' });
        } else if (t.amenity) {
          const sym = ({ toilets: 'WC', atm: '₹', police: 'P' } as Record<string, string>)[t.amenity] || '•';
          L.marker([el.lat, el.lon], {
            icon: L.divIcon({ className: '', html: `<div class="poi-marker">${sym}</div>`, iconSize: [16, 16], iconAnchor: [8, 8] })
          })
            .addTo(g.poi)
            .bindPopup(`<b>${escapeHtml(t.name || t.amenity)}</b>`);
        }
      }
    });

    const missing = RCK_GATES.filter(x => !rckRef.current.gates[x.n]);
    missing.forEach(x => {
      const icon = L.divIcon({
        className: '',
        html: `<div class="gate-marker approx">${x.n}</div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
        popupAnchor: [0, -12]
      });
      rckRef.current.gates[x.n] = L.marker(bearingPoint(x.bearing, 175), { icon })
        .addTo(g.gates)
        .bindPopup(() => {
          const head = computeHubHeadcount(hubRef.current, crowdMultRef.current);
          const gatePeople = Math.round((head.people / 8) * (0.85 + (x.n % 3) * 0.12));
          return `<b>Gate ${x.n}</b><br>${escapeHtml(x.to)}<br>Est. throughput: <b>~${formatCount(gatePeople)} people</b>`;
        });
    });

    rckRef.current.layer = L.layerGroup([
      g.buildings,
      g.park,
      g.roads,
      g.platforms,
      g.tracks,
      g.stations,
      g.poi,
      g.gates
    ]).addTo(map);
    rckRef.current.control = L.control
      .layers(
        undefined,
        {
          Buildings: g.buildings,
          'Central Park': g.park,
          Roads: g.roads,
          Platforms: g.platforms,
          'Metro tracks': g.tracks,
          Stations: g.stations,
          Gates: g.gates,
          'Toilets / ATMs': g.poi
        },
        { collapsed: true }
      )
      .addTo(map);
    rckRef.current.source = 'osm';
    setRckBadge('OSM live');
    setRckNote(
      `Real geometry from OpenStreetMap: ${gateCount} gates mapped${missing.length ? `, ${missing.length} approximate (grey)` : ''}.`
    );
  };

  const loadRckOSM = async () => {
    if (rckRef.current.loading || !mapRef.current) return;
    const CK = 'tp_rck_osm_v1';
    let data: { elements?: OsmElement[] } | null = null;
    try {
      const cached = JSON.parse(localStorage.getItem(CK) || 'null');
      if (cached && Date.now() - cached.t < 7 * 864e5) data = cached.d;
    } catch {
      // ignore storage errors
    }

    if (!data) {
      rckRef.current.loading = true;
      const r = (n: number) => `(around:${n},${RCK.lat},${RCK.lon})`;
      const query = `[out:json][timeout:40];(
        node["railway"="subway_entrance"]${r(450)};
        node["entrance"]["railway"]${r(450)};
        way["railway"="subway"]${r(1200)};
        way["railway"="platform"]${r(350)};
        way["public_transport"="platform"]${r(350)};
        way["building"]${r(480)};
        way["leisure"="park"]${r(300)};
        way["highway"~"^(trunk|primary|secondary|tertiary|unclassified|residential|pedestrian|service)$"]${r(550)};
        node["amenity"~"^(toilets|atm|police)$"]${r(260)};
        node["railway"="station"]["station"="subway"]${r(1300)};
      );out geom;`;
      try {
        const els = await queryOverpass(query);
        data = { elements: els };
        try {
          localStorage.setItem(CK, JSON.stringify({ t: Date.now(), d: data }));
        } catch {
          // ignore
        }
      } catch {
        data = null;
      } finally {
        rckRef.current.loading = false;
      }
    }

    if (data?.elements?.length) {
      drawRckOSM(data.elements);
    } else {
      setRckBadge('Approx. layout');
      setRckNote('OpenStreetMap Overpass unavailable right now; showing approximate gate & line layout.');
    }
  };

  // Initialize Leaflet map once
  useEffect(() => {
    const el = mapElRef.current;
    if (!el || mapRef.current) return;

    unmountAbortRef.current = new AbortController();
    let map: L.Map;
    try {
      map = L.map(el, {
        zoomControl: true,
        attributionControl: true,
        preferCanvas: false,
        minZoom: 2
      }).setView([20.5937, 78.9629], 5);
    } catch (err) {
      setMapError((err as Error)?.message || 'Failed to initialize Leaflet map');
      return;
    }

    setMapError(null);
    mapRef.current = map;
    canvasRef.current = L.canvas({ padding: 0.5 }).addTo(map);
    outlineLayerRef.current = L.layerGroup().addTo(map);
    netLayersRef.current = {
      heatmap: L.layerGroup().addTo(map),
      railLines: L.layerGroup().addTo(map),
      metroLines: L.layerGroup().addTo(map),
      railStn: L.layerGroup().addTo(map),
      metroStn: L.layerGroup().addTo(map),
      airports: L.layerGroup().addTo(map),
      gtfs: L.layerGroup().addTo(map)
    };
    hubLayerRef.current = L.layerGroup().addTo(map);
    customPinLayerRef.current = L.layerGroup().addTo(map);

    map.invalidateSize({ pan: false });
    map.fitBounds(INDIA_BOUNDS, { padding: [8, 8] });

    map.on('popupopen', evt => {
      popupOpenRef.current = true;
      const popupEl = evt.popup?.getElement();
      if (!popupEl) return;
      const btn = popupEl.querySelector<HTMLElement>('[data-airport-select]');
      if (btn) {
        btn.onclick = () => {
          const iata = btn.getAttribute('data-airport-select');
          if (iata && onSelectAirportRef.current) {
            popupOpenRef.current = false;
            onSelectAirportRef.current(iata);
            map.closePopup();
          }
        };
      }
      const lineBtn = popupEl.querySelector<HTMLElement>('[data-line-select]');
      if (lineBtn) {
        lineBtn.onclick = () => {
          const lineId = lineBtn.getAttribute('data-line-select');
          const found = ALL_TRANSIT_LINES.find(l => l.id === lineId);
          if (found && onSelectLineRef.current) {
            popupOpenRef.current = false;
            onSelectLineRef.current(found);
            map.closePopup();
          }
        };
      }
    });

    map.on('popupclose', () => {
      popupOpenRef.current = false;
    });

    let moveTimer: ReturnType<typeof setTimeout> | null = null;
    map.on('moveend', () => {
      try {
        const c = map.getCenter();
        setMapCenter([c.lat, c.lng]);
        setMapZoom(map.getZoom());
      } catch {
        // ignore detached map
      }
      if (!popupOpenRef.current) {
        renderNetworkLayers();
      }
      if (moveTimer) clearTimeout(moveTimer);
      moveTimer = setTimeout(() => {
        loadNationalNetwork(false);
        loadRailTracks(false);
      }, 350);
    });

    const ro = new ResizeObserver(() => {
      if (!mapRef.current) return;
      map.invalidateSize({ pan: false });
    });
    ro.observe(el);

    const t1 = setTimeout(() => {
      if (!mapRef.current) return;
      map.invalidateSize({ pan: false });
      if (worldModeRef.current) map.fitBounds(WORLD_BOUNDS, { padding: [8, 8] });
      else if (indiaModeRef.current) map.fitBounds(INDIA_BOUNDS, { padding: [8, 8] });
      renderNetworkLayers();
      loadNationalNetwork(false);
    }, 120);

    const t2 = setTimeout(() => {
      if (!mapRef.current) return;
      map.invalidateSize({ pan: false });
      renderNetworkLayers();
    }, 500);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      if (moveTimer) clearTimeout(moveTimer);
      unmountAbortRef.current?.abort();
      netStoreRef.current.rail.ctl?.abort();
      ro.disconnect();
      clearRck();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  const effectiveBaseStyle: BaseTileStyle = mapView === 'perspective' ? perspectiveBase : mapView;

  // Reset OSM error fallback whenever the user explicitly switches base style
  useEffect(() => {
    setTileFallbackOsm(false);
  }, [effectiveBaseStyle]);

  // Update basemap tiles & India outline for Roadmap / Street / Satellite / Hybrid / Terrain
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileRef.current) {
      try {
        map.removeLayer(tileRef.current);
      } catch {
        // ignore
      }
      tileRef.current = null;
    }

    let tileErrors = 0;
    const onTileErr = () => {
      tileErrors += 1;
      if (!tileFallbackOsm && effectiveBaseStyle === 'roadmap' && tileErrors === 4) {
        setTileFallbackOsm(true);
      }
    };

    const layer = createBasemapLayer(
      tileFallbackOsm ? 'street' : effectiveBaseStyle,
      isDark,
      FALLBACK_TILE,
      onTileErr
    );
    layer.addTo(map);
    tileRef.current = layer;

    if (outlineLayerRef.current) {
      outlineLayerRef.current.clearLayers();
      const indiaPoly: L.LatLngExpression[] = [
        [35.5, 74.0], [37.0, 74.8], [35.6, 77.8], [34.3, 79.0], [32.5, 79.5], [30.4, 79.9], [28.3, 81.4], [27.0, 85.5],
        [26.8, 88.1], [27.9, 88.8], [27.3, 91.8], [29.3, 95.5], [28.0, 97.2], [25.2, 95.0], [22.0, 92.3], [21.9, 89.1],
        [21.6, 87.5], [19.8, 86.3], [17.7, 83.3], [15.8, 80.9], [13.1, 80.3], [10.3, 79.8], [8.1, 77.5], [9.9, 76.2],
        [12.9, 74.8], [15.5, 73.8], [18.9, 72.8], [20.9, 72.9], [20.7, 70.2], [22.4, 69.0], [23.6, 68.2], [24.7, 70.9],
        [27.0, 70.5], [29.5, 73.3], [31.1, 74.5], [32.5, 74.9], [35.5, 74.0]
      ];
      const overImagery = isImageryStyle(effectiveBaseStyle);
      const strokeCol = overImagery ? '#f8fafc' : isDark ? '#38bdf8' : '#0284c7';
      const fillCol = isDark ? '#1e293b' : '#e2e8f0';
      L.polygon(indiaPoly, {
        color: strokeCol,
        weight: overImagery ? 1.8 : 1.5,
        fillColor: fillCol,
        fillOpacity: overImagery || effectiveBaseStyle === 'terrain' ? 0 : 0.25,
        dashArray: '4 3',
        interactive: false
      }).addTo(outlineLayerRef.current);

      CITIES.forEach(c => {
        L.circleMarker(c.ll, {
          radius: 4.5,
          color: strokeCol,
          weight: 1.5,
          fillColor: '#ec4899',
          fillOpacity: 0.9
        })
          .bindTooltip(`${c.name} (${c.metro?.system || 'Transit Hub'})`, {
            direction: 'top',
            offset: [0, -4],
            className: 'stn-label'
          })
          .addTo(outlineLayerRef.current!);
      });
    }
  }, [isDark, effectiveBaseStyle, tileFallbackOsm]);

  // Pan map cleanly on mode/hub/city/GTFS changes (and invalidateSize after toggling away from Station levels SVG)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (isDelhiMetro && metroView === 'levels') return;

    const curHub = hubRef.current;
    const syncPan = () => {
      if (!mapRef.current) return;
      map.invalidateSize({ pan: false });
      if (worldMode) {
        map.fitBounds(WORLD_BOUNDS, { padding: [8, 8] });
      } else if (indiaMode) {
        map.fitBounds(INDIA_BOUNDS, { padding: [8, 8] });
      } else if (isDelhiMetro && metroView === 'map') {
        map.setView([RCK.lat, RCK.lon], 17);
      } else {
        map.setView(curHub.coords, curHub.zoom);
      }
    };

    const rafId = requestAnimationFrame(syncPan);
    const timerId = setTimeout(() => {
      loadRailTracks(false);
      renderNetworkLayers();
    }, 120);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
    };
  }, [indiaMode, worldMode, currentHub, cityId, selectedAirportIata, isDelhiMetro, metroView, activeGtfsFeed.id]);

  // Fit bounds when a Metro or Railway corridor is focused from the Lines directory
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedLine || !lineFocusTick) return;
    if (isDelhiMetro && metroView === 'levels') return;
    try {
      map.invalidateSize({ pan: false });
      map.fitBounds(selectedLine.coords, {
        padding: [36, 36],
        maxZoom: selectedLine.mode === 'metro' ? 12 : 6
      });
      setTimeout(() => {
        renderNetworkLayers();
        loadRailTracks(false);
      }, 150);
    } catch {
      // ignore invalid bounds
    }
  }, [lineFocusTick, selectedLine]);

  // Hub-specific overlays, Rajiv Chowk OSM layout, sub-maps & aircraft (decoupled from 10s headcount ticks)
  useEffect(() => {
    const map = mapRef.current;
    const g = hubLayerRef.current;
    if (!map || !g) return;

    g.clearLayers();
    setSubNote('');
    const curHub = hubRef.current;

    if (isDelhiMetro && !indiaMode && !worldMode && metroView === 'map') {
      if (rckRef.current.source === 'osm' && rckRef.current.els) {
        drawRckOSM(rckRef.current.els);
      } else {
        drawRckFallback();
        loadRckOSM();
      }
    } else {
      clearRck();
      if (!indiaMode && !worldMode) {
        const pinIcon = L.divIcon({
          className: 'hub-pin',
          iconSize: [18, 18],
          iconAnchor: [9, 9],
          popupAnchor: [0, -10]
        });
        L.marker(curHub.coords, { icon: pinIcon })
          .addTo(g)
          .bindPopup(() => {
            const h = hubRef.current;
            const head = computeHubHeadcount(h, crowdMultRef.current);
            return `<b>${escapeHtml(h.name)}</b><br>${escapeHtml(h.area)}<br><b>${formatCount(head.people)} / ${formatCount(head.capacity)} people (${head.pct}%)</b>`;
          });

        const [lat, lon] = curHub.coords;
        if (currentHub === 'metro' && activeSub === 'lines') {
          L.polyline(
            [
              [lat - 0.03, lon - 0.05],
              [lat, lon],
              [lat + 0.035, lon + 0.055]
            ],
            { color: '#3b82f6', weight: 5 }
          ).addTo(g);
          L.polyline(
            [
              [lat + 0.04, lon - 0.02],
              [lat, lon],
              [lat - 0.035, lon + 0.025]
            ],
            { color: '#eab308', weight: 5 }
          ).addTo(g);
          setSubNote(`Schematic line alignment around ${curHub.short}; Metro lines layer shows OpenStreetMap routes.`);
        } else if (currentHub === 'metro' && activeSub === 'fare') {
          [
            [0.018, 'Zone 1 · Core', '#ec4899'],
            [0.042, 'Zone 2 · Inner', '#8b5cf6'],
            [0.07, 'Zone 3 · Outer', '#06b6d4']
          ].forEach(([r, lbl, col]) => {
            L.circle([lat, lon], {
              radius: Number(r) * 111000,
              color: String(col),
              weight: 1.5,
              fillColor: String(col),
              fillOpacity: 0.06,
              dashArray: '5 5'
            })
              .addTo(g)
              .bindTooltip(String(lbl), { sticky: true });
          });
          setSubNote('Distance-based fare rings around ' + curHub.name);
        } else if (currentHub === 'train' && activeSub === 'platforms') {
          for (let i = 0; i < 6; i++) {
            const off = (i - 2.5) * 0.00045;
            L.polyline(
              [
                [lat - 0.003, lon + off],
                [lat + 0.003, lon + off]
              ],
              { color: i % 2 ? '#94a3b8' : '#ec4899', weight: 4 }
            )
              .addTo(g)
              .bindPopup(() => {
                const head = computeHubHeadcount(hubRef.current, crowdMultRef.current);
                return `<b>Platform ${i + 1}</b> · ~${formatCount(Math.round(head.people / 6))} people`;
              });
          }
          setSubNote('Schematic platform layout at ' + curHub.name);
        } else if (currentHub === 'train' && activeSub === 'catchment') {
          [
            [5, '5 km · ~15 min', '#ec4899'],
            [15, '15 km · ~35 min', '#f59e0b']
          ].forEach(([km, lbl, col]) => {
            L.circle([lat, lon], {
              radius: Number(km) * 1000,
              color: String(col),
              weight: 1.5,
              fill: false,
              dashArray: '6 6'
            })
              .addTo(g)
              .bindPopup(`<b>${lbl}</b>`);
          });
          setSubNote('Station catchment radii (5 km & 15 km)');
        } else if (currentHub === 'airport' && activeSub === 'terminals') {
          const head = computeHubHeadcount(curHub, crowdMultRef.current);
          L.circle([lat, lon], {
            radius: 420,
            color: '#ec4899',
            weight: 2,
            fillColor: '#ec4899',
            fillOpacity: 0.14
          })
            .addTo(g)
            .bindPopup(
              `<b>${escapeHtml(curHub.name)} Terminal Core</b><br>${formatCount(head.people)} / ${formatCount(head.capacity)} people (${head.pct}%)`
            );
          L.circle([lat, lon], {
            radius: 1100,
            color: '#f59e0b',
            weight: 1.5,
            fill: false,
            dashArray: '5 5'
          })
            .addTo(g)
            .bindTooltip('Apron & Gate Piers', { sticky: true });
          setSubNote(`Terminal headcount & apron zone at ${curHub.iata} (${formatCount(head.people)} / ${formatCount(head.capacity)} people).`);
        } else if (currentHub === 'airport' && activeSub === 'airspace' && curHub.bbox) {
          L.rectangle(
            [
              [curHub.bbox.lamin, curHub.bbox.lomin],
              [curHub.bbox.lamax, curHub.bbox.lomax]
            ],
            { color: '#f59e0b', weight: 1.5, fill: false, dashArray: '6 6' }
          )
            .addTo(g)
            .bindPopup('OpenSky ADS-B query box');
          setSubNote(`Dashed box is the live OpenSky ADS-B area around ${curHub.iata}.`);
        } else if (currentHub === 'airport' && activeSub === 'access') {
          [
            [3, '3 km · Express Drop-off & Terminal Metro', '#10b981'],
            [10, '10 km · City Road Approach Corridor', '#38bdf8']
          ].forEach(([km, lbl, col]) => {
            L.circle([lat, lon], {
              radius: Number(km) * 1000,
              color: String(col),
              weight: 1.5,
              fill: false,
              dashArray: '6 6'
            })
              .addTo(g)
              .bindPopup(`<b>${lbl}</b>`);
          });
          setSubNote(`Ground access & airport feeder corridors around ${curHub.iata}.`);
        }
      }
    }

    if (currentHub === 'airport' && aircraft?.length) {
      aircraft.forEach(a => {
        const icon = L.divIcon({
          className: 'plane-icon',
          html: `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" style="transform:rotate(${a.track}deg)"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg>`,
          iconSize: [20, 20],
          iconAnchor: [10, 10]
        });
        const alt = a.alt != null ? `${Math.round(a.alt)} m` : '—';
        const spd = a.vel != null ? `${Math.round(a.vel * 3.6)} km/h` : '—';
        L.marker([a.lat, a.lon], { icon })
          .addTo(g)
          .bindPopup(
            `<b>${escapeHtml(a.callsign || a.icao24)}</b> (${escapeHtml(a.country)})<br>Est. onboard: <b>${a.estPax} / ${a.paxCapacity} pax</b><br>Alt ${alt} · ${spd}`
          );
      });
    }

    renderNetworkLayers();
  }, [
    indiaMode,
    worldMode,
    currentHub,
    cityId,
    selectedAirportIata,
    isDark,
    aircraft,
    gtfsFeeds.length,
    activeGtfsFeed.id,
    netOn,
    isDelhiMetro,
    metroView,
    activeSub
  ]);

  // Re-color network dots/routes & heatmap when the user adjusts crowd multiplier, time-lapse hour, heatmap toggle, 10s tick, or selected line changes
  useEffect(() => {
    if (!popupOpenRef.current) {
      renderNetworkLayers();
    }
  }, [crowdMultiplier, tickPhase, selectedLine?.id, heatmapEnabled]);

  const toggleNetLayer = (key: keyof typeof netOn) => {
    setNetOn(prev => {
      const next = { ...prev, [key]: !prev[key] };
      netOnRef.current = next;
      return next;
    });
    setTimeout(() => {
      renderNetworkLayers();
      loadNationalNetwork(false);
      loadRailTracks(false);
    }, 0);
  };

  const flyToGate = (n: number) => {
    const mk = rckRef.current.gates[n];
    if (!mk || !mapRef.current) return;
    onSetIndiaMode(false);
    mapRef.current.flyTo(mk.getLatLng(), 18, { duration: 0.6 });
    setTimeout(() => mk.openPopup(), 650);
  };

  const headSummary = computeHubHeadcount(hub, crowdMultiplier);

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="min-w-0">
          <h2 className="font-bold text-base sm:text-lg text-slate-900 dark:text-slate-100 truncate">
            {worldMode
              ? 'Global Transit Map — India & International Hubs'
              : indiaMode
              ? 'India Transit Map — Airports, Metro, Trains & Buses'
              : hub.name}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
            {worldMode || indiaMode
              ? 'Click any colored line, dot, or plane on the map to see exact people counts'
              : `${hub.area} · ${formatCount(headSummary.people)} of ${formatCount(headSummary.capacity)} people (${headSummary.pct}% full)`}
          </p>
        </div>
        <span className="shrink-0 text-xs font-mono font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
          {heatmapHourLabel ? `${heatmapHourLabel} · ` : ''}
          {worldMode ? 'World View' : indiaMode ? 'All India' : isDelhiMetro ? 'Station Map' : currentHub === 'airport' ? 'Live Radar' : 'Map'}
        </span>
      </div>

      {!isDelhiMetro && (
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-2 mb-2">
          {SUB_MAPS[currentHub].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                onSetIndiaMode(false);
                setSubMapByHub(prev => ({ ...prev, [currentHub]: tab.id }));
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                activeSub === tab.id && !indiaMode
                  ? 'bg-pink-600 text-white border-pink-600'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {isDelhiMetro && (
        <div className="mb-3 grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMetroView('map')}
            className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
              metroView === 'map' ? 'bg-pink-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <MapPinned className="w-4 h-4" />
            <span>Area map</span>
          </button>
          <button
            type="button"
            onClick={() => setMetroView('levels')}
            className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
              metroView === 'levels' ? 'bg-pink-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Station levels</span>
          </button>
        </div>
      )}

      <div className={isDelhiMetro && metroView === 'levels' ? 'hidden' : 'block'}>
        <div className="mb-2.5 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setMetroView('map');
                onSetWorldMode?.(false);
                onSetIndiaMode(true);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border ${
                indiaMode && !worldMode
                  ? 'bg-pink-600 text-white border-pink-600'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              India View
            </button>
            <button
              type="button"
              onClick={() => {
                setMetroView('map');
                onSetIndiaMode(false);
                onSetWorldMode?.(true);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border ${
                worldMode
                  ? 'bg-pink-600 text-white border-pink-600'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              World View
            </button>
            <button
              type="button"
              onClick={() => {
                onSetIndiaMode(false);
                onSetWorldMode?.(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border ${
                !indiaMode && !worldMode
                  ? 'bg-pink-600 text-white border-pink-600'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              Zoom to {hub.short}
            </button>
            <button
              type="button"
              onClick={() => toggleNetLayer('airports')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border ${
                netOn.airports
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
              }`}
            >
              Airports
            </button>
            <button
              type="button"
              onClick={() => toggleNetLayer('metro')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border ${
                netOn.metro
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
              }`}
            >
              Metro Lines
            </button>
            <button
              type="button"
              onClick={() => toggleNetLayer('rail')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border ${
                netOn.rail
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
              }`}
            >
              Railway Lines
            </button>
            <button
              type="button"
              onClick={() => toggleNetLayer('stations')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border ${
                netOn.stations
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
              }`}
            >
              Train Stations
            </button>
            <button
              type="button"
              onClick={() => toggleNetLayer('gtfs')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border ${
                netOn.gtfs
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
              }`}
            >
              City Buses ({gtfsFeeds.length})
            </button>
            <button
              type="button"
              onClick={() => toggleNetLayer('crowd')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border ${
                netOn.crowd
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
              }`}
            >
              Crowd Colors
            </button>
            <button
              type="button"
              onClick={() => toggleNetLayer('heatmap')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border ${
                netOn.heatmap && heatmapEnabled
                  ? 'bg-pink-600 text-white border-pink-600'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
              }`}
            >
              Heatmap
            </button>
          </div>

          <MapViewSwitcher
            activeView={mapView}
            perspectiveBase={perspectiveBase}
            perspective={perspective}
            mapCenter={mapCenter}
            mapZoom={mapZoom}
            useWebgl3d={useWebgl3d}
            onToggleWebgl3d={setUseWebgl3d}
            onChangeView={next => {
              if (next === 'perspective' && mapView !== 'perspective') {
                setPerspectiveBase(mapView as BaseTileStyle);
              }
              if (next !== 'perspective') setUseWebgl3d(false);
              setMapView(next);
              setTimeout(() => mapRef.current?.invalidateSize({ pan: false }), 120);
            }}
            onChangePerspectiveBase={setPerspectiveBase}
            onChangePerspective={setPerspective}
            onZoomToStreet={() => {
              const map = mapRef.current;
              if (!map) return;
              const target = indiaMode || worldMode ? hub.coords : mapCenter;
              map.setView(target, 16);
              if (indiaMode) onSetIndiaMode(false);
              if (worldMode) onSetWorldMode?.(false);
            }}
          />

          {netOn.crowd && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-slate-700 dark:text-slate-300">Map Colors:</span>
              <span className="flex items-center gap-1.5">
                <i className="w-2.5 h-2.5 rounded-full inline-block bg-emerald-600" />
                Quiet (&lt;40%)
              </span>
              <span className="flex items-center gap-1.5">
                <i className="w-2.5 h-2.5 rounded-full inline-block bg-amber-500" />
                Busy (40–64%)
              </span>
              <span className="flex items-center gap-1.5">
                <i className="w-2.5 h-2.5 rounded-full inline-block bg-orange-500" />
                High (65–84%)
              </span>
              <span className="flex items-center gap-1.5">
                <i className="w-2.5 h-2.5 rounded-full inline-block bg-rose-600" />
                Very Crowded (85%+)
              </span>
            </div>
          )}

          {netStatus && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400" aria-live="polite">
              {netStatus}
            </p>
          )}
        </div>

        <div
          style={{ minHeight: '20rem', height: '26rem', width: '100%' }}
          className={`relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 z-0 ${
            isImageryStyle(effectiveBaseStyle) ? 'map-imagery' : ''
          } ${
            mapView === 'perspective'
              ? isDark
                ? 'bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950'
                : 'bg-gradient-to-b from-sky-200 via-sky-50 to-slate-100'
              : ''
          }`}
        >
          <div
            id="city-map"
            ref={mapElRef}
            style={{
              height: '100%',
              width: '100%',
              display: 'block',
              transform:
                mapView === 'perspective'
                  ? computePerspectiveTransform(perspective.pitch, perspective.bearing)
                  : 'none'
            }}
            className="map-3d-stage"
          >
            {mapError && (
              <div className="p-4 text-xs text-rose-500 dark:text-rose-400">
                Map initialization error: {mapError}
              </div>
            )}
          </div>

          {mapView === 'perspective' && useWebgl3d && (
            <div className="absolute inset-0 z-[440] bg-slate-900">
              <MapLibre3DView
                center={indiaMode || worldMode ? hub.coords : mapCenter}
                zoom={mapZoom}
                pitch={perspective.pitch}
                bearing={perspective.bearing}
                isDark={isDark}
                label={hub.name}
                crowdMultiplier={crowdMultiplier}
                heatmapEnabled={netOn.heatmap && heatmapEnabled}
              />
            </div>
          )}

          {mapView === 'perspective' && (
            <>
              <div
                className={`pointer-events-none absolute inset-x-0 top-0 h-16 z-[450] bg-gradient-to-b ${
                  isDark ? 'from-slate-950/90 via-slate-950/35 to-transparent' : 'from-sky-200/80 via-sky-100/25 to-transparent'
                }`}
              />
              <button
                type="button"
                onClick={() => setPerspective(DEFAULT_PERSPECTIVE)}
                title="Reset 3D perspective angle and face north"
                className="absolute top-3 right-3 z-[460] px-2.5 py-1.5 rounded-lg bg-white/90 dark:bg-slate-900/90 backdrop-blur border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-800 dark:text-slate-100 shadow-sm flex items-center gap-1.5 hover:border-pink-500 transition-colors"
              >
                <span
                  className="inline-block w-2 h-2 rounded-full bg-pink-600"
                  aria-hidden="true"
                />
                <span className="font-mono tabular-nums">
                  {useWebgl3d ? 'WebGL 3D' : '3D'} · {perspective.pitch}° / {perspective.bearing}°
                </span>
              </button>
              {!useWebgl3d && (
                <div className="absolute top-3 left-3 z-[460] flex flex-col rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 shadow-sm bg-white/90 dark:bg-slate-900/90 backdrop-blur">
                  <button
                    type="button"
                    onClick={() => mapRef.current?.zoomIn()}
                    aria-label="Zoom in"
                    className="w-8 h-8 flex items-center justify-center text-base font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 border-b border-slate-200 dark:border-slate-700"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => mapRef.current?.zoomOut()}
                    aria-label="Zoom out"
                    className="w-8 h-8 flex items-center justify-center text-base font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    −
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {subNote && <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">{subNote}</p>}

        {isDelhiMetro && !indiaMode && !worldMode && (
          <div className="mt-3 space-y-3">
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-slate-600 dark:text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="w-5 h-1 rounded bg-blue-500" />
                Blue Line (E–W)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-5 h-1 rounded bg-yellow-400" />
                Yellow Line (N–S)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-pink-600 text-white text-[9px] font-black flex items-center justify-center">
                  1
                </span>
                Station gate
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-4 h-3 rounded-sm bg-amber-500/50 border border-amber-400" />
                Platform
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-4 h-3 rounded-sm bg-emerald-700/60 border border-emerald-500" />
                Central Park
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-4 h-3 rounded-sm bg-slate-700 border border-slate-500" />
                Buildings
              </span>
            </div>

            <div>
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                Jump to a gate
              </div>
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {RCK_GATES.map(gt => (
                  <button
                    key={gt.n}
                    type="button"
                    onClick={() => flyToGate(gt.n)}
                    className="shrink-0 text-left px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-pink-500 max-w-[12rem]"
                  >
                    <div className="text-[11px] font-bold text-pink-600 dark:text-pink-400">Gate {gt.n}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{gt.to}</div>
                  </button>
                ))}
              </div>
            </div>

            {rckNote && <p className="text-[11px] text-slate-500 dark:text-slate-400">{rckNote}</p>}
          </div>
        )}
      </div>

      {isDelhiMetro && metroView === 'levels' && (
        <StationLevelsSvg
          zones={hub.zones}
          crowdMultiplier={crowdMultiplier}
          levelFocus={levelFocus}
          onFocusLevel={setLevelFocus}
          isDark={isDark}
        />
      )}
    </section>
  );
};
