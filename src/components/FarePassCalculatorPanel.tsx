import React, { useMemo, useState } from 'react';
import { Calculator, CheckCircle2, IndianRupee } from 'lucide-react';
import { calculateFareAndPassOptions } from '../data/commuterInsights';

export const FarePassCalculatorPanel: React.FC = () => {
  const [mode, setMode] = useState<'metro' | 'rail' | 'bus'>('metro');
  const [distanceKm, setDistanceKm] = useState(14);
  const [tripsPerWeek, setTripsPerWeek] = useState(10);
  const [hasSmartCard, setHasSmartCard] = useState(true);

  const result = useMemo(
    () => calculateFareAndPassOptions(mode, distanceKm, tripsPerWeek, hasSmartCard),
    [mode, distanceKm, tripsPerWeek, hasSmartCard]
  );

  const monthlyTrips = Math.round(tripsPerWeek * 4.33);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
          <Calculator className="w-4 h-4 text-pink-600 dark:text-pink-400" />
          <span>Fare &amp; Pass Break-Even Calculator</span>
        </h4>
        <div className="flex gap-1.5">
          {(
            [
              ['metro', 'Metro'],
              ['rail', 'Suburban Rail'],
              ['bus', 'City Bus']
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={`px-3 py-1 rounded-lg border text-xs font-semibold transition-colors ${
                mode === id
                  ? 'bg-pink-600 text-white border-pink-600'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-pink-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4">
        <label className="space-y-1.5">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex justify-between">
            <span>One-Way Trip Distance</span>
            <span className="font-mono tabular-nums text-pink-600 dark:text-pink-400">{distanceKm} km</span>
          </span>
          <input
            type="range"
            min={2}
            max={50}
            value={distanceKm}
            onChange={e => setDistanceKm(Number(e.target.value))}
            className="w-full accent-pink-600"
          />
        </label>

        <label className="space-y-1.5">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex justify-between">
            <span>One-Way Trips Per Week</span>
            <span className="font-mono tabular-nums text-pink-600 dark:text-pink-400">
              {tripsPerWeek} (~{monthlyTrips}/mo)
            </span>
          </span>
          <input
            type="range"
            min={2}
            max={24}
            value={tripsPerWeek}
            onChange={e => setTripsPerWeek(Number(e.target.value))}
            className="w-full accent-pink-600"
          />
        </label>

        {mode === 'metro' && (
          <label className="sm:col-span-2 inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={hasSmartCard}
              onChange={e => setHasSmartCard(e.target.checked)}
              className="rounded border-slate-300 dark:border-slate-600 accent-pink-600"
            />
            <span>Apply typical 10% smart-card / NCMC discount on single trips</span>
          </label>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <article
          className={`rounded-xl border p-3.5 space-y-1 ${
            result.recommended === 'Single / Smart Card'
              ? 'border-emerald-400/70 dark:border-emerald-500/50 bg-emerald-50/40 dark:bg-emerald-500/5'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60'
          }`}
        >
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Single / Smart Card
          </p>
          <p className="text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white flex items-center gap-0.5">
            <IndianRupee className="w-4 h-4 text-slate-400" />
            {result.singleFareInr}
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 ml-1">/ trip</span>
          </p>
          <p className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
            Est. ₹{result.monthlySingleCostInr} / month
          </p>
        </article>

        <article
          className={`rounded-xl border p-3.5 space-y-1 ${
            result.recommended === 'Daily Pass'
              ? 'border-emerald-400/70 dark:border-emerald-500/50 bg-emerald-50/40 dark:bg-emerald-500/5'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60'
          }`}
        >
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Daily / Weekly Pass
          </p>
          <p className="text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white flex items-center gap-0.5">
            <IndianRupee className="w-4 h-4 text-slate-400" />
            {result.dailyPassInr}
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 ml-1">/ day</span>
          </p>
          <p className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
            Weekly pass: ₹{result.weeklyPassInr}
          </p>
        </article>

        <article
          className={`rounded-xl border p-3.5 space-y-1 ${
            result.recommended === 'Monthly Pass'
              ? 'border-emerald-400/70 dark:border-emerald-500/50 bg-emerald-50/40 dark:bg-emerald-500/5'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60'
          }`}
        >
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Monthly Pass
          </p>
          <p className="text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white flex items-center gap-0.5">
            <IndianRupee className="w-4 h-4 text-slate-400" />
            {result.monthlyPassInr}
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 ml-1">/ month</span>
          </p>
          <p className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
            Break-even at {result.breakEvenTripsPerMonth} trips/mo
          </p>
        </article>
      </div>

      <div className="rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>
          Best value: <strong>{result.recommended}</strong>
          {result.monthlySavingsInr > 0
            ? ` — saves roughly ₹${result.monthlySavingsInr} per month compared with pay-per-trip.`
            : ` — paying per trip stays cheaper until you pass ${result.breakEvenTripsPerMonth} rides per month.`}
        </span>
      </div>
    </div>
  );
};
