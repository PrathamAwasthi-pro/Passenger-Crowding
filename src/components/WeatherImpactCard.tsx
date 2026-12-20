import React, { useEffect, useState } from 'react';
import { Cloud, CloudFog, CloudLightning, CloudRain, Sun, Wind } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

interface WeatherImpactCardProps {
  lat: number;
  lon: number;
  placeLabel: string;
}

interface WeatherData {
  tempC: number;
  windKmh: number;
  precipMm: number;
  code: number;
  visibilityM: number | null;
}

function describeWeather(code: number): { label: string; delayMin: number; crowdBoostPct: number; icon: 'sun' | 'cloud' | 'rain' | 'fog' | 'storm' } {
  if (code === 0 || code === 1) return { label: 'Clear skies', delayMin: 0, crowdBoostPct: 0, icon: 'sun' };
  if (code === 2 || code === 3) return { label: 'Partly cloudy', delayMin: 0, crowdBoostPct: 2, icon: 'cloud' };
  if (code === 45 || code === 48) return { label: 'Fog / low visibility', delayMin: 14, crowdBoostPct: 12, icon: 'fog' };
  if (code >= 51 && code <= 67) return { label: 'Rain showers', delayMin: 8, crowdBoostPct: 10, icon: 'rain' };
  if (code >= 71 && code <= 77) return { label: 'Snow / cold front', delayMin: 12, crowdBoostPct: 8, icon: 'fog' };
  if (code >= 80 && code <= 82) return { label: 'Heavy rain', delayMin: 15, crowdBoostPct: 16, icon: 'rain' };
  if (code >= 95) return { label: 'Thunderstorm', delayMin: 22, crowdBoostPct: 20, icon: 'storm' };
  return { label: 'Mild weather', delayMin: 0, crowdBoostPct: 0, icon: 'cloud' };
}

export const WeatherImpactCard: React.FC<WeatherImpactCardProps> = ({ lat, lon, placeLabel }) => {
  const { t } = useI18n();
  const [data, setData] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const ctl = new AbortController();
    setLoading(true);
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&current=temperature_2m,precipitation,weather_code,wind_speed_10m,visibility&timezone=auto`;
    fetch(url, { signal: ctl.signal })
      .then(r => (r.ok ? r.json() : Promise.reject(new Error('weather failed'))))
      .then(json => {
        const c = json?.current;
        if (!c) return;
        setData({
          tempC: Number(c.temperature_2m ?? 0),
          windKmh: Number(c.wind_speed_10m ?? 0),
          precipMm: Number(c.precipitation ?? 0),
          code: Number(c.weather_code ?? 0),
          visibilityM: c.visibility != null ? Number(c.visibility) : null
        });
      })
      .catch(() => {
        if (!ctl.signal.aborted) setData(null);
      })
      .finally(() => {
        if (!ctl.signal.aborted) setLoading(false);
      });
    return () => ctl.abort();
  }, [lat, lon]);

  const info = data ? describeWeather(data.code) : null;
  const Icon =
    info?.icon === 'sun'
      ? Sun
      : info?.icon === 'rain'
      ? CloudRain
      : info?.icon === 'fog'
      ? CloudFog
      : info?.icon === 'storm'
      ? CloudLightning
      : Cloud;

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">{t('weather')}</h3>
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate max-w-[9rem]">
          {placeLabel}
        </span>
      </div>

      {loading && !data ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">Checking live weather…</p>
      ) : data && info ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                <Icon className={`w-5 h-5 ${info.icon === 'sun' ? 'text-amber-500' : info.icon === 'storm' ? 'text-rose-500' : 'text-sky-500'}`} />
              </div>
              <div>
                <div className="text-lg font-extrabold font-mono tabular-nums text-slate-900 dark:text-white leading-tight">
                  {Math.round(data.tempC)}°C
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{info.label}</div>
              </div>
            </div>
            <div className="text-right text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums space-y-0.5">
              <div className="flex items-center justify-end gap-1">
                <Wind className="w-3 h-3" />
                <span>{Math.round(data.windKmh)} km/h</span>
              </div>
              <div>{data.precipMm > 0 ? `${data.precipMm.toFixed(1)} mm rain` : 'Dry'}</div>
            </div>
          </div>

          <div
            className={`px-3 py-2 rounded-xl text-[11px] font-semibold border ${
              info.delayMin >= 14
                ? 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300'
                : info.delayMin > 0
                ? 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30 text-amber-700 dark:text-amber-300'
                : 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
            }`}
          >
            {info.delayMin > 0
              ? `Expected delay impact: +${info.delayMin} min · Indoor crowd surge: +${info.crowdBoostPct}%`
              : 'Good travel weather — minimal weather delay expected.'}
          </div>
        </div>
      ) : (
        <p className="text-xs text-slate-500 dark:text-slate-400">Weather data temporarily unavailable offline.</p>
      )}
    </section>
  );
};
