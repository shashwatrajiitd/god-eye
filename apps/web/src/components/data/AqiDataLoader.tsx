import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSetAtom } from 'jotai';
import { useMapStore } from '../../stores/map-store';
import { getLayerAtom } from '../../stores/layer-atoms';
import { useViewportBBox } from '../../hooks/useViewportBBox';
import type { CanonicalFeature } from '@pigeons-eye/geo-types';

const OPENAQ_ENDPOINT = 'https://api.openaq.org/v2/latest';

function normalizeOpenAQ(results: any[]): CanonicalFeature[] {
  return results
    .map((item: any) => {
      const coords = item.coordinates;
      if (!coords || (coords.longitude === 0 && coords.latitude === 0)) return null;

      const measurements = item.measurements ?? [];
      const props: Record<string, unknown> = {
        _source: 'openaq',
        _layer: 'aqi',
        _ts: Date.now(),
        _ttl: 3600,
        location: item.location ?? '',
        city: item.city ?? '',
        country: item.country ?? '',
        entity_id: String(item.location ?? ''),
      };

      for (const m of measurements) {
        const param = m.parameter ?? 'unknown';
        props[`${param}_value`] = m.value ?? 0;
        props[`${param}_unit`] = m.unit ?? '';
      }

      return {
        type: 'Feature' as const,
        geometry: {
          type: 'Point' as const,
          coordinates: [coords.longitude, coords.latitude],
        },
        properties: props,
      };
    })
    .filter(Boolean) as CanonicalFeature[];
}

export function AqiDataLoader() {
  const active = useMapStore((s) => s.activeLayers.has('aqi'));
  const { bbox, zoom, pointLimit } = useViewportBBox();
  const setData = useSetAtom(getLayerAtom('aqi'));

  // Adaptive limit based on zoom
  const limit = zoom >= 7 ? 1000 : zoom >= 4 ? 500 : 200;

  // Use bbox coordinates filtering when zoomed in
  const useBBox = zoom >= 4;
  const bboxKey = useBBox
    ? `${Math.round(bbox.minLat * 2)},${Math.round(bbox.minLon * 2)},z${Math.floor(zoom)}`
    : 'global';

  const query = useQuery({
    queryKey: ['layer-data', 'aqi', bboxKey],
    queryFn: async () => {
      let url = `${OPENAQ_ENDPOINT}?limit=${limit}&sort=desc&order_by=lastUpdated`;
      if (useBBox) {
        url += `&coordinates=${bbox.minLat.toFixed(2)},${bbox.minLon.toFixed(2)},${bbox.maxLat.toFixed(2)},${bbox.maxLon.toFixed(2)}`;
      }

      const res = await fetch(url);
      if (!res.ok) throw new Error(`AQI fetch failed: ${res.status}`);
      const json = await res.json();
      const features = normalizeOpenAQ(json?.results ?? []);
      return { type: 'FeatureCollection' as const, features };
    },
    enabled: active,
    refetchInterval: 900_000,
    staleTime: 450_000,
  });

  useEffect(() => {
    if (query.data) setData(query.data);
  }, [query.data, setData]);

  return null;
}
