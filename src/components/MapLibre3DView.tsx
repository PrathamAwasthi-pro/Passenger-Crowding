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
}

export const MapLibre3DView: React.FC<MapLibre3DViewProps> = ({
  center,
  zoom,
  pitch,
  bearing,
  isDark,
  label
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [error, setError] = useState<string | null>(null);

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
