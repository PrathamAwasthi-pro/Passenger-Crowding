import React, { useMemo, useState } from 'react';
import { Clock, Globe, MapPin, PlaneTakeoff, ShieldCheck, Users } from 'lucide-react';
import { ALL_AIRPORTS, INDIA_AIRPORTS, type AirportTier } from '../data/transitData';
import { INTERNATIONAL_AIRPORTS } from '../data/internationalTransit';
import { formatCount, getAirportCrowd } from '../utils/crowdMath';

interface AirportWorkbenchProps {
  selectedIata: string;
  crowdMultiplier: number;
  liveAircraftCount: number | null;
  onSelectAirport: (iata: string) => void;
  onRequestWorldView?: () => void;
}

type AirportScope = 'all' | 'india' | 'international';

const TIER_LABEL: Record<AirportTier, string> = {
  'intl-major': 'Major Intl Hub',
  intl: 'International',
  domestic: 'Domestic',
  regional: 'Regional'
};

export const AirportWorkbench: React.FC<AirportWorkbenchProps> = ({
  selectedIata,
  crowdMultiplier,
  liveAircraftCount,
  onSelectAirport,
  onRequestWorldView
}) => {
  const [scope, setScope] = useState<AirportScope>('all');
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<'all' | AirportTier>('all');
  const [crowdFilter, setCrowdFilter] = useState<'all' | 'low' | 'mid' | 'high'>('all');
  const [regionFilter, setRegionFilter] = useState<string>('all');

  const enrichedAll = useMemo(
    () =>
      ALL_AIRPORTS.map(airport => ({
        airport,
        crowd: getAirportCrowd(airport, crowdMultiplier)
      })),
    [crowdMultiplier]
  );

  const scopedList = useMemo(() => {
    if (scope === 'india') return enrichedAll.filter(x => x.airport.scope !== 'international');
    if (scope === 'international') return enrichedAll.filter(x => x.airport.scope === 'international');
    return enrichedAll;
  }, [enrichedAll, scope]);

  const regionOptions = useMemo(() => {
    const set = new Set<string>();
    scopedList.forEach(({ airport }) => {
      set.add(airport.region || (airport.scope === 'international' ? 'International' : 'India'));
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [scopedList]);

  const effectiveRegion = regionOptions.includes(regionFilter) ? regionFilter : 'all';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedList.filter(({ airport, crowd }) => {
      if (tierFilter !== 'all' && airport.tier !== tierFilter) return false;
      if (crowdFilter !== 'all' && crowd.severity !== crowdFilter) return false;
      const reg = airport.region || (airport.scope === 'international' ? 'International' : 'India');
      if (effectiveRegion !== 'all' && reg !== effectiveRegion) return false;
      if (!q) return true;
      const hay = `${airport.iata} ${airport.name} ${airport.city} ${airport.state} ${airport.country || 'India'} ${reg}`.toLowerCase();
      return hay.includes(q);
    });
  }, [scopedList, search, tierFilter, crowdFilter, effectiveRegion]);

  const summaryStats = useMemo(() => {
    const pool = scopedList.length ? scopedList : enrichedAll;
    const totalPeople = pool.reduce((sum, x) => sum + x.crowd.people, 0);
    const totalCapacity = pool.reduce((sum, x) => sum + x.crowd.capacity, 0);
    const avgPct = Math.round((totalPeople / Math.max(1, totalCapacity)) * 100);
    const sorted = [...pool].sort((a, b) => a.crowd.pct - b.crowd.pct);
    return {
      totalPeople,
      totalCapacity,
      avgPct,
      quietest: sorted[0],
      busiest: sorted[sorted.length - 1]
    };
  }, [scopedList, enrichedAll]);

  const activeEntry = useMemo(
    () => enrichedAll.find(x => x.airport.iata === selectedIata) || enrichedAll[0],
    [enrichedAll, selectedIata]
  );

  const isSelectedIntl = activeEntry.airport.scope === 'international';

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
      {/* Header + Scope Toggle + Summary */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <h2 className="font-bold text-base sm:text-lg text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <PlaneTakeoff className="w-5 h-5 text-pink-600 dark:text-pink-400" />
            <span>
              All {ALL_AIRPORTS.length} India &amp; International Airports — Crowds &amp; Wait Times
            </span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            People inside {scope === 'india' ? 'Indian' : scope === 'international' ? 'International' : 'Global'} terminals:{' '}
            <strong className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
              {formatCount(summaryStats.totalPeople)} of {formatCount(summaryStats.totalCapacity)} people
            </strong>{' '}
            ({summaryStats.avgPct}% full across {scopedList.length} airports). Click any airport to check security lines and gates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
          <div className="inline-flex rounded-lg p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            {(
              [
                ['all', `All (${ALL_AIRPORTS.length})`],
                ['india', `India (${INDIA_AIRPORTS.length})`],
                ['international', `International (${INTERNATIONAL_AIRPORTS.length})`]
              ] as const
            ).map(([val, label]) => (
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
                    ? 'bg-pink-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onSelectAirport(summaryStats.quietest.airport.iata)}
            className="px-2.5 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 font-semibold"
          >
            Least Crowded: {summaryStats.quietest.airport.iata} ({summaryStats.quietest.crowd.pct}%)
          </button>
          <button
            type="button"
            onClick={() => onSelectAirport(summaryStats.busiest.airport.iata)}
            className="px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 text-rose-800 dark:text-rose-300 font-semibold"
          >
            Most Crowded: {summaryStats.busiest.airport.iata} ({summaryStats.busiest.crowd.pct}%)
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-4">
          <label htmlFor="airport-select" className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Pick an Airport ({filtered.length} shown)
          </label>
          <select
            id="airport-select"
            value={activeEntry.airport.iata}
            onChange={e => onSelectAirport(e.target.value)}
            className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
          >
            {enrichedAll.map(({ airport, crowd }) => (
              <option key={airport.iata} value={airport.iata}>
                {airport.iata} · {airport.city}, {airport.country || airport.state} · {formatCount(crowd.people)} people ({crowd.pct}%)
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-3">
          <label htmlFor="airport-search" className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Search City, Country or Code
          </label>
          <input
            id="airport-search"
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="DEL, LHR, SIN, DXB, JFK, Tokyo..."
            className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="airport-tier" className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Airport Type
          </label>
          <select
            id="airport-tier"
            value={tierFilter}
            onChange={e => setTierFilter(e.target.value as 'all' | AirportTier)}
            className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
          >
            <option value="all">All Types ({scopedList.length})</option>
            <option value="intl-major">Major Intl Hubs</option>
            <option value="intl">International</option>
            <option value="domestic">Domestic</option>
            <option value="regional">Regional</option>
          </select>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="airport-region" className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Region
          </label>
          <select
            id="airport-region"
            value={effectiveRegion}
            onChange={e => setRegionFilter(e.target.value)}
            className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
          >
            <option value="all">All Regions</option>
            {regionOptions.map(rg => (
              <option key={rg} value={rg}>
                {rg}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-1">
          <label htmlFor="airport-crowd-filter" className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Crowd
          </label>
          <select
            id="airport-crowd-filter"
            value={crowdFilter}
            onChange={e => setCrowdFilter(e.target.value as 'all' | 'low' | 'mid' | 'high')}
            className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
          >
            <option value="all">All</option>
            <option value="low">Quiet</option>
            <option value="mid">Busy</option>
            <option value="high">Crowded</option>
          </select>
        </div>
      </div>

      {/* Selected Airport Live Crowding Breakdown */}
      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded-md bg-pink-600 text-white font-mono font-bold text-xs">
                {activeEntry.airport.iata}
              </span>
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">{activeEntry.airport.name}</h3>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                {isSelectedIntl && <Globe className="w-3 h-3 text-sky-500" />}
                {TIER_LABEL[activeEntry.airport.tier]} · {activeEntry.airport.terminals} terminal{activeEntry.airport.terminals > 1 ? 's' : ''}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-pink-600 dark:text-pink-400" />
              <span>
                {activeEntry.airport.city}, {activeEntry.airport.state}
                {activeEntry.airport.region ? ` · ${activeEntry.airport.region}` : ''}
                {liveAircraftCount != null ? ` · ${liveAircraftCount} planes flying nearby` : ''}
              </span>
            </p>
          </div>
          <div className={`text-right font-mono tabular-nums ${activeEntry.crowd.style.text}`}>
            <div className="text-base font-extrabold">
              {formatCount(activeEntry.crowd.people)} of {formatCount(activeEntry.crowd.capacity)} people
            </div>
            <div className="text-xs font-semibold">
              {activeEntry.crowd.pct}% full · {activeEntry.crowd.style.word}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
          <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="text-[10px] text-slate-500 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-emerald-500" />
              <span>{isSelectedIntl ? 'Biometric / e-Passport' : 'DigiYatra Fast Lane'}</span>
            </div>
            <div className="font-mono font-extrabold text-sm text-emerald-600 dark:text-emerald-400 mt-0.5">
              ~{activeEntry.crowd.digiyatraWaitMin} min wait
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="text-[10px] text-slate-500 flex items-center gap-1">
              <Clock className="w-3 h-3 text-amber-500" />
              <span>Normal Security Line</span>
            </div>
            <div className="font-mono font-extrabold text-sm text-amber-600 dark:text-amber-400 mt-0.5">
              ~{activeEntry.crowd.generalSecWaitMin} min wait
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="text-[10px] text-slate-500">Check-in Counters</div>
            <div className="font-mono font-extrabold text-sm text-slate-900 dark:text-slate-100 mt-0.5">
              {formatCount(activeEntry.crowd.checkinPeople)} people
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="text-[10px] text-slate-500">Security Area</div>
            <div className="font-mono font-extrabold text-sm text-slate-900 dark:text-slate-100 mt-0.5">
              {formatCount(activeEntry.crowd.securityPeople)} people
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="text-[10px] text-slate-500">Boarding Gates</div>
            <div className="font-mono font-extrabold text-sm text-slate-900 dark:text-slate-100 mt-0.5">
              {formatCount(activeEntry.crowd.airsidePeople)} people
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="text-[10px] text-slate-500">Baggage &amp; Arrivals</div>
            <div className="font-mono font-extrabold text-sm text-slate-900 dark:text-slate-100 mt-0.5">
              {formatCount(activeEntry.crowd.baggagePeople)} people
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable Grid of All Filtered Airports */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
          <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-pink-600 dark:text-pink-400" />
            <span>Airports ({filtered.length} shown)</span>
          </span>
          <span className="text-[11px]">Click an airport to see wait times &amp; zoom the map</span>
        </div>

        {!filtered.length ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
            No airports match your filter criteria. Reset search or filters to view all {ALL_AIRPORTS.length} airports.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 max-h-72 overflow-y-auto pr-1">
            {filtered.map(({ airport, crowd }) => {
              const active = airport.iata === activeEntry.airport.iata;
              return (
                <button
                  key={airport.iata}
                  type="button"
                  onClick={() => onSelectAirport(airport.iata)}
                  className={`text-left p-2.5 rounded-xl border transition ${crowd.style.tile} ${
                    active ? 'ring-2 ring-pink-500' : 'hover:opacity-90'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono font-extrabold text-xs">{airport.iata}</span>
                    <span className="font-mono font-black text-xs tabular-nums">{crowd.pct}%</span>
                  </div>
                  <div className="text-[11px] font-semibold truncate mt-0.5">{airport.city}</div>
                  <div className="text-[10px] opacity-75 truncate">{airport.country || airport.state}</div>
                  <div className="text-[10px] mt-1.5 pt-1 border-t border-current/15 flex justify-between gap-1 font-mono tabular-nums">
                    <span>{formatCount(crowd.people)} people</span>
                    <span>~{crowd.generalSecWaitMin}m wait</span>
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

