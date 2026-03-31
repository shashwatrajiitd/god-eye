import { useMemo } from 'react';
import { useMapStore, type ViewportState } from '../stores/map-store';

export interface BBox {
  minLon: number;
  minLat: number;
  maxLon: number;
  maxLat: number;
}

/**
 * Computes an approximate bounding box from viewport center + zoom.
 * At zoom 0 the world is ~360° wide; each zoom halves the span.
 */
function viewportToBBox(vp: ViewportState): BBox {
  const latSpan = 180 / Math.pow(2, vp.zoom);
  const lonSpan = 360 / Math.pow(2, vp.zoom);

  return {
    minLon: Math.max(-180, vp.longitude - lonSpan / 2),
    minLat: Math.max(-90, vp.latitude - latSpan / 2),
    maxLon: Math.min(180, vp.longitude + lonSpan / 2),
    maxLat: Math.min(90, vp.latitude + latSpan / 2),
  };
}

/**
 * Returns the current viewport bounding box and adaptive limits based on zoom.
 * Higher zoom → smaller area → we can afford more features.
 */
export function useViewportBBox() {
  const viewport = useMapStore((s) => s.viewport);

  return useMemo(() => {
    const bbox = viewportToBBox(viewport);
    const zoom = viewport.zoom;

    // Adaptive limits: more data when zoomed in
    let pointLimit: number;
    if (zoom >= 10) pointLimit = 10000;
    else if (zoom >= 7) pointLimit = 5000;
    else if (zoom >= 5) pointLimit = 2000;
    else if (zoom >= 3) pointLimit = 1000;
    else pointLimit = 500;

    // Poll interval: faster updates when zoomed in
    let pollInterval: number;
    if (zoom >= 8) pollInterval = 10_000;    // 10s
    else if (zoom >= 5) pollInterval = 30_000; // 30s
    else pollInterval = 60_000;               // 1min

    return { bbox, zoom, pointLimit, pollInterval };
  }, [viewport]);
}

/**
 * Formats a BBox as query parameters for APIs that accept lamin/lamax/lomin/lomax.
 */
export function bboxToOpenSkyParams(bbox: BBox) {
  return {
    lamin: bbox.minLat.toFixed(2),
    lamax: bbox.maxLat.toFixed(2),
    lomin: bbox.minLon.toFixed(2),
    lomax: bbox.maxLon.toFixed(2),
  };
}
