import React, { useEffect, useState } from 'react';
import { Layers } from 'lucide-react';
import { CITY_FLOORPLANS, type FloorplanAmenity, getCityFloorplan } from '../data/commuterInsights';

interface MultiCityFloorplanPanelProps {
  cityId: string;
  isDark: boolean;
}

const AMENITY_STYLE: Record<FloorplanAmenity['kind'], { badge: string; color: string; label: string }> = {
  lift: { badge: 'L', color: '#0284c7', label: 'Elevator / Lift' },
  washroom: { badge: 'W', color: '#10b981', label: 'Washroom' },
  help: { badge: '?', color: '#f59e0b', label: 'Help Desk' },
  exit: { badge: 'E', color: '#ec4899', label: 'Exit / Gate' },
  quiet: { badge: 'Q', color: '#8b5cf6', label: 'Quiet Zone' }
};

export const MultiCityFloorplanPanel: React.FC<MultiCityFloorplanPanelProps> = ({ cityId, isDark }) => {
  const [selectedCityId, setSelectedCityId] = useState(
    CITY_FLOORPLANS.some(fp => fp.cityId === cityId) ? cityId : 'delhi'
  );
  const plan = getCityFloorplan(selectedCityId);
  const [selectedAmenityId, setSelectedAmenityId] = useState<string>(plan.amenities[0]?.id || '');

  useEffect(() => {
    if (CITY_FLOORPLANS.some(fp => fp.cityId === cityId)) {
      setSelectedCityId(cityId);
    }
  }, [cityId]);

  useEffect(() => {
    setSelectedAmenityId(plan.amenities[0]?.id || '');
  }, [plan.cityId, plan.amenities]);

  const activeAmenity = plan.amenities.find(a => a.id === selectedAmenityId) || plan.amenities[0];

  const svgBg = isDark ? '#020617' : '#ffffff';
  const levelBg = isDark ? '#0f172a' : '#f8fafc';
  const levelBorder = isDark ? '#334155' : '#cbd5e1';
  const titleText = isDark ? '#e2e8f0' : '#0f172a';
  const subText = isDark ? '#94a3b8' : '#475569';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-pink-600 dark:text-pink-400" />
            <span>{plan.stationName}</span>
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">{plan.linesLabel}</p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CITY_FLOORPLANS.map(fp => (
            <button
              key={fp.cityId}
              type="button"
              onClick={() => setSelectedCityId(fp.cityId)}
              className={`px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors ${
                selectedCityId === fp.cityId
                  ? 'bg-pink-600 text-white border-pink-600'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-pink-400'
              }`}
            >
              {fp.cityName}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto bg-white dark:bg-slate-950">
        <div className="min-w-[640px]">
          <svg
            viewBox="0 0 680 420"
            className="w-full h-auto block"
            role="img"
            aria-label={`Interactive multi-level floorplan for ${plan.stationName}`}
          >
            <rect width="680" height="420" fill={svgBg} />
            {plan.levels.map(lv => (
              <g key={lv.id}>
                <rect
                  x="20"
                  y={lv.y}
                  width="640"
                  height={lv.h}
                  rx="10"
                  fill={levelBg}
                  stroke={levelBorder}
                  strokeWidth="1.2"
                />
                <text x="34" y={lv.y + 20} fontSize="11" fontWeight="700" fill={titleText}>
                  {lv.label}
                </text>
                <text x="34" y={lv.y + 36} fontSize="10" fill={subText}>
                  {lv.summary}
                </text>
              </g>
            ))}

            {plan.amenities.map(item => {
              const st = AMENITY_STYLE[item.kind];
              const active = activeAmenity?.id === item.id;
              return (
                <g
                  key={item.id}
                  onClick={() => setSelectedAmenityId(item.id)}
                  style={{ cursor: 'pointer' }}
                >
                  {active && (
                    <circle cx={item.x} cy={item.y} r="20" fill={st.color} fillOpacity="0.22" />
                  )}
                  <circle
                    cx={item.x}
                    cy={item.y}
                    r="14"
                    fill={st.color}
                    stroke={active ? '#ffffff' : svgBg}
                    strokeWidth={active ? '3' : '2'}
                  />
                  <text
                    x={item.x}
                    y={item.y + 4}
                    fontSize="11"
                    fontWeight="800"
                    fill="#ffffff"
                    textAnchor="middle"
                  >
                    {st.badge}
                  </text>
                  <text
                    x={item.x + 20}
                    y={item.y + 4}
                    fontSize="10"
                    fontWeight={active ? '700' : '600'}
                    fill={titleText}
                  >
                    {item.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {activeAmenity && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 px-4 py-3 flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
              {activeAmenity.label} · {AMENITY_STYLE[activeAmenity.kind].label} ({activeAmenity.level})
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">{activeAmenity.detail}</p>
          </div>
          <span className="text-[11px] font-mono font-bold text-emerald-600 dark:text-emerald-400">
            {activeAmenity.status}
          </span>
        </div>
      )}

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
        {Object.entries(AMENITY_STYLE).map(([k, v]) => (
          <span key={k} className="inline-flex items-center gap-1.5">
            <span
              className="w-4 h-4 rounded-full text-[9px] font-bold text-white inline-flex items-center justify-center"
              style={{ backgroundColor: v.color }}
            >
              {v.badge}
            </span>
            <span>{v.label}</span>
          </span>
        ))}
      </div>
    </div>
  );
};
