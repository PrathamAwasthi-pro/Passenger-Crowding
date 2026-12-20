import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Bus,
  Clock,
  Globe,
  MapPin,
  PlaneTakeoff,
  RefreshCw,
  Search,
  ShieldCheck,
  TrainFront,
  TrainTrack,
  Users
} from 'lucide-react';
import {
  INTERNATIONAL_AIRPORTS,
  INTERNATIONAL_BUS_NETWORKS,
  INTERNATIONAL_METRO_LINES,
  INTERNATIONAL_RAILWAY_LINES
} from '../data/internationalTransit';
import type { IndiaTransitLine } from '../data/metroRailNetwork';
import type { GtfsFeed, IndiaAirport, LiveAircraft } from '../data/transitData';
import {
  computeZoneMetrics,
  estimateAircraftPassengers,
  formatCount,
  generateAirportFlights,
  getAirportCrowd,
  getGtfsFeedCrowd,
  getInternationalModalSummary,
  getTransitLineCrowd,
  scaleDensity
} from '../utils/crowdMath';
import { MapViewSwitcher } from './MapViewSwitcher';
import { MapLibre3DView } from './MapLibre3DView';
import { BestTimeForecast } from './BestTimeForecast';
import { WeatherImpactCard } from './WeatherImpactCard';
import { CrowdCheckInWidget } from './CrowdCheckInWidget';
import {
  DEFAULT_PERSPECTIVE,
  computePerspectiveTransform,
  createBasemapLayer,
  isImageryStyle,
  type BaseTileStyle,
  type MapViewMode,
  type PerspectiveState
} from '../utils/mapViews';

export type IntlMode = 'metro' | 'rail' | 'airport' | 'bus';

interface InternationalScreenProps {
  crowdMultiplier: number;
  delayMinutes: number;
  tickPhase: number;
  isDark: boolean;
}

const REGION_BOUNDS: Record<string, L.LatLngBoundsExpression> = {
  all: [
    [-46, -132],
    [62, 160]
  ],
  Europe: [
    [35.5, -11.5],
    [61.0, 26.0]
  ],
  'Asia-Pacific': [
    [-10.0, 72.0],
    [42.5, 145.0]
  ],
  'Middle East': [
    [20.5, 27.5],
    [42.0, 60.0]
  ],
  'North America': [
    [18.0, -128.0],
    [52.0, -68.0]
  ],
  Oceania: [
    [-42.0, 140.0],
    [-28.0, 178.0]
  ],
  'South America': [
    [-38.0, -78.0],
    [8.0, -40.0]
  ],
  Africa: [
    [-30.0, -10.0],
    [37.0, 42.0]
  ]
};

const REGION_LIST = ['all', 'Europe', 'Asia-Pacific', 'Middle East', 'North America', 'Oceania', 'South America', 'Africa'];

const FALLBACK_TILE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><rect width="256" height="256" fill="none"/><path d="M 0 64 H 256 M 0 128 H 256 M 0 192 H 256 M 64 0 V 256 M 128 0 V 256 M 192 0 V 256" stroke="#334155" stroke-opacity="0.22" stroke-width="1"/></svg>'
  );

function escapeHtml(t: unknown): string {
  return String(t ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export const InternationalScreen: React.FC<InternationalScreenProps> = ({
  crowdMultiplier,
  delayMinutes,
  tickPhase,
  isDark
}) => {
  const [mode, setMode] = useState<IntlMode>('metro');
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [crowdFilter, setCrowdFilter] = useState<'all' | 'low' | 'mid' | 'high'>('all');
  const [search, setSearch] = useState<string>('');

  const [selectedMetroId, setSelectedMetroId] = useState<string>(INTERNATIONAL_METRO_LINES[0].id);
  const [selectedRailId, setSelectedRailId] = useState<string>(INTERNATIONAL_RAILWAY_LINES[0].id);
  const [selectedAirportIata, setSelectedAirportIata] = useState<string>('LHR');
  const [selectedBusId, setSelectedBusId] = useState<string>(INTERNATIONAL_BUS_NETWORKS[0].id);
  const [focusTick, setFocusTick] = useState<number>(0);

  const [mapView, setMapView] = useState<MapViewMode>('roadmap');
  const [perspectiveBase, setPerspectiveBase] = useState<BaseTileStyle>('roadmap');
  const [perspective, setPerspective] = useState<PerspectiveState>(DEFAULT_PERSPECTIVE);
  const [useWebgl3d, setUseWebgl3d] = useState(false);
  const [mapCenter, setMapCenter] = useState<[number, number]>([20, 12]);
  const [mapZoom, setMapZoom] = useState<number>(2);
  const [tileFallbackOsm, setTileFallbackOsm] = useState(false);
  const [layerOn, setLayerOn] = useState({
    metro: true,
    rail: true,
    airports: true,
    buses: true,
    crowd: true
  });

  const [nearbyPlanes, setNearbyPlanes] = useState<{
    iata: string;
    status: 'idle' | 'loading' | 'ok' | 'error';
    aircraft: LiveAircraft[] | null;
    error: string | null;
  }>({ iata: '', status: 'idle', aircraft: null, error: null });

  const mapElRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.Layer | null>(null);
  const canvasRef = useRef<L.Canvas | null>(null);
  const popupOpenRef = useRef(false);
  const layersRef = useRef<{
    rail: L.LayerGroup;
    metro: L.LayerGroup;
    buses: L.LayerGroup;
    airports: L.LayerGroup;
    planes: L.LayerGroup;
  } | null>(null);

  // Totals across all 4 international modes (live every 10s + slider)
  const summary = useMemo(
    () => getInternationalModalSummary(crowdMultiplier, tickPhase),
    [crowdMultiplier, tickPhase]
  );

  // Enriched collections
  const metroItems = useMemo(
    () =>
      INTERNATIONAL_METRO_LINES.map(line => ({
        line,
        crowd: getTransitLineCrowd(line, crowdMultiplier, tickPhase)
      })),
    [crowdMultiplier, tickPhase]
  );

  const railItems = useMemo(
    () =>
      INTERNATIONAL_RAILWAY_LINES.map(line => ({
        line,
        crowd: getTransitLineCrowd(line, crowdMultiplier, tickPhase)
      })),
    [crowdMultiplier, tickPhase]
  );

  const airportItems = useMemo(
    () =>
      INTERNATIONAL_AIRPORTS.map(airport => ({
        airport,
        crowd: getAirportCrowd(airport, crowdMultiplier)
      })),
    [crowdMultiplier]
  );

  const busItems = useMemo(
    () =>
      INTERNATIONAL_BUS_NETWORKS.map(feed => ({
        feed,
        crowd: getGtfsFeedCrowd(feed, crowdMultiplier, tickPhase)
      })),
    [crowdMultiplier, tickPhase]
  );

  // Filtered lists per mode
  const filteredMetro = useMemo(() => {
    const q = search.trim().toLowerCase();
    return metroItems.filter(({ line, crowd }) => {
      if (regionFilter !== 'all' && line.region !== regionFilter) return false;
      if (crowdFilter !== 'all' && crowd.severity !== crowdFilter) return false;
      if (!q) return true;
      const hay = `${line.name} ${line.shortName} ${line.system} ${line.states} ${line.cityOrZone} ${line.keyStations.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [metroItems, regionFilter, crowdFilter, search]);

  const filteredRail = useMemo(() => {
    const q = search.trim().toLowerCase();
    return railItems.filter(({ line, crowd }) => {
      if (regionFilter !== 'all' && line.region !== regionFilter) return false;
      if (crowdFilter !== 'all' && crowd.severity !== crowdFilter) return false;
      if (!q) return true;
      const hay = `${line.name} ${line.shortName} ${line.system} ${line.states} ${line.cityOrZone} ${line.keyStations.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [railItems, regionFilter, crowdFilter, search]);

  const filteredAirports = useMemo(() => {
    const q = search.trim().toLowerCase();
    return airportItems.filter(({ airport, crowd }) => {
      if (regionFilter !== 'all' && airport.region !== regionFilter) return false;
      if (crowdFilter !== 'all' && crowd.severity !== crowdFilter) return false;
      if (!q) return true;
      const hay = `${airport.iata} ${airport.name} ${airport.city} ${airport.country || ''} ${airport.state} ${airport.region || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [airportItems, regionFilter, crowdFilter, search]);

  const filteredBuses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return busItems.filter(({ feed, crowd }) => {
      if (regionFilter !== 'all' && feed.region !== regionFilter) return false;
      if (crowdFilter !== 'all' && crowd.severity !== crowdFilter) return false;
      if (!q) return true;
      const hay = `${feed.name} ${feed.agency} ${feed.city} ${feed.country || ''} ${feed.state} ${feed.region}`.toLowerCase();
      return hay.includes(q);
    });
  }, [busItems, regionFilter, crowdFilter, search]);

  // Quick least / most crowded picks for active mode
  const quickExtremes = useMemo(() => {
    if (mode === 'metro' && filteredMetro.length) {
      const s = [...filteredMetro].sort((a, b) => a.crowd.pct - b.crowd.pct);
      return {
        quietLabel: s[0].line.shortName,
        quietPct: s[0].crowd.pct,
        busyLabel: s[s.length - 1].line.shortName,
        busyPct: s[s.length - 1].crowd.pct,
        onPickQuiet: () => {
          setSelectedMetroId(s[0].line.id);
          setFocusTick(t => t + 1);
        },
        onPickBusy: () => {
          setSelectedMetroId(s[s.length - 1].line.id);
          setFocusTick(t => t + 1);
        }
      };
    }
    if (mode === 'rail' && filteredRail.length) {
      const s = [...filteredRail].sort((a, b) => a.crowd.pct - b.crowd.pct);
      return {
        quietLabel: s[0].line.shortName,
        quietPct: s[0].crowd.pct,
        busyLabel: s[s.length - 1].line.shortName,
        busyPct: s[s.length - 1].crowd.pct,
        onPickQuiet: () => {
          setSelectedRailId(s[0].line.id);
          setFocusTick(t => t + 1);
        },
        onPickBusy: () => {
          setSelectedRailId(s[s.length - 1].line.id);
          setFocusTick(t => t + 1);
        }
      };
    }
    if (mode === 'airport' && filteredAirports.length) {
      const s = [...filteredAirports].sort((a, b) => a.crowd.pct - b.crowd.pct);
      return {
        quietLabel: `${s[0].airport.iata} (${s[0].airport.city})`,
        quietPct: s[0].crowd.pct,
        busyLabel: `${s[s.length - 1].airport.iata} (${s[s.length - 1].airport.city})`,
        busyPct: s[s.length - 1].crowd.pct,
        onPickQuiet: () => {
          setSelectedAirportIata(s[0].airport.iata);
          setFocusTick(t => t + 1);
        },
        onPickBusy: () => {
          setSelectedAirportIata(s[s.length - 1].airport.iata);
          setFocusTick(t => t + 1);
        }
      };
    }
    if (mode === 'bus' && filteredBuses.length) {
      const s = [...filteredBuses].sort((a, b) => a.crowd.pct - b.crowd.pct);
      return {
        quietLabel: s[0].feed.name,
        quietPct: s[0].crowd.pct,
        busyLabel: s[s.length - 1].feed.name,
        busyPct: s[s.length - 1].crowd.pct,
        onPickQuiet: () => {
          setSelectedBusId(s[0].feed.id);
          setFocusTick(t => t + 1);
        },
        onPickBusy: () => {
          setSelectedBusId(s[s.length - 1].feed.id);
          setFocusTick(t => t + 1);
        }
      };
    }
    return null;
  }, [mode, filteredMetro, filteredRail, filteredAirports, filteredBuses]);

  // Active selected items
  const activeMetro = useMemo(
    () => metroItems.find(x => x.line.id === selectedMetroId) || metroItems[0],
    [metroItems, selectedMetroId]
  );
  const activeRail = useMemo(
    () => railItems.find(x => x.line.id === selectedRailId) || railItems[0],
    [railItems, selectedRailId]
  );
  const activeAirport = useMemo(
    () => airportItems.find(x => x.airport.iata === selectedAirportIata) || airportItems[0],
    [airportItems, selectedAirportIata]
  );
  const activeBus = useMemo(
    () => busItems.find(x => x.feed.id === selectedBusId) || busItems[0],
    [busItems, selectedBusId]
  );

  const activeAirportFlights = useMemo(
    () => generateAirportFlights(activeAirport.airport, crowdMultiplier, delayMinutes),
    [activeAirport.airport, crowdMultiplier, delayMinutes]
  );

  // Refs for Leaflet render closure
  const stateRef = useRef({
    mode,
    regionFilter,
    layerOn,
    isDark,
    crowdMultiplier,
    tickPhase,
    selectedMetroId,
    selectedRailId,
    selectedAirportIata,
    selectedBusId,
    nearbyPlanes
  });
  stateRef.current = {
    mode,
    regionFilter,
    layerOn,
    isDark,
    crowdMultiplier,
    tickPhase,
    selectedMetroId,
    selectedRailId,
    selectedAirportIata,
    selectedBusId,
    nearbyPlanes
  };

  const fetchNearbyPlanes = useCallback(
    async (ap: IndiaAirport) => {
      setNearbyPlanes({ iata: ap.iata, status: 'loading', aircraft: null, error: null });
      try {
        const lamin = (ap.lat - 0.3).toFixed(4);
        const lamax = (ap.lat + 0.3).toFixed(4);
        const lomin = (ap.lon - 0.3).toFixed(4);
        const lomax = (ap.lon + 0.3).toFixed(4);
        const res = await fetch(
          `https://opensky-network.org/api/states/all?lamin=${lamin}&lomin=${lomin}&lamax=${lamax}&lomax=${lomax}`
        );
        if (res.status === 429) throw new Error('OpenSky limit reached');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const parsed: LiveAircraft[] = (data.states || [])
          .filter((s: unknown[]) => s[5] != null && s[6] != null)
          .slice(0, 35)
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
          });
        setNearbyPlanes({ iata: ap.iata, status: 'ok', aircraft: parsed, error: null });
      } catch (err) {
        setNearbyPlanes({
          iata: ap.iata,
          status: 'error',
          aircraft: null,
          error: (err as Error).message || 'Live plane feed unavailable'
        });
      }
    },
    [crowdMultiplier]
  );

  const renderMapLayers = useCallback(() => {
    const map = mapRef.current;
    const layers = layersRef.current;
    const cv = canvasRef.current;
    if (!map || !layers || !cv) return;

    const st = stateRef.current;
    const z = (() => {
      try {
        return map.getZoom();
      } catch {
        return 3;
      }
    })();

    Object.values(layers).forEach(g => g.clearLayers());

    // 1. International Railway Corridors
    if (st.layerOn.rail) {
      INTERNATIONAL_RAILWAY_LINES.forEach(line => {
        if (st.regionFilter !== 'all' && line.region !== st.regionFilter) return;
        const cr = getTransitLineCrowd(line, st.crowdMultiplier, st.tickPhase);
        const isSel = st.mode === 'rail' && st.selectedRailId === line.id;
        const stroke = st.layerOn.crowd && !isSel ? cr.style.hex : line.colorHex;
        const poly = L.polyline(line.coords, {
          color: isSel ? '#ec4899' : stroke,
          weight: isSel ? 5.5 : z >= 6 ? 3.2 : 2.2,
          opacity: isSel ? 1 : 0.82,
          dashArray: isSel ? undefined : '6 4'
        })
          .addTo(layers.rail)
          .bindPopup(
            `<b>${escapeHtml(line.name)}</b>` +
              `<br><span style="color:#94a3b8">${escapeHtml(line.system)} · ${escapeHtml(line.states)}</span>` +
              `<br><b style="color:${cr.style.hex}">${cr.style.word} · ${cr.pct}% crowded</b>` +
              `<br><b>${formatCount(cr.people)} of ${formatCount(cr.capacity)} people</b> (${line.activeTrains} trains · ~${formatCount(cr.avgPerTrain)} ppl/train)` +
              `<br><button type="button" data-intl-pick="rail:${escapeHtml(line.id)}" style="margin-top:6px;padding:4px 8px;border-radius:6px;background:#db2777;color:#fff;font-size:11px;font-weight:700;border:none;cursor:pointer;">Show exact class crowd →</button>`
          );
        if (isSel) {
          poly.bindTooltip(`${line.shortName} · ${formatCount(cr.people)} ppl (${cr.pct}%)`, {
            permanent: true,
            sticky: true,
            className: 'stn-label'
          });
        }
      });
    }

    // 2. International Metro Lines
    if (st.layerOn.metro) {
      INTERNATIONAL_METRO_LINES.forEach(line => {
        if (st.regionFilter !== 'all' && line.region !== st.regionFilter) return;
        const cr = getTransitLineCrowd(line, st.crowdMultiplier, st.tickPhase);
        const isSel = st.mode === 'metro' && st.selectedMetroId === line.id;
        const stroke = st.layerOn.crowd && !isSel ? cr.style.hex : line.colorHex;
        const poly = L.polyline(line.coords, {
          color: isSel ? '#ec4899' : stroke,
          weight: isSel ? 6 : z >= 8 ? 4 : 2.8,
          opacity: isSel ? 1 : 0.92
        })
          .addTo(layers.metro)
          .bindPopup(
            `<b>${escapeHtml(line.name)}</b>` +
              `<br><span style="color:#94a3b8">${escapeHtml(line.system)} · ${escapeHtml(line.states)}</span>` +
              `<br><b style="color:${cr.style.hex}">${cr.style.word} · ${cr.pct}% crowded</b>` +
              `<br><b>${formatCount(cr.people)} of ${formatCount(cr.capacity)} people</b> (${line.activeTrains} trains · ~${formatCount(cr.avgPerTrain)} ppl/train)` +
              `<br><button type="button" data-intl-pick="metro:${escapeHtml(line.id)}" style="margin-top:6px;padding:4px 8px;border-radius:6px;background:#db2777;color:#fff;font-size:11px;font-weight:700;border:none;cursor:pointer;">Show exact car crowd →</button>`
          );

        if (isSel || z >= 9) {
          poly.bindTooltip(`${line.shortName} · ${formatCount(cr.people)} ppl (${cr.pct}%)`, {
            permanent: isSel,
            sticky: true,
            className: 'stn-label'
          });
        }

        // Hub dot on line center so lines are visible at World zoom too
        const mid = line.coords[Math.floor(line.coords.length / 2)];
        if (mid) {
          L.circleMarker(mid, {
            renderer: cv,
            radius: isSel ? 6.5 : 4,
            color: '#ffffff',
            weight: 1.5,
            fillColor: isSel ? '#ec4899' : stroke,
            fillOpacity: 0.95
          })
            .addTo(layers.metro)
            .bindPopup(
              `<b>${escapeHtml(line.shortName)}</b> (${escapeHtml(line.states)})<br><b>${formatCount(cr.people)} of ${formatCount(cr.capacity)} people</b> (${cr.pct}%)<br><button type="button" data-intl-pick="metro:${escapeHtml(line.id)}" style="margin-top:6px;padding:4px 8px;border-radius:6px;background:#db2777;color:#fff;font-size:11px;font-weight:700;border:none;cursor:pointer;">Inspect Metro →</button>`
            );
        }
      });
    }

    // 3. International Bus Networks & Corridors
    if (st.layerOn.buses) {
      INTERNATIONAL_BUS_NETWORKS.forEach(feed => {
        if (st.regionFilter !== 'all' && feed.region !== st.regionFilter) return;
        const cr = getGtfsFeedCrowd(feed, st.crowdMultiplier, st.tickPhase);
        const isSel = st.mode === 'bus' && st.selectedBusId === feed.id;
        const stroke = st.layerOn.crowd && !isSel ? cr.style.hex : '#10b981';

        if (isSel || z >= 5) {
          feed.routes.forEach(rt => {
            if (!rt.coords || rt.coords.length < 2) return;
            const rd = scaleDensity(rt.density, st.crowdMultiplier);
            const rPax = Math.round((rd / 100) * (rt.capacity || 84));
            L.polyline(rt.coords, {
              color: isSel ? '#ec4899' : stroke,
              weight: isSel ? 4.5 : 2.5,
              opacity: isSel ? 0.95 : 0.72,
              dashArray: isSel ? undefined : '4 4'
            })
              .addTo(layers.buses)
              .bindPopup(
                `<b>${escapeHtml(feed.name)} · ${escapeHtml(rt.id)}</b><br>${escapeHtml(rt.dest)}<br><b>${formatCount(rPax)} of ${formatCount(rt.capacity || 84)} people</b> (${rd}%) · Fare: ${escapeHtml(rt.fare || '—')}`
              );
          });
        }

        const mk = L.circleMarker(feed.center, {
          renderer: cv,
          radius: isSel ? 8 : 5.5,
          color: '#ffffff',
          weight: isSel ? 2.5 : 1.5,
          fillColor: isSel ? '#ec4899' : stroke,
          fillOpacity: 0.95
        })
          .addTo(layers.buses)
          .bindPopup(
            `<b>${escapeHtml(feed.name)}</b>` +
              `<br><span style="color:#94a3b8">${escapeHtml(cr.city)}, ${escapeHtml(cr.country)}</span>` +
              `<br><b style="color:${cr.style.hex}">${cr.style.word} · ${cr.pct}% crowded</b>` +
              `<br><b>${formatCount(cr.estPassengers)} of ${formatCount(cr.networkCapacity)} riders</b> · ${cr.freeSeats} free seats/bus · Fare ${escapeHtml(feed.fareRange)}` +
              `<br><button type="button" data-intl-pick="bus:${escapeHtml(feed.id)}" style="margin-top:6px;padding:4px 8px;border-radius:6px;background:#db2777;color:#fff;font-size:11px;font-weight:700;border:none;cursor:pointer;">Show bus routes &amp; people →</button>`
          );

        if (isSel || z >= 7) {
          mk.bindTooltip(`${feed.name} · ${formatCount(cr.estPassengers)} ppl (${cr.pct}%)`, {
            permanent: isSel,
            direction: 'right',
            offset: [8, 0],
            className: 'stn-label'
          });
        }
      });
    }

    // 4. International Airports
    if (st.layerOn.airports) {
      INTERNATIONAL_AIRPORTS.forEach(ap => {
        if (st.regionFilter !== 'all' && ap.region !== st.regionFilter) return;
        const cr = getAirportCrowd(ap, st.crowdMultiplier);
        const isSel = st.mode === 'airport' && st.selectedAirportIata === ap.iata;
        const sizePx = isSel ? 26 : z <= 3 ? 17 : 21;
        const col = st.layerOn.crowd ? cr.style.hex : '#38bdf8';
        const icon = L.divIcon({
          className: '',
          html: `<div class="net-apt" style="width:${sizePx}px;height:${sizePx}px;font-size:${z <= 3 && !isSel ? 10 : 12}px;background:${col};box-shadow:0 0 0 ${
            isSel ? '4px #ec4899' : `2px ${col}55`
          }">✈</div>`,
          iconSize: [sizePx, sizePx],
          iconAnchor: [sizePx / 2, sizePx / 2],
          popupAnchor: [0, -10]
        });

        const mk = L.marker([ap.lat, ap.lon], { icon })
          .addTo(layers.airports)
          .bindPopup(
            `<b>${escapeHtml(ap.name)} (${escapeHtml(ap.iata)})</b>` +
              `<br><span style="color:#94a3b8">${escapeHtml(ap.city)}, ${escapeHtml(ap.country || ap.state)}</span>` +
              `<br><b style="color:${cr.style.hex}">${cr.style.word} · ${cr.pct}% full</b>` +
              `<br><b>${formatCount(cr.people)} of ${formatCount(cr.capacity)} people</b> inside T1–T${ap.terminals}` +
              `<br><span style="color:#94a3b8">Security: ~${cr.generalSecWaitMin}m · e-Passport: ~${cr.digiyatraWaitMin}m</span>` +
              `<br><button type="button" data-intl-pick="airport:${escapeHtml(ap.iata)}" style="margin-top:6px;padding:4px 8px;border-radius:6px;background:#db2777;color:#fff;font-size:11px;font-weight:700;border:none;cursor:pointer;">Show terminal zones &amp; flights →</button>`
          );

        if (isSel || z >= 6) {
          mk.bindTooltip(`${ap.iata} · ${formatCount(cr.people)} ppl (${cr.pct}%)`, {
            permanent: isSel,
            direction: 'right',
            offset: [8, 0],
            className: 'stn-label'
          });
        }
      });
    }

    // 5. Optional Live OpenSky Nearby Planes
    if (st.nearbyPlanes.aircraft?.length && st.nearbyPlanes.iata === st.selectedAirportIata) {
      st.nearbyPlanes.aircraft.forEach(a => {
        const icon = L.divIcon({
          className: 'plane-icon',
          html: `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" style="transform:rotate(${a.track}deg)"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg>`,
          iconSize: [20, 20],
          iconAnchor: [10, 10]
        });
        L.marker([a.lat, a.lon], { icon })
          .addTo(layers.planes)
          .bindPopup(
            `<b>${escapeHtml(a.callsign || a.icao24)}</b> (${escapeHtml(a.country)})<br>Est. onboard: <b>${a.estPax} of ${a.paxCapacity} people</b>`
          );
      });
    }
  }, []);

  // Initialize Leaflet International Map
  useEffect(() => {
    const el = mapElRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      zoomControl: true,
      attributionControl: true,
      preferCanvas: false,
      minZoom: 2
    }).setView([25, 15], 2);

    mapRef.current = map;
    canvasRef.current = L.canvas({ padding: 0.5 }).addTo(map);
    layersRef.current = {
      rail: L.layerGroup().addTo(map),
      metro: L.layerGroup().addTo(map),
      buses: L.layerGroup().addTo(map),
      airports: L.layerGroup().addTo(map),
      planes: L.layerGroup().addTo(map)
    };

    map.on('popupopen', evt => {
      popupOpenRef.current = true;
      const popupEl = evt.popup?.getElement();
      if (!popupEl) return;
      const btn = popupEl.querySelector<HTMLElement>('[data-intl-pick]');
      if (btn) {
        btn.onclick = () => {
          const val = btn.getAttribute('data-intl-pick') || '';
          const [kind, id] = val.split(':');
          if (kind === 'metro' && id) {
            setMode('metro');
            setSelectedMetroId(id);
          } else if (kind === 'rail' && id) {
            setMode('rail');
            setSelectedRailId(id);
          } else if (kind === 'airport' && id) {
            setMode('airport');
            setSelectedAirportIata(id);
          } else if (kind === 'bus' && id) {
            setMode('bus');
            setSelectedBusId(id);
          }
          popupOpenRef.current = false;
          map.closePopup();
        };
      }
    });

    map.on('popupclose', () => {
      popupOpenRef.current = false;
    });

    map.on('moveend', () => {
      try {
        const c = map.getCenter();
        setMapCenter([c.lat, c.lng]);
        setMapZoom(map.getZoom());
      } catch {
        // ignore detached map
      }
      if (!popupOpenRef.current) renderMapLayers();
    });

    const ro = new ResizeObserver(() => {
      if (mapRef.current) map.invalidateSize({ pan: false });
    });
    ro.observe(el);

    const t = setTimeout(() => {
      if (!mapRef.current) return;
      map.invalidateSize({ pan: false });
      map.fitBounds(REGION_BOUNDS.all, { padding: [12, 12] });
      renderMapLayers();
    }, 100);

    return () => {
      clearTimeout(t);
      ro.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, [renderMapLayers]);

  const effectiveBaseStyle: BaseTileStyle = mapView === 'perspective' ? perspectiveBase : mapView;

  useEffect(() => {
    setTileFallbackOsm(false);
  }, [effectiveBaseStyle]);

  // Basemap tile switching (Roadmap / Street / Satellite / Hybrid / Terrain)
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
    const onErr = () => {
      tileErrors += 1;
      if (!tileFallbackOsm && effectiveBaseStyle === 'roadmap' && tileErrors === 4) {
        setTileFallbackOsm(true);
      }
    };

    const layer = createBasemapLayer(
      tileFallbackOsm ? 'street' : effectiveBaseStyle,
      isDark,
      FALLBACK_TILE,
      onErr
    );
    layer.addTo(map);
    tileRef.current = layer;
  }, [isDark, effectiveBaseStyle, tileFallbackOsm]);

  // Re-render layers when selection, mode, crowd, or 10s tick updates
  useEffect(() => {
    if (!popupOpenRef.current) {
      renderMapLayers();
    }
  }, [
    mode,
    regionFilter,
    layerOn,
    crowdMultiplier,
    tickPhase,
    selectedMetroId,
    selectedRailId,
    selectedAirportIata,
    selectedBusId,
    nearbyPlanes,
    renderMapLayers
  ]);

  // Zoom map smoothly when region filter changes
  const zoomToRegion = (region: string) => {
    setRegionFilter(region);
    const map = mapRef.current;
    if (!map) return;
    const b = REGION_BOUNDS[region] || REGION_BOUNDS.all;
    map.fitBounds(b, { padding: [14, 14] });
  };

  // Focus selected entity on the International map
  useEffect(() => {
    if (!focusTick || !mapRef.current) return;
    const map = mapRef.current;
    try {
      if (mode === 'metro') {
        map.fitBounds(activeMetro.line.coords, { padding: [36, 36], maxZoom: 11 });
      } else if (mode === 'rail') {
        map.fitBounds(activeRail.line.coords, { padding: [36, 36], maxZoom: 7 });
      } else if (mode === 'airport') {
        map.setView([activeAirport.airport.lat, activeAirport.airport.lon], 10);
      } else if (mode === 'bus') {
        const allCoords = activeBus.feed.routes.flatMap(r => r.coords || []);
        if (allCoords.length >= 2) {
          map.fitBounds(allCoords, { padding: [36, 36], maxZoom: 12 });
        } else {
          map.setView(activeBus.feed.center, 11);
        }
      }
    } catch {
      // ignore invalid bounds
    }
  }, [focusTick, mode, activeMetro, activeRail, activeAirport, activeBus]);

  const pickMetro = (line: IndiaTransitLine) => {
    setMode('metro');
    setSelectedMetroId(line.id);
    setFocusTick(t => t + 1);
  };
  const pickRail = (line: IndiaTransitLine) => {
    setMode('rail');
    setSelectedRailId(line.id);
    setFocusTick(t => t + 1);
  };
  const pickAirport = (ap: IndiaAirport) => {
    setMode('airport');
    setSelectedAirportIata(ap.iata);
    setFocusTick(t => t + 1);
  };
  const pickBus = (feed: GtfsFeed) => {
    setMode('bus');
    setSelectedBusId(feed.id);
    setFocusTick(t => t + 1);
  };

  return (
    <div className="space-y-5">
      {/* Header + Combined Exact World People Totals */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3.5">
          <div>
            <h1 className="font-extrabold text-lg sm:text-xl text-slate-900 dark:text-white flex items-center gap-2">
              <Globe className="w-5 h-5 text-pink-600 dark:text-pink-400" />
              <span>International Transit — Metro, Railways, Airports &amp; Buses</span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Exact live people counts across {summary.metro.lines} global metro lines, {summary.rail.lines} rail corridors, {summary.airport.airports} international airports, and {summary.bus.networks} world bus networks. Refreshes every 10 seconds.
            </p>
          </div>
          <div className="text-left lg:text-right shrink-0">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Total People Traveling Worldwide
            </div>
            <div className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
              {formatCount(summary.total.people)}{' '}
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                of {formatCount(summary.total.capacity)} ({summary.total.pct}%)
              </span>
            </div>
          </div>
        </div>

        {/* 4 Clickable International Mode KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {(
            [
              {
                key: 'metro' as IntlMode,
                title: `International Metro (${summary.metro.lines})`,
                people: summary.metro.people,
                cap: summary.metro.capacity,
                pct: summary.metro.pct,
                sub: `${summary.metro.trains} active trains`,
                Icon: TrainFront
              },
              {
                key: 'rail' as IntlMode,
                title: `International Railways (${summary.rail.lines})`,
                people: summary.rail.people,
                cap: summary.rail.capacity,
                pct: summary.rail.pct,
                sub: `${summary.rail.trains} active trains`,
                Icon: TrainTrack
              },
              {
                key: 'airport' as IntlMode,
                title: `International Airports (${summary.airport.airports})`,
                people: summary.airport.people,
                cap: summary.airport.capacity,
                pct: summary.airport.pct,
                sub: 'Inside terminals & gates',
                Icon: PlaneTakeoff
              },
              {
                key: 'bus' as IntlMode,
                title: `International Buses (${summary.bus.networks})`,
                people: summary.bus.people,
                cap: summary.bus.capacity,
                pct: summary.bus.pct,
                sub: 'City buses & coaches',
                Icon: Bus
              }
            ] as const
          ).map(card => {
            const active = mode === card.key;
            const Icon = card.Icon;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => setMode(card.key)}
                className={`text-left rounded-xl p-3.5 border transition-colors ${
                  active
                    ? 'bg-pink-50 dark:bg-pink-500/12 border-pink-400 dark:border-pink-500/60'
                    : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                    <Icon className="w-4 h-4 text-pink-600 dark:text-pink-400 shrink-0" />
                    <span className="truncate">{card.title}</span>
                  </span>
                  <span className="text-xs font-mono font-bold tabular-nums text-pink-600 dark:text-pink-400">
                    {card.pct}%
                  </span>
                </div>
                <div className="mt-1.5 text-lg font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                  {formatCount(card.people)}
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {' '}
                    / {formatCount(card.cap)} people
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{card.sub}</div>
              </button>
            );
          })}
        </div>

        {/* Region + Search + Crowd Level Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-1">
          <div className="lg:col-span-5 relative">
            <label htmlFor="intl-search" className="sr-only">
              Search international transit
            </label>
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="intl-search"
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={
                mode === 'metro'
                  ? 'Search London, Tokyo, Paris, NYC Subway, Singapore...'
                  : mode === 'rail'
                  ? 'Search Shinkansen, Eurostar, TGV, ICE, Amtrak...'
                  : mode === 'airport'
                  ? 'Search LHR, DXB, SIN, JFK, HND, Heathrow, Dubai...'
                  : 'Search London TfL, NYC MTA, Tokyo, Dubai, FlixBus...'
              }
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="lg:col-span-4 flex flex-wrap items-center gap-1.5">
            <select
              aria-label="Filter by world region"
              value={regionFilter}
              onChange={e => zoomToRegion(e.target.value)}
              className="flex-1 px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            >
              {REGION_LIST.map(r => (
                <option key={r} value={r}>
                  {r === 'all' ? 'All World Regions' : r}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by crowd level"
              value={crowdFilter}
              onChange={e => setCrowdFilter(e.target.value as 'all' | 'low' | 'mid' | 'high')}
              className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="all">All Crowds</option>
              <option value="low">Quiet (&lt;40%)</option>
              <option value="mid">Busy (40–75%)</option>
              <option value="high">Very Crowded (75%+)</option>
            </select>
          </div>

          <div className="lg:col-span-3 flex items-center gap-2">
            {quickExtremes && (
              <>
                <button
                  type="button"
                  onClick={quickExtremes.onPickQuiet}
                  className="flex-1 px-2.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 truncate"
                  title={`Least crowded: ${quickExtremes.quietLabel} (${quickExtremes.quietPct}%)`}
                >
                  Quietest · {quickExtremes.quietPct}%
                </button>
                <button
                  type="button"
                  onClick={quickExtremes.onPickBusy}
                  className="flex-1 px-2.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-[11px] font-semibold text-rose-700 dark:text-rose-300 truncate"
                  title={`Most crowded: ${quickExtremes.busyLabel} (${quickExtremes.busyPct}%)`}
                >
                  Busiest · {quickExtremes.busyPct}%
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Interactive International Map + Live Selected Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Built-in International Map */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-base text-slate-900 dark:text-slate-100">
                International Live Transit Map
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click any airplane, metro line, rail corridor, or bus dot to inspect exact passenger numbers.
              </p>
            </div>
            <button
              type="button"
              onClick={() => zoomToRegion('all')}
              className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              Reset World View
            </button>
          </div>

          {/* Map Layer & Region Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['metro', `Metro (${INTERNATIONAL_METRO_LINES.length})`],
                ['rail', `Railways (${INTERNATIONAL_RAILWAY_LINES.length})`],
                ['airports', `Airports (${INTERNATIONAL_AIRPORTS.length})`],
                ['buses', `Buses (${INTERNATIONAL_BUS_NETWORKS.length})`],
                ['crowd', 'Crowd Colors']
              ] as const
            ).map(([k, lbl]) => {
              const on = layerOn[k];
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setLayerOn(prev => ({ ...prev, [k]: !prev[k] }))}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                    on
                      ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {lbl}
                </button>
              );
            })}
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
              const fallbackTarget: [number, number] =
                mode === 'airport'
                  ? [activeAirport.airport.lat, activeAirport.airport.lon]
                  : mode === 'bus'
                  ? activeBus.feed.center
                  : mode === 'metro'
                  ? activeMetro.line.coords[0]
                  : activeRail.line.coords[0];
              map.setView(mapZoom <= 4 ? fallbackTarget : mapCenter, 16);
            }}
          />

          <div
            style={{ minHeight: '22rem', height: '28rem', width: '100%' }}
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
              id="intl-transit-map"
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
            />

            {mapView === 'perspective' && useWebgl3d && (
              <div className="absolute inset-0 z-[440] bg-slate-900">
                <MapLibre3DView
                  center={
                    mode === 'airport'
                      ? [activeAirport.airport.lat, activeAirport.airport.lon]
                      : mode === 'bus'
                      ? activeBus.feed.center
                      : mode === 'metro'
                      ? activeMetro.line.coords[0]
                      : activeRail.line.coords[0]
                  }
                  zoom={15}
                  pitch={perspective.pitch}
                  bearing={perspective.bearing}
                  isDark={isDark}
                  label={
                    mode === 'airport'
                      ? activeAirport.airport.name
                      : mode === 'bus'
                      ? activeBus.feed.name
                      : mode === 'metro'
                      ? activeMetro.line.name
                      : activeRail.line.name
                  }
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

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-700 dark:text-slate-300">Crowd Colors:</span>
            <span className="flex items-center gap-1.5">
              <i className="w-2.5 h-2.5 rounded-full inline-block bg-emerald-600" />
              Quiet (&lt;40%)
            </span>
            <span className="flex items-center gap-1.5">
              <i className="w-2.5 h-2.5 rounded-full inline-block bg-amber-500" />
              Busy (40–75%)
            </span>
            <span className="flex items-center gap-1.5">
              <i className="w-2.5 h-2.5 rounded-full inline-block bg-rose-600" />
              Very Crowded (75%+)
            </span>
          </div>
        </section>

        {/* Right Column: Selected Item Exact People Breakdown */}
        <section className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
          {mode === 'metro' && (
            <>
              <div className="flex items-start justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {activeMetro.line.system} · {activeMetro.line.states}
                  </div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white truncate mt-0.5">
                    {activeMetro.line.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setFocusTick(t => t + 1)}
                  className="px-2.5 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-700 text-white text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Map</span>
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Exact People on Line Now</span>
                  <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                    {formatCount(activeMetro.crowd.people)}{' '}
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      / {formatCount(activeMetro.crowd.capacity)}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`text-sm font-bold ${activeMetro.crowd.style.text}`}>
                    {activeMetro.crowd.pct}% · {activeMetro.crowd.style.word}
                  </span>
                  <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
                    {activeMetro.line.activeTrains} trains · ~{formatCount(activeMetro.crowd.avgPerTrain)} ppl/train
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-pink-600 dark:text-pink-400" />
                  <span>Exact People Inside Each Car (Typical Train)</span>
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {activeMetro.crowd.units.map(u => (
                    <div
                      key={u.label}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800"
                    >
                      <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 truncate">
                        {u.label}
                      </div>
                      <div className="text-sm font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                        {formatCount(u.people)}
                        <span className="text-[10px] font-normal text-slate-500"> / {u.capacity}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            u.pct > 75 ? 'bg-rose-600' : u.pct > 40 ? 'bg-amber-500' : 'bg-emerald-600'
                          }`}
                          style={{ width: `${u.pct}%` }}
                        />
                      </div>
                      <div className="text-[10px] font-mono tabular-nums text-slate-500 mt-1">{u.pct}% full</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200 dark:border-slate-800">
                Key stations: <span className="text-slate-700 dark:text-slate-300">{activeMetro.line.keyStations.join(' → ')}</span>
              </div>
            </>
          )}

          {mode === 'rail' && (
            <>
              <div className="flex items-start justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {activeRail.line.system} · {activeRail.line.states}
                  </div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white truncate mt-0.5">
                    {activeRail.line.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setFocusTick(t => t + 1)}
                  className="px-2.5 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-700 text-white text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Map</span>
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Exact People on Corridor</span>
                  <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                    {formatCount(activeRail.crowd.people)}{' '}
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      / {formatCount(activeRail.crowd.capacity)}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`text-sm font-bold ${activeRail.crowd.style.text}`}>
                    {activeRail.crowd.pct}% · {activeRail.crowd.style.word}
                  </span>
                  <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
                    {activeRail.line.activeTrains} trains · ~{formatCount(activeRail.crowd.avgPerTrain)} ppl/train
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-pink-600 dark:text-pink-400" />
                  <span>Exact People by Train Class</span>
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {activeRail.crowd.units.map(u => (
                    <div
                      key={u.label}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800"
                    >
                      <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 truncate">
                        {u.label}
                      </div>
                      <div className="text-sm font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                        {formatCount(u.people)}
                        <span className="text-[10px] font-normal text-slate-500"> / {formatCount(u.capacity)}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            u.pct > 75 ? 'bg-rose-600' : u.pct > 40 ? 'bg-amber-500' : 'bg-emerald-600'
                          }`}
                          style={{ width: `${u.pct}%` }}
                        />
                      </div>
                      <div className="text-[10px] font-mono tabular-nums text-slate-500 mt-1">{u.pct}% full</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200 dark:border-slate-800">
                Key stops ({activeRail.line.lengthKm} km):{' '}
                <span className="text-slate-700 dark:text-slate-300">{activeRail.line.keyStations.join(' → ')}</span>
              </div>
            </>
          )}

          {mode === 'airport' && (
            <>
              <div className="flex items-start justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {activeAirport.airport.city}, {activeAirport.airport.country || activeAirport.airport.state} · T1–T
                    {activeAirport.airport.terminals}
                  </div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white truncate mt-0.5">
                    {activeAirport.airport.name} ({activeAirport.airport.iata})
                  </h2>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => fetchNearbyPlanes(activeAirport.airport)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1 whitespace-nowrap"
                    title="Fetch live OpenSky aircraft near this airport"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${nearbyPlanes.status === 'loading' ? 'animate-spin' : ''}`} />
                    <span>Sky</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFocusTick(t => t + 1)}
                    className="px-2.5 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-700 text-white text-xs font-semibold flex items-center gap-1 whitespace-nowrap"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Map</span>
                  </button>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Exact People Inside Terminals</span>
                  <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                    {formatCount(activeAirport.crowd.people)}{' '}
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      / {formatCount(activeAirport.crowd.capacity)}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`text-sm font-bold ${activeAirport.crowd.style.text}`}>
                    {activeAirport.crowd.pct}% · {activeAirport.crowd.style.word}
                  </span>
                  <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5 flex items-center justify-end gap-2">
                    <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                      <ShieldCheck className="w-3.5 h-3.5" /> e-Passport ~{activeAirport.crowd.digiyatraWaitMin}m
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> Gen ~{activeAirport.crowd.generalSecWaitMin}m
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {activeAirport.crowd.zones.map(z => {
                  const zm = computeZoneMetrics(z, crowdMultiplier);
                  return (
                    <div
                      key={z.name}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800"
                    >
                      <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 truncate">
                        {z.cabin}
                      </div>
                      <div className="text-sm font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                        {formatCount(zm.zonePeople)}
                        <span className="text-[10px] font-normal text-slate-500"> / {formatCount(zm.zoneCapacity)}</span>
                      </div>
                      <div className="text-[10px] font-mono tabular-nums text-slate-500 mt-0.5">
                        {zm.pct}%{zm.wait != null ? ` · ~${zm.wait}m wait` : ''}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
                  <span>Next Departures &amp; People Onboard</span>
                  {nearbyPlanes.iata === activeAirport.airport.iata && nearbyPlanes.aircraft && (
                    <span className="font-mono text-[11px] text-amber-600 dark:text-amber-400">
                      {nearbyPlanes.aircraft.length} planes tracked overhead
                    </span>
                  )}
                </div>
                <div className="max-h-40 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                  {activeAirportFlights.map(f => (
                    <div key={f.id} className="py-1.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-mono font-bold text-pink-600 dark:text-pink-400 mr-1.5">{f.id}</span>
                        <span className="font-medium text-slate-800 dark:text-slate-200 truncate">{f.dest}</span>
                      </div>
                      <div className="font-mono tabular-nums text-[11px] text-slate-600 dark:text-slate-300 shrink-0">
                        {f.peopleCount}/{f.capacity} pax ({f.density}%)
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {mode === 'bus' && (
            <>
              <div className="flex items-start justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {activeBus.crowd.city}, {activeBus.crowd.country} · {activeBus.feed.region}
                  </div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white truncate mt-0.5">
                    {activeBus.feed.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setFocusTick(t => t + 1)}
                  className="px-2.5 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-700 text-white text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Map</span>
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Exact People Riding Buses Now</span>
                  <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                    {formatCount(activeBus.crowd.estPassengers)}{' '}
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      / {formatCount(activeBus.crowd.networkCapacity)}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`text-sm font-bold ${activeBus.crowd.style.text}`}>
                    {activeBus.crowd.pct}% · {activeBus.crowd.style.word}
                  </span>
                  <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
                    {activeBus.crowd.freeSeats} free seats · {activeBus.crowd.standing} standing/bus
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Typical bus capacity: {activeBus.crowd.busCapacity} people</span>
                <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                  {activeBus.feed.fareRange}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <th className="py-1.5 pr-2">Route</th>
                      <th className="py-1.5 px-2">Corridor</th>
                      <th className="py-1.5 px-2">Every</th>
                      <th className="py-1.5 px-2">Fare</th>
                      <th className="py-1.5 pl-2 text-right">People</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {activeBus.feed.routes.map(rt => {
                      const d = scaleDensity(rt.density, crowdMultiplier);
                      const cap = rt.capacity || 84;
                      const pax = Math.min(cap, Math.round((d / 100) * cap));
                      return (
                        <tr key={rt.id}>
                          <td className="py-2 pr-2 font-mono font-bold text-pink-600 dark:text-pink-400 whitespace-nowrap">
                            {rt.id}
                          </td>
                          <td className="py-2 px-2">
                            <div className="font-semibold text-slate-900 dark:text-slate-100">{rt.dest}</div>
                            <div className="text-[10px] text-slate-500">{rt.line}</div>
                          </td>
                          <td className="py-2 px-2 font-mono tabular-nums whitespace-nowrap">
                            {rt.inMin + delayMinutes}m
                          </td>
                          <td className="py-2 px-2 font-mono whitespace-nowrap text-amber-600 dark:text-amber-400">
                            {rt.fare || '—'}
                          </td>
                          <td className="py-2 pl-2 text-right font-mono tabular-nums font-bold whitespace-nowrap">
                            {pax}/{cap} ({d}%)
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Full International Crowd Grid for Active Mode */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="font-bold text-sm text-slate-900 dark:text-slate-100">
            {mode === 'metro' && `All ${filteredMetro.length} International Metro Lines — Live People Count`}
            {mode === 'rail' && `All ${filteredRail.length} International Railway Lines — Live People Count`}
            {mode === 'airport' && `All ${filteredAirports.length} International Airports — Live People Count`}
            {mode === 'bus' && `All ${filteredBuses.length} International Bus Networks — Live People Count`}
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Click any card to focus the map and see detailed crowd counts
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 max-h-[26rem] overflow-y-auto pr-1">
          {mode === 'metro' &&
            filteredMetro.map(({ line, crowd }) => {
              const active = line.id === activeMetro.line.id;
              return (
                <button
                  key={line.id}
                  type="button"
                  onClick={() => pickMetro(line)}
                  className={`text-left p-3 rounded-xl border transition ${crowd.style.tile} ${
                    active ? 'ring-2 ring-pink-500' : 'hover:opacity-90'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-xs truncate">{line.shortName}</span>
                    <span className="font-black text-xs font-mono tabular-nums shrink-0">{crowd.pct}%</span>
                  </div>
                  <div className="text-[11px] opacity-80 truncate mt-0.5">
                    {line.system} · {line.states}
                  </div>
                  <div className="text-[10px] mt-2 pt-1.5 border-t border-current/15 flex justify-between gap-1 font-mono tabular-nums">
                    <span>
                      {formatCount(crowd.people)} / {formatCount(crowd.capacity)} ppl
                    </span>
                    <span>{line.activeTrains} trains</span>
                  </div>
                </button>
              );
            })}

          {mode === 'rail' &&
            filteredRail.map(({ line, crowd }) => {
              const active = line.id === activeRail.line.id;
              return (
                <button
                  key={line.id}
                  type="button"
                  onClick={() => pickRail(line)}
                  className={`text-left p-3 rounded-xl border transition ${crowd.style.tile} ${
                    active ? 'ring-2 ring-pink-500' : 'hover:opacity-90'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-xs truncate">{line.shortName}</span>
                    <span className="font-black text-xs font-mono tabular-nums shrink-0">{crowd.pct}%</span>
                  </div>
                  <div className="text-[11px] opacity-80 truncate mt-0.5">
                    {line.system} · {line.states}
                  </div>
                  <div className="text-[10px] mt-2 pt-1.5 border-t border-current/15 flex justify-between gap-1 font-mono tabular-nums">
                    <span>
                      {formatCount(crowd.people)} / {formatCount(crowd.capacity)} ppl
                    </span>
                    <span>{line.lengthKm} km</span>
                  </div>
                </button>
              );
            })}

          {mode === 'airport' &&
            filteredAirports.map(({ airport, crowd }) => {
              const active = airport.iata === activeAirport.airport.iata;
              return (
                <button
                  key={airport.iata}
                  type="button"
                  onClick={() => pickAirport(airport)}
                  className={`text-left p-3 rounded-xl border transition ${crowd.style.tile} ${
                    active ? 'ring-2 ring-pink-500' : 'hover:opacity-90'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-extrabold text-xs">
                      {airport.iata} · {airport.city}
                    </span>
                    <span className="font-black text-xs font-mono tabular-nums shrink-0">{crowd.pct}%</span>
                  </div>
                  <div className="text-[11px] opacity-80 truncate mt-0.5">
                    {airport.country || airport.state} · T1–T{airport.terminals}
                  </div>
                  <div className="text-[10px] mt-2 pt-1.5 border-t border-current/15 flex justify-between gap-1 font-mono tabular-nums">
                    <span>
                      {formatCount(crowd.people)} / {formatCount(crowd.capacity)} ppl
                    </span>
                    <span>~{crowd.generalSecWaitMin}m sec</span>
                  </div>
                </button>
              );
            })}

          {mode === 'bus' &&
            filteredBuses.map(({ feed, crowd }) => {
              const active = feed.id === activeBus.feed.id;
              return (
                <button
                  key={feed.id}
                  type="button"
                  onClick={() => pickBus(feed)}
                  className={`text-left p-3 rounded-xl border transition ${crowd.style.tile} ${
                    active ? 'ring-2 ring-pink-500' : 'hover:opacity-90'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-xs truncate">{feed.name}</span>
                    <span className="font-black text-xs font-mono tabular-nums shrink-0">{crowd.pct}%</span>
                  </div>
                  <div className="text-[11px] opacity-80 truncate mt-0.5">
                    {crowd.city}, {crowd.country}
                  </div>
                  <div className="text-[10px] mt-2 pt-1.5 border-t border-current/15 flex justify-between gap-1 font-mono tabular-nums">
                    <span>
                      {formatCount(crowd.estPassengers)} / {formatCount(crowd.networkCapacity)} ppl
                    </span>
                    <span>{crowd.freeSeats} seats</span>
                  </div>
                </button>
              );
            })}
        </div>

        {(mode === 'metro' ? filteredMetro.length : mode === 'rail' ? filteredRail.length : mode === 'airport' ? filteredAirports.length : filteredBuses.length) === 0 && (
          <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
            <p>No international transit routes matched your filter.</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCrowdFilter('all');
                zoomToRegion('all');
              }}
              className="px-3 py-1.5 rounded-lg bg-pink-600 text-white font-semibold"
            >
              Show All International Routes
            </button>
          </div>
        )}
      </section>

      {/* Selected International Hub: Forecast, Live Weather & Rider Check-In */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <BestTimeForecast
          label={
            mode === 'metro'
              ? activeMetro.line.shortName
              : mode === 'rail'
              ? activeRail.line.shortName
              : mode === 'airport'
              ? activeAirport.airport.iata
              : activeBus.feed.name
          }
          capacity={
            mode === 'metro'
              ? activeMetro.crowd.capacity
              : mode === 'rail'
              ? activeRail.crowd.capacity
              : mode === 'airport'
              ? activeAirport.crowd.capacity
              : activeBus.crowd.networkCapacity
          }
          currentPct={
            mode === 'metro'
              ? activeMetro.crowd.pct
              : mode === 'rail'
              ? activeRail.crowd.pct
              : mode === 'airport'
              ? activeAirport.crowd.pct
              : activeBus.crowd.pct
          }
          seed={
            mode === 'metro'
              ? activeMetro.line.id
              : mode === 'rail'
              ? activeRail.line.id
              : mode === 'airport'
              ? activeAirport.airport.iata
              : activeBus.feed.id
          }
        />

        <WeatherImpactCard
          lat={
            mode === 'airport'
              ? activeAirport.airport.lat
              : mode === 'bus'
              ? activeBus.feed.center[0]
              : mode === 'metro'
              ? activeMetro.line.coords[0][0]
              : activeRail.line.coords[0][0]
          }
          lon={
            mode === 'airport'
              ? activeAirport.airport.lon
              : mode === 'bus'
              ? activeBus.feed.center[1]
              : mode === 'metro'
              ? activeMetro.line.coords[0][1]
              : activeRail.line.coords[0][1]
          }
          placeLabel={
            mode === 'airport'
              ? activeAirport.airport.city
              : mode === 'bus'
              ? activeBus.crowd.city
              : mode === 'metro'
              ? activeMetro.line.cityOrZone
              : activeRail.line.system
          }
        />

        <CrowdCheckInWidget
          targetKey={
            mode === 'airport'
              ? `intl:ap:${activeAirport.airport.iata}`
              : mode === 'bus'
              ? `intl:bus:${activeBus.feed.id}`
              : mode === 'metro'
              ? `intl:metro:${activeMetro.line.id}`
              : `intl:rail:${activeRail.line.id}`
          }
          targetLabel={
            mode === 'airport'
              ? `${activeAirport.airport.iata} (${activeAirport.airport.city})`
              : mode === 'bus'
              ? activeBus.feed.name
              : mode === 'metro'
              ? activeMetro.line.shortName
              : activeRail.line.shortName
          }
        />
      </div>
    </div>
  );
};
