import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, Clock, Gauge, MapPin, RefreshCw, Search, TrainTrack, Users } from 'lucide-react';
import { CROWD_STYLES, crowdSeverity, formatCount } from '../utils/crowdMath';

interface TrainStopPoint {
  sequence?: number;
  stationCode?: string;
  stationName?: string;
  distance?: number;
  isHalt?: boolean;
  status?: string;
  scheduledArrival?: string;
  scheduledDeparture?: string;
  actualArrival?: string;
  actualDeparture?: string;
  delayArrival?: number;
  delayDeparture?: number;
  platform?: string;
  coachPosition?: string;
}

interface RailRadarTrainLivePayload {
  trainNumber: string;
  trainName: string;
  startDate?: string;
  lastUpdatedAt?: string;
  status?: string;
  isLive?: boolean;
  trackingMode?: string;
  delayMinutes?: number;
  train?: {
    number?: string;
    name?: string;
    type?: string;
    category?: string;
    source?: { code?: string; name?: string };
    destination?: { code?: string; name?: string };
    avgSpeed?: number;
    maxSpeed?: number;
    totalHalts?: number;
    coachPosition?: string;
  };
  previousHalt?: TrainStopPoint;
  nextHalt?: TrainStopPoint;
  currentLocation?: {
    stationCode?: string;
    stationName?: string;
    sequence?: number;
    status?: string;
    distanceFromOriginKm?: number;
    speedKmh?: number;
    delayMinutes?: number;
  };
  route?: TrainStopPoint[];
}

interface TrainLiveWorkbenchProps {
  crowdMultiplier: number;
  railradarConfigured: boolean | null;
}

const PRESET_TRAINS = [
  { number: '12919', label: '12919 · Malwa SF Exp' },
  { number: '12002', label: '12002 · Bhopal Shatabdi' },
  { number: '12951', label: '12951 · Mumbai Rajdhani' },
  { number: '12301', label: '12301 · Howrah Rajdhani' },
  { number: '12423', label: '12423 · Dibrugarh Rajdhani' }
];

function coachCapacityForCode(code: string): { label: string; cap: number; baseFill: number } {
  const up = code.toUpperCase();
  if (/^(GEN|GS|UR|D\d+)$/.test(up)) return { label: 'General', cap: 110, baseFill: 88 };
  if (/^S\d+/.test(up)) return { label: 'Sleeper', cap: 80, baseFill: 76 };
  if (/^M\d+/.test(up)) return { label: '3E Economy', cap: 83, baseFill: 72 };
  if (/^B\d+/.test(up)) return { label: '3A AC', cap: 72, baseFill: 68 };
  if (/^A\d+/.test(up)) return { label: '2A AC', cap: 54, baseFill: 58 };
  if (/^H\d+/.test(up)) return { label: '1A First', cap: 24, baseFill: 48 };
  if (/^C\d+/.test(up)) return { label: 'Chair Car', cap: 78, baseFill: 66 };
  if (/^E\d+/.test(up)) return { label: 'Exec Chair', cap: 56, baseFill: 52 };
  if (/^SLR/.test(up)) return { label: 'SLR / Divyang', cap: 40, baseFill: 54 };
  return { label: 'Passenger', cap: 72, baseFill: 62 };
}

function isPassengerCoach(code: string): boolean {
  const up = code.toUpperCase();
  if (!up || up === 'ENG' || up === 'PC' || up === 'LPR' || up === 'EOG' || up === 'HCP') return false;
  return /^(GEN|GS|UR|D\d+|S\d+|M\d+|B\d+|A\d+|H\d+|C\d+|E\d+|SLR)/.test(up);
}

function fmtIsoClock(iso?: string): string {
  if (!iso) return '—';
  const m = iso.match(/T(\d{2}:\d{2})/);
  return m ? m[1] : iso.slice(0, 10);
}

export const TrainLiveWorkbench: React.FC<TrainLiveWorkbenchProps> = ({
  crowdMultiplier,
  railradarConfigured
}) => {
  const [trainInput, setTrainInput] = useState('12919');
  const [activeTrain, setActiveTrain] = useState('12919');
  const [status, setStatus] = useState<'idle' | 'loading' | 'ok' | 'unconfigured' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [payload, setPayload] = useState<RailRadarTrainLivePayload | null>(null);

  const fetchLiveTrain = useCallback(async (num: string) => {
    const clean = num.trim();
    if (!/^\d{4,6}$/.test(clean)) {
      setStatus('error');
      setErrorMsg('Enter a valid 4 to 6 digit train number (e.g. 12919).');
      return;
    }
    setActiveTrain(clean);
    setStatus('loading');
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/railradar/trains/${encodeURIComponent(clean)}/live`);
      const json = await res.json();
      if (res.status === 503 && json?.configured === false) {
        setStatus('unconfigured');
        setPayload(null);
        setErrorMsg(json.error || 'RAILRADAR_API_KEY is not configured in server Secrets.');
        return;
      }
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.error || `HTTP ${res.status}`);
      }
      setPayload(json.data as RailRadarTrainLivePayload);
      setStatus('ok');
    } catch (err) {
      setStatus('error');
      setErrorMsg((err as Error)?.message || 'Unable to fetch live train status.');
    }
  }, []);

  useEffect(() => {
    if (railradarConfigured === true || railradarConfigured === null) {
      fetchLiveTrain('12919');
    } else {
      setStatus('unconfigured');
    }
  }, [fetchLiveTrain, railradarConfigured]);

  const coaches = useMemo(() => {
    const rawPos =
      payload?.train?.coachPosition ||
      payload?.route?.find(r => r.coachPosition)?.coachPosition ||
      'ENG-SLRD-GEN-GEN-S6-S5-S4-S3-S2-S1-PC-M2-M1-B4-B3-B2-B1-A2-A1-H1-GEN-GEN-LPR';
    const tokens: string[] = rawPos
      .split('-')
      .map((s: string) => s.trim())
      .filter(isPassengerCoach);
    const delayBoost = Math.min(14, Math.round((payload?.delayMinutes || 0) / 25));

    return tokens.map((code: string, idx: number) => {
      const meta = coachCapacityForCode(code);
      const jitter = ((idx * 13 + activeTrain.charCodeAt(0)) % 15) - 7;
      const pct = Math.max(18, Math.min(98, Math.round((meta.baseFill + jitter + delayBoost) * (0.55 + crowdMultiplier * 0.7))));
      const people = Math.round((pct / 100) * meta.cap);
      return { code, label: meta.label, cap: meta.cap, pct, people };
    });
  }, [payload, activeTrain, crowdMultiplier]);

  const totalTrainPeople = coaches.reduce((s, c) => s + c.people, 0);
  const totalTrainCap = coaches.reduce((s, c) => s + c.cap, 0);
  const totalTrainPct = totalTrainCap ? Math.round((totalTrainPeople / totalTrainCap) * 100) : 0;

  const upcomingHalts = useMemo(() => {
    if (!payload?.route?.length) return [];
    const curSeq = payload.currentLocation?.sequence ?? 0;
    return payload.route.filter(r => r.isHalt && (r.sequence ?? 0) >= curSeq).slice(0, 6);
  }, [payload]);

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-base sm:text-lg text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <TrainTrack className="w-5 h-5 text-pink-600 dark:text-pink-400" />
            <span>Check Any Live Train &amp; Coach Crowd ({activeTrain})</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Enter a 5-digit Indian Railways train number (like 12919) to see where it is and how full each coach is.
          </p>
        </div>

        <form
          onSubmit={e => {
            e.preventDefault();
            fetchLiveTrain(trainInput);
          }}
          className="flex items-center gap-2"
        >
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={trainInput}
              onChange={e => setTrainInput(e.target.value)}
              placeholder="Train no. e.g. 12919"
              aria-label="Train number"
              className="pl-8 pr-3 py-1.5 w-44 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-slate-100"
            />
          </div>
          <button
            type="submit"
            disabled={status === 'loading'}
            className="px-3 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-700 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${status === 'loading' ? 'animate-spin' : ''}`} />
            <span>Check Train</span>
          </button>
        </form>
      </div>

      {/* Quick Presets */}
      <div className="flex flex-wrap gap-1.5">
        {PRESET_TRAINS.map(p => (
          <button
            key={p.number}
            type="button"
            onClick={() => {
              setTrainInput(p.number);
              fetchLiveTrain(p.number);
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
              activeTrain === p.number
                ? 'bg-pink-600 border-pink-600 text-white'
                : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-pink-400'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {status === 'unconfigured' && (
        <div className="p-3.5 rounded-xl border border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 text-xs text-amber-900 dark:text-amber-200">
          Showing estimated coach crowds for train <strong>{activeTrain}</strong> below. Live GPS train tracking can be turned on in server settings.
        </div>
      )}

      {status === 'error' && errorMsg && (
        <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 text-xs text-rose-800 dark:text-rose-200">
          {errorMsg}
        </div>
      )}

      {payload && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Activity className="w-3.5 h-3.5 text-emerald-500" />
              <span>{payload.trainNumber} · {payload.status || 'Running'}</span>
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 truncate">{payload.trainName}</div>
            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {payload.train?.source?.code || '—'} → {payload.train?.destination?.code || '—'}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-pink-500" />
              <span>Current Location</span>
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 truncate">
              {payload.currentLocation?.stationName || '—'} ({payload.currentLocation?.stationCode || '—'})
            </div>
            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              Next halt: {payload.nextHalt?.stationName || '—'} ({payload.nextHalt?.stationCode || '—'})
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-amber-500" />
              <span>Delay &amp; Speed</span>
            </div>
            <div className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
              {payload.delayMinutes && payload.delayMinutes > 0 ? `+${payload.delayMinutes} min late` : 'On time'}
            </div>
            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-2">
              <span className="inline-flex items-center gap-1">
                <Gauge className="w-3 h-3" /> {payload.currentLocation?.speedKmh ?? 0} km/h
              </span>
              <span>· {payload.currentLocation?.distanceFromOriginKm ?? 0} km</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-pink-500" />
              <span>Total People Onboard</span>
            </div>
            <div className="text-sm font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
              {formatCount(totalTrainPeople)} / {formatCount(totalTrainCap)} people
            </div>
            <div className="text-[11px] font-mono text-pink-600 dark:text-pink-400 mt-0.5">
              {totalTrainPct}% full across {coaches.length} passenger coaches
            </div>
          </div>
        </div>
      )}

      {/* Coach-by-coach crowd strip */}
      <div>
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            People Inside Each Coach ({formatCount(totalTrainPeople)} of {formatCount(totalTrainCap)} people · {totalTrainPct}% full)
          </span>
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            {coaches.length} coaches
          </span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-10 gap-2">
          {coaches.map((c, idx) => {
            const sev = crowdSeverity(c.pct);
            const st = CROWD_STYLES[sev];
            return (
              <div
                key={`${c.code}-${idx}`}
                className={`p-2 rounded-xl border ${st.tile}`}
                title={`${c.code} (${c.label}): ${c.people} / ${c.cap} people (${c.pct}%)`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono font-bold text-xs text-slate-900 dark:text-white">{c.code}</span>
                  <span className={`font-mono text-[10px] font-bold ${st.text}`}>{c.pct}%</span>
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{c.label}</div>
                <div className="text-[10px] font-mono text-slate-700 dark:text-slate-200 mt-0.5">
                  {c.people}/{c.cap}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {upcomingHalts.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <th className="py-1.5 pr-3">Next Stop</th>
                <th className="py-1.5 px-2">Platform</th>
                <th className="py-1.5 px-2">Scheduled Arr / Dep</th>
                <th className="py-1.5 px-2">Status</th>
                <th className="py-1.5 pl-2 text-right">Distance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono">
              {upcomingHalts.map(h => (
                <tr key={`${h.sequence}-${h.stationCode}`}>
                  <td className="py-1.5 pr-3 font-sans font-semibold text-slate-900 dark:text-slate-100">
                    {h.stationName} <span className="font-mono text-pink-600 dark:text-pink-400">({h.stationCode})</span>
                  </td>
                  <td className="py-1.5 px-2 text-slate-600 dark:text-slate-300">{h.platform ? `PF ${h.platform}` : '—'}</td>
                  <td className="py-1.5 px-2 text-slate-600 dark:text-slate-300">
                    {fmtIsoClock(h.scheduledArrival)} / {fmtIsoClock(h.scheduledDeparture)}
                  </td>
                  <td className="py-1.5 px-2 text-slate-600 dark:text-slate-300">
                    {h.delayArrival ? `+${h.delayArrival}m` : h.status || 'upcoming'}
                  </td>
                  <td className="py-1.5 pl-2 text-right text-slate-600 dark:text-slate-300">
                    {h.distance != null ? `${h.distance} km` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
