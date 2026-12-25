import React, { useEffect, useState } from 'react';
import { Flame, Pause, Play, RotateCcw } from 'lucide-react';
import { HOURLY_DEMAND_PROFILE, formatHourLabel } from '../data/commuterFeatures';

interface HeatmapTimelineBarProps {
  selectedHour: number;
  currentHour: number;
  isPlaying: boolean;
  heatmapEnabled: boolean;
  effectiveCrowdPct: number;
  eventBoostPct: number;
  onSelectHour: (hour: number) => void;
  onTogglePlay: () => void;
  onResetLive: () => void;
  onToggleHeatmap: () => void;
}

export const HeatmapTimelineBar: React.FC<HeatmapTimelineBarProps> = ({
  selectedHour,
  currentHour,
  isPlaying,
  heatmapEnabled,
  effectiveCrowdPct,
  eventBoostPct,
  onSelectHour,
  onTogglePlay,
  onResetLive,
  onToggleHeatmap
}) => {
  const [speed, setSpeed] = useState<1 | 2>(1);
  const isLiveNow = selectedHour === currentHour && !isPlaying;

  useEffect(() => {
    if (!isPlaying) return;
    const ms = speed === 2 ? 650 : 1200;
    const timer = window.setInterval(() => {
      onSelectHour((selectedHour + 1) % 24);
    }, ms);
    return () => window.clearInterval(timer);
  }, [isPlaying, selectedHour, speed, onSelectHour]);

  const barTone = (val: number, active: boolean) => {
    if (active) return 'bg-pink-600 dark:bg-pink-500';
    if (val >= 0.85) return 'bg-rose-400/80 dark:bg-rose-500/70';
    if (val >= 0.6) return 'bg-amber-400/85 dark:bg-amber-500/70';
    return 'bg-emerald-400/80 dark:bg-emerald-500/65';
  };

  return (
    <section
      aria-label="24-hour crowd heatmap and time-lapse controls"
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3.5 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onTogglePlay}
            className="px-3 py-1.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Pause' : 'Time-Lapse'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSpeed(prev => (prev === 1 ? 2 : 1))}
            className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-mono font-semibold text-slate-700 dark:text-slate-200"
            title="Toggle playback speed"
          >
            {speed}x
          </button>

          <button
            type="button"
            onClick={onResetLive}
            disabled={isLiveNow}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 transition-colors ${
              isLiveNow
                ? 'border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-600 cursor-default'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-pink-400'
            }`}
          >
            <RotateCcw className="w-3 h-3" />
            <span>Live Now</span>
          </button>

          <span className="text-xs text-slate-600 dark:text-slate-300 font-medium">
            <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
              {formatHourLabel(selectedHour)}
            </span>
            {isLiveNow ? ' · Live' : ' · Forecast'}
            {' · '}
            <span className="font-mono tabular-nums font-bold text-pink-600 dark:text-pink-400">
              {effectiveCrowdPct}%
            </span>
            {eventBoostPct > 0 && (
              <span className="text-amber-600 dark:text-amber-400 font-mono tabular-nums">
                {' '}
                · +{eventBoostPct}% event boost
              </span>
            )}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleHeatmap}
          className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors ${
            heatmapEnabled
              ? 'border-pink-300 dark:border-pink-500/40 bg-pink-50 dark:bg-pink-500/10 text-pink-700 dark:text-pink-300'
              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          <Flame className="w-3.5 h-3.5" />
          <span>Heatmap {heatmapEnabled ? 'On' : 'Off'}</span>
        </button>
      </div>

      <div className="space-y-1.5">
        <div
          className="grid grid-cols-24 gap-1 items-end h-12"
          style={{ gridTemplateColumns: 'repeat(24, minmax(0, 1fr))' }}
        >
          {HOURLY_DEMAND_PROFILE.map((val, hour) => {
            const active = hour === selectedHour;
            const boostedVal = Math.min(1, val * (1 + eventBoostPct / 100));
            const heightPct = Math.max(18, Math.round(boostedVal * 100));
            return (
              <button
                key={hour}
                type="button"
                onClick={() => onSelectHour(hour)}
                title={`${formatHourLabel(hour)} · ${Math.round(boostedVal * 100)}% expected demand`}
                aria-label={`Select ${formatHourLabel(hour)}`}
                className="group h-full flex items-end focus:outline-none"
              >
                <span
                  className={`w-full rounded-t-sm transition-all ${barTone(boostedVal, active)} ${
                    active ? 'ring-2 ring-pink-500/40' : 'opacity-80 group-hover:opacity-100'
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
              </button>
            );
          })}
        </div>
        <div className="flex justify-between text-[10px] font-mono tabular-nums text-slate-400">
          <span>00:00</span>
          <span>06:00</span>
          <span>12:00</span>
          <span>18:00</span>
          <span>23:00</span>
        </div>
      </div>
    </section>
  );
};
