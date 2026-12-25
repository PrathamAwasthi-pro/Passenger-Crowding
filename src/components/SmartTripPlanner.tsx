import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, Bookmark, Check, Clock, IndianRupee, Route, Trash2 } from 'lucide-react';
import {
  type PlannedRouteOption,
  type TripNode,
  buildRouteOptions,
  buildTripNodes
} from '../data/commuterFeatures';
import {
  type SavedRoute,
  addSavedRoute,
  removeSavedRoute
} from '../utils/profileStorage';

interface SmartTripPlannerProps {
  cityId: string;
  crowdMultiplier: number;
  delayMinutes: number;
  eventBoostPct: number;
  selectedHour: number;
  savedRoutes: SavedRoute[];
  pendingRouteLoad?: SavedRoute | null;
  onPendingRouteHandled?: () => void;
  onProfileUpdated: () => void;
}

const PREF_KEY: Record<PlannedRouteOption['label'], SavedRoute['preference']> = {
  Fastest: 'fastest',
  'Least Crowded': 'quietest',
  Balanced: 'balanced'
};

export const SmartTripPlanner: React.FC<SmartTripPlannerProps> = ({
  cityId,
  crowdMultiplier,
  delayMinutes,
  eventBoostPct,
  selectedHour,
  savedRoutes,
  pendingRouteLoad,
  onPendingRouteHandled,
  onProfileUpdated
}) => {
  const nodes = useMemo<TripNode[]>(() => buildTripNodes(), []);

  const defaultOrigin = useMemo(
    () => nodes.find(n => n.cityId === cityId && n.mode === 'metro')?.id || nodes[0]?.id || '',
    [nodes, cityId]
  );
  const defaultDest = useMemo(() => {
    const sameCityAlt = nodes.find(n => n.cityId === cityId && n.id !== defaultOrigin);
    return sameCityAlt?.id || nodes.find(n => n.id !== defaultOrigin)?.id || '';
  }, [nodes, cityId, defaultOrigin]);

  const [originId, setOriginId] = useState(defaultOrigin);
  const [destId, setDestId] = useState(defaultDest);
  const [selectedOptionId, setSelectedOptionId] = useState<string>('rt-quietest');
  const [justSavedId, setJustSavedId] = useState<string | null>(null);

  useEffect(() => {
    if (pendingRouteLoad) {
      setOriginId(pendingRouteLoad.originId);
      setDestId(pendingRouteLoad.destId);
      setSelectedOptionId(
        pendingRouteLoad.preference === 'fastest'
          ? 'rt-fastest'
          : pendingRouteLoad.preference === 'quietest'
          ? 'rt-quietest'
          : 'rt-balanced'
      );
      onPendingRouteHandled?.();
    }
  }, [pendingRouteLoad, onPendingRouteHandled]);

  const origin = nodes.find(n => n.id === originId) || nodes[0];
  const dest = nodes.find(n => n.id === destId) || nodes[1] || nodes[0];

  const options = useMemo(() => {
    if (!origin || !dest || origin.id === dest.id) return [];
    return buildRouteOptions(origin, dest, crowdMultiplier, delayMinutes, eventBoostPct, selectedHour);
  }, [origin, dest, crowdMultiplier, delayMinutes, eventBoostPct, selectedHour]);

  const handleSwap = () => {
    setOriginId(destId);
    setDestId(originId);
  };

  const handleSave = (opt: PlannedRouteOption) => {
    if (!origin || !dest) return;
    addSavedRoute({
      originId: origin.id,
      originLabel: origin.label,
      destId: dest.id,
      destLabel: dest.label,
      preference: PREF_KEY[opt.label]
    });
    setJustSavedId(opt.id);
    onProfileUpdated();
    window.setTimeout(() => setJustSavedId(null), 2000);
  };

  const crowdColor = (pct: number) =>
    pct >= 78
      ? 'text-rose-600 dark:text-rose-400'
      : pct >= 55
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-emerald-600 dark:text-emerald-400';

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-2.5 items-end">
        <label className="block space-y-1 min-w-0">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Origin Hub
          </span>
          <select
            value={originId}
            onChange={e => setOriginId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
          >
            {nodes.map(n => (
              <option key={n.id} value={n.id}>
                {n.label}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={handleSwap}
          aria-label="Swap origin and destination"
          className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-pink-400 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0"
        >
          <ArrowLeftRight className="w-4 h-4" />
        </button>

        <label className="block space-y-1 min-w-0">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Destination Hub
          </span>
          <select
            value={destId}
            onChange={e => setDestId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
          >
            {nodes.map(n => (
              <option key={n.id} value={n.id}>
                {n.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {options.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Choose two different hubs to compare Fastest, Least Crowded, and Balanced routes.
        </p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {options.map(opt => {
            const active = selectedOptionId === opt.id;
            const saved = justSavedId === opt.id;
            return (
              <article
                key={opt.id}
                onClick={() => setSelectedOptionId(opt.id)}
                className={`rounded-xl border p-3.5 space-y-3 cursor-pointer transition-colors ${
                  active
                    ? 'border-pink-500/60 bg-pink-50/40 dark:bg-pink-500/5'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">{opt.label}</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {opt.modes.join(' · ')}
                    </p>
                  </div>
                  <span className={`font-mono tabular-nums text-sm font-bold ${crowdColor(opt.crowdPct)}`}>
                    {opt.crowdPct}% load
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums text-slate-700 dark:text-slate-300 border-y border-slate-200/80 dark:border-slate-800 py-2">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-400" />
                    {opt.totalMin} min
                  </span>
                  <span>Wait ~{opt.waitMin}m</span>
                  <span>
                    {opt.transfers} {opt.transfers === 1 ? 'transfer' : 'transfers'}
                  </span>
                  <span className="inline-flex items-center gap-0.5">
                    <IndianRupee className="w-3 h-3 text-slate-400" />
                    {opt.fareEstimateInr}
                  </span>
                </div>

                <ol className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300 list-decimal list-inside">
                  {opt.steps.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Best window: <strong className="font-mono text-slate-700 dark:text-slate-200">{opt.bestWindow}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      handleSave(opt);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 border shrink-0 ${
                      saved
                        ? 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-pink-400'
                    }`}
                  >
                    {saved ? <Check className="w-3 h-3" /> : <Bookmark className="w-3 h-3" />}
                    <span>{saved ? 'Saved' : 'Save Route'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {savedRoutes.length > 0 && (
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Route className="w-3.5 h-3.5" />
            <span>Quick Load Saved Routes</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {savedRoutes.slice(0, 6).map(rt => (
              <div
                key={rt.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-[11px]"
              >
                <button
                  type="button"
                  onClick={() => {
                    setOriginId(rt.originId);
                    setDestId(rt.destId);
                    setSelectedOptionId(
                      rt.preference === 'fastest'
                        ? 'rt-fastest'
                        : rt.preference === 'quietest'
                        ? 'rt-quietest'
                        : 'rt-balanced'
                    );
                  }}
                  className="font-semibold text-slate-700 dark:text-slate-200 hover:text-pink-600 dark:hover:text-pink-400"
                >
                  {rt.originLabel.split(' — ')[0]} → {rt.destLabel.split(' — ')[0]} ({rt.preference})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    removeSavedRoute(rt.id);
                    onProfileUpdated();
                  }}
                  aria-label="Remove saved route"
                  className="text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
