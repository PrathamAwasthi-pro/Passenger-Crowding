import React, { useMemo } from 'react';
import { Bike, Bus, Car, ParkingSquare } from 'lucide-react';
import type { HubConfig, HubKey } from '../data/transitData';
import { type LastMileOption, getLastMileSnapshot } from '../data/commuterInsights';

interface LastMilePanelProps {
  hubKey: HubKey;
  hub: HubConfig;
  crowdMultiplier: number;
}

export const LastMilePanel: React.FC<LastMilePanelProps> = ({ hubKey, hub, crowdMultiplier }) => {
  const options = useMemo(
    () => getLastMileSnapshot(hubKey, hub, crowdMultiplier),
    [hubKey, hub, crowdMultiplier]
  );

  const iconFor = (kind: LastMileOption['kind']) => {
    if (kind === 'Parking') return ParkingSquare;
    if (kind === 'Bike Dock') return Bike;
    if (kind === 'Feeder Bus') return Bus;
    return Car;
  };

  const barTone = (pct: number) =>
    pct >= 82 ? 'bg-rose-500' : pct >= 58 ? 'bg-amber-500' : 'bg-emerald-500';

  const statusTone = (pct: number) =>
    pct >= 82
      ? 'text-rose-600 dark:text-rose-400'
      : pct >= 58
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-emerald-600 dark:text-emerald-400';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Parking, Feeder &amp; Last-Mile Access
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {hub.name} · Estimated stand waits &amp; bay occupancy
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {options.map(item => {
          const Icon = iconFor(item.kind);
          return (
            <article
              key={item.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 p-3.5 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0">
                  <Icon className="w-4 h-4 text-pink-600 dark:text-pink-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <h5 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                      {item.label}
                    </h5>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.kind}</p>
                  </div>
                </div>
                <span className={`font-mono tabular-nums text-[11px] font-bold shrink-0 ${statusTone(item.pct)}`}>
                  {item.status}
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  <span>Current status</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{item.waitOrFill}</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${barTone(item.pct)}`}
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>

              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">{item.note}</p>
            </article>
          );
        })}
      </div>
    </div>
  );
};
