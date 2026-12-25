import React, { useMemo } from 'react';
import { CalendarDays } from 'lucide-react';
import type { HubKey } from '../data/transitData';
import { type TransitCalendarEvent, getTodayIso } from '../data/commuterFeatures';

interface EventDisruptionCalendarProps {
  events: TransitCalendarEvent[];
  cityId: string;
  cityName: string;
  hubKey: HubKey;
  selectedDateIso: string;
  applyEventBoost: boolean;
  activeBoostPct: number;
  activeDelayMin: number;
  onSelectDate: (iso: string) => void;
  onToggleApplyBoost: () => void;
}

const CATEGORY_LABELS: Record<TransitCalendarEvent['category'], string> = {
  festival: 'Festival',
  sports: 'Sports',
  concert: 'Concert',
  monsoon: 'Monsoon',
  disruption: 'Disruption'
};

export const EventDisruptionCalendar: React.FC<EventDisruptionCalendarProps> = ({
  events,
  cityId,
  cityName,
  hubKey,
  selectedDateIso,
  applyEventBoost,
  activeBoostPct,
  activeDelayMin,
  onSelectDate,
  onToggleApplyBoost
}) => {
  const todayIso = getTodayIso();
  const dateOptions = useMemo(() => {
    const unique = Array.from(new Set(events.map(e => e.dateIso))).sort();
    return ['all', ...unique];
  }, [events]);

  const filteredEvents = useMemo(() => {
    const base = selectedDateIso === 'all' ? events : events.filter(e => e.dateIso === selectedDateIso);
    return [...base].sort((a, b) => {
      const aMatch = a.cities.includes('all') || a.cities.includes(cityId) ? 0 : 1;
      const bMatch = b.cities.includes('all') || b.cities.includes(cityId) ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
      return a.dateIso.localeCompare(b.dateIso);
    });
  }, [events, selectedDateIso, cityId]);

  const formatDateLabel = (iso: string) => {
    if (iso === 'all') return 'All Upcoming';
    if (iso === todayIso) return 'Today';
    const d = new Date(`${iso}T12:00:00`);
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const severityTone = (severity: TransitCalendarEvent['severity']) => {
    if (severity === 'high') return 'text-rose-600 dark:text-rose-400';
    if (severity === 'elevated') return 'text-amber-600 dark:text-amber-400';
    return 'text-emerald-600 dark:text-emerald-400';
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {dateOptions.map(iso => {
            const active = selectedDateIso === iso;
            return (
              <button
                key={iso}
                type="button"
                onClick={() => onSelectDate(iso)}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-pink-600 text-white border-pink-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-pink-400'
                }`}
              >
                {formatDateLabel(iso)}
              </button>
            );
          })}
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={applyEventBoost}
            onChange={onToggleApplyBoost}
            className="rounded border-slate-300 dark:border-slate-600 accent-pink-600"
          />
          <span>Apply event boost to forecasts</span>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300 bg-slate-50/70 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5">
        <CalendarDays className="w-4 h-4 text-pink-600 dark:text-pink-400 shrink-0" />
        <span>
          Active forecast adjustment for <strong>{cityName}</strong> ({hubKey.toUpperCase()}):{' '}
          <strong className="font-mono tabular-nums">
            {applyEventBoost ? `+${activeBoostPct}% crowd · +${activeDelayMin} min delay` : 'Paused'}
          </strong>
        </span>
      </div>

      <ul className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
        {filteredEvents.map(ev => {
          const matchesCity = ev.cities.includes('all') || ev.cities.includes(cityId);
          const matchesMode = ev.modes.includes(hubKey);
          return (
            <li key={ev.id} className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
              <div className="space-y-1 min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {ev.title}
                  {matchesCity && matchesMode && (
                    <span className="ml-2 text-[11px] font-semibold text-pink-600 dark:text-pink-400">
                      · Affects current view
                    </span>
                  )}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {formatDateLabel(ev.dateIso)} · {ev.windowLabel} · {CATEGORY_LABELS[ev.category]} ·{' '}
                  {ev.modes.map(m => m.toUpperCase()).join(', ')}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{ev.advisory}</p>
              </div>
              <div className="sm:text-right shrink-0 space-y-0.5 font-mono tabular-nums text-[11px]">
                <p className={`font-bold uppercase ${severityTone(ev.severity)}`}>{ev.severity}</p>
                <p className="text-slate-700 dark:text-slate-200">+{ev.crowdBoostPct}% crowd</p>
                <p className="text-slate-500 dark:text-slate-400">+{ev.delayImpactMin} min</p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
