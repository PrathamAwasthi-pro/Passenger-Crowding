import React, { useEffect, useState } from 'react';
import { Bot, Camera, PlaneTakeoff, TrainFront, TrainTrack, Users } from 'lucide-react';
import type { GtfsFeed, HubConfig, HubKey, LiveAircraft } from '../data/transitData';
import {
  CROWD_STYLES,
  computeZoneMetrics,
  formatCount,
  getCrossModalHeadcountSummary,
  getGtfsFeedCrowd
} from '../utils/crowdMath';
import { PlatformCctvPreview } from './PlatformCctvPreview';

interface ZoneCrowdingPanelProps {
  currentHub: HubKey;
  hub: HubConfig;
  allHubs: Record<HubKey, HubConfig>;
  crowdMultiplier: number;
  aircraft: LiveAircraft[] | null;
  activeGtfsFeed: GtfsFeed;
  onSwitchHub: (hub: HubKey) => void;
}

export const ZoneCrowdingPanel: React.FC<ZoneCrowdingPanelProps> = ({
  currentHub,
  hub,
  allHubs,
  crowdMultiplier,
  aircraft,
  activeGtfsFeed,
  onSwitchHub
}) => {
  const [selectedCameraIdx, setSelectedCameraIdx] = useState(0);

  useEffect(() => {
    setSelectedCameraIdx(0);
  }, [currentHub, hub.short]);

  const crossModal = getCrossModalHeadcountSummary(allHubs, crowdMultiplier, aircraft);

  const computedZones = hub.zones.map(z => ({
    zone: z,
    metrics: computeZoneMetrics(z, crowdMultiplier)
  }));

  const safeCameraIdx = Math.min(Math.max(0, selectedCameraIdx), Math.max(0, computedZones.length - 1));

  const best = [...computedZones].sort((a, b) => a.metrics.pct - b.metrics.pct)[0];
  const avgPct = Math.round(
    computedZones.reduce((sum, item) => sum + item.metrics.pct, 0) / Math.max(1, computedZones.length)
  );
  const totalZonePeople = computedZones.reduce((sum, item) => sum + item.metrics.zonePeople, 0);
  const totalZoneCap = computedZones.reduce((sum, item) => sum + item.metrics.zoneCapacity, 0);
  const totalCabinPeople = computedZones.reduce((sum, item) => sum + item.metrics.cabinPeople, 0);
  const totalCabinCap = computedZones.reduce((sum, item) => sum + item.metrics.cabinCapacity, 0);

  const avgStyle = CROWD_STYLES[avgPct > 75 ? 'high' : avgPct > 40 ? 'mid' : 'low'];

  const modalCards: {
    key: HubKey;
    label: string;
    icon: React.ReactNode;
    people: number;
    capacity: number;
    pct: number;
    subtext: string;
  }[] = [
    {
      key: 'metro',
      label: 'Metro Station',
      icon: <TrainFront className="w-4 h-4 text-pink-600 dark:text-pink-400" />,
      people: crossModal.metro.people,
      capacity: crossModal.metro.capacity,
      pct: crossModal.metro.pct,
      subtext: allHubs.metro.short
    },
    {
      key: 'train',
      label: 'Railway Station',
      icon: <TrainTrack className="w-4 h-4 text-sky-600 dark:text-sky-400" />,
      people: crossModal.train.people,
      capacity: crossModal.train.capacity,
      pct: crossModal.train.pct,
      subtext: allHubs.train.short
    },
    {
      key: 'airport',
      label: 'Airport Terminal',
      icon: <PlaneTakeoff className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
      people: crossModal.airport.people,
      capacity: crossModal.airport.capacity,
      pct: crossModal.airport.pct,
      subtext: aircraft
        ? `${allHubs.airport.iata} · +${formatCount(crossModal.airport.airbornePax)} in airspace`
        : `${allHubs.airport.iata} Terminal`
    }
  ];

  const renderAdvice = () => {
    if (currentHub === 'airport') {
      return (
        <>
          Head to{' '}
          <strong className="text-pink-600 dark:text-pink-400">
            {best.zone.name} ({best.zone.cabin})
          </strong>{' '}
          — currently <strong className="font-mono tabular-nums">{formatCount(best.metrics.zonePeople)}</strong> of{' '}
          <span className="font-mono tabular-nums">{formatCount(best.metrics.zoneCapacity)}</span> people (
          <strong className="font-mono tabular-nums">{best.metrics.pct}%</strong>
          {best.metrics.wait != null ? `, ~${best.metrics.wait} min wait` : ''}).
        </>
      );
    }
    if (currentHub === 'gtfs') {
      const cr = getGtfsFeedCrowd(activeGtfsFeed, crowdMultiplier);
      return (
        <>
          Feed <strong className="text-pink-600 dark:text-pink-400">{activeGtfsFeed.name}</strong> has{' '}
          <strong className="font-mono tabular-nums">{formatCount(cr.estPassengers)}</strong> active riders (
          <strong className="font-mono tabular-nums">{cr.pct}%</strong> load). Quietest bay:{' '}
          <strong className="text-pink-600 dark:text-pink-400">{best.zone.name}</strong> with{' '}
          <strong className="font-mono tabular-nums">{formatCount(best.metrics.zonePeople)}</strong> people (~
          {best.metrics.seats ?? 0} free seats).
        </>
      );
    }
    return (
      <>
        Wait at <strong className="text-pink-600 dark:text-pink-400">{best.zone.name}</strong> (
        <span className="font-mono tabular-nums">
          {formatCount(best.metrics.zonePeople)} / {formatCount(best.metrics.zoneCapacity)}
        </span>{' '}
        people) for <strong className="text-pink-600 dark:text-pink-400">{best.zone.cabin}</strong> —{' '}
        <strong className="font-mono tabular-nums">
          {formatCount(best.metrics.cabinPeople)} / {formatCount(best.metrics.cabinCapacity)}
        </strong>{' '}
        people onboard ({best.metrics.pct}% full, ~{best.metrics.seats ?? 0} free seats).
        {currentHub === 'metro' && hub.womenCoach ? ' Coach 1 is reserved for women.' : ''}
      </>
    );
  };

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-5">
      {/* Cross-modal real-time people count tracker for Airport, Metro & Trains */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="font-bold text-base sm:text-lg text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Users className="w-5 h-5 text-pink-600 dark:text-pink-400" />
              <span>Where Are the Crowds Right Now?</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Live people count across Metro, Trains, and Airports (refreshes every 10 seconds)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
              Quiet (&lt;40%)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              Busy (40–75%)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
              Very Crowded (&gt;75%)
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {modalCards.map(card => {
            const sev = card.pct > 75 ? 'high' : card.pct > 40 ? 'mid' : 'low';
            const style = CROWD_STYLES[sev];
            const isSelected = currentHub === card.key;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => onSwitchHub(card.key)}
                className={`text-left p-3.5 rounded-xl border transition-colors ${
                  isSelected
                    ? 'border-pink-500 bg-pink-50/50 dark:bg-pink-500/10'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    {card.icon}
                    {card.label}
                  </span>
                  <span className={`text-xs font-bold font-mono tabular-nums ${style.text}`}>
                    {card.pct}% · {style.word}
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <div className="text-lg font-extrabold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {formatCount(card.people)}
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {' '}
                      / {formatCount(card.capacity)} people
                    </span>
                  </div>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div className={`h-full rounded-full ${style.bar}`} style={{ width: `${card.pct}%` }} />
                </div>
                <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {card.subtext}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Hub Zone & Coach/Lane People Breakdown */}
      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100">{hub.title}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Areas total:{' '}
              <span className="font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-200">
                {formatCount(totalZonePeople)} of {formatCount(totalZoneCap)} people
              </span>
              {' · '}
              Coaches / lanes:{' '}
              <span className="font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-200">
                {formatCount(totalCabinPeople)} of {formatCount(totalCabinCap)} people
              </span>
            </p>
          </div>
          <span className={`text-xs font-semibold font-mono tabular-nums ${avgStyle.text}`}>
            Overall {avgPct}% · {avgStyle.word}
          </span>
        </div>

        {/* Station / Terminal Zones Grid */}
        <div className="rounded-xl bg-slate-50 dark:bg-slate-950/70 p-3 sm:p-4 border border-slate-200 dark:border-slate-800 space-y-4">
          <div>
            <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mb-2">
              <span className="font-semibold text-slate-800 dark:text-slate-200">{hub.zonesLabel}</span>
              <span className="font-mono tabular-nums">{formatCount(totalZonePeople)} people detected</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {computedZones.map(({ zone, metrics }, idx) => {
                const st = CROWD_STYLES[metrics.severity];
                const isCamActive = idx === safeCameraIdx;
                return (
                  <button
                    key={zone.name}
                    type="button"
                    onClick={() => setSelectedCameraIdx(idx)}
                    aria-pressed={isCamActive}
                    title={`View simulated CCTV for ${zone.name}`}
                    className={`text-left p-2.5 rounded-xl border transition-colors ${st.tile} ${
                      isCamActive ? 'ring-2 ring-pink-500 ring-offset-1 ring-offset-white dark:ring-offset-slate-950' : 'hover:border-pink-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-bold truncate">{zone.name}</span>
                      <span className="flex items-center gap-1 shrink-0">
                        {isCamActive && <Camera className="w-3 h-3 text-pink-600 dark:text-pink-400" />}
                        <span className={`w-2 h-2 rounded-full ${st.dot}`} />
                      </span>
                    </div>
                    <div className="text-base font-extrabold font-mono tabular-nums mt-1">
                      {formatCount(metrics.zonePeople)}
                      <span className="text-[10px] font-medium opacity-75"> people</span>
                    </div>
                    <div className="text-[10px] font-mono tabular-nums opacity-80">
                      of {formatCount(metrics.zoneCapacity)} max · {metrics.pct}%
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Coaches / Security Lanes / Gate Piers Grid */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="flex justify-between items-center text-xs text-slate-600 dark:text-slate-400 mb-2 gap-2">
              <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">{hub.cabinsLabel}</span>
              <span className="font-mono tabular-nums shrink-0">{formatCount(totalCabinPeople)} people inside</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {computedZones.map(({ zone, metrics }) => {
                const st = CROWD_STYLES[metrics.severity];
                const availText =
                  metrics.wait != null
                    ? `${metrics.wait} min wait`
                    : metrics.seats != null
                    ? `${metrics.seats} free seats`
                    : '—';
                return (
                  <div
                    key={zone.cabin}
                    className={`p-2.5 rounded-xl border ${st.tile} flex flex-col justify-between`}
                  >
                    <div>
                      <div className="text-[11px] font-semibold leading-tight">{zone.cabin}</div>
                      <div className="text-sm font-extrabold font-mono tabular-nums mt-1.5">
                        {formatCount(metrics.cabinPeople)}
                        <span className="text-[10px] font-normal opacity-75">
                          /{formatCount(metrics.cabinCapacity)} people
                        </span>
                      </div>
                    </div>
                    <div className="text-[10px] mt-2 pt-1.5 border-t border-current/15 flex justify-between gap-1 font-mono tabular-nums">
                      <span>{metrics.pct}%</span>
                      <span className="font-semibold">{availText}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Simulated Live AI Platform CCTV Preview */}
        <PlatformCctvPreview
          currentHub={currentHub}
          hubShort={hub.short}
          zones={computedZones}
          selectedIndex={safeCameraIdx}
          onSelectZone={setSelectedCameraIdx}
        />

        {/* Navigation Recommendation */}
        <div className="p-3.5 rounded-xl border border-pink-200 dark:border-pink-500/30 bg-pink-50/60 dark:bg-slate-950/60 flex items-start gap-3">
          <div className="p-2 rounded-lg bg-pink-100 dark:bg-pink-500/15 text-pink-700 dark:text-pink-400 shrink-0">
            <Bot className="w-4 h-4" />
          </div>
          <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            <div className="font-semibold text-pink-700 dark:text-pink-400 mb-0.5">Best Place to Stand (Least Crowded)</div>
            <p>{renderAdvice()}</p>
          </div>
        </div>
      </div>
    </section>
  );
};
