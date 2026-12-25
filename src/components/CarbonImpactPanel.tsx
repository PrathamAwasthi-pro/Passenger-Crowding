import React, { useMemo } from 'react';
import { Clock, IndianRupee, Leaf, Plus } from 'lucide-react';
import { computeImpactSummary } from '../data/commuterInsights';
import { type CommuterProfile, incrementLoggedCommutes } from '../utils/profileStorage';

interface CarbonImpactPanelProps {
  profile: CommuterProfile;
  onProfileUpdated: (next: CommuterProfile) => void;
}

export const CarbonImpactPanel: React.FC<CarbonImpactPanelProps> = ({
  profile,
  onProfileUpdated
}) => {
  const impact = useMemo(() => computeImpactSummary(profile), [profile]);

  const handleLogTrip = () => {
    const next = incrementLoggedCommutes(1);
    onProfileUpdated(next);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
            <Leaf className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Carbon, Money &amp; Time Saved</span>
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Estimated from logged trips, saved routes, and quiet check-ins vs. solo driving
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogTrip}
          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Log Transit Trip</span>
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 p-3.5">
          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">CO₂ Saved</p>
          <p className="text-xl font-extrabold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {impact.co2SavedKg} kg
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
            ~{impact.treesEquivalent} trees/yr eq.
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 p-3.5">
          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Est. Money Saved</p>
          <p className="text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-1 inline-flex items-center gap-0.5">
            <IndianRupee className="w-4 h-4 text-slate-400" />
            {impact.moneySavedInr}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
            {impact.estimatedKm} km by transit
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 p-3.5">
          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Peak Time Avoided</p>
          <p className="text-xl font-extrabold font-mono tabular-nums text-pink-600 dark:text-pink-400 mt-1 inline-flex items-center gap-1">
            <Clock className="w-4 h-4" />
            {impact.peakMinutesAvoided}m
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Less queue &amp; platform rush
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 p-3.5">
          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Tracked Trips</p>
          <p className="text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
            {impact.totalTrips}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
            {profile.commuteTripsLogged} manual · {profile.checkInHistory.length} check-ins
          </p>
        </article>
      </div>
    </div>
  );
};
