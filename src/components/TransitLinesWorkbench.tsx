import React, { useMemo, useState } from 'react';
import { Globe, MapPin, Navigation, TrainFront, TrainTrack, Users } from 'lucide-react';
import {
  ALL_METRO_LINES,
  ALL_RAILWAY_LINES,
  type IndiaTransitLine,
  type TransitLineMode
} from '../data/metroRailNetwork';
import { formatCount, getTransitLineCrowd } from '../utils/crowdMath';

interface TransitLinesWorkbenchProps {
  mode: TransitLineMode;
  selectedLineId: string | null;
  crowdMultiplier: number;
  tickPhase: number;
  onSelectLine: (line: IndiaTransitLine, focusMap?: boolean) => void;
  onChangeMode: (mode: TransitLineMode) => void;
  onRequestWorldView?: () => void;
}

type LineScope = 'all' | 'india' | 'international';

export const TransitLinesWorkbench: React.FC<TransitLinesWorkbenchProps> = ({
  mode,
  selectedLineId,
  crowdMultiplier,
  tickPhase,
  onSelectLine,
  onChangeMode,
  onRequestWorldView
}) => {
  const [scope, setScope] = useState<LineScope>('all');
  const [search, setSearch] = useState('');
  const [regionFilter, setRegionFilter] = useState('all');
  const [loadFilter, setLoadFilter] = useState<'all' | 'low' | 'mid' | 'high'>('all');

  const metroEnriched = useMemo(
    () =>
      ALL_METRO_LINES.map(line => ({
        line,
        crowd: getTransitLineCrowd(line, crowdMultiplier, tickPhase)
      })),
    [crowdMultiplier, tickPhase]
  );

  const railEnriched = useMemo(
    () =>
      ALL_RAILWAY_LINES.map(line => ({
        line,
        crowd: getTransitLineCrowd(line, crowdMultiplier, tickPhase)
      })),
    [crowdMultiplier, tickPhase]
  );

  const scopedMetro = useMemo(() => {
    if (scope === 'india') return metroEnriched.filter(x => x.line.scope !== 'international');
    if (scope === 'international') return metroEnriched.filter(x => x.line.scope === 'international');
    return metroEnriched;
  }, [metroEnriched, scope]);

  const scopedRail = useMemo(() => {
    if (scope === 'india') return railEnriched.filter(x => x.line.scope !== 'international');
    if (scope === 'international') return railEnriched.filter(x => x.line.scope === 'international');
    return railEnriched;
  }, [railEnriched, scope]);

  const totals = useMemo(() => {
    const mPeople = scopedMetro.reduce((s, x) => s + x.crowd.people, 0);
    const mCap = scopedMetro.reduce((s, x) => s + x.crowd.capacity, 0);
    const mTrains = scopedMetro.reduce((s, x) => s + x.line.activeTrains, 0);
    const rPeople = scopedRail.reduce((s, x) => s + x.crowd.people, 0);
    const rCap = scopedRail.reduce((s, x) => s + x.crowd.capacity, 0);
    const rTrains = scopedRail.reduce((s, x) => s + x.line.activeTrains, 0);
    return {
      mPeople,
      mCap,
      mPct: Math.round((mPeople / Math.max(1, mCap)) * 100),
      mTrains,
      rPeople,
      rCap,
      rPct: Math.round((rPeople / Math.max(1, rCap)) * 100),
      rTrains
    };
  }, [scopedMetro, scopedRail]);

  const activePool = mode === 'metro' ? scopedMetro : scopedRail;
  const fullModePool = mode === 'metro' ? metroEnriched : railEnriched;

  const regionOptions = useMemo(
    () => Array.from(new Set(activePool.map(x => x.line.cityOrZone))).sort((a, b) => a.localeCompare(b)),
    [activePool]
  );

  const effectiveRegion = regionOptions.includes(regionFilter) ? regionFilter : 'all';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activePool.filter(({ line, crowd }) => {
      if (effectiveRegion !== 'all' && line.cityOrZone !== effectiveRegion) return false;
      if (loadFilter !== 'all' && crowd.severity !== loadFilter) return false;
      if (!q) return true;
      const hay = `${line.name} ${line.shortName} ${line.system} ${line.cityOrZone} ${line.states} ${line.region || ''} ${line.keyStations.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [activePool, effectiveRegion, loadFilter, search]);

  const sortedByPct = useMemo(() => [...activePool].sort((a, b) => a.crowd.pct - b.crowd.pct), [activePool]);
  const quietest = sortedByPct[0];
  const busiest = sortedByPct[sortedByPct.length - 1];

  const activeEntry = useMemo(
    () => fullModePool.find(x => x.line.id === selectedLineId) || activePool[0] || fullModePool[0],
    [fullModePool, activePool, selectedLineId]
  );

  const scopeLabel = scope === 'india' ? 'India' : scope === 'international' ? 'International' : 'India & World';

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
      {/* Header + Scope + Exact People Totals */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <h2 className="font-bold text-base sm:text-lg text-slate-900 dark:text-slate-100 flex items-center gap-2">
            {mode === 'metro' ? (
              <TrainFront className="w-5 h-5 text-pink-600 dark:text-pink-400" />
            ) : (
              <TrainTrack className="w-5 h-5 text-pink-600 dark:text-pink-400" />
            )}
            <span>India &amp; International Metro &amp; Railway Lines</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Metro ({scopeLabel}):{' '}
            <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {formatCount(totals.mPeople)} of {formatCount(totals.mCap)} people
            </strong>{' '}
            ({totals.mPct}% full across {totals.mTrains} trains)
            <span className="mx-1.5" aria-hidden="true">·</span>
            Railways ({scopeLabel}):{' '}
            <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {formatCount(totals.rPeople)} of {formatCount(totals.rCap)} people
            </strong>{' '}
            ({totals.rPct}% full across {totals.rTrains} trains)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex rounded-lg p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            {(
              [
                ['all', 'All'],
                ['india', 'India'],
                ['international', 'International']
              ] as const
            ).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setScope(val);
                  setRegionFilter('all');
                  if (val === 'international' && onRequestWorldView) {
                    onRequestWorldView();
                  }
                }}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  scope === val
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-lg p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                setRegionFilter('all');
                onChangeMode('metro');
              }}
              className={`px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                mode === 'metro'
                  ? 'bg-pink-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Metro Lines ({scopedMetro.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setRegionFilter('all');
                onChangeMode('rail');
              }}
              className={`px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                mode === 'rail'
                  ? 'bg-pink-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Railway Lines ({scopedRail.length})
            </button>
          </div>
        </div>
      </div>

      {/* Filters + Quick Jump */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
        <div className="lg:col-span-4">
          <label htmlFor="line-search" className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Find a Line, City, Country or Station
          </label>
          <input
            id="line-search"
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={
              mode === 'metro'
                ? 'Yellow Line, Elizabeth Line, Yamanote, New York, Paris...'
                : 'Shinkansen, Eurostar, Amtrak, TGV, Konkan, Howrah...'
            }
            className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="lg:col-span-3">
          <label htmlFor="line-region-filter" className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            {mode === 'metro' ? 'City' : 'Railway Region / Country'}
          </label>
          <select
            id="line-region-filter"
            value={effectiveRegion}
            onChange={e => setRegionFilter(e.target.value)}
            className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
          >
            <option value="all">{mode === 'metro' ? `All Cities (${regionOptions.length})` : `All Regions (${regionOptions.length})`}</option>
            {regionOptions.map(r => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="line-crowd-filter" className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            How Crowded?
          </label>
          <select
            id="line-crowd-filter"
            value={loadFilter}
            onChange={e => setLoadFilter(e.target.value as 'all' | 'low' | 'mid' | 'high')}
            className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
          >
            <option value="all">All Levels</option>
            <option value="low">Quiet (&lt;40%)</option>
            <option value="mid">Busy (40–75%)</option>
            <option value="high">Very Crowded (&gt;75%)</option>
          </select>
        </div>

        <div className="lg:col-span-3 flex flex-wrap gap-2 justify-start lg:justify-end">
          {quietest && (
            <button
              type="button"
              onClick={() => onSelectLine(quietest.line, true)}
              className="px-2.5 py-2 rounded-xl border border-emerald-200 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              Least Crowded: {quietest.line.shortName} ({quietest.crowd.pct}%)
            </button>
          )}
          {busiest && (
            <button
              type="button"
              onClick={() => onSelectLine(busiest.line, true)}
              className="px-2.5 py-2 rounded-xl border border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 text-rose-800 dark:text-rose-300 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              Most Crowded: {busiest.line.shortName} ({busiest.crowd.pct}%)
            </button>
          )}
        </div>
      </div>

      {/* Selected Line Detailed People Count & Coach/Class Breakdown */}
      {activeEntry && (
        <div className="py-3 border-y border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: activeEntry.line.colorHex }}
                  aria-hidden="true"
                />
                {activeEntry.line.scope === 'international' && <Globe className="w-3.5 h-3.5 text-sky-500 shrink-0" />}
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                  {activeEntry.line.name}
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span>{activeEntry.line.system}</span>
                <span aria-hidden="true">·</span>
                <span>{activeEntry.line.states}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{activeEntry.line.lengthKm} km</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{activeEntry.line.stationsCount} stations</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{activeEntry.line.activeTrains} trains running</span>
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 flex items-center gap-1.5 truncate">
                <MapPin className="w-3.5 h-3.5 text-pink-600 dark:text-pink-400 shrink-0" />
                <span className="truncate">{activeEntry.line.keyStations.join(' → ')}</span>
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className={`text-right font-mono tabular-nums ${activeEntry.crowd.style.text}`}>
                <div className="text-base font-extrabold">
                  {formatCount(activeEntry.crowd.people)} of {formatCount(activeEntry.crowd.capacity)} people
                </div>
                <div className="text-xs font-semibold">
                  {activeEntry.crowd.pct}% full · {activeEntry.crowd.style.word} · ~{formatCount(activeEntry.crowd.avgPerTrain)} people/train
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectLine(activeEntry.line, true)}
                className="px-3 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Show on Map</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
            {activeEntry.crowd.units.map(u => (
              <div
                key={u.label}
                className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800"
              >
                <div className="flex items-center justify-between gap-1 text-[11px]">
                  <span className="font-semibold text-slate-700 dark:text-slate-300 truncate">{u.label}</span>
                  <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">{u.pct}%</span>
                </div>
                <div className="font-mono font-extrabold text-sm tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {formatCount(u.people)}{' '}
                  <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                    of {formatCount(u.capacity)} people
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Interactive Matrix Grid of All Filtered Metro / Railway Lines */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
          <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-pink-600 dark:text-pink-400" />
            <span>
              {mode === 'metro' ? 'Metro Lines' : 'Railway Lines'} ({filtered.length} shown)
            </span>
          </span>
          <span className="text-[11px]">Click any line to see its coaches &amp; zoom on the map</span>
        </div>

        {!filtered.length ? (
          <div className="py-5 text-center border border-dashed border-slate-300 dark:border-slate-700 rounded-xl space-y-2">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No lines match your filter criteria.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setRegionFilter('all');
                setLoadFilter('all');
                setScope('all');
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-80 overflow-y-auto pr-1">
            {filtered.map(({ line, crowd }) => {
              const isSelected = activeEntry?.line.id === line.id;
              return (
                <button
                  key={line.id}
                  type="button"
                  onClick={() => onSelectLine(line, true)}
                  className={`text-left p-3 rounded-xl border transition ${crowd.style.tile} ${
                    isSelected ? 'ring-2 ring-pink-500' : 'hover:opacity-90'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: line.colorHex }}
                        aria-hidden="true"
                      />
                      <span className="font-bold text-xs truncate">{line.shortName}</span>
                    </div>
                    <span className="font-mono font-black text-xs tabular-nums shrink-0">{crowd.pct}%</span>
                  </div>
                  <div className="text-[11px] font-medium truncate mt-1">
                    {line.cityOrZone} · {line.system}
                  </div>
                  <div className="text-[11px] mt-1.5 pt-1.5 border-t border-current/15 flex items-center justify-between gap-2 font-mono tabular-nums">
                    <span className="font-bold">{formatCount(crowd.people)} / {formatCount(crowd.capacity)} people</span>
                    <span>{line.activeTrains} trains</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

