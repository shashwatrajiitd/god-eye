import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSetAtom } from 'jotai';
import { useMapStore } from '../../stores/map-store';
import { getLayerAtom } from '../../stores/layer-atoms';
import { useViewportBBox } from '../../hooks/useViewportBBox';
import type { CanonicalFeature } from '@pigeons-eye/geo-types';

// Adaptive USGS endpoints: more data when zoomed in
const USGS_FEEDS: Record<string, string> = {
  all_day: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson',
  all_week: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_week.geojson',
  significant_month: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/significant_month.geojson',
  '4.5_day': 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson',
  '2.5_day': 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson',
  '1.0_day': 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/1.0_day.geojson',
  all_hour: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_hour.geojson',
  all_week_all: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_week.geojson',
};

function normalizeUSGSFeature(raw: any): CanonicalFeature {
  return {
    type: 'Feature',
    geometry: {
      type: 'Point',
      coordinates: raw.geometry.coordinates,
    },
    properties: {
      _source: 'usgs',
      _layer: 'earthquakes',
      _ts: raw.properties.time,
      _ttl: 86400,
      magnitude: raw.properties.mag,
      depth_km: raw.geometry.coordinates[2],
      place: raw.properties.place,
      time: raw.properties.time,
      type: raw.properties.type,
      status: raw.properties.status,
      tsunami: raw.properties.tsunami,
      sig: raw.properties.sig,
      url: raw.properties.url,
      entity_id: raw.id,
    },
  };
}

export function EarthquakeDataLoader() {
  const active = useMapStore((s) => s.activeLayers.has('earthquakes'));
  const { zoom, bbox, pollInterval } = useViewportBBox();
  const setData = useSetAtom(getLayerAtom('earthquakes'));

  // Adaptive feed selection based on zoom level
  // Zoomed out: show only significant / M4.5+ quakes (less clutter)
  // Zoomed in: show ALL quakes for the past week (higher density)
  let feedUrl: string;
  if (zoom >= 7) feedUrl = USGS_FEEDS.all_week;         // All quakes, full week
  else if (zoom >= 5) feedUrl = USGS_FEEDS.all_day;     // All quakes, 24h
  else if (zoom >= 3) feedUrl = USGS_FEEDS['2.5_day'];  // M2.5+, 24h
  else feedUrl = USGS_FEEDS['4.5_day'];                  // M4.5+, 24h

  const query = useQuery({
    queryKey: ['layer-data', 'earthquakes', feedUrl],
    queryFn: async () => {
      const res = await fetch(feedUrl);
      if (!res.ok) throw new Error(`USGS fetch failed: ${res.status}`);
      const json = await res.json();
      const allFeatures: CanonicalFeature[] = (json.features ?? []).map(normalizeUSGSFeature);

      // Filter to viewport bbox when zoomed in
      if (zoom >= 5) {
        return {
          type: 'FeatureCollection' as const,
          features: allFeatures.filter((f) => {
            const coords = f.geometry.coordinates as number[];
            const lon = coords[0];
            const lat = coords[1];
            return lon >= bbox.minLon && lon <= bbox.maxLon && lat >= bbox.minLat && lat <= bbox.maxLat;
          }),
        };
      }

      return { type: 'FeatureCollection' as const, features: allFeatures };
    },
    enabled: active,
    refetchInterval: Math.min(pollInterval, 60_000),
    staleTime: 30_000,
  });

  useEffect(() => {
    if (query.data) setData(query.data);
  }, [query.data, setData]);

  return null;
}
