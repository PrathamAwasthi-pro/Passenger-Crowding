import React, { useState } from 'react';
import { LineChart } from 'lucide-react';
import { formatCount } from '../utils/crowdMath';

interface OccupancyChartProps {
  currentPct: number;
  capacity: number;
  hubShort: string;
}

const HOURS = ['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00'];
const BASE_CURVE = [12, 8, 45, 92, 65, 58, 96, 52];

export const OccupancyChart: React.FC<OccupancyChartProps> = ({ currentPct, capacity, hubShort }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const nowSlot = Math.min(7, Math.floor(new Date().getHours() / 3));

  const values = BASE_CURVE.map((v, i) => (i === nowSlot ? currentPct : v));

  const W = 320;
  const H = 148;
  const padL = 28;
  const padR = 12;
  const padT = 14;
  const padB = 24;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const pts = values.map((v, i) => {
    const x = padL + (i / (values.length - 1)) * plotW;
    const y = padT + ((100 - v) / 100) * plotH;
    return { x, y, v, label: HOURS[i], people: Math.round((v / 100) * capacity) };
  });

  const polylinePoints = pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath = `M ${pts[0].x.toFixed(1)},${padT + plotH} L ${pts
    .map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' L ')} L ${pts[pts.length - 1].x.toFixed(1)},${padT + plotH} Z`;

  const activePoint = hoverIdx != null ? pts[hoverIdx] : pts[nowSlot];

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <LineChart className="w-4 h-4 text-pink-600 dark:text-pink-400" />
          <span>Hourly Occupancy ({hubShort})</span>
        </h3>
        <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
          {activePoint.label} · {formatCount(activePoint.people)} ppl ({activePoint.v}%)
        </span>
      </div>

      <div className="w-full">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-40 overflow-visible" role="img" aria-label="Hourly occupancy chart">
          {[0, 50, 100].map(tick => {
            const y = padT + ((100 - tick) / 100) * plotH;
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-200 dark:text-slate-800"
                  strokeDasharray="3 3"
                />
                <text
                  x={padL - 4}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="9"
                  className="fill-slate-400 dark:fill-slate-500 font-mono"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          <path d={areaPath} fill="#ec4899" fillOpacity="0.14" />
          <polyline fill="none" stroke="#ec4899" strokeWidth="2.5" strokeLinejoin="round" points={polylinePoints} />

          {pts.map((p, i) => {
            const isNow = i === nowSlot;
            const isHover = i === hoverIdx;
            return (
              <g
                key={p.label}
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
                className="cursor-pointer"
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isHover || isNow ? 4.5 : 3}
                  fill={isNow ? '#db2777' : '#ec4899'}
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
                <text
                  x={p.x}
                  y={H - 6}
                  textAnchor="middle"
                  fontSize="8.5"
                  className="fill-slate-500 dark:fill-slate-400 font-mono"
                >
                  {p.label.slice(0, 2)}h
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
};
