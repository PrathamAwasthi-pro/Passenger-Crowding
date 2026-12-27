import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Copy,
  Download,
  Mic,
  MicOff,
  Navigation,
  Search,
  Share2,
  X
} from 'lucide-react';
import { ALL_AIRPORTS, CITIES, type GtfsFeed } from '../data/transitData';
import { ALL_METRO_LINES, ALL_RAILWAY_LINES, type IndiaTransitLine } from '../data/metroRailNetwork';
import {
  formatCount,
  getAirportCrowd,
  getGtfsFeedCrowd,
  getTransitLineCrowd
} from '../utils/crowdMath';
import { useI18n } from '../i18n/I18nContext';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';

export type ToolsTab = 'search' | 'compare' | 'route' | 'export';

interface UnifiedItem {
  id: string;
  label: string;
  subtitle: string;
  kind: 'airport' | 'metro' | 'rail' | 'bus';
  scope: 'india' | 'international';
  people: number;
  capacity: number;
  pct: number;
  lat: number;
  lon: number;
  iata?: string;
  line?: IndiaTransitLine;
  feed?: GtfsFeed;
}

interface GlobalToolsDrawerProps {
  open: boolean;
  initialTab?: ToolsTab;
  crowdMultiplier: number;
  tickPhase: number;
  gtfsFeeds: GtfsFeed[];
  activeReportTitle: string;
  activeReportPeople: number;
  activeReportCapacity: number;
  activeReportPct: number;
  onClose: () => void;
  onJumpToItem: (item: {
    kind: 'airport' | 'metro' | 'rail' | 'bus';
    scope: 'india' | 'international';
    iata?: string;
    line?: IndiaTransitLine;
    feed?: GtfsFeed;
  }) => void;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export const GlobalToolsDrawer: React.FC<GlobalToolsDrawerProps> = ({
  open,
  initialTab = 'search',
  crowdMultiplier,
  tickPhase,
  gtfsFeeds,
  activeReportTitle,
  activeReportPeople,
  activeReportCapacity,
  activeReportPct,
  onClose,
  onJumpToItem
}) => {
  const { t, langMeta } = useI18n();
  const [tab, setTab] = useState<ToolsTab>(initialTab);
  const [query, setQuery] = useState('');
  const [compareA, setCompareA] = useState('');
  const [compareB, setCompareB] = useState('');
  const [routeFrom, setRouteFrom] = useState(CITIES[0]?.id || 'delhi');
  const [routeTo, setRouteTo] = useState(CITIES[1]?.id || 'mumbai');
  const [copied, setCopied] = useState(false);

  const voice = useSpeechRecognition(langMeta.bcp47);

  React.useEffect(() => {
    const spoken = (voice.finalTranscript || voice.interimTranscript).trim();
    if (spoken) {
      setQuery(spoken);
    }
  }, [voice.finalTranscript, voice.interimTranscript]);

  React.useEffect(() => {
    if ((!open || tab !== 'search') && voice.listening) {
      voice.stop();
    }
  }, [open, tab, voice.listening, voice.stop]);

  const catalog = useMemo<UnifiedItem[]>(() => {
    const items: UnifiedItem[] = [];
    ALL_AIRPORTS.forEach(ap => {
      const cr = getAirportCrowd(ap, crowdMultiplier);
      items.push({
        id: `ap:${ap.iata}`,
        label: `${ap.name} (${ap.iata})`,
        subtitle: `${ap.city}, ${ap.country || ap.state}`,
        kind: 'airport',
        scope: ap.scope === 'international' ? 'international' : 'india',
        people: cr.people,
        capacity: cr.capacity,
        pct: cr.pct,
        lat: ap.lat,
        lon: ap.lon,
        iata: ap.iata
      });
    });
    ALL_METRO_LINES.forEach(line => {
      const cr = getTransitLineCrowd(line, crowdMultiplier, tickPhase);
      items.push({
        id: `ml:${line.id}`,
        label: line.name,
        subtitle: `${line.cityOrZone} · ${line.system}`,
        kind: 'metro',
        scope: line.scope === 'international' ? 'international' : 'india',
        people: cr.people,
        capacity: cr.capacity,
        pct: cr.pct,
        lat: line.coords[0][0],
        lon: line.coords[0][1],
        line
      });
    });
    ALL_RAILWAY_LINES.forEach(line => {
      const cr = getTransitLineCrowd(line, crowdMultiplier, tickPhase);
      items.push({
        id: `rl:${line.id}`,
        label: line.name,
        subtitle: `${line.system} · ${line.states}`,
        kind: 'rail',
        scope: line.scope === 'international' ? 'international' : 'india',
        people: cr.people,
        capacity: cr.capacity,
        pct: cr.pct,
        lat: line.coords[0][0],
        lon: line.coords[0][1],
        line
      });
    });
    gtfsFeeds.forEach(f => {
      const cr = getGtfsFeedCrowd(f, crowdMultiplier, tickPhase);
      items.push({
        id: `bus:${f.id}`,
        label: f.name,
        subtitle: `${cr.city}, ${f.scope === 'international' ? cr.country : cr.state}`,
        kind: 'bus',
        scope: f.scope === 'international' ? 'international' : 'india',
        people: cr.estPassengers,
        capacity: cr.networkCapacity,
        pct: cr.pct,
        lat: f.center[0],
        lon: f.center[1],
        feed: f
      });
    });
    return items;
  }, [crowdMultiplier, tickPhase, gtfsFeeds]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return catalog.slice(0, 24);
    return catalog
      .filter(it => `${it.label} ${it.subtitle} ${it.kind}`.toLowerCase().includes(q))
      .slice(0, 32);
  }, [catalog, query]);

  const itemA = catalog.find(x => x.id === compareA) || catalog[0];
  const itemB = catalog.find(x => x.id === compareB) || catalog[1] || catalog[0];

  const routeOptions = useMemo(() => {
    const fromCity = CITIES.find(c => c.id === routeFrom) || CITIES[0];
    const toCity = CITIES.find(c => c.id === routeTo) || CITIES[1] || CITIES[0];
    const distKm = Math.max(8, Math.round(haversineKm(fromCity.ll[0], fromCity.ll[1], toCity.ll[0], toCity.ll[1])));
    const basePct = Math.round(Math.min(96, Math.max(18, crowdMultiplier * 100)));
    const isShort = distKm <= 60;
    const fastest = isShort
      ? {
          mode: 'Express Metro / Airport Line',
          minutes: Math.max(16, Math.round(distKm * 2.1)),
          crowdPct: Math.min(98, basePct + 12),
          people: Math.round((Math.min(98, basePct + 12) / 100) * 1850),
          note: 'Direct corridor, fewer stops, busier during rush hours.'
        }
      : {
          mode: `Flight (${fromCity.name} → ${toCity.name})`,
          minutes: Math.max(65, Math.round((distKm / 720) * 60 + 75)),
          crowdPct: Math.min(96, Math.max(25, basePct + 6)),
          people: Math.round((Math.min(96, basePct + 6) / 100) * 2800),
          note: 'Fastest door-to-door including airport security time.'
        };
    const quietest = isShort
      ? {
          mode: 'Off-Peak Bus + Local Rail',
          minutes: Math.max(28, Math.round(distKm * 3.1)),
          crowdPct: Math.max(14, basePct - 18),
          people: Math.round((Math.max(14, basePct - 18) / 100) * 720),
          note: 'More seated space and lighter platforms.'
        }
      : {
          mode: `Rail Corridor / Overnight Express`,
          minutes: Math.max(180, Math.round((distKm / 82) * 60)),
          crowdPct: Math.max(16, basePct - 14),
          people: Math.round((Math.max(16, basePct - 14) / 100) * 1450),
          note: 'Lower terminal crowding, reserved berth comfort.'
        };
    return { fromCity, toCity, distKm, fastest, quietest };
  }, [routeFrom, routeTo, crowdMultiplier]);

  if (!open) return null;

  const summaryText = `PassengerLens Live Report\nHub/Line: ${activeReportTitle}\nPeople: ${formatCount(activeReportPeople)} of ${formatCount(activeReportCapacity)} (${activeReportPct}% full)\nUpdated: ${new Date().toLocaleString()}`;

  const copySummary = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const downloadCsv = () => {
    const header = 'Category,Scope,Name,Location,People,Capacity,PercentFull\n';
    const rows = catalog
      .map(
        it =>
          `${it.kind},${it.scope},"${it.label.replace(/"/g, '""')}","${it.subtitle.replace(/"/g, '""')}",${it.people},${it.capacity},${it.pct}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `passengerlens-crowds-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={t('tools')}
    >
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-bold text-base text-slate-900 dark:text-white">{t('tools')}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex gap-1.5 px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 overflow-x-auto no-scrollbar">
          {(
            [
              ['search', t('search'), Search],
              ['compare', t('compare'), ArrowLeftRight],
              ['route', t('routeFinder'), Navigation],
              ['export', t('exportShare'), Share2]
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                tab === id
                  ? 'bg-pink-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === 'search' && (
            <div className="space-y-3">
              <div className="relative flex items-center">
                <input
                  type="search"
                  autoFocus
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Search or speak any airport, metro, train, or bus…"
                  className={`w-full pl-3.5 ${
                    voice.supported ? 'pr-12' : 'pr-3.5'
                  } py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border ${
                    voice.listening
                      ? 'border-pink-500 ring-2 ring-pink-500/20'
                      : 'border-slate-200 dark:border-slate-700'
                  } text-sm text-slate-900 dark:text-white`}
                />
                {voice.supported && (
                  <button
                    type="button"
                    onClick={() => {
                      if (voice.listening) {
                        voice.stop();
                      } else {
                        voice.reset();
                        voice.start(langMeta.bcp47);
                      }
                    }}
                    aria-label={voice.listening ? 'Stop voice search' : 'Speak to search'}
                    title={voice.listening ? 'Stop listening' : `Speak in ${langMeta.name}`}
                    className={`absolute right-1.5 p-2 rounded-lg transition-colors ${
                      voice.listening
                        ? 'bg-pink-600 text-white animate-pulse'
                        : 'text-slate-500 dark:text-slate-400 hover:text-pink-600 dark:hover:text-pink-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                    }`}
                  >
                    {voice.listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </button>
                )}
              </div>
              {voice.listening && (
                <div className="text-[11px] font-medium text-pink-600 dark:text-pink-400">
                  Listening ({langMeta.bcp47})… say a station or airport name.
                </div>
              )}
              {voice.error && (
                <div className="text-[11px] text-rose-600 dark:text-rose-400">{voice.error}</div>
              )}
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Showing {filtered.length} of {catalog.length} hubs &amp; lines
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {filtered.map(it => (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => {
                      onJumpToItem({
                        kind: it.kind,
                        scope: it.scope,
                        iata: it.iata,
                        line: it.line,
                        feed: it.feed
                      });
                      onClose();
                    }}
                    className="text-left p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 hover:border-pink-500 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs text-slate-900 dark:text-white truncate">{it.label}</span>
                      <span
                        className={`text-[11px] font-mono font-bold shrink-0 ${
                          it.pct >= 80
                            ? 'text-rose-600 dark:text-rose-400'
                            : it.pct >= 50
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {it.pct}%
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {it.subtitle} · {it.kind.toUpperCase()} ({it.scope})
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300 mt-1">
                      {formatCount(it.people)} / {formatCount(it.capacity)} people
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === 'compare' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={itemA?.id || ''}
                  onChange={e => setCompareA(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                >
                  {catalog.map(it => (
                    <option key={it.id} value={it.id}>
                      {it.label} ({it.scope})
                    </option>
                  ))}
                </select>
                <select
                  value={itemB?.id || ''}
                  onChange={e => setCompareB(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                >
                  {catalog.map(it => (
                    <option key={it.id} value={it.id}>
                      {it.label} ({it.scope})
                    </option>
                  ))}
                </select>
              </div>

              {itemA && itemB && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[itemA, itemB].map((item, idx) => {
                    const other = idx === 0 ? itemB : itemA;
                    const quieter = item.pct < other.pct;
                    return (
                      <div
                        key={idx}
                        className={`p-4 rounded-2xl border space-y-2 ${
                          quieter
                            ? 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-500/5'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                            {item.kind} · {item.scope}
                          </span>
                          {quieter && (
                            <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                              Less Crowded
                            </span>
                          )}
                        </div>
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white">{item.label}</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{item.subtitle}</p>
                        <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                          {item.pct}%
                        </div>
                        <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              item.pct >= 80 ? 'bg-rose-500' : item.pct >= 50 ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.min(100, item.pct)}%` }}
                          />
                        </div>
                        <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {formatCount(item.people)} of {formatCount(item.capacity)} people
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'route' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 space-y-1">
                  <span>From City</span>
                  <select
                    value={routeFrom}
                    onChange={e => setRouteFrom(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  >
                    {CITIES.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 space-y-1">
                  <span>To City</span>
                  <select
                    value={routeTo}
                    onChange={e => setRouteTo(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  >
                    {CITIES.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="text-xs text-slate-500 dark:text-slate-400">
                Approx. distance: <strong className="font-mono">{routeOptions.distKm} km</strong>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/40 dark:bg-amber-500/5 space-y-1.5">
                  <div className="text-xs font-bold text-amber-700 dark:text-amber-300">{t('fastestRoute')}</div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">{routeOptions.fastest.mode}</div>
                  <div className="font-mono tabular-nums text-xs text-slate-700 dark:text-slate-200">
                    ~{routeOptions.fastest.minutes} min · {routeOptions.fastest.crowdPct}% crowded ({formatCount(routeOptions.fastest.people)} ppl)
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{routeOptions.fastest.note}</p>
                </div>

                <div className="p-4 rounded-2xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-500/5 space-y-1.5">
                  <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">{t('quietestRoute')}</div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">{routeOptions.quietest.mode}</div>
                  <div className="font-mono tabular-nums text-xs text-slate-700 dark:text-slate-200">
                    ~{routeOptions.quietest.minutes} min · {routeOptions.quietest.crowdPct}% crowded ({formatCount(routeOptions.quietest.people)} ppl)
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{routeOptions.quietest.note}</p>
                </div>
              </div>
            </div>
          )}

          {tab === 'export' && (
            <div className="space-y-4">
              <pre className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
                {summaryText}
              </pre>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={copySummary}
                  className="px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? t('copied') : t('copyReport')}</span>
                </button>
                <button
                  type="button"
                  onClick={downloadCsv}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-slate-200 text-white dark:text-slate-900 text-xs font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  <span>{t('downloadCsv')} ({catalog.length} rows)</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
