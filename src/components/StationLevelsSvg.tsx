import React from 'react';
import { RCK_GATES, type ZoneMetric } from '../data/transitData';
import { computeZoneMetrics, formatCount } from '../utils/crowdMath';

interface StationLevelsSvgProps {
  zones: ZoneMetric[];
  crowdMultiplier: number;
  levelFocus: string;
  onFocusLevel: (level: string) => void;
  isDark: boolean;
}

const LEVELS = [
  { id: 'all', label: 'All levels' },
  { id: 'street', label: 'Street' },
  { id: 'concourse', label: 'Concourse' },
  { id: 'blue', label: 'Blue Line' },
  { id: 'yellow', label: 'Yellow Line' }
];

export const StationLevelsSvg: React.FC<StationLevelsSvgProps> = ({
  zones,
  crowdMultiplier,
  levelFocus,
  onFocusLevel,
  isDark
}) => {
  const palette = isDark
    ? {
        bg: '#020617',
        panel: '#0b1220',
        card: '#111827',
        border: '#334155',
        subText: '#94a3b8',
        mutedText: '#64748b',
        mainText: '#e2e8f0',
        blueTrack: '#3b82f6',
        blueText: '#93c5fd',
        blueBox: '#172554',
        yellowTrack: '#facc15',
        yellowText: '#fde047',
        yellowBox: '#422006',
        gateBg: '#500724',
        gateStroke: '#ec4899',
        gateText: '#f9a8d4',
        parkBg: '#065f46',
        parkText: '#6ee7b7',
        galleryBg: '#1e1b4b',
        galleryText: '#c7d2fe'
      }
    : {
        bg: '#ffffff',
        panel: '#f8fafc',
        card: '#f1f5f9',
        border: '#cbd5e1',
        subText: '#475569',
        mutedText: '#64748b',
        mainText: '#0f172a',
        blueTrack: '#2563eb',
        blueText: '#1d4ed8',
        blueBox: '#dbeafe',
        yellowTrack: '#ca8a04',
        yellowText: '#a16207',
        yellowBox: '#fef9c3',
        gateBg: '#fdf2f8',
        gateStroke: '#db2777',
        gateText: '#9d174d',
        parkBg: '#d1fae5',
        parkText: '#047857',
        galleryBg: '#eef2ff',
        galleryText: '#3730a3'
      };

  const zoneColors = { low: '#16a34a', mid: '#d97706', high: '#dc2626' };

  const pfStats = (offset: number) => {
    const zMetrics = zones.map((z, idx) => {
      const shiftedDensity = Math.max(10, Math.min(96, z.density + offset));
      return computeZoneMetrics({ ...z, density: shiftedDensity }, crowdMultiplier);
    });
    const totalPeople = zMetrics.reduce((s, m) => s + m.zonePeople, 0);
    const totalCap = zMetrics.reduce((s, m) => s + m.zoneCapacity, 0);
    return { zMetrics, totalPeople, totalCap };
  };

  const pf1 = pfStats(-6);
  const pf2 = pfStats(0);
  const pf3 = pfStats(6);

  const gateShort: Record<number, string> = {
    1: 'B Block',
    2: 'PVR Plaza',
    3: 'D Block · Odeon',
    4: 'E Block',
    5: 'N & F Block',
    6: 'Palika Bazaar',
    7: 'A Block · Regal',
    8: 'A Block'
  };

  const isDim = (lv: string) => levelFocus !== 'all' && levelFocus !== lv;

  return (
    <div>
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-2 mb-2">
        {LEVELS.map(lv => (
          <button
            key={lv.id}
            type="button"
            onClick={() => onFocusLevel(lv.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
              levelFocus === lv.id
                ? 'bg-pink-600 text-white border-pink-600'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {lv.label}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 overflow-x-auto">
        <div className="min-w-[740px]">
          <svg
            viewBox="0 0 760 830"
            className="w-full h-auto block"
            role="img"
            aria-label="Cut-away of Rajiv Chowk metro station showing street gates, concourse, Blue Line level, Yellow Line level, and live people counts"
          >
            <rect width="760" height="830" fill={palette.bg} />

            {/* Street Level */}
            <g className={`lvl ${isDim('street') ? 'dim' : ''}`}>
              <text x="16" y="26" fontSize="11" fontWeight="700" fill={palette.subText} letterSpacing="1.2">
                STREET LEVEL
              </text>
              <text x="118" y="26" fontSize="11" fill={palette.mutedText}>
                · Connaught Place, 8 entry/exit gates around Central Park
              </text>
              {RCK_GATES.map((g, idx) => {
                const x = 34 + idx * 86;
                return (
                  <g key={g.n}>
                    <rect
                      x={x}
                      y="44"
                      width="80"
                      height="40"
                      rx="7"
                      fill={palette.gateBg}
                      stroke={palette.gateStroke}
                      strokeWidth="1.2"
                    />
                    <text x={x + 8} y="60" fontSize="11" fontWeight="700" fill={palette.gateText}>
                      Gate {g.n}
                    </text>
                    <text x={x + 8} y="75" fontSize="8.5" fill={palette.subText}>
                      {gateShort[g.n]}
                    </text>
                    <line x1={x + 40} y1="84" x2={x + 40} y2="144" stroke={palette.border} strokeDasharray="3 3" />
                  </g>
                );
              })}
              <rect x="16" y="106" width="728" height="6" rx="2" fill={palette.border} />
              <rect x="250" y="98" width="260" height="10" rx="5" fill={palette.parkBg} stroke="#10b981" strokeWidth="1" />
              <text x="380" y="130" fontSize="9.5" fill={palette.parkText} textAnchor="middle">
                Central Park above · station lies beneath
              </text>
            </g>

            {/* Concourse Level */}
            <g className={`lvl ${isDim('concourse') ? 'dim' : ''}`}>
              <rect x="16" y="144" width="728" height="186" rx="12" fill={palette.panel} stroke={palette.border} />
              <text x="28" y="164" fontSize="11" fontWeight="700" fill={palette.subText} letterSpacing="1.2">
                UG-1 · CONCOURSE
              </text>
              <text x="172" y="164" fontSize="10" fill={palette.mutedText}>
                ticketing, fare gates &amp; interchange (~{formatCount(Math.round((pf1.totalPeople + pf2.totalPeople) * 0.25))} people passing through)
              </text>
              <rect x="28" y="176" width="704" height="24" rx="6" fill={palette.galleryBg} stroke="#6366f1" strokeDasharray="5 3" />
              <text x="380" y="192" fontSize="10" fill={palette.galleryText} textAnchor="middle">
                Viewers&apos; gallery: non-paid crossover between concourse sides
              </text>

              <rect x="28" y="210" width="180" height="106" rx="8" fill={palette.card} stroke={palette.border} />
              <text x="40" y="228" fontSize="9.5" fontWeight="700" fill={palette.subText}>
                UNPAID AREA (WEST)
              </text>
              <text x="40" y="250" fontSize="10" fill={palette.mainText}>
                Ticket &amp; QR vending · ATM
              </text>
              <text x="40" y="272" fontSize="10" fill={palette.mutedText}>
                Gates 1, 6, 7, 8 access
              </text>

              <rect x="220" y="210" width="320" height="106" rx="8" fill={palette.gateBg} stroke={palette.gateStroke} strokeOpacity="0.45" />
              <text x="380" y="228" fontSize="9.5" fontWeight="700" fill={palette.gateText} textAnchor="middle">
                PAID AREA · INTERCHANGE HALL
              </text>
              <text x="380" y="252" fontSize="11" fontWeight="600" fill={palette.mainText} textAnchor="middle">
                Blue Line ↔ Yellow Line Escalators &amp; Lifts
              </text>
              <text x="380" y="274" fontSize="10" fill={palette.subText} textAnchor="middle">
                AFC Smart Card &amp; QR Gates Active
              </text>

              <rect x="552" y="210" width="180" height="106" rx="8" fill={palette.card} stroke={palette.border} />
              <text x="564" y="228" fontSize="9.5" fontWeight="700" fill={palette.subText}>
                UNPAID AREA (EAST)
              </text>
              <text x="564" y="250" fontSize="10" fill={palette.mainText}>
                Customer care · Facilities
              </text>
              <text x="564" y="272" fontSize="10" fill={palette.mutedText}>
                Gates 2, 3, 4, 5 access
              </text>
            </g>

            {/* Blue Line Level */}
            <g className={`lvl ${isDim('blue') ? 'dim' : ''}`}>
              <rect x="16" y="344" width="728" height="218" rx="12" fill={palette.panel} stroke="#2563eb" strokeOpacity="0.5" />
              <text x="28" y="366" fontSize="11" fontWeight="700" fill={palette.blueText} letterSpacing="1.2">
                UG-2 · BLUE LINE
              </text>
              <text x="155" y="366" fontSize="10" fill={palette.mutedText}>
                · two side platforms (East–West) · {formatCount(Math.round((pf1.totalPeople + pf2.totalPeople) / 4))} people on Blue Line platforms
              </text>
              <text x="28" y="388" fontSize="10" fontWeight="600" fill={palette.blueText}>
                ← Dwarka Sector 21 (West)
              </text>
              <text x="732" y="388" fontSize="10" fontWeight="600" fill={palette.blueText} textAnchor="end">
                Noida Electronic City / Vaishali (East) →
              </text>

              <line x1="28" y1="398" x2="732" y2="398" stroke={palette.blueTrack} strokeWidth="2.5" strokeDasharray="10 6" />

              {/* Platform 1 */}
              <rect x="28" y="410" width="704" height="38" rx="6" fill={palette.blueBox} stroke={palette.blueTrack} />
              <text x="40" y="433" fontSize="10.5" fontWeight="700" fill={palette.mainText}>
                Platform 1 · Dwarka
              </text>
              {pf1.zMetrics.map((m, i) => (
                <g key={`pf1-${i}`}>
                  <rect
                    x={210 + i * 58}
                    y="416"
                    width="54"
                    height="26"
                    rx="4"
                    fill={zoneColors[m.severity]}
                    fillOpacity="0.85"
                  />
                  <text x={237 + i * 58} y="428" fontSize="9" fontWeight="700" fill="#ffffff" textAnchor="middle">
                    {String.fromCharCode(65 + i)} · {m.pct}%
                  </text>
                  <text x={237 + i * 58} y="438" fontSize="8" fill="#ffffff" textAnchor="middle">
                    {formatCount(Math.round(m.zonePeople / 6))} ppl
                  </text>
                </g>
              ))}
              <text x="720" y="433" fontSize="9.5" fill={palette.blueText} textAnchor="end">
                ~{formatCount(Math.round(pf1.totalPeople / 6))} / 650 ppl
              </text>

              {/* Platform 2 */}
              <rect x="28" y="468" width="704" height="38" rx="6" fill={palette.blueBox} stroke={palette.blueTrack} />
              <text x="40" y="491" fontSize="10.5" fontWeight="700" fill={palette.mainText}>
                Platform 2 · Noida / Vaishali
              </text>
              {pf2.zMetrics.map((m, i) => (
                <g key={`pf2-${i}`}>
                  <rect
                    x={210 + i * 58}
                    y="474"
                    width="54"
                    height="26"
                    rx="4"
                    fill={zoneColors[m.severity]}
                    fillOpacity="0.85"
                  />
                  <text x={237 + i * 58} y="486" fontSize="9" fontWeight="700" fill="#ffffff" textAnchor="middle">
                    {String.fromCharCode(65 + i)} · {m.pct}%
                  </text>
                  <text x={237 + i * 58} y="496" fontSize="8" fill="#ffffff" textAnchor="middle">
                    {formatCount(Math.round(m.zonePeople / 6))} ppl
                  </text>
                </g>
              ))}
              <text x="720" y="491" fontSize="9.5" fill={palette.blueText} textAnchor="end">
                ~{formatCount(Math.round(pf2.totalPeople / 6))} / 650 ppl
              </text>

              <line x1="28" y1="518" x2="732" y2="518" stroke={palette.blueTrack} strokeWidth="2.5" strokeDasharray="10 6" />
              <text x="380" y="544" fontSize="10" fill={palette.subText} textAnchor="middle">
                First coach from front reserved for women · Live platform zone headcounts shown per section A–F
              </text>
            </g>

            {/* Yellow Line Level */}
            <g className={`lvl ${isDim('yellow') ? 'dim' : ''}`}>
              <rect x="16" y="576" width="728" height="236" rx="12" fill={palette.panel} stroke="#ca8a04" strokeOpacity="0.5" />
              <text x="28" y="598" fontSize="11" fontWeight="700" fill={palette.yellowText} letterSpacing="1.2">
                UG-3 · YELLOW LINE
              </text>
              <text x="172" y="598" fontSize="10" fill={palette.mutedText}>
                · island platform between two tracks (North–South) · {formatCount(Math.round(pf3.totalPeople / 3))} people on Yellow Line
              </text>
              <text x="28" y="620" fontSize="10" fontWeight="600" fill={palette.yellowText}>
                ← Samaypur Badli (North)
              </text>
              <text x="732" y="620" fontSize="10" fontWeight="600" fill={palette.yellowText} textAnchor="end">
                Millennium City Centre Gurugram (South) →
              </text>

              <line x1="28" y1="632" x2="732" y2="632" stroke={palette.yellowTrack} strokeWidth="2.5" strokeDasharray="10 6" />

              <rect x="64" y="646" width="632" height="72" rx="8" fill={palette.yellowBox} stroke={palette.yellowTrack} strokeWidth="1.2" />
              <text x="78" y="667" fontSize="10.5" fontWeight="700" fill={palette.mainText}>
                Platform 3 · Samaypur Badli
              </text>
              <text x="682" y="667" fontSize="9.5" fill={palette.yellowText} textAnchor="end">
                Island platform · ~{formatCount(Math.round(pf3.totalPeople / 3))} / 1,400 ppl
              </text>

              {pf3.zMetrics.map((m, i) => (
                <g key={`pf3-${i}`}>
                  <rect
                    x={210 + i * 58}
                    y="672"
                    width="54"
                    height="28"
                    rx="4"
                    fill={zoneColors[m.severity]}
                    fillOpacity="0.88"
                  />
                  <text x={237 + i * 58} y="685" fontSize="9" fontWeight="700" fill="#ffffff" textAnchor="middle">
                    {String.fromCharCode(65 + i)} · {m.pct}%
                  </text>
                  <text x={237 + i * 58} y="696" fontSize="8" fill="#ffffff" textAnchor="middle">
                    {formatCount(Math.round(m.zonePeople / 3))} ppl
                  </text>
                </g>
              ))}

              <text x="78" y="710" fontSize="10.5" fontWeight="700" fill={palette.mainText}>
                Platform 4 · Gurugram
              </text>
              <text x="682" y="710" fontSize="9.5" fill={palette.yellowText} textAnchor="end">
                Same island
              </text>

              <line x1="28" y1="732" x2="732" y2="732" stroke={palette.yellowTrack} strokeWidth="2.5" strokeDasharray="10 6" />
              <text x="380" y="786" fontSize="9.5" fill={palette.mutedText} textAnchor="middle">
                Schematic, not to scale · Platform directions, island/side layout, and live simulated people counts per boarding zone
              </text>
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
};
