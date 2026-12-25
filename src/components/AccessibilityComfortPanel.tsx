import React, { useMemo, useState } from 'react';
import { Accessibility, ShieldCheck, Wind } from 'lucide-react';
import type { HubConfig, HubKey } from '../data/transitData';
import { type ComfortItem, getAccessibilitySnapshot } from '../data/commuterFeatures';

interface AccessibilityComfortPanelProps {
  hubKey: HubKey;
  hub: HubConfig;
  crowdMultiplier: number;
  eventBoostPct: number;
}

type FilterKey = 'all' | ComfortItem['category'];

const FILTER_TABS: { id: FilterKey; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'step-free', label: 'Step-Free' },
  { id: 'comfort', label: 'Comfort' },
  { id: 'safety', label: 'Safety' }
];

export const AccessibilityComfortPanel: React.FC<AccessibilityComfortPanelProps> = ({
  hubKey,
  hub,
  crowdMultiplier,
  eventBoostPct
}) => {
  const [filter, setFilter] = useState<FilterKey>('all');
  const snapshot = useMemo(
    () => getAccessibilitySnapshot(hubKey, hub, crowdMultiplier, eventBoostPct),
    [hubKey, hub, crowdMultiplier, eventBoostPct]
  );

  const visibleItems =
    filter === 'all' ? snapshot.items : snapshot.items.filter(item => item.category === filter);

  const statusTone = (status: ComfortItem['status']) => {
    if (status === 'Operational') return 'text-emerald-600 dark:text-emerald-400';
    if (status === 'Crowded') return 'text-rose-600 dark:text-rose-400';
    return 'text-amber-600 dark:text-amber-400';
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter comfort items">
          {FILTER_TABS.map(tab => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-pink-600 text-white border-pink-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-pink-400'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <Accessibility className="w-3.5 h-3.5 text-pink-600 dark:text-pink-400" />
          <span>{hub.name}</span>
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
              <Wind className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              AC Coaches / Zones
            </span>
            <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
              {snapshot.acLoadPct}%
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                snapshot.acLoadPct >= 78
                  ? 'bg-rose-500'
                  : snapshot.acLoadPct >= 55
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              }`}
              style={{ width: `${snapshot.acLoadPct}%` }}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              Non-AC / General
            </span>
            <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
              {snapshot.nonAcLoadPct}%
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                snapshot.nonAcLoadPct >= 78
                  ? 'bg-rose-500'
                  : snapshot.nonAcLoadPct >= 55
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              }`}
              style={{ width: `${snapshot.nonAcLoadPct}%` }}
            />
          </div>
        </div>
      </div>

      <ul className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
        {visibleItems.map(item => (
          <li key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div className="space-y-0.5 min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                {item.title}
                <span className="ml-2 text-[11px] font-normal text-slate-500 dark:text-slate-400">
                  · {item.category === 'step-free' ? 'Step-Free' : item.category === 'comfort' ? 'Comfort' : 'Safety'}
                </span>
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{item.detail}</p>
            </div>
            <span className={`text-[11px] font-mono font-bold shrink-0 ${statusTone(item.status)}`}>
              {item.status}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};
