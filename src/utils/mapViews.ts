import L from 'leaflet';

export type BaseTileStyle = 'roadmap' | 'street' | 'satellite' | 'hybrid' | 'terrain';
export type MapViewMode = BaseTileStyle | 'perspective';

export interface MapViewOption {
  id: MapViewMode;
  label: string;
  shortLabel: string;
  description: string;
}

export const MAP_VIEW_OPTIONS: MapViewOption[] = [
  {
    id: 'roadmap',
    label: 'Roadmap / Default',
    shortLabel: 'Roadmap',
    description: 'Clean default transit roadmap tuned to light or dark theme'
  },
  {
    id: 'street',
    label: 'Street View',
    shortLabel: 'Street View',
    description: 'Detailed street-level OpenStreetMap tiles with 360° street panorama link'
  },
  {
    id: 'satellite',
    label: 'Satellite View',
    shortLabel: 'Satellite',
    description: 'High-resolution aerial satellite imagery'
  },
  {
    id: 'hybrid',
    label: 'Hybrid View',
    shortLabel: 'Hybrid',
    description: 'Satellite imagery combined with roads, cities, and place labels'
  },
  {
    id: 'terrain',
    label: 'Terrain View',
    shortLabel: 'Terrain',
    description: 'Topographic relief map with hillshading, elevation, and waterways'
  },
  {
    id: 'perspective',
    label: '3D / Perspective View',
    shortLabel: '3D View',
    description: 'Interactive tilted 3D perspective with pitch and compass rotation'
  }
];

export const BASE_STYLE_OPTIONS: { id: BaseTileStyle; label: string }[] = [
  { id: 'roadmap', label: 'Roadmap' },
  { id: 'street', label: 'Street' },
  { id: 'satellite', label: 'Satellite' },
  { id: 'hybrid', label: 'Hybrid' },
  { id: 'terrain', label: 'Terrain' }
];

export interface PerspectiveState {
  pitch: number;
  bearing: number;
}

export const DEFAULT_PERSPECTIVE: PerspectiveState = {
  pitch: 46,
  bearing: 0
};

export function createBasemapLayer(
  style: BaseTileStyle,
  isDark: boolean,
  fallbackTile: string,
  onTileErr?: () => void
): L.Layer {
  if (style === 'street') {
    const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxNativeZoom: 19,
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
      errorTileUrl: fallbackTile
    });
    if (onTileErr) osm.on('tileerror', onTileErr);
    return osm;
  }

  if (style === 'satellite') {
    const sat = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        maxNativeZoom: 19,
        maxZoom: 19,
        attribution: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
        errorTileUrl: fallbackTile
      }
    );
    if (onTileErr) sat.on('tileerror', onTileErr);
    return sat;
  }

  if (style === 'hybrid') {
    const imagery = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        maxNativeZoom: 19,
        maxZoom: 19,
        attribution: 'Tiles &copy; Esri &mdash; Hybrid imagery &amp; labels',
        errorTileUrl: fallbackTile
      }
    );
    const roads = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
      {
        maxNativeZoom: 19,
        maxZoom: 19,
        opacity: 0.92,
        errorTileUrl: fallbackTile
      }
    );
    const labels = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      {
        maxNativeZoom: 19,
        maxZoom: 19,
        errorTileUrl: fallbackTile
      }
    );
    if (onTileErr) imagery.on('tileerror', onTileErr);
    return L.layerGroup([imagery, roads, labels]);
  }

  if (style === 'terrain') {
    const topo = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
      {
        maxNativeZoom: 19,
        maxZoom: 19,
        attribution: 'Tiles &copy; Esri &mdash; Topographic &amp; Hillshade Relief',
        errorTileUrl: fallbackTile
      }
    );
    const hillshade = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Elevation/World_Hillshade/MapServer/tile/{z}/{y}/{x}',
      {
        maxNativeZoom: 16,
        maxZoom: 19,
        opacity: 0.36,
        className: 'terrain-hillshade-tile',
        errorTileUrl: fallbackTile
      }
    );
    if (onTileErr) topo.on('tileerror', onTileErr);
    return L.layerGroup([topo, hillshade]);
  }

  // Default: 'roadmap'
  if (isDark) {
    const base = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      {
        maxNativeZoom: 16,
        maxZoom: 19,
        attribution: 'Tiles &copy; Esri',
        errorTileUrl: fallbackTile
      }
    );
    const labels = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
      {
        maxNativeZoom: 16,
        maxZoom: 19,
        errorTileUrl: fallbackTile
      }
    );
    if (onTileErr) base.on('tileerror', onTileErr);
    return L.layerGroup([base, labels]);
  }

  const street = L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    {
      maxNativeZoom: 18,
      maxZoom: 19,
      attribution: 'Tiles &copy; Esri',
      errorTileUrl: fallbackTile
    }
  );
  if (onTileErr) street.on('tileerror', onTileErr);
  return street;
}

export function buildStreetViewUrl(lat: number, lon: number): string {
  return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat.toFixed(6)},${lon.toFixed(6)}`;
}

export function computePerspectiveTransform(pitch: number, bearing: number): string {
  const safePitch = Math.max(0, Math.min(62, pitch));
  const safeBearing = Math.max(-180, Math.min(180, bearing));
  // Expand scale dynamically with tilt/rotation so edges stay full without empty triangular voids
  const scale = Math.min(
    2.15,
    Math.max(1.22, 1.0 + (safePitch / 60) * 0.72 + Math.abs(Math.sin((safeBearing * Math.PI) / 180)) * 0.36)
  );
  return `perspective(1100px) rotateX(${safePitch}deg) rotateZ(${safeBearing}deg) scale(${scale.toFixed(3)})`;
}

export function isImageryStyle(style: BaseTileStyle): boolean {
  return style === 'satellite' || style === 'hybrid';
}
