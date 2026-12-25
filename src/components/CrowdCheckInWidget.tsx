import React, { useEffect, useState } from 'react';
import { CheckCircle2, Users } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { appendCheckInHistory } from '../utils/profileStorage';

interface CrowdReport {
  id: string;
  targetKey: string;
  targetLabel: string;
  level: 'quiet' | 'busy' | 'packed';
  note: string;
  createdAt: string;
}

interface CrowdCheckInWidgetProps {
  targetKey: string;
  targetLabel: string;
}

export const CrowdCheckInWidget: React.FC<CrowdCheckInWidgetProps> = ({ targetKey, targetLabel }) => {
  const { t } = useI18n();
  const [reports, setReports] = useState<CrowdReport[]>([]);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [justSent, setJustSent] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/reports?targetKey=${encodeURIComponent(targetKey)}`)
      .then(r => (r.ok ? r.json() : null))
      .then(json => {
        if (active && json?.reports) setReports(json.reports);
      })
      .catch(() => {
        // ignore offline read errors
      });
    return () => {
      active = false;
    };
  }, [targetKey]);

  const sendReport = async (level: 'quiet' | 'busy' | 'packed') => {
    const trimmedNote = note.trim();
    const fallbackEntry: CrowdReport = {
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      targetKey,
      targetLabel,
      level,
      note: trimmedNote,
      createdAt: new Date().toISOString()
    };
    setSubmitting(true);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetKey, targetLabel, level, note: trimmedNote })
      });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.reports)) setReports(json.reports);
        const serverEntry =
          Array.isArray(json.reports) && json.reports.length > 0 ? json.reports[0] : fallbackEntry;
        appendCheckInHistory({
          id: String(serverEntry.id || fallbackEntry.id),
          targetKey,
          targetLabel,
          level,
          note: trimmedNote,
          createdAt: String(serverEntry.createdAt || fallbackEntry.createdAt)
        });
        setNote('');
        setJustSent(level);
        setTimeout(() => setJustSent(null), 2500);
      } else {
        appendCheckInHistory(fallbackEntry);
        setNote('');
        setJustSent(level);
        setTimeout(() => setJustSent(null), 2500);
      }
    } catch {
      appendCheckInHistory(fallbackEntry);
      setNote('');
      setJustSent(level);
      setTimeout(() => setJustSent(null), 2500);
    } finally {
      setSubmitting(false);
    }
  };

  const counts = reports.reduce(
    (acc, r) => {
      acc[r.level] += 1;
      return acc;
    },
    { quiet: 0, busy: 0, packed: 0 }
  );

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
          <Users className="w-4 h-4 text-pink-600 dark:text-pink-400" />
          <span>{t('checkIn')}</span>
        </h3>
        <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
          {reports.length} reports
        </span>
      </div>

      <input
        type="text"
        value={note}
        onChange={e => setNote(e.target.value)}
        maxLength={140}
        placeholder="Optional note (e.g., Gate 2 clear, Coach 3 empty)"
        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
      />

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          disabled={submitting}
          onClick={() => sendReport('quiet')}
          className="py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 border border-emerald-200 dark:border-emerald-500/30 text-xs font-bold text-emerald-700 dark:text-emerald-300"
        >
          {t('quiet')} ({counts.quiet})
        </button>
        <button
          type="button"
          disabled={submitting}
          onClick={() => sendReport('busy')}
          className="py-2 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/10 dark:hover:bg-amber-500/20 border border-amber-200 dark:border-amber-500/30 text-xs font-bold text-amber-700 dark:text-amber-300"
        >
          {t('busy')} ({counts.busy})
        </button>
        <button
          type="button"
          disabled={submitting}
          onClick={() => sendReport('packed')}
          className="py-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 border border-rose-200 dark:border-rose-500/30 text-xs font-bold text-rose-700 dark:text-rose-300"
        >
          {t('packed')} ({counts.packed})
        </button>
      </div>

      {justSent && (
        <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Thanks! Check-in saved for {targetLabel}.</span>
        </div>
      )}

      {reports.length > 0 && (
        <ul className="space-y-1.5 max-h-36 overflow-y-auto pr-1 text-[11px]">
          {reports.slice(0, 4).map(r => (
            <li
              key={r.id}
              className="flex items-start justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
            >
              <span className="text-slate-700 dark:text-slate-300 min-w-0">
                <strong
                  className={
                    r.level === 'quiet'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : r.level === 'packed'
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }
                >
                  {r.level.toUpperCase()}
                </strong>
                {r.note ? ` — ${r.note}` : ''}
              </span>
              <span className="font-mono text-slate-400 shrink-0">
                {new Date(r.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
