import React, { useMemo, useState } from 'react';
import { Columns3, Navigation } from 'lucide-react';
import {
  type ComparisonHubOption,
  buildComparisonOptions,
  getComparisonMetrics
} from '../data/commuterInsights';

interface HubComparisonPanelProps {
  cityId: string;
  crowdMultiplier: number;
  delayMinutes: number;
  onJumpToOption: (option: ComparisonHubOption) => void;
}

export const HubComparisonPanel: React.FC<HubComparisonPanelProps> = ({
  cityId,
  crowdMultiplier,
  delayMinutes,
  onJumpToOption
}) => {
  const options = useMemo(() => buildComparisonOptions(), []);
  const defaultIds = useMemo(() => {
    const first = options.find(o => o.cityId === cityId && o.mode === 'metro')?.id || options[0]?.id || '';
    const second =
      options.find(o => o.cityId !== cityId && o.mode === 'metro')?.id ||
      options.find(o => o.id !== first)?.id ||
      '';
    const third =
      options.find(o => o.cityId === cityId && o.mode === 'airport')?.id ||
      options.find(o => o.id !== first && o.id !== second)?.id ||
      '';
    return [first, second, third] as [string, string, string];
  }, [options, cityId]);

  const [selectedIds, setSelectedIds] = useState<[string, string, string]>(defaultIds);

  const metrics = useMemo(() => {
    return selectedIds
      .map(id => options.find(o => o.id === id))
      .filter((o): o is ComparisonHubOption => Boolean(o))
      .map(opt => getComparisonMetrics(opt, crowdMultiplier, delayMinutes));
  }, [selectedIds, options, crowdMultiplier, delayMinutes]);

  const lowestCrowd = metrics.length ? Math.min(...metrics.map(m => m.crowdPct)) : 0;

  const setSlot = (idx: 0 | 1 | 2, value: string) => {
    setSelectedIds(prev => {
      const next: [string, string, string] = [...prev];
      next[idx] = value;
      return next;
    });
  };

  const crowdColor = (pct: number) =>
    pct >= 78
      ? 'text-rose-600 dark:text-rose-400'
      : pct >= 55
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-emerald-600 dark:text-emerald-400';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
          <Columns3 className="w-4 h-4 text-pink-600 dark:text-pink-400" />
          <span>Compare Up to 3 Hubs Side-by-Side</span>
        </h4>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          Live load, wait time, best zone &amp; peak windows
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {([0, 1, 2] as const).map(idx => (
          <label key={idx} className="block space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Hub {idx + 1}
            </span>
            <select
              value={selectedIds[idx]}
              onChange={e => setSlot(idx, e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            >
              {options.map(opt => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>

      <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
        <table className="w-full text-left border-collapse text-xs min-w-[540px]">
          <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <tr>
              <th className="px-3.5 py-2.5 font-semibold">Metric</th>
              {metrics.map((m, i) => (
                <th key={`${m.option.id}-${i}`} className="px-3.5 py-2.5 font-bold text-slate-900 dark:text-slate-100">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate">{m.option.label}</span>
                    {m.crowdPct === lowestCrowd && (
                      <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                        Quietest
                      </span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            <tr>
              <td className="px-3.5 py-2.5 text-slate-500 dark:text-slate-400 font-medium">Crowd Load</td>
              {metrics.map((m, i) => (
                <td key={`crowd-${i}`} className={`px-3.5 py-2.5 font-mono tabular-nums font-bold ${crowdColor(m.crowdPct)}`}>
                  {m.crowdPct}%
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-3.5 py-2.5 text-slate-500 dark:text-slate-400 font-medium">Est. Wait</td>
              {metrics.map((m, i) => (
                <td key={`wait-${i}`} className="px-3.5 py-2.5 font-mono tabular-nums text-slate-800 dark:text-slate-200">
                  ~{m.waitMin} min
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-3.5 py-2.5 text-slate-500 dark:text-slate-400 font-medium">Best Coach / Lane</td>
              {metrics.map((m, i) => (
                <td key={`zone-${i}`} className="px-3.5 py-2.5 text-slate-800 dark:text-slate-200 font-medium">
                  {m.bestZone}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-3.5 py-2.5 text-slate-500 dark:text-slate-400 font-medium">Peak Hours</td>
              {metrics.map((m, i) => (
                <td key={`peak-${i}`} className="px-3.5 py-2.5 font-mono tabular-nums text-[11px] text-slate-600 dark:text-slate-300">
                  {m.peakWindow}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-3.5 py-2.5 text-slate-500 dark:text-slate-400 font-medium">Fare From</td>
              {metrics.map((m, i) => (
                <td key={`fare-${i}`} className="px-3.5 py-2.5 font-mono tabular-nums text-slate-800 dark:text-slate-200">
                  ₹{m.fareFromInr}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-3.5 py-2.5 text-slate-500 dark:text-slate-400 font-medium">Accessibility</td>
              {metrics.map((m, i) => (
                <td key={`acc-${i}`} className="px-3.5 py-2.5 text-slate-600 dark:text-slate-300">
                  {m.accessibility}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-3.5 py-2.5 text-slate-500 dark:text-slate-400 font-medium">Action</td>
              {metrics.map((m, i) => (
                <td key={`act-${i}`} className="px-3.5 py-2.5">
                  <button
                    type="button"
                    onClick={() => onJumpToOption(m.option)}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-pink-400 text-[11px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                  >
                    <Navigation className="w-3 h-3" />
                    <span>Open Hub</span>
                  </button>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
