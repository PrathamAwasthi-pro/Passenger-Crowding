import React from 'react';
import {
  Box,
  Compass,
  ExternalLink,
  Layers,
  Map,
  Mountain,
  Navigation,
  RotateCcw,
  Satellite,
  ZoomIn
} from 'lucide-react';
import {
  BASE_STYLE_OPTIONS,
  DEFAULT_PERSPECTIVE,
  MAP_VIEW_OPTIONS,
  buildStreetViewUrl,
  type BaseTileStyle,
  type MapViewMode,
  type PerspectiveState
} from '../utils/mapViews';

interface MapViewSwitcherProps {
  activeView: MapViewMode;
  perspectiveBase: BaseTileStyle;
  perspective: PerspectiveState;
  mapCenter: [number, number];
  mapZoom: number;
  useWebgl3d?: boolean;
  onToggleWebgl3d?: (v: boolean) => void;
  onChangeView: (view: MapViewMode) => void;
  onChangePerspectiveBase: (base: BaseTileStyle) => void;
  onChangePerspective: (next: PerspectiveState) => void;
  onZoomToStreet: () => void;
}

const VIEW_ICONS: Record<MapViewMode, React.FC<{ className?: string }>> = {
  roadmap: Map,
  street: Navigation,
  satellite: Satellite,
  hybrid: Layers,
  terrain: Mountain,
  perspective: Box
};

export const MapViewSwitcher: React.FC<MapViewSwitcherProps> = ({
  activeView,
  perspectiveBase,
  perspective,
  mapCenter,
  mapZoom,
  useWebgl3d = false,
  onToggleWebgl3d,
  onChangeView,
  onChangePerspectiveBase,
  onChangePerspective,
  onZoomToStreet
}) => {
  const streetUrl = buildStreetViewUrl(mapCenter[0], mapCenter[1]);
  const [lat, lon] = mapCenter;

  return (
    <div className="space-y-2">
      {/* Primary 6-View Bar */}
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Map view style">
        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-0.5 whitespace-nowrap shrink-0">
          Map View:
        </span>
        {MAP_VIEW_OPTIONS.map(opt => {
          const Icon = VIEW_ICONS[opt.id];
          const isActive = activeView === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeView(opt.id)}
              title={opt.description}
              aria-pressed={isActive}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 border transition-colors ${
                isActive
                  ? 'bg-pink-600 text-white border-pink-600 shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-pink-400 dark:hover:border-pink-500/60'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{opt.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Contextual Strip for Street View */}
      {activeView === 'street' && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-100/90 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-[11px]">
          <div className="flex flex-wrap items-center gap-2 text-slate-600 dark:text-slate-300 min-w-0">
            <Navigation className="w-3.5 h-3.5 text-pink-600 dark:text-pink-400 shrink-0" />
            <span className="font-semibold text-slate-900 dark:text-white">Street View</span>
            <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {lat.toFixed(4)}°, {lon.toFixed(4)}° · z{mapZoom}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {mapZoom < 15 && (
              <button
                type="button"
                onClick={onZoomToStreet}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold flex items-center gap-1 hover:border-pink-400 transition-colors whitespace-nowrap"
              >
                <ZoomIn className="w-3 h-3" />
                <span>Zoom to Street</span>
              </button>
            )}
            <a
              href={streetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1 rounded-lg bg-pink-600 hover:bg-pink-700 text-white font-semibold flex items-center gap-1 transition-colors whitespace-nowrap"
            >
              <span>Open 360° Panorama</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      )}

      {/* Contextual Strip for 3D / Perspective View */}
      {activeView === 'perspective' && (
        <div className="px-3 py-2.5 rounded-xl bg-slate-100/90 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-2 text-[11px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {onToggleWebgl3d && (
                <button
                  type="button"
                  onClick={() => onToggleWebgl3d(!useWebgl3d)}
                  className={`px-2 py-1 rounded-md font-semibold border transition-colors whitespace-nowrap ${
                    useWebgl3d
                      ? 'bg-pink-600 text-white border-pink-600'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-pink-400'
                  }`}
                >
                  {useWebgl3d ? '3D Buildings: ON' : '3D Buildings (WebGL)'}
                </button>
              )}
              <span className="font-semibold text-slate-700 dark:text-slate-300 mr-0.5">3D Surface:</span>
              {BASE_STYLE_OPTIONS.map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onToggleWebgl3d?.(false);
                    onChangePerspectiveBase(opt.id);
                  }}
                  className={`px-2 py-1 rounded-md font-semibold border transition-colors whitespace-nowrap ${
                    !useWebgl3d && perspectiveBase === opt.id
                      ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onChangePerspective({ pitch: 44, bearing: -24 })}
                className="px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:border-pink-400 whitespace-nowrap"
              >
                Isometric
              </button>
              <button
                type="button"
                onClick={() => onChangePerspective({ pitch: 58, bearing: 0 })}
                className="px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:border-pink-400 whitespace-nowrap"
              >
                Flyover
              </button>
              <button
                type="button"
                onClick={() => onChangePerspective(DEFAULT_PERSPECTIVE)}
                className="px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1 hover:border-pink-400 whitespace-nowrap"
                title="Reset tilt and north orientation"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-0.5">
            <label className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <Box className="w-3.5 h-3.5 text-pink-600 dark:text-pink-400 shrink-0" />
              <span className="font-semibold w-10 shrink-0">Tilt</span>
              <input
                type="range"
                min={18}
                max={62}
                value={perspective.pitch}
                onChange={e => onChangePerspective({ ...perspective, pitch: Number(e.target.value) })}
                className="flex-1 accent-pink-600 cursor-pointer"
              />
              <span className="font-mono tabular-nums w-8 text-right">{perspective.pitch}°</span>
            </label>

            <label className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <Compass className="w-3.5 h-3.5 text-pink-600 dark:text-pink-400 shrink-0" />
              <span className="font-semibold w-10 shrink-0">Rotate</span>
              <input
                type="range"
                min={-180}
                max={180}
                value={perspective.bearing}
                onChange={e => onChangePerspective({ ...perspective, bearing: Number(e.target.value) })}
                className="flex-1 accent-pink-600 cursor-pointer"
              />
              <span className="font-mono tabular-nums w-10 text-right">{perspective.bearing}°</span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
};
