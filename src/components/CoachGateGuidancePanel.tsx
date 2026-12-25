import React, { useMemo } from 'react';
import { CheckCircle2, Clock, Info } from 'lucide-react';
import type { HubConfig, HubKey } from '../data/transitData';
import { getCoachOrGateGuidance } from '../data/commuterFeatures';

interface CoachGateGuidancePanelProps {
  hubKey: HubKey;
  hub: HubConfig;
  crowdMultiplier: number;
  eventBoostPct: number;
}

export const CoachGateGuidancePanel: React.FC<CoachGateGuidancePanelProps> = ({
  hubKey,
  hub,
  crowdMultiplier,
  eventBoostPct
}) => {
  const guidance = useMemo(
    () => getCoachOrGateGuidance(hubKey, hub, crowdMultiplier, eventBoostPct),
    [hubKey, hub, crowdMultiplier, eventBoostPct]
  );

  const barColor = (pct: number, recommended: boolean) => {
    if (recommended) return 'bg-emerald-500';
    if (pct >= 78) return 'bg-rose-500';
    if (pct >= 55) return 'bg-amber-500';
    return 'bg-emerald-400';
  };

  const pctColor = (pct: number) =>
    pct >= 78
      ? 'text-rose-600 dark:text-rose-400'
      : pct >= 55
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-emerald-600 dark:text-emerald-400';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">{guidance.heading}</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {hub.name} · Live estimate per boarding zone
          </p>
        </div>
        <div className="text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-xl px-3 py-1.5 flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{guidance.tip}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {guidance.units.map(unit => (
          <article
            key={unit.code}
            className={`rounded-xl border p-3 space-y-2 transition-colors ${
              unit.recommended
                ? 'border-emerald-400/70 dark:border-emerald-500/50 bg-emerald-50/40 dark:bg-emerald-500/5'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-mono font-bold text-slate-900 dark:text-slate-100">
                  {unit.code}
                  {unit.recommended && (
                    <span className="ml-1.5 font-sans text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                      Recommended
                    </span>
                  )}
                </p>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">
                  {unit.label}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{unit.kind}</p>
              </div>
              <span className={`font-mono tabular-nums text-xs font-bold shrink-0 ${pctColor(unit.occupancyPct)}`}>
                {unit.occupancyPct}%
              </span>
            </div>

            <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${barColor(unit.occupancyPct, unit.recommended)}`}
                style={{ width: `${unit.occupancyPct}%` }}
              />
            </div>

            <div className="flex items-start justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-start gap-1">
                <Info className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
                <span>{unit.note}</span>
              </span>
              {typeof unit.waitMin === 'number' && (
                <span className="inline-flex items-center gap-0.5 font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                  <Clock className="w-3 h-3" />
                  {unit.waitMin}m
                </span>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
