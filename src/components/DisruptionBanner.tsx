import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { TransitCalendarEvent } from '../data/commuterFeatures';

interface DisruptionBannerProps {
  events: TransitCalendarEvent[];
  extraDelayMin: number;
  cityName: string;
  onInspectEvents: () => void;
  onDismiss: () => void;
}

export const DisruptionBanner: React.FC<DisruptionBannerProps> = ({
  events,
  extraDelayMin,
  cityName,
  onInspectEvents,
  onDismiss
}) => {
  if (events.length === 0 && extraDelayMin <= 0) return null;
  const lead = events[0];
  const highSeverity = events.some(e => e.severity === 'high') || extraDelayMin >= 10;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-2xl border px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs ${
        highSeverity
          ? 'border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-800 dark:text-rose-200'
          : 'border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-200'
      }`}
    >
      <div className="flex items-start sm:items-center gap-2 min-w-0 flex-1">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" />
        <p className="min-w-0 truncate sm:whitespace-normal">
          <strong>{cityName} advisory:</strong>{' '}
          {lead ? lead.title : `Elevated delays (+${extraDelayMin} min)`}
          {extraDelayMin > 0 && (
            <span className="font-mono tabular-nums font-semibold"> · +{extraDelayMin} min</span>
          )}
          {events.length > 1 && <span> · +{events.length - 1} more today</span>}
        </p>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onInspectEvents}
          className="px-2.5 py-1 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-current/20 text-[11px] font-semibold hover:opacity-90"
        >
          View Details
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss disruption advisory"
          className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
