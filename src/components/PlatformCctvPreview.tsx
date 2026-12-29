import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Eye,
  Grid2x2,
  Maximize2,
  Moon,
  Pause,
  Play,
  Sun
} from 'lucide-react';
import type { HubKey, ZoneMetric } from '../data/transitData';
import { CROWD_STYLES, formatCount, type CrowdSeverity } from '../utils/crowdMath';

export interface ComputedZoneEntry {
  zone: ZoneMetric;
  metrics: {
    pct: number;
    severity: CrowdSeverity;
    zonePeople: number;
    zoneCapacity: number;
    cabinPeople: number;
    cabinCapacity: number;
    seats: number | null;
    wait: number | null;
  };
}

interface PlatformCctvPreviewProps {
  currentHub: HubKey;
  hubShort: string;
  zones: ComputedZoneEntry[];
  selectedIndex: number;
  onSelectZone: (index: number) => void;
  defaultPlaying?: boolean;
}

type OverlayMode = 'both' | 'boxes' | 'heatmap' | 'clean';
type ViewLayout = 'single' | 'grid';

interface SimPerson {
  x: number; // normalized 0..1 along platform width
  y: number; // normalized 0..1 depth (0 = far horizon, 1 = foreground)
  vx: number;
  vy: number;
  phase: number;
  hue: number;
  clusterAnchorX: number;
  clusterAnchorY: number;
  roaming: boolean;
  heightScale: number;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildCrowdAgents(
  seedKey: string,
  pct: number,
  hubKind: HubKey,
  maxAgents: number
): SimPerson[] {
  const rng = createRng(hashSeed(seedKey));
  const clamped = Math.max(8, Math.min(100, pct));
  const count = Math.max(4, Math.round((clamped / 100) * maxAgents));

  // Define 2-3 realistic cluster centers (doors / security desks / boarding bays)
  const anchors =
    hubKind === 'airport'
      ? [
          { x: 0.28, y: 0.48 },
          { x: 0.56, y: 0.56 },
          { x: 0.78, y: 0.42 }
        ]
      : [
          { x: 0.25, y: 0.52 },
          { x: 0.52, y: 0.44 },
          { x: 0.76, y: 0.58 }
        ];

  const agents: SimPerson[] = [];
  for (let i = 0; i < count; i += 1) {
    const anchor = anchors[Math.floor(rng() * anchors.length)];
    const roaming = rng() < 0.34;
    const spreadX = hubKind === 'airport' ? 0.14 : 0.18;
    const spreadY = 0.22;
    const x = Math.min(0.94, Math.max(0.06, anchor.x + (rng() - 0.5) * 2 * spreadX));
    const y = Math.min(0.88, Math.max(0.24, anchor.y + (rng() - 0.5) * 2 * spreadY));
    const speed = (roaming ? 0.022 : 0.004) + rng() * (roaming ? 0.018 : 0.005);
    const dirX = rng() < 0.5 ? -1 : 1;
    agents.push({
      x,
      y,
      vx: dirX * speed,
      vy: (rng() - 0.5) * (roaming ? 0.008 : 0.002),
      phase: rng() * Math.PI * 2,
      hue: Math.floor(rng() * 360),
      clusterAnchorX: anchor.x,
      clusterAnchorY: anchor.y,
      roaming,
      heightScale: 0.88 + rng() * 0.24
    });
  }
  return agents;
}

function drawCctvFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  hubKind: HubKey,
  zone: ComputedZoneEntry,
  agents: SimPerson[],
  elapsedSec: number,
  overlay: OverlayMode,
  nightIr: boolean,
  compact: boolean
) {
  ctx.save();
  ctx.clearRect(0, 0, w, h);

  // 1. Background architectural scene (perspective platform / terminal / bus bay)
  const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
  if (nightIr) {
    bgGrad.addColorStop(0, '#09100d');
    bgGrad.addColorStop(0.28, '#101c17');
    bgGrad.addColorStop(1, '#1a2721');
  } else {
    bgGrad.addColorStop(0, '#0f172a');
    bgGrad.addColorStop(0.28, '#1e293b');
    bgGrad.addColorStop(1, '#263244');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  const horizonY = h * 0.24;

  // Ceiling canopy / skylight ribs
  ctx.fillStyle = nightIr ? 'rgba(130, 175, 148, 0.06)' : 'rgba(226, 232, 240, 0.06)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w * 0.78, horizonY);
  ctx.lineTo(w * 0.22, horizonY);
  ctx.closePath();
  ctx.fill();

  // Perspective overhead beams / fluorescent light strips
  for (let i = 0; i < 4; i += 1) {
    const t = i / 3;
    const xTop = w * (0.14 + t * 0.72);
    const xBot = w * (0.28 + t * 0.44);
    ctx.strokeStyle = nightIr ? 'rgba(167, 243, 208, 0.14)' : 'rgba(241, 245, 249, 0.12)';
    ctx.lineWidth = compact ? 1 : 1.5;
    ctx.beginPath();
    ctx.moveTo(xTop, 0);
    ctx.lineTo(xBot, horizonY);
    ctx.stroke();

    // Subtle light bar glow
    const lx1 = xTop * 0.7 + xBot * 0.3;
    const ly1 = horizonY * 0.3;
    const lx2 = xTop * 0.42 + xBot * 0.58;
    const ly2 = horizonY * 0.58;
    ctx.strokeStyle = nightIr ? 'rgba(187, 247, 208, 0.35)' : 'rgba(226, 232, 240, 0.35)';
    ctx.lineWidth = compact ? 1.5 : 2.5;
    ctx.beginPath();
    ctx.moveTo(lx1, ly1);
    ctx.lineTo(lx2, ly2);
    ctx.stroke();
  }

  // Main floor surface (platform deck / terminal concourse)
  const floorGrad = ctx.createLinearGradient(0, horizonY, 0, h);
  if (nightIr) {
    floorGrad.addColorStop(0, '#13201a');
    floorGrad.addColorStop(1, '#1d2d25');
  } else if (hubKind === 'airport') {
    floorGrad.addColorStop(0, '#222e3f');
    floorGrad.addColorStop(1, '#334155');
  } else if (hubKind === 'gtfs') {
    floorGrad.addColorStop(0, '#1d2633');
    floorGrad.addColorStop(1, '#2d3748');
  } else {
    floorGrad.addColorStop(0, '#1e2736');
    floorGrad.addColorStop(1, '#2c394d');
  }
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // Track bed / apron strip on left side for metro & rail & bus
  if (hubKind !== 'airport') {
    ctx.fillStyle = nightIr ? '#0a120e' : '#0f172a';
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(w * 0.24, horizonY);
    ctx.lineTo(w * 0.08, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Rails / curb guide lines
    ctx.strokeStyle = nightIr ? 'rgba(134, 239, 172, 0.22)' : 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = compact ? 1 : 1.5;
    for (const rOffset of [0.06, 0.14]) {
      ctx.beginPath();
      ctx.moveTo(w * rOffset, horizonY);
      ctx.lineTo(w * (rOffset - 0.1), h);
      ctx.stroke();
    }

    // Yellow tactile safety edge line (muted in IR mode)
    ctx.strokeStyle = nightIr ? 'rgba(167, 243, 208, 0.45)' : 'rgba(250, 204, 21, 0.65)';
    ctx.lineWidth = compact ? 1.5 : 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.25, horizonY);
    ctx.lineTo(w * 0.11, h);
    ctx.stroke();
  } else {
    // Airport queue stanchion / DigiYatra guide lanes
    ctx.strokeStyle = nightIr ? 'rgba(167, 243, 208, 0.26)' : 'rgba(226, 232, 240, 0.22)';
    ctx.lineWidth = compact ? 1 : 1.5;
    for (const lane of [0.22, 0.44, 0.66, 0.84]) {
      ctx.beginPath();
      ctx.moveTo(w * (0.5 + (lane - 0.5) * 0.55), horizonY);
      ctx.lineTo(w * lane, h);
      ctx.stroke();
    }
  }

  // Perspective floor tile grid lines
  ctx.strokeStyle = nightIr ? 'rgba(134, 239, 172, 0.08)' : 'rgba(148, 163, 184, 0.1)';
  ctx.lineWidth = 1;
  for (let i = 1; i <= 5; i += 1) {
    const p = Math.pow(i / 5, 1.55);
    const y = horizonY + p * (h - horizonY);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  for (let j = 0; j <= 6; j += 1) {
    const f = j / 6;
    ctx.beginPath();
    ctx.moveTo(w * (0.2 + f * 0.68), horizonY);
    ctx.lineTo(w * (0.04 + f * 1.06), h);
    ctx.stroke();
  }

  // Structural columns along the far/right wall
  const colPositions = [0.36, 0.62, 0.86];
  colPositions.forEach(cx => {
    const x = w * cx;
    const colW = compact ? 5 : 10;
    ctx.fillStyle = nightIr ? 'rgba(22, 36, 29, 0.9)' : 'rgba(15, 23, 42, 0.62)';
    ctx.fillRect(x - colW / 2, horizonY * 0.12, colW, horizonY * 1.04);
  });

  // 2. Monitored zone boundary polygon (subtle floor ROI outline)
  if (overlay !== 'clean') {
    ctx.save();
    ctx.strokeStyle = nightIr ? 'rgba(110, 231, 183, 0.35)' : 'rgba(244, 114, 182, 0.42)';
    ctx.setLineDash(compact ? [3, 3] : [6, 5]);
    ctx.lineWidth = compact ? 1 : 1.5;
    ctx.beginPath();
    ctx.moveTo(w * 0.23, horizonY + (h - horizonY) * 0.14);
    ctx.lineTo(w * 0.91, horizonY + (h - horizonY) * 0.14);
    ctx.lineTo(w * 0.97, h * 0.92);
    ctx.lineTo(w * 0.13, h * 0.92);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  // Compute current frame positions sorted back-to-front by Y
  const positions = agents
    .map(agent => {
      const drift = elapsedSec * (agent.roaming ? 1 : 0.45);
      let nx = agent.x + Math.sin(drift * 0.45 + agent.phase) * (agent.roaming ? 0.08 : 0.012);
      if (agent.roaming) {
        const span = 0.72;
        const raw = (agent.x + elapsedSec * agent.vx - 0.14) % span;
        nx = 0.14 + (raw < 0 ? raw + span : raw);
      }
      const ny = Math.min(
        0.9,
        Math.max(0.26, agent.y + Math.cos(drift * 0.6 + agent.phase * 1.3) * 0.012)
      );
      // Perspective mapping: narrower spread near horizon
      const depth = (ny - 0.24) / 0.76; // 0..1
      const px = w * (0.5 + (nx - 0.5) * (0.68 + depth * 0.42));
      const py = horizonY + depth * (h - horizonY) * 0.92;
      const scale = (0.48 + depth * 0.62) * agent.heightScale;
      return { agent, px, py, scale, depth };
    })
    .sort((a, b) => a.py - b.py);

  // 3. Optional AI Crowd Density Heatmap Layer
  if (overlay === 'heatmap' || overlay === 'both') {
    const pct = zone.metrics.pct;
    const heatAlpha = compact ? 0.22 : 0.24;
    const radiusBase = (compact ? 22 : 44) * (0.85 + (pct / 100) * 0.35);

    positions.forEach(({ px, py, scale }) => {
      const r = radiusBase * (0.55 + scale * 0.45);
      const grad = ctx.createRadialGradient(px, py - 4 * scale, 1, px, py - 4 * scale, r);
      if (pct > 75) {
        grad.addColorStop(0, `rgba(244, 63, 94, ${heatAlpha + 0.12})`);
        grad.addColorStop(0.55, `rgba(245, 158, 11, ${heatAlpha * 0.6})`);
        grad.addColorStop(1, 'rgba(244, 63, 94, 0)');
      } else if (pct > 40) {
        grad.addColorStop(0, `rgba(245, 158, 11, ${heatAlpha + 0.08})`);
        grad.addColorStop(0.55, `rgba(251, 191, 36, ${heatAlpha * 0.45})`);
        grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
      } else {
        grad.addColorStop(0, `rgba(16, 185, 129, ${heatAlpha + 0.05})`);
        grad.addColorStop(0.6, `rgba(52, 211, 153, ${heatAlpha * 0.35})`);
        grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py - 4 * scale, r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // 4. Passenger silhouettes + optional bounding boxes
  const boxColor =
    zone.metrics.severity === 'high'
      ? nightIr
        ? 'rgba(251, 113, 133, 0.85)'
        : 'rgba(244, 63, 94, 0.82)'
      : zone.metrics.severity === 'mid'
      ? 'rgba(251, 191, 36, 0.82)'
      : 'rgba(52, 211, 153, 0.82)';

  positions.forEach(({ agent, px, py, scale }, idx) => {
    const bodyW = (compact ? 6.5 : 13) * scale;
    const bodyH = (compact ? 14 : 28) * scale;
    const headR = (compact ? 2.4 : 4.6) * scale;
    const stride = agent.roaming ? Math.sin(elapsedSec * 5 + agent.phase) * 1.4 * scale : 0;

    // Ground contact shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.beginPath();
    ctx.ellipse(px, py + 1, bodyW * 0.65, bodyW * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();

    // Torso
    ctx.fillStyle = nightIr
      ? `rgba(${115 + (agent.hue % 65)}, ${145 + (agent.hue % 60)}, ${128 + (agent.hue % 55)}, 0.88)`
      : `hsla(${agent.hue}, 14%, ${38 + (idx % 3) * 10}%, 0.92)`;
    ctx.beginPath();
    ctx.roundRect(px - bodyW / 2, py - bodyH + headR * 1.1, bodyW, bodyH * 0.72, bodyW * 0.35);
    ctx.fill();

    // Legs hint
    ctx.strokeStyle = nightIr ? 'rgba(92, 120, 104, 0.9)' : 'rgba(15, 23, 42, 0.88)';
    ctx.lineWidth = Math.max(1.2, 2.4 * scale);
    ctx.beginPath();
    ctx.moveTo(px - bodyW * 0.2, py - bodyH * 0.24);
    ctx.lineTo(px - bodyW * 0.2 + stride, py);
    ctx.moveTo(px + bodyW * 0.2, py - bodyH * 0.24);
    ctx.lineTo(px + bodyW * 0.2 - stride, py);
    ctx.stroke();

    // Head
    ctx.fillStyle = nightIr ? 'rgba(198, 224, 206, 0.9)' : 'rgba(203, 213, 225, 0.86)';
    ctx.beginPath();
    ctx.arc(px, py - bodyH + headR * 0.25, headR, 0, Math.PI * 2);
    ctx.fill();

    // AI detection bounding box
    if (overlay === 'boxes' || overlay === 'both') {
      const bx = px - bodyW * 0.68;
      const by = py - bodyH - headR * 0.95;
      const bw = bodyW * 1.36;
      const bh = bodyH + headR * 1.15;

      ctx.strokeStyle = boxColor;
      ctx.lineWidth = compact ? 0.9 : 1.25;
      if (compact) {
        ctx.strokeRect(bx, by, bw, bh);
      } else {
        // Corner bracket ticks for cleaner optics
        const tick = Math.max(4, Math.min(8, bw * 0.28));
        ctx.beginPath();
        // top-left
        ctx.moveTo(bx, by + tick);
        ctx.lineTo(bx, by);
        ctx.lineTo(bx + tick, by);
        // top-right
        ctx.moveTo(bx + bw - tick, by);
        ctx.lineTo(bx + bw, by);
        ctx.lineTo(bx + bw, by + tick);
        // bottom-left
        ctx.moveTo(bx, by + bh - tick);
        ctx.lineTo(bx, by + bh);
        ctx.lineTo(bx + tick, by + bh);
        // bottom-right
        ctx.moveTo(bx + bw - tick, by + bh);
        ctx.lineTo(bx + bw, by + bh);
        ctx.lineTo(bx + bw, by + bh - tick);
        ctx.stroke();
      }
    }
  });

  // 5. Subtle scanlines & optical vignette
  ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
  const step = compact ? 3 : 4;
  for (let y = 0; y < h; y += step) {
    ctx.fillRect(0, y, w, 1);
  }

  const vig = ctx.createRadialGradient(w / 2, h / 2, w * 0.22, w / 2, h / 2, w * 0.68);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.46)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  ctx.restore();
}

interface CctvCanvasProps {
  hubKind: HubKey;
  hubShort: string;
  zone: ComputedZoneEntry;
  zoneIndex: number;
  overlay: OverlayMode;
  nightIr: boolean;
  playing: boolean;
  compact?: boolean;
  className?: string;
}

const CctvCanvas: React.FC<CctvCanvasProps> = ({
  hubKind,
  hubShort,
  zone,
  zoneIndex,
  overlay,
  nightIr,
  playing,
  compact = false,
  className = ''
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const startTimeRef = useRef<number>(performance.now());
  const pausedOffsetRef = useRef<number>(0);

  const agents = useMemo(
    () =>
      buildCrowdAgents(
        `${hubKind}:${hubShort}:${zone.zone.name}:${zoneIndex}`,
        zone.metrics.pct,
        hubKind,
        compact ? 26 : 52
      ),
    [hubKind, hubShort, zone.zone.name, zoneIndex, zone.metrics.pct, compact]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;

    const render = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(160, Math.round(rect.width * dpr));
      const targetH = Math.max(90, Math.round(rect.height * dpr));

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const logicalW = targetW / dpr;
      const logicalH = targetH / dpr;

      const elapsedSec =
        playing && !prefersReduced
          ? pausedOffsetRef.current + (now - startTimeRef.current) / 1000
          : pausedOffsetRef.current;

      drawCctvFrame(
        ctx,
        logicalW,
        logicalH,
        hubKind,
        zone,
        agents,
        elapsedSec,
        overlay,
        nightIr,
        compact
      );

      if (playing && !prefersReduced) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    if (playing && !prefersReduced) {
      startTimeRef.current = performance.now();
      rafId = window.requestAnimationFrame(render);
    } else {
      render(performance.now());
    }

    return () => {
      if (playing && !prefersReduced) {
        pausedOffsetRef.current += (performance.now() - startTimeRef.current) / 1000;
      }
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [hubKind, zone, agents, overlay, nightIr, playing, compact]);

  return (
    <canvas
      ref={canvasRef}
      className={`block w-full h-full ${className}`}
      aria-label={`Simulated AI CCTV preview of ${zone.zone.name}, ${zone.metrics.pct}% crowded`}
    />
  );
};

export const PlatformCctvPreview: React.FC<PlatformCctvPreviewProps> = ({
  currentHub,
  hubShort,
  zones,
  selectedIndex,
  onSelectZone,
  defaultPlaying = true
}) => {
  const [overlay, setOverlay] = useState<OverlayMode>('both');
  const [layout, setLayout] = useState<ViewLayout>('single');
  const [nightIr, setNightIr] = useState(false);
  const [playing, setPlaying] = useState(defaultPlaying);
  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setClockText(
        new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  if (zones.length === 0) return null;

  const safeIndex = Math.min(Math.max(0, selectedIndex), zones.length - 1);
  const active = zones[safeIndex];
  const activeStyle = CROWD_STYLES[active.metrics.severity];
  const flowLabel =
    active.metrics.pct > 75
      ? 'Heavy queuing'
      : active.metrics.pct > 40
      ? 'Steady flow'
      : 'Light flow';

  const overlayOptions: { id: OverlayMode; label: string }[] = [
    { id: 'both', label: 'Boxes + Heat' },
    { id: 'boxes', label: 'Detections' },
    { id: 'heatmap', label: 'Heatmap' },
    { id: 'clean', label: 'Raw' }
  ];

  return (
    <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
      {/* Toolbar header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div>
          <h4 className="font-semibold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Camera className="w-4 h-4 text-pink-600 dark:text-pink-400 shrink-0" />
            <span>Platform CCTV Preview</span>
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Simulated AI crowd density feed — select any zone card above or switch cameras below
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Overlay segmented control */}
          <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            {overlayOptions.map(opt => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setOverlay(opt.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  overlay === opt.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setNightIr(v => !v)}
            aria-pressed={nightIr}
            title={nightIr ? 'Switch to standard view' : 'Switch to infrared night view'}
            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              nightIr
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            {nightIr ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            <span>{nightIr ? 'IR Night' : 'Standard'}</span>
          </button>

          <button
            type="button"
            onClick={() => setLayout(v => (v === 'single' ? 'grid' : 'single'))}
            aria-pressed={layout === 'grid'}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:border-pink-400"
          >
            {layout === 'single' ? (
              <>
                <Grid2x2 className="w-3.5 h-3.5 text-pink-600 dark:text-pink-400" />
                <span>All Zones</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5 text-pink-600 dark:text-pink-400" />
                <span>Single View</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setPlaying(v => !v)}
            aria-label={playing ? 'Pause CCTV simulation' : 'Resume CCTV simulation'}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:border-pink-400"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{playing ? 'Pause' : 'Play'}</span>
          </button>
        </div>
      </div>

      {/* Camera switcher row */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {zones.map((item, idx) => {
          const isActive = layout === 'single' && idx === safeIndex;
          return (
            <button
              key={item.zone.name}
              type="button"
              onClick={() => {
                onSelectZone(idx);
                if (layout === 'grid') setLayout('single');
              }}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 ${
                isActive
                  ? 'bg-pink-600 text-white border-pink-600'
                  : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-pink-400'
              }`}
            >
              <span className="font-mono tabular-nums opacity-75">C{idx + 1}</span>
              <span>{item.zone.name}</span>
              <span className="font-mono tabular-nums opacity-85">{item.metrics.pct}%</span>
            </button>
          );
        })}
      </div>

      {/* Hardware-style dark optical viewport */}
      {layout === 'single' ? (
        <div className="relative rounded-xl overflow-hidden bg-slate-950 border border-slate-300 dark:border-slate-700 aspect-[16/7] min-h-[200px]">
          <CctvCanvas
            hubKind={currentHub}
            hubShort={hubShort}
            zone={active}
            zoneIndex={safeIndex}
            overlay={overlay}
            nightIr={nightIr}
            playing={playing}
          />

          {/* Top scrim metadata */}
          <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/75 via-black/35 to-transparent px-3.5 py-2.5 flex items-center justify-between gap-2 text-[11px] text-slate-100">
            <div className="flex items-center gap-2 min-w-0 font-medium">
              {playing && (
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full bg-rose-500 animate-pulse shrink-0"
                />
              )}
              <span className="font-mono tabular-nums font-semibold shrink-0">
                CAM {String(safeIndex + 1).padStart(2, '0')}
              </span>
              <span aria-hidden="true" className="opacity-50">
                ·
              </span>
              <span className="truncate">
                {hubShort} — {active.zone.name} ({active.zone.cabin})
              </span>
              <span aria-hidden="true" className="hidden sm:inline opacity-50">
                ·
              </span>
              <span className="hidden sm:inline text-slate-300 shrink-0">Simulated AI feed</span>
            </div>
            <div className="font-mono tabular-nums text-slate-200 shrink-0">
              {clockText} {playing ? '' : '· PAUSED'}
            </div>
          </div>

          {/* Bottom scrim metrics */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-100">
            <div className="flex items-center gap-2 font-mono tabular-nums">
              <span className="font-semibold">
                {formatCount(active.metrics.zonePeople)} / {formatCount(active.metrics.zoneCapacity)} people
              </span>
              <span aria-hidden="true" className="opacity-50">
                ·
              </span>
              <span
                className={
                  active.metrics.severity === 'high'
                    ? 'text-rose-300 font-semibold'
                    : active.metrics.severity === 'mid'
                    ? 'text-amber-300 font-semibold'
                    : 'text-emerald-300 font-semibold'
                }
              >
                {active.metrics.pct}% {activeStyle.word}
              </span>
              <span aria-hidden="true" className="opacity-50">
                ·
              </span>
              <span className="text-slate-200">{flowLabel}</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-300 font-sans">
              <Eye className="w-3.5 h-3.5 opacity-80" />
              <span>
                {active.metrics.wait != null
                  ? `Est. wait ${active.metrics.wait} min`
                  : active.metrics.seats != null
                  ? `~${active.metrics.seats} free seats nearby`
                  : 'Density model'}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {zones.map((item, idx) => {
            const st = CROWD_STYLES[item.metrics.severity];
            const isSelected = idx === safeIndex;
            return (
              <button
                key={item.zone.name}
                type="button"
                onClick={() => {
                  onSelectZone(idx);
                  setLayout('single');
                }}
                className={`group relative rounded-xl overflow-hidden bg-slate-950 border aspect-[16/10] text-left transition-colors ${
                  isSelected
                    ? 'border-pink-500 ring-1 ring-pink-500'
                    : 'border-slate-300 dark:border-slate-700 hover:border-pink-400'
                }`}
              >
                <CctvCanvas
                  hubKind={currentHub}
                  hubShort={hubShort}
                  zone={item}
                  zoneIndex={idx}
                  overlay={overlay}
                  nightIr={nightIr}
                  playing={playing}
                  compact
                />
                <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/75 to-transparent px-2.5 py-1.5 flex items-center justify-between gap-2 text-[10px] text-slate-100">
                  <span className="font-mono font-semibold truncate">
                    CAM {String(idx + 1).padStart(2, '0')} · {item.zone.name}
                  </span>
                  <span
                    className={`font-mono tabular-nums font-semibold shrink-0 ${
                      item.metrics.severity === 'high'
                        ? 'text-rose-300'
                        : item.metrics.severity === 'mid'
                        ? 'text-amber-300'
                        : 'text-emerald-300'
                    }`}
                  >
                    {item.metrics.pct}%
                  </span>
                </div>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-2.5 py-1.5 flex items-center justify-between text-[10px] text-slate-200 font-mono tabular-nums">
                  <span>{formatCount(item.metrics.zonePeople)} people</span>
                  <span>{st.word}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        Visual preview is synthetically rendered from each zone&apos;s crowd model and does not stream live camera footage.
      </p>
    </div>
  );
};
