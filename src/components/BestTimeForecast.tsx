import React, { useMemo, useState } from 'react';
import { Clock } from 'lucide-react';
import { formatCount } from '../utils/crowdMath';
import { useI18n } from '../i18n/I18nContext';

interface BestTimeForecastProps {
  label: string;
  capacity: number;
  currentPct: number;
  seed?: string;
}

// Typical daily transit demand curve (0..23h)
const HOURLY_PROFILE = [
  0.14, 0.09, 0.07, 0.08, 0.12, 0.24, 0.44, 0.68, 0.9, 0.94, 0.72, 0.56,
  0.54, 0.52, 0.5, 0.58, 0.74, 0.92, 0.96, 0.84, 0.62, 0.44, 0.3, 0.2
];

export const BestTimeForecast: React.FC<BestTimeForecastProps> = ({ label, capacity, currentPct, seed = 'hub' }) => {
  const { t } = useI18n();
  const currentHour = new Date().getHours();
  const [selectedHour, setSelectedHour] = useState<number>(currentHour);

  const hours = useMemo(() => {
    const hash = seed.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const baseFactor = Math.max(0.55, Math.min(1.25, currentPct / (HOURLY_PROFILE[currentHour] * 100 || 50)));
    return HOURLY_PROFILE.map((v, h) => {
      const wobble = (((hash + h * 17) % 11) - 5) * 0.012;
      const pct = Math.max(8, Math.min(98, Math.round((v * baseFactor + wobble) * 100)));
      return { h, pct, people: Math.round((pct / 100) * capacity) };
    });
  }, [capacity, currentPct, currentHour, seed]);

  const quietest = useMemo(() => {
    const daytime = hours.filter(x => x.h >= 6 && x.h <= 22);
    return daytime.reduce((best, cur) => (cur.pct < best.pct ? cur : best), daytime[0]);
  }, [hours]);

  const peak = useMemo(() => hours.reduce((best, cur) => (cur.pct > best.pct ? cur : best), hours[0]), [hours]);
  const active = hours[selectedHour] || hours[currentHour];

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
          <Clock className="w-4 h-4 text-pink-600 dark:text-pink-400" />
          <span>{t('forecast24h')}</span>
        </h3>
        <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 truncate max-w-[8rem]">
          {label}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-[11px]">
        <button
          type="button"
          onClick={() => setSelectedHour(quietest.h)}
          className="text-left p-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30"
        >
          <div className="text-emerald-700 dark:text-emerald-300 font-semibold">{t('bestTime')}</div>
          <div className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
            {String(quietest.h).padStart(2, '0')}:00 · {quietest.pct}%
          </div>
        </button>
        <button
          type="button"
          onClick={() => setSelectedHour(peak.h)}
          className="text-left p-2 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30"
        >
          <div className="text-rose-700 dark:text-rose-300 font-semibold">{t('peakHour')}</div>
          <div className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
            {String(peak.h).padStart(2, '0')}:00 · {peak.pct}%
          </div>
        </button>
      </div>

      <div className="flex items-end gap-[3px] h-24 pt-2" role="img" aria-label="24 hour crowd forecast">
        {hours.map(item => {
          const isNow = item.h === currentHour;
          const isSel = item.h === selectedHour;
          const barColor =
            item.pct >= 80
              ? 'bg-rose-500'
              : item.pct >= 55
              ? 'bg-amber-500'
              : 'bg-emerald-500';
          return (
            <button
              key={item.h}
              type="button"
              onClick={() => setSelectedHour(item.h)}
              title={`${String(item.h).padStart(2, '0')}:00 — ${formatCount(item.people)} people (${item.pct}%)`}
              className={`flex-1 rounded-t-sm transition-all ${barColor} ${
                isSel ? 'ring-2 ring-pink-500 opacity-100' : isNow ? 'opacity-100' : 'opacity-65 hover:opacity-95'
              }`}
              style={{ height: `${Math.max(10, item.pct)}%` }}
            />
          );
        })}
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
        <span>00:00</span>
        <span className="font-semibold text-slate-900 dark:text-white">
          {String(active.h).padStart(2, '0')}:00{active.h === currentHour ? ' (Now)' : ''}: {formatCount(active.people)} ppl ({active.pct}%)
        </span>
        <span>23:00</span>
      </div>
    </section>
  );
};
