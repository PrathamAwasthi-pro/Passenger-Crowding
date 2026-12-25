import React, { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

interface MapLibre3DViewProps {
  center: [number, number]; // [lat, lon]
  zoom: number;
  pitch: number;
  bearing: number;
  isDark: boolean;
  label?: string;
  crowdMultiplier?: number;
  heatmapEnabled?: boolean;
}

function buildHeatmapGeoJson(center: [number, number], crowdMultiplier: number): GeoJSON.FeatureCollection<GeoJSON.Point> {
  const [lat, lon] = center;
  const clamped = Math.max(0.12, Math.min(1, crowdMultiplier));
  const offsets: [number, number, number][] = [
    [0, 0, 1.0],
    [0.004, 0.005, 0.78],
    [-0.0035, 0.0045, 0.68],
    [0.0045, -0.004, 0.72],
    [-0.004, -0.0045, 0.64],
    [0.009, 0.002, 0.56],
    [-0.0085, -0.0025, 0.52],
    [0.0015, 0.01, 0.58],
    [-0.002, -0.0095, 0.5]
  ];
  return {
    type: 'FeatureCollection',
    features: offsets.map(([dLat, dLon, factor]) => ({
      type: 'Feature',
      properties: {
        weight: Math.max(0.15, Math.min(1, clamped * factor))
      },
      geometry: {
        type: 'Point',
        coordinates: [lon + dLon, lat + dLat]
      }
    }))
  };
}

export const MapLibre3DView: React.FC<MapLibre3DViewProps> = ({
  center,
  zoom,
  pitch,
  bearing,
  isDark,
  label,
  crowdMultiplier = 0.45,
  heatmapEnabled = true
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [error, setError] = useState<string | null>(null);
  const crowdRef = useRef(crowdMultiplier);
  crowdRef.current = crowdMultiplier;
  const heatmapEnabledRef = useRef(heatmapEnabled);
  heatmapEnabledRef.current = heatmapEnabled;

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    if (!maplibregl.getWorkerUrl()) {
      maplibregl.setWorkerUrl('/maplibre/maplibre-gl-worker.mjs');
    }

    const styleUrl = isDark
      ? 'https://tiles.openfreemap.org/styles/dark'
      : 'https://tiles.openfreemap.org/styles/liberty';

    try {
      const map = new maplibregl.Map({
        container: el,
        style: styleUrl,
        center: [center[1], center[0]],
        zoom: Math.max(13, Math.min(17.5, zoom < 12 ? 14.8 : zoom)),
        pitch: Math.max(0, Math.min(68, pitch)),
        bearing,
        canvasContextAttributes: { antialias: true }
      });

      map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-left');

      map.setMissingStyleImageResolver((id: string) => {
        if (!map.hasImage(id)) {
          map.addImage(id, { width: 1, height: 1, data: new Uint8Array(4) });
        }
      });

      map.on('load', () => {
        // Add real extruded 3D buildings layer when the vector source includes buildings
        const layers = map.getStyle().layers || [];
        const labelLayerId = layers.find(
          (l: { id: string; type: string; layout?: Record<string, unknown> }) =>
            l.type === 'symbol' && l.layout && 'text-field' in l.layout
        )?.id;
        const hasBuildingSrc = Boolean(map.getSource('openmaptiles'));
        if (hasBuildingSrc && !map.getLayer('3d-buildings-extrusion')) {
          try {
            map.addLayer(
              {
                id: '3d-buildings-extrusion',
                source: 'openmaptiles',
                'source-layer': 'building',
                type: 'fill-extrusion',
                minzoom: 12.5,
                paint: {
                  'fill-extrusion-color': isDark ? '#334155' : '#cbd5e1',
                  'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 16],
                  'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
                  'fill-extrusion-opacity': 0.85
                }
              },
              labelLayerId
            );
          } catch {
            // style already renders 3D buildings natively
          }
        }

        // Add reactive 3D crowd heatmap layer
        if (!map.getSource('crowd-heatmap-src')) {
          map.addSource('crowd-heatmap-src', {
            type: 'geojson',
            data: buildHeatmapGeoJson(center, crowdRef.current)
          });
          map.addLayer(
            {
              id: 'crowd-heatmap-layer',
              type: 'heatmap',
              source: 'crowd-heatmap-src',
              layout: {
                visibility: heatmapEnabledRef.current ? 'visible' : 'none'
              },
              paint: {
                'heatmap-weight': ['get', 'weight'],
                'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 10, 0.7, 16, 1.35],
                'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 10, 26, 15, 62, 17, 84],
                'heatmap-opacity': isDark ? 0.62 : 0.54,
                'heatmap-color': [
                  'interpolate',
                  ['linear'],
                  ['heatmap-density'],
                  0,
                  'rgba(16,185,129,0)',
                  0.25,
                  'rgba(16,185,129,0.55)',
                  0.5,
                  'rgba(234,179,8,0.72)',
                  0.75,
                  'rgba(249,115,22,0.84)',
                  1,
                  'rgba(239,68,68,0.92)'
                ]
              }
            },
            labelLayerId
          );
        }

        const markerEl = document.createElement('div');
        markerEl.style.width = '18px';
        markerEl.style.height = '18px';
        markerEl.style.borderRadius = '9999px';
        markerEl.style.background = '#ec4899';
        markerEl.style.border = '3px solid #ffffff';
        markerEl.style.boxShadow = '0 0 0 6px rgba(236,72,153,0.35)';
        new maplibregl.Marker({ element: markerEl })
          .setLngLat([center[1], center[0]])
          .setPopup(new maplibregl.Popup({ offset: 14 }).setText(label || 'Selected Hub'))
          .addTo(map);
      });

      map.on('error', () => {
        // tolerate transient tile fetches without breaking canvas
      });

      mapRef.current = map;
    } catch (err) {
      setError((err as Error)?.message || 'WebGL 3D view unavailable in this browser.');
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [isDark]);

  // Smoothly update camera when pitch/bearing/center changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    try {
      map.easeTo({
        center: [center[1], center[0]],
        pitch: Math.max(0, Math.min(68, pitch)),
        bearing,
        duration: 400
      });
    } catch {
      // ignore detached map
    }
  }, [center[0], center[1], pitch, bearing]);

  // Update heatmap GeoJSON weights & visibility when time-lapse or toggle changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    try {
      const src = map.getSource('crowd-heatmap-src') as maplibregl.GeoJSONSource | undefined;
      if (src) {
        src.setData(buildHeatmapGeoJson(center, crowdMultiplier));
      }
      if (map.getLayer('crowd-heatmap-layer')) {
        map.setLayoutProperty('crowd-heatmap-layer', 'visibility', heatmapEnabled ? 'visible' : 'none');
      }
    } catch {
      // ignore before style load completes
    }
  }, [center[0], center[1], crowdMultiplier, heatmapEnabled]);

  if (error) {
    return (
      <div className="w-full h-full flex items-center justify-center p-4 text-xs text-slate-500 dark:text-slate-400">
        {error}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="w-full h-full relative" />
  );
};
