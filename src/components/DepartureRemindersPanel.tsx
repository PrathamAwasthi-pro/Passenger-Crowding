import React, { useMemo, useState } from 'react';
import { Bell, BellRing, Plus, Trash2 } from 'lucide-react';
import { CITIES, type HubKey } from '../data/transitData';
import {
  type CommuterProfile,
  addDepartureReminder,
  removeDepartureReminder,
  updateDepartureReminder
} from '../utils/profileStorage';

interface DepartureRemindersPanelProps {
  profile: CommuterProfile;
  cityId: string;
  currentHub: HubKey;
  currentCrowdPct: number;
  activeDelayMin: number;
  activeEventCount: number;
  onProfileUpdated: (next: CommuterProfile) => void;
}

export const DepartureRemindersPanel: React.FC<DepartureRemindersPanelProps> = ({
  profile,
  cityId,
  currentHub,
  currentCrowdPct,
  activeDelayMin,
  activeEventCount,
  onProfileUpdated
}) => {
  const [label, setLabel] = useState('Morning Office Commute');
  const [timeHHMM, setTimeHHMM] = useState('08:15');
  const [remCityId, setRemCityId] = useState(cityId);
  const [remMode, setRemMode] = useState<HubKey>(currentHub);
  const [thresholdPct, setThresholdPct] = useState(75);
  const [feedback, setFeedback] = useState<string | null>(null);

  const cityName = useMemo(() => CITIES.find(c => c.id === cityId)?.name || 'Delhi', [cityId]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = label.trim() || 'Daily Commute Check';
    const next = addDepartureReminder({
      label: clean,
      timeHHMM,
      cityId: remCityId,
      mode: remMode,
      thresholdPct,
      enabled: true
    });
    onProfileUpdated(next);
    setLabel('');
    setFeedback(`Reminder set for ${timeHHMM} (${clean}).`);
    window.setTimeout(() => setFeedback(null), 2600);
  };

  const handleTestNotify = async () => {
    const body = `${cityName} ${currentHub.toUpperCase()} is at ${currentCrowdPct}% crowd${
      activeDelayMin > 0 ? ` with +${activeDelayMin} min delay` : ''
    }.`;
    if (typeof Notification !== 'undefined') {
      try {
        if (Notification.permission === 'default') {
          await Notification.requestPermission();
        }
        if (Notification.permission === 'granted') {
          new Notification('PassengerLens Commute Digest', { body });
          setFeedback('Browser notification sent.');
          window.setTimeout(() => setFeedback(null), 2400);
          return;
        }
      } catch {
        // fallback to in-app message below
      }
    }
    setFeedback(`Digest preview: ${body}`);
    window.setTimeout(() => setFeedback(null), 3500);
  };

  const digestAdvice =
    currentCrowdPct >= 78
      ? 'Leave 15 minutes earlier or take the quietest coach/feeder option.'
      : currentCrowdPct >= 55
      ? 'Moderate rush right now — aim for outer boarding bays.'
      : 'Good departure window — platforms and roads are relatively clear.';

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-pink-600 dark:text-pink-400">
            Today&apos;s Commute Digest
          </p>
          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {cityName} · {currentHub.toUpperCase()} is at{' '}
            <span className="font-mono tabular-nums">{currentCrowdPct}%</span>
            {activeDelayMin > 0 && (
              <span className="text-amber-600 dark:text-amber-400 font-mono tabular-nums">
                {' '}
                · +{activeDelayMin} min delay
              </span>
            )}
          </h4>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {digestAdvice}
            {activeEventCount > 0 ? ` (${activeEventCount} active event advisories today.)` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={handleTestNotify}
          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-pink-400 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 shrink-0"
        >
          <BellRing className="w-3.5 h-3.5 text-pink-600 dark:text-pink-400" />
          <span>Send Digest Now</span>
        </button>
      </div>

      {feedback && (
        <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-xl px-3 py-2">
          {feedback}
        </p>
      )}

      <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-end">
        <label className="block space-y-1 lg:col-span-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Reminder Name
          </span>
          <input
            type="text"
            value={label}
            maxLength={60}
            onChange={e => setLabel(e.target.value)}
            placeholder="e.g., Check Rajiv Chowk"
            className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Time
          </span>
          <input
            type="time"
            value={timeHHMM}
            onChange={e => setTimeHHMM(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-slate-100"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            City &amp; Mode
          </span>
          <div className="flex gap-1.5">
            <select
              value={remCityId}
              onChange={e => setRemCityId(e.target.value)}
              className="w-1/2 px-2 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            >
              {CITIES.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={remMode}
              onChange={e => setRemMode(e.target.value as HubKey)}
              className="w-1/2 px-2 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="metro">Metro</option>
              <option value="train">Rail</option>
              <option value="airport">Airport</option>
              <option value="gtfs">Bus</option>
            </select>
          </div>
        </label>

        <button
          type="submit"
          className="h-9 px-3 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>

        <label className="sm:col-span-2 lg:col-span-5 flex items-center gap-3 text-[11px] text-slate-600 dark:text-slate-300">
          <span>Alert threshold:</span>
          <input
            type="range"
            min={45}
            max={95}
            step={5}
            value={thresholdPct}
            onChange={e => setThresholdPct(Number(e.target.value))}
            className="w-40 accent-pink-600"
          />
          <span className="font-mono tabular-nums font-bold">≥ {thresholdPct}% crowd</span>
        </label>
      </form>

      {profile.reminders.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          No scheduled reminders yet. Add a morning or evening time above to get crowd nudges.
        </p>
      ) : (
        <ul className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
          {profile.reminders.map(rem => {
            const remCity = CITIES.find(c => c.id === rem.cityId)?.name || rem.cityId;
            return (
              <li key={rem.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                    <span className="font-mono tabular-nums text-pink-600 dark:text-pink-400 mr-2">
                      {rem.timeHHMM}
                    </span>
                    {rem.label}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {remCity} · {rem.mode.toUpperCase()} · Alert at ≥ {rem.thresholdPct}%
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onProfileUpdated(updateDepartureReminder(rem.id, { enabled: !rem.enabled }))}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 ${
                      rem.enabled
                        ? 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Bell className="w-3 h-3" />
                    <span>{rem.enabled ? 'On' : 'Paused'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onProfileUpdated(removeDepartureReminder(rem.id))}
                    aria-label={`Delete reminder ${rem.label}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
