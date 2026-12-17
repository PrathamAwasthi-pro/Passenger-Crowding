import React from 'react';
import { RefreshCw } from 'lucide-react';
import type { GtfsFeed, HubConfig, HubKey, LiveAircraft, LiveRailRow } from '../data/transitData';
import { CROWD_STYLES, computeVehiclePeople, crowdSeverity, formatBytes, formatCount, timeAgo } from '../utils/crowdMath';

interface ScheduleTableProps {
  currentHub: HubKey;
  hub: HubConfig;
  crowdMultiplier: number;
  delayMinutes: number;
  liveTrain: {
    status: string;
    rows: LiveRailRow[] | null;
    error: string | null;
    updated: number | null;
  };
  liveAirport: {
    status: string;
    aircraft: LiveAircraft[] | null;
    error: string | null;
    updated: number | null;
  };
  activeGtfsFeed: GtfsFeed;
  onRefresh: () => void;
}

export const ScheduleTable: React.FC<ScheduleTableProps> = ({
  currentHub,
  hub,
  crowdMultiplier,
  delayMinutes,
  liveTrain,
  liveAirport,
  activeGtfsFeed,
  onRefresh
}) => {
  if (currentHub === 'airport') {
    const aircraft = liveAirport.aircraft || [];
    const totalAirPax = aircraft.reduce((s, a) => s + a.estPax, 0);
    const totalAirCap = aircraft.reduce((s, a) => s + a.paxCapacity, 0);
    const scheduledFlights = hub.vehicles.map(v => computeVehiclePeople(v, crowdMultiplier, delayMinutes));

    return (
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-bold text-base sm:text-lg text-slate-900 dark:text-slate-100">
              {hub.iata} — Next Flights &amp; Planes Nearby
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Flights at gates &amp; live sky traffic (~30 km around {hub.city})
              {aircraft.length > 0 && (
                <>
                  {' · '}
                  <span className="font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-200">
                    {formatCount(totalAirPax)} of {formatCount(totalAirCap)} people flying nearby
                  </span>
                </>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-mono font-semibold text-slate-600 dark:text-slate-300">
              {liveAirport.status === 'loading' && !aircraft.length
                ? 'Checking...'
                : liveAirport.aircraft
                ? 'Live Sky Traffic'
                : 'Flight Schedule'}
            </span>
            <button
              type="button"
              onClick={onRefresh}
              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700"
              aria-label="Refresh live flights"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scheduled Gate & Aircraft Boarding Crowds (always available for all 115 airports) */}
        {scheduledFlights.length > 0 && (
          <div>
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
              Gate Boarding &amp; Flight Headcounts ({hub.iata})
            </div>
            <div className="space-y-2 md:hidden">
              {scheduledFlights.map(r => {
                const sev = r.density != null ? crowdSeverity(r.density) : 'low';
                const st = CROWD_STYLES[sev];
                return (
                  <div
                    key={`${r.id}-${r.sched}`}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                        <span className="font-mono text-pink-600 dark:text-pink-400">{r.id}</span> · {r.dest}
                      </div>
                      <span className={`text-xs font-mono font-bold ${st.text}`}>{r.density}%</span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap gap-x-3 font-mono tabular-nums">
                      <span>{r.line}</span>
                      <span>Dep {r.est}</span>
                      <span className="text-slate-900 dark:text-slate-100 font-semibold">
                        {formatCount(r.peopleCount ?? 0)}/{formatCount(r.capacity ?? 186)} pax
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <th className="py-2 px-3">Flight</th>
                    <th className="py-2 px-3">Sector</th>
                    <th className="py-2 px-3">Gate &amp; Airline</th>
                    <th className="py-2 px-3">Sched.</th>
                    <th className="py-2 px-3">Expected</th>
                    <th className="py-2 px-3">Passengers</th>
                    <th className="py-2 px-3 text-right">Crowd Load</th>
                  </tr>
                </thead>
                <tbody className="text-xs divide-y divide-slate-200 dark:divide-slate-800">
                  {scheduledFlights.map(r => {
                    const sev = r.density != null ? crowdSeverity(r.density) : 'low';
                    const st = CROWD_STYLES[sev];
                    return (
                      <tr key={`${r.id}-${r.sched}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-2 px-3 font-semibold font-mono text-pink-600 dark:text-pink-400">{r.id}</td>
                        <td className="py-2 px-3 text-slate-700 dark:text-slate-200">{r.dest}</td>
                        <td className="py-2 px-3 text-slate-500 dark:text-slate-400">{r.line}</td>
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-500 dark:text-slate-400">{r.sched}</td>
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-800 dark:text-slate-200">
                          {r.est}{' '}
                          {r.delay != null && (
                            <span className={`ml-1 text-[11px] font-semibold ${r.delay > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                              {r.delay > 0 ? `+${r.delay}m` : 'On time'}
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                          {formatCount(r.peopleCount ?? 0)} / {formatCount(r.capacity ?? 186)}
                        </td>
                        <td className={`py-2 px-3 text-right font-mono tabular-nums font-bold ${st.text}`}>
                          {r.density}% · {st.word}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* OpenSky Live ADS-B */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
            Planes Flying Nearby ({aircraft.length} tracked)
          </div>
          {!aircraft.length ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-1">
              {liveAirport.error
                ? `Live flight radar temporarily paused (${liveAirport.error}). Terminal and gate crowd counts above are still live.`
                : 'Checking nearby flights in the sky…'}
            </p>
          ) : (
            <>
              <div className="space-y-2 md:hidden">
                {aircraft.slice(0, 12).map(a => {
                  const alt = a.alt != null ? `${Math.round(a.alt).toLocaleString('en-IN')} m` : '—';
                  const spd = a.vel != null ? `${Math.round(a.vel * 3.6)} km/h` : '—';
                  const paxPct = Math.round((a.estPax / a.paxCapacity) * 100);
                  return (
                    <div
                      key={a.icao24}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold font-mono text-sm text-slate-900 dark:text-slate-100">
                          {a.callsign || a.icao24}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {a.country} · {alt} · {spd}
                        </div>
                      </div>
                      <div className="text-right shrink-0 font-mono tabular-nums text-xs">
                        <div className="font-bold text-slate-900 dark:text-slate-100">
                          {a.estPax}/{a.paxCapacity} pax
                        </div>
                        <div className="text-[10px] text-slate-500">{paxPct}% est.</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <th className="py-2 px-3">Callsign</th>
                      <th className="py-2 px-3">Origin Country</th>
                      <th className="py-2 px-3">Altitude</th>
                      <th className="py-2 px-3">Speed</th>
                      <th className="py-2 px-3">Est. Passengers</th>
                      <th className="py-2 px-3 text-right">Flight State</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs divide-y divide-slate-200 dark:divide-slate-800">
                    {aircraft.slice(0, 12).map(a => {
                      const alt = a.alt != null ? `${Math.round(a.alt).toLocaleString('en-IN')} m` : '—';
                      const spd = a.vel != null ? `${Math.round(a.vel * 3.6)} km/h` : '—';
                      const stateLabel = a.onGround
                        ? 'On ground'
                        : a.vRate < -1
                        ? 'Descending'
                        : a.vRate > 1
                        ? 'Climbing'
                        : 'Cruising';
                      const stateCls = a.onGround
                        ? 'text-slate-500'
                        : a.vRate < -1
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : a.vRate > 1
                        ? 'text-sky-600 dark:text-sky-400'
                        : 'text-amber-600 dark:text-amber-400';

                      return (
                        <tr key={a.icao24} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="py-2 px-3 font-semibold font-mono text-slate-900 dark:text-slate-100">
                            {a.callsign || a.icao24}
                          </td>
                          <td className="py-2 px-3 text-slate-600 dark:text-slate-300">{a.country}</td>
                          <td className="py-2 px-3 font-mono tabular-nums text-slate-700 dark:text-slate-300">{alt}</td>
                          <td className="py-2 px-3 font-mono tabular-nums text-slate-700 dark:text-slate-300">{spd}</td>
                          <td className="py-2 px-3 font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                            {a.estPax} / {a.paxCapacity} pax
                          </td>
                          <td className={`py-2 px-3 text-right font-semibold ${stateCls}`}>{stateLabel}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
          {liveAirport.aircraft && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
              Updated {timeAgo(liveAirport.updated)}
            </p>
          )}
        </div>
      </section>
    );
  }

  const isLiveTrain = currentHub === 'train' && !!liveTrain.rows;
  const rows: LiveRailRow[] = isLiveTrain
    ? liveTrain.rows!
    : hub.vehicles.map(v => computeVehiclePeople(v, crowdMultiplier, delayMinutes));

  const title =
    currentHub === 'train'
      ? `${hub.short} — Next Trains & How Full They Are`
      : currentHub === 'gtfs'
      ? `${activeGtfsFeed.name} — Bus & Transit Routes`
      : `${hub.short} — Next Metro Trains & How Full They Are`;

  const subtitle =
    currentHub === 'train'
      ? isLiveTrain
        ? 'Live station departure board'
        : liveTrain.error
        ? `Estimated train timetable (${liveTrain.error})`
        : 'Estimated train timetable with expected people onboard'
      : currentHub === 'gtfs'
      ? `${activeGtfsFeed.agency} · ${activeGtfsFeed.entryCount} schedule files (${formatBytes(activeGtfsFeed.compressedBytes)})`
      : `Upcoming trains on ${hub.system} with people onboard each train`;

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="font-bold text-base sm:text-lg text-slate-900 dark:text-slate-100">{title}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-mono font-semibold text-slate-600 dark:text-slate-300">
            {isLiveTrain ? 'Live Board' : currentHub === 'gtfs' ? 'Bus Routes' : 'Estimated'}
          </span>
          <button
            type="button"
            onClick={onRefresh}
            className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700"
            aria-label="Refresh departures"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-2 md:hidden">
        {rows.map(r => {
          const sev = r.density != null ? crowdSeverity(r.density) : 'low';
          const st = CROWD_STYLES[sev];
          return (
            <div
              key={`${r.id}-${r.sched}`}
              className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                  <span className="font-mono text-pink-600 dark:text-pink-400">{r.id}</span> · {r.dest}
                </div>
                {r.delay != null && (
                  <span
                    className={`text-xs font-mono font-semibold shrink-0 ${
                      r.delay > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {r.delay > 0 ? `+${r.delay}m` : 'On time'}
                  </span>
                )}
              </div>
              <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap gap-x-3 gap-y-1 font-mono tabular-nums">
                <span>{r.line}</span>
                <span>Sched {r.sched}</span>
                <span className="text-slate-800 dark:text-slate-200">Exp {r.est}</span>
                {r.peopleCount != null && r.capacity != null && (
                  <span className={`font-bold ${st.text}`}>
                    {formatCount(r.peopleCount)} / {formatCount(r.capacity)} people ({r.density}%)
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <th className="py-2.5 px-3">Train / Route</th>
              <th className="py-2.5 px-3">Going To</th>
              <th className="py-2.5 px-3">{currentHub === 'train' ? 'Platform' : 'Line'}</th>
              <th className="py-2.5 px-3">Scheduled</th>
              <th className="py-2.5 px-3">Expected</th>
              <th className="py-2.5 px-3">People Onboard</th>
              <th className="py-2.5 px-3 text-right">Crowd Level</th>
            </tr>
          </thead>
          <tbody className="text-xs divide-y divide-slate-200 dark:divide-slate-800">
            {rows.map(r => {
              const sev = r.density != null ? crowdSeverity(r.density) : 'low';
              const st = CROWD_STYLES[sev];
              return (
                <tr key={`${r.id}-${r.sched}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-2.5 px-3 font-semibold font-mono text-slate-900 dark:text-slate-100">{r.id}</td>
                  <td className="py-2.5 px-3 text-slate-700 dark:text-slate-200">{r.dest}</td>
                  <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400">{r.line}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-500 dark:text-slate-400">{r.sched}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-800 dark:text-slate-200">
                    {r.est}{' '}
                    {r.delay != null && (
                      <span
                        className={`ml-1 text-[11px] font-semibold ${
                          r.delay > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {r.delay > 0 ? `+${r.delay}m` : 'On time'}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {r.peopleCount != null && r.capacity != null
                      ? `${formatCount(r.peopleCount)} / ${formatCount(r.capacity)}`
                      : '—'}
                  </td>
                  <td className={`py-2.5 px-3 text-right font-mono tabular-nums font-bold ${st.text}`}>
                    {r.density != null ? `${r.density}% · ${st.word}` : 'Live'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
