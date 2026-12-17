import React, { useMemo, useState } from 'react';
import JSZip from 'jszip';
import { Archive, Upload, Users } from 'lucide-react';
import type { GtfsFeed } from '../data/transitData';
import { formatBytes, formatCount, getGtfsFeedCrowd, scaleDensity } from '../utils/crowdMath';

interface GtfsWorkbenchProps {
  feeds: GtfsFeed[];
  activeFeedId: string;
  crowdMultiplier: number;
  delayMinutes?: number;
  tickPhase?: number;
  onSelectFeed: (id: string) => void;
  onAddUploadedFeed: (feed: GtfsFeed) => void;
}

export const GtfsWorkbench: React.FC<GtfsWorkbenchProps> = ({
  feeds,
  activeFeedId,
  crowdMultiplier,
  delayMinutes = 0,
  tickPhase = 0,
  onSelectFeed,
  onAddUploadedFeed
}) => {
  const [scope, setScope] = useState<'all' | 'india' | 'international'>('all');
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const [parseStatus, setParseStatus] = useState(
    'Drop any transit schedule .zip file here to see its routes, stops, and fares.'
  );
  const [parseBadge, setParseBadge] = useState('Ready');
  const [dragging, setDragging] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return feeds.filter(f => {
      if (scope === 'india' && f.scope === 'international') return false;
      if (scope === 'international' && f.scope !== 'international') return false;
      if (groupFilter === 'fares') {
        if (!f.hasFares && !f.hasFrequencies) return false;
      } else if (groupFilter !== 'all' && f.group !== groupFilter) {
        return false;
      }
      if (!q) return true;
      const hay = `${f.name} ${f.agency} ${f.city} ${f.state} ${f.country || ''} ${f.region} ${f.fareRange}`.toLowerCase();
      return hay.includes(q);
    });
  }, [feeds, scope, search, groupFilter]);

  const activeFeed = useMemo(
    () => filtered.find(f => f.id === activeFeedId) || filtered[0] || feeds[0],
    [filtered, activeFeedId, feeds]
  );

  const activeCrowd = getGtfsFeedCrowd(activeFeed, crowdMultiplier, tickPhase);

  const matrixStats = useMemo(() => {
    if (!filtered.length) return null;
    const items = filtered.map(f => ({ feed: f, cr: getGtfsFeedCrowd(f, crowdMultiplier, tickPhase) }));
    const avgPct = Math.round(items.reduce((s, x) => s + x.cr.pct, 0) / items.length);
    const totalPax = items.reduce((s, x) => s + x.cr.estPassengers, 0);
    const totalCap = items.reduce((s, x) => s + x.cr.networkCapacity, 0);
    const sorted = [...items].sort((a, b) => a.cr.pct - b.cr.pct);
    return {
      items,
      avgPct,
      totalPax,
      totalCap,
      quietest: sorted[0],
      busiest: sorted[sorted.length - 1]
    };
  }, [filtered, crowdMultiplier, tickPhase]);

  const handleZipFile = async (file: File) => {
    setParseBadge('Parsing…');
    setParseStatus(`Reading ${file.name} (${formatBytes(file.size)})…`);
    try {
      const zip = await JSZip.loadAsync(file);
      const entries: { file: string; bytes: number }[] = [];
      const txtMap: Record<string, string> = {};
      const names = Object.keys(zip.files).filter(n => !zip.files[n].dir);

      for (const n of names) {
        const cleanName = n.split('/').pop() || n;
        const data = await zip.files[n].async('uint8array');
        entries.push({ file: cleanName, bytes: data.byteLength });
        if (cleanName.endsWith('.txt') && data.byteLength < 3000000) {
          txtMap[cleanName] = new TextDecoder('utf-8').decode(data);
        }
      }

      const parseCsv = (txt?: string) => {
        if (!txt) return [];
        const lines = txt.split(/\r?\n/).filter(Boolean);
        if (lines.length < 2) return [];
        const hdr = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
        return lines.slice(1).map(l => {
          const cols = l.split(',').map(c => c.trim().replace(/^"|"$/g, ''));
          const row: Record<string, string> = {};
          hdr.forEach((h, i) => {
            row[h] = cols[i] ?? '';
          });
          return row;
        });
      };

      const agencies = parseCsv(txtMap['agency.txt']);
      const stops = parseCsv(txtMap['stops.txt'])
        .map(s => [parseFloat(s.stop_lat), parseFloat(s.stop_lon)] as [number, number])
        .filter(p => !isNaN(p[0]) && !isNaN(p[1]));
      const routesCsv = parseCsv(txtMap['routes.txt']);
      const center: [number, number] = stops.length ? stops[Math.floor(stops.length / 2)] : [28.6328, 77.2197];

      const newFeed: GtfsFeed = {
        id: `upload-${Date.now()}`,
        name: file.name,
        group: 'uploaded',
        agency: agencies[0]?.agency_name || `Uploaded GTFS: ${file.name}`,
        city: 'Custom Upload',
        state: 'Local Archive',
        region: agencies[0]?.agency_timezone || 'Custom Archive',
        center,
        compressedBytes: file.size,
        totalBytes: entries.reduce((s, x) => s + x.bytes, 0),
        entryCount: entries.length,
        hasFares: entries.some(e => e.file === 'fare_rules.txt' || e.file === 'fare_attributes.txt'),
        hasFrequencies: entries.some(e => e.file === 'frequencies.txt'),
        fareRange: entries.some(e => e.file === 'fare_rules.txt') ? 'Fare rules included' : 'Standard tariff',
        entries,
        routes: routesCsv.slice(0, 6).map((r, i) => ({
          id: r.route_short_name || r.route_id || `R-${i + 1}`,
          dest: r.route_long_name || r.route_desc || 'GTFS Corridor',
          line: agencies[0]?.agency_name || 'Uploaded Feed',
          inMin: 4 + i * 2,
          delay: 0,
          density: 45 + ((i * 11) % 45),
          capacity: 72,
          fare: 'GTFS',
          coords:
            stops.length >= 2
              ? [stops[0], stops[Math.min(stops.length - 1, i + 1)]]
              : [center, [center[0] + 0.02, center[1] + 0.02]]
        }))
      };

      if (!newFeed.routes.length) {
        newFeed.routes = [
          {
            id: 'GTFS-1',
            dest: newFeed.agency,
            line: file.name,
            inMin: 5,
            delay: 0,
            density: 55,
            capacity: 72,
            fare: '—',
            coords: [center, [center[0] + 0.015, center[1] + 0.015]]
          }
        ];
      }

      onAddUploadedFeed(newFeed);
      setParseBadge(`${entries.length} files parsed`);
      setParseStatus(
        `Loaded ${file.name} (${entries.length} entries, ${stops.length} stops, ${routesCsv.length} routes).`
      );
    } catch (err) {
      setParseBadge('Parse error');
      setParseStatus(`Could not parse ${file.name}: ${(err as Error).message}`);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <h2 className="font-bold text-base sm:text-lg text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Archive className="w-5 h-5 text-pink-600 dark:text-pink-400" />
            <span>City Bus &amp; Coach Crowding ({feeds.length} Networks)</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Check exact bus riders, free seats, and fares across India and major international cities, or drop a schedule .zip file.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex rounded-lg p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
            {(
              [
                ['all', `All (${feeds.length})`],
                ['india', `India (${feeds.filter(f => f.scope !== 'international').length})`],
                ['international', `International (${feeds.filter(f => f.scope === 'international').length})`]
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setScope(k)}
                className={`px-2.5 py-1 rounded-md font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  scope === k ? 'bg-pink-600 text-white' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
          <label className="cursor-pointer px-3.5 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors">
            <Upload className="w-4 h-4" />
            <span>Upload .zip</span>
            <input
              type="file"
              accept=".zip,application/zip"
              className="hidden"
              onChange={e => {
                const f = e.target.files?.[0];
                if (f) handleZipFile(f);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5">
          <label htmlFor="gtfs-feed-select" className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Pick a City Network ({filtered.length} shown)
          </label>
          <select
            id="gtfs-feed-select"
            value={activeFeed?.id || ''}
            onChange={e => onSelectFeed(e.target.value)}
            className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
          >
            {filtered.map(f => {
              const cr = getGtfsFeedCrowd(f, crowdMultiplier, tickPhase);
              return (
                <option key={f.id} value={f.id}>
                  {f.name} · {cr.city}, {f.scope === 'international' ? cr.country : cr.state} · {formatCount(cr.estPassengers)} of {formatCount(cr.networkCapacity)} ({cr.pct}%)
                </option>
              );
            })}
          </select>
        </div>

        <div className="md:col-span-4">
          <label htmlFor="gtfs-search" className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Search City, Country, State, or Operator
          </label>
          <input
            id="gtfs-search"
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search London, NYC, Tokyo, Delhi, Hyderabad..."
            className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="md:col-span-3">
          <label htmlFor="gtfs-group" className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Network Type
          </label>
          <select
            id="gtfs-group"
            value={groupFilter}
            onChange={e => setGroupFilter(e.target.value)}
            className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
          >
            <option value="all">All {feeds.length} Networks</option>
            <option value="intl_bus">International City &amp; Coach Buses</option>
            <option value="state">State, Rail &amp; Multi-Modal</option>
            <option value="metro_gtfs">Metro, RRTS &amp; Suburban</option>
            <option value="batch1">City Bus Group 1–5</option>
            <option value="batch2">City Bus Group 6–15</option>
            <option value="batch3">City Bus Group 16–25</option>
            <option value="batch4">City Bus Group 26–35</option>
            <option value="batch5">City Bus Group 36–45</option>
            <option value="batch6">City Bus Group 46–55</option>
            <option value="batch7">City Bus Group 57–65</option>
            <option value="fares">Includes Ticket Fares</option>
          </select>
        </div>
      </div>

      {/* Crowding Matrix */}
      {matrixStats && (
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-pink-600 dark:text-pink-400" />
                <span>How Busy Each Bus Network Is</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                Average {matrixStats.avgPct}% full · {formatCount(matrixStats.totalPax)} of {formatCount(matrixStats.totalCap)} people riding · Least Crowded:{' '}
                <strong className="text-emerald-600 dark:text-emerald-400 font-sans">{matrixStats.quietest.feed.name}</strong> (
                {matrixStats.quietest.cr.pct}%) · Most Crowded:{' '}
                <strong className="text-rose-600 dark:text-rose-400 font-sans">{matrixStats.busiest.feed.name}</strong> (
                {matrixStats.busiest.cr.pct}%)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 max-h-48 overflow-y-auto pr-1">
            {matrixStats.items.map(({ feed, cr }) => {
              const active = feed.id === activeFeed?.id;
              return (
                <button
                  key={feed.id}
                  type="button"
                  onClick={() => onSelectFeed(feed.id)}
                  className={`text-left p-2.5 rounded-xl border transition ${cr.style.tile} ${
                    active ? 'ring-2 ring-pink-500' : 'hover:opacity-90'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono font-bold text-[11px] truncate">{feed.name}</span>
                    <span className="font-black text-xs font-mono tabular-nums shrink-0">{cr.pct}%</span>
                  </div>
                  <div className="text-[10px] font-semibold truncate mt-0.5">
                    {cr.city}, {feed.scope === 'international' ? cr.country : cr.state}
                  </div>
                  <div className="text-[10px] mt-1 pt-1 border-t border-current/15 flex justify-between gap-1 font-mono tabular-nums">
                    <span>{formatCount(cr.estPassengers)} ppl</span>
                    <span>{cr.freeSeats} seats</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Drop Zone */}
      <div
        onDragEnter={e => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragOver={e => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f) handleZipFile(f);
        }}
        className={`border border-dashed rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs transition-colors ${
          dragging
            ? 'border-pink-500 bg-pink-50/40 dark:bg-pink-500/10'
            : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono font-bold text-[11px]">
            .ZIP
          </span>
          <span className="text-slate-600 dark:text-slate-300">{parseStatus}</span>
        </div>
        <span className="text-[11px] font-mono text-slate-500 shrink-0">{parseBadge}</span>
      </div>

      {/* Manifest & Corridors */}
      {activeFeed && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono font-bold text-sm text-pink-600 dark:text-pink-400">{activeFeed.name}</span>
              <span className="text-[11px] font-mono text-slate-500">{activeFeed.entryCount} entries</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {activeFeed.agency} · {activeFeed.region}
            </p>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500 block text-[10px]">Compressed ZIP</span>
                <strong className="font-mono tabular-nums">{formatBytes(activeFeed.compressedBytes)}</strong>
              </div>
              <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500 block text-[10px]">Uncompressed</span>
                <strong className="font-mono tabular-nums">{formatBytes(activeFeed.totalBytes)}</strong>
              </div>
              <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500 block text-[10px]">
                  {activeFeed.scope === 'international' ? 'City & Country' : 'City & State'}
                </span>
                <strong>
                  {activeCrowd.city}, {activeFeed.scope === 'international' ? activeCrowd.country : activeCrowd.state}
                </strong>
              </div>
              <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500 block text-[10px]">People Riding Now</span>
                <strong className="font-mono tabular-nums">
                  {formatCount(activeCrowd.estPassengers)} of {formatCount(activeCrowd.networkCapacity)} ({activeCrowd.pct}%)
                </strong>
              </div>
            </div>
            <div className="space-y-1 max-h-36 overflow-y-auto pr-1 font-mono text-[11px]">
              {activeFeed.entries.map(e => (
                <div
                  key={e.file}
                  className="flex items-center justify-between px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                >
                  <span className="truncate">{e.file}</span>
                  <span className="text-slate-500 shrink-0 ml-2">{formatBytes(e.bytes)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Routes, Frequency &amp; Crowd Level
              </h3>
              <span className="text-[11px] font-mono text-amber-600 dark:text-amber-400 font-semibold">
                {activeFeed.fareRange}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <th className="py-2 pr-2">Route</th>
                    <th className="py-2 px-2">Destination</th>
                    <th className="py-2 px-2">Arrives Every</th>
                    <th className="py-2 px-2">Fare</th>
                    <th className="py-2 px-2">People</th>
                    <th className="py-2 pl-2 text-right">Crowd</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {activeFeed.routes.map(r => {
                    const d = scaleDensity(r.density, crowdMultiplier);
                    const pax = Math.round((d / 100) * (r.capacity || 72));
                    return (
                      <tr key={r.id}>
                        <td className="py-2 pr-2 font-mono font-bold text-pink-600 dark:text-pink-400 whitespace-nowrap">
                          {r.id}
                        </td>
                        <td className="py-2 px-2">
                          <div className="font-semibold text-slate-900 dark:text-slate-100">{r.dest}</div>
                          <div className="text-[10px] text-slate-500">{r.line}</div>
                        </td>
                        <td className="py-2 px-2 font-mono tabular-nums whitespace-nowrap">
                          Every {r.inMin + delayMinutes}m
                        </td>
                        <td className="py-2 px-2 font-mono whitespace-nowrap text-amber-600 dark:text-amber-400">
                          {r.fare || '—'}
                        </td>
                        <td className="py-2 px-2 font-mono tabular-nums whitespace-nowrap">
                          {formatCount(pax)}/{formatCount(r.capacity || 72)}
                        </td>
                        <td className="py-2 pl-2 text-right font-mono tabular-nums font-bold whitespace-nowrap">
                          {d}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
