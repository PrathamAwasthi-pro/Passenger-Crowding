import React, { useMemo, useState } from 'react';
import { Clock, MapPin, PlaneTakeoff, ShieldCheck, Users } from 'lucide-react';
import { INDIA_AIRPORTS, type AirportTier, type IndiaAirport } from '../data/transitData';
import { formatCount, getAirportCrowd } from '../utils/crowdMath';

interface AirportWorkbenchProps {
  selectedIata: string;
  crowdMultiplier: number;
  liveAircraftCount: number | null;
  onSelectAirport: (iata: string) => void;
}

const TIER_LABEL: Record<AirportTier, string> = {
  'intl-major': 'Major Intl Hub',
  intl: 'International',
  domestic: 'Domestic',
  regional: 'Regional / UDAN'
};

export const AirportWorkbench: React.FC<AirportWorkbenchProps> = ({
  selectedIata,
  crowdMultiplier,
  liveAircraftCount,
  onSelectAirport
}) => {
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<'all' | AirportTier>('all');
  const [crowdFilter, setCrowdFilter] = useState<'all' | 'low' | 'mid' | 'high'>('all');
  const [stateFilter, setStateFilter] = useState<string>('all');

  const statesList = useMemo(
    () => Array.from(new Set(INDIA_AIRPORTS.map(a => a.state))).sort((a, b) => a.localeCompare(b)),
    []
  );

  const enrichedAll = useMemo(
    () =>
      INDIA_AIRPORTS.map(airport => ({
        airport,
        crowd: getAirportCrowd(airport, crowdMultiplier)
      })),
    [crowdMultiplier]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedAll.filter(({ airport, crowd }) => {
      if (tierFilter !== 'all' && airport.tier !== tierFilter) return false;
      if (crowdFilter !== 'all' && crowd.severity !== crowdFilter) return false;
      if (stateFilter !== 'all' && airport.state !== stateFilter) return false;
      if (!q) return true;
      const hay = `${airport.iata} ${airport.name} ${airport.city} ${airport.state}`.toLowerCase();
      return hay.includes(q);
    });
  }, [enrichedAll, search, tierFilter, crowdFilter, stateFilter]);

  const nationalStats = useMemo(() => {
    const totalPeople = enrichedAll.reduce((sum, x) => sum + x.crowd.people, 0);
    const totalCapacity = enrichedAll.reduce((sum, x) => sum + x.crowd.capacity, 0);
    const avgPct = Math.round((totalPeople / Math.max(1, totalCapacity)) * 100);
    const sorted = [...enrichedAll].sort((a, b) => a.crowd.pct - b.crowd.pct);
    return {
      totalPeople,
      totalCapacity,
      avgPct,
      quietest: sorted[0],
      busiest: sorted[sorted.length - 1]
    };
  }, [enrichedAll]);

  const activeEntry = useMemo(
    () => enrichedAll.find(x => x.airport.iata === selectedIata) || enrichedAll[0],
    [enrichedAll, selectedIata]
  );

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
      {/* Header + National Summary */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <h2 className="font-bold text-base sm:text-lg text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <PlaneTakeoff className="w-5 h-5 text-pink-600 dark:text-pink-400" />
            <span>All {INDIA_AIRPORTS.length} Indian Airports — Crowds &amp; Wait Times</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            People inside terminals across India:{' '}
            <strong className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
              {formatCount(nationalStats.totalPeople)} of {formatCount(nationalStats.totalCapacity)} people
            </strong>{' '}
            ({nationalStats.avgPct}% full across {statesList.length} states &amp; UTs). Click any airport to check security lines and gates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
          <button
            type="button"
            onClick={() => onSelectAirport(nationalStats.quietest.airport.iata)}
            className="px-2.5 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 font-semibold"
          >
            Least Crowded: {nationalStats.quietest.airport.iata} ({nationalStats.quietest.crowd.pct}%)
          </button>
          <button
            type="button"
            onClick={() => onSelectAirport(nationalStats.busiest.airport.iata)}
            className="px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 text-rose-800 dark:text-rose-300 font-semibold"
          >
            Most Crowded: {nationalStats.busiest.airport.iata} ({nationalStats.busiest.crowd.pct}%)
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
                {airport.iata} · {airport.city}, {airport.state} · {formatCount(crowd.people)} people ({crowd.pct}%)
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-3">
          <label htmlFor="airport-search" className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Search City or Code
          </label>
          <input
            id="airport-search"
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="DEL, GOX, Srinagar, Leh, Kochi..."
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
            <option value="all">All Types ({INDIA_AIRPORTS.length})</option>
            <option value="intl-major">Major Intl Hubs</option>
            <option value="intl">International</option>
            <option value="domestic">Domestic</option>
            <option value="regional">Regional</option>
          </select>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="airport-state" className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            State / UT
          </label>
          <select
            id="airport-state"
            value={stateFilter}
            onChange={e => setStateFilter(e.target.value)}
            className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
          >
            <option value="all">All States &amp; UTs</option>
            {statesList.map(st => (
              <option key={st} value={st}>
                {st}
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
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {TIER_LABEL[activeEntry.airport.tier]} · {activeEntry.airport.terminals} terminal{activeEntry.airport.terminals > 1 ? 's' : ''}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-pink-600 dark:text-pink-400" />
              <span>
                {activeEntry.airport.city}, {activeEntry.airport.state}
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
              <span>DigiYatra Fast Lane</span>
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
            <div className="text-[10px] text-slate-500">Baggage Claim</div>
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
            <span>All Airports ({filtered.length} shown)</span>
          </span>
          <span className="text-[11px]">Click an airport to see wait times &amp; zoom the map</span>
        </div>

        {!filtered.length ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
            No airports match your filter criteria. Reset search or filters to view all {INDIA_AIRPORTS.length} airports.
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
                  <div className="text-[10px] opacity-75 truncate">{airport.state}</div>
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
