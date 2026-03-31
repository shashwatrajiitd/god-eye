import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSetAtom } from 'jotai';
import { useMapStore } from '../../stores/map-store';
import { getLayerAtom } from '../../stores/layer-atoms';
import { useViewportBBox } from '../../hooks/useViewportBBox';
import type { CanonicalFeature } from '@pigeons-eye/geo-types';

// NASA FIRMS WFS endpoint -- supports bbox filtering
const FIRMS_WFS_BASE = 'https://firms.modaps.eosdis.nasa.gov/mapserver/wfs';

function buildFirmsUrl(bbox: { minLon: number; minLat: number; maxLon: number; maxLat: number }, count: number) {
  const bboxStr = `${bbox.minLon},${bbox.minLat},${bbox.maxLon},${bbox.maxLat}`;
  return `${FIRMS_WFS_BASE}?SERVICE=WFS&REQUEST=GetFeature&VERSION=2.0.0&TYPENAMES=fires_viirs_snpp_24hrs&OUTPUTFORMAT=geojson&COUNT=${count}&BBOX=${bboxStr}`;
}

function normalizeFIRMS(geojson: any): CanonicalFeature[] {
  const features = geojson?.features ?? [];
  return features
    .map((f: any) => {
      const coords = f.geometry?.coordinates;
      if (!coords || coords.length < 2) return null;

      const props = f.properties ?? {};
      return {
        type: 'Feature' as const,
        geometry: {
          type: 'Point' as const,
          coordinates: [coords[0], coords[1]],
        },
        properties: {
          _source: 'nasa_firms',
          _layer: 'fires',
          _ts: Date.now(),
          _ttl: 86400,
          brightness: props.bright_ti4 ?? props.brightness ?? 0,
          confidence: props.confidence ?? '',
          frp: props.frp ?? 0,
          acq_date: props.acq_date ?? '',
          acq_time: props.acq_time ?? '',
          daynight: props.daynight ?? '',
          entity_id: `${coords[1]}_${coords[0]}_${props.acq_date ?? ''}`,
        },
      };
    })
    .filter(Boolean) as CanonicalFeature[];
}

export function FiresDataLoader() {
  const active = useMapStore((s) => s.activeLayers.has('fires'));
  const { bbox, zoom, pointLimit } = useViewportBBox();
  const setData = useSetAtom(getLayerAtom('fires'));

  // Adaptive count: more fires when zoomed in
  const count = zoom >= 7 ? 2000 : zoom >= 5 ? 1000 : 500;

  // Stabilize bbox key to avoid excessive refetches
  const bboxKey = `${Math.round(bbox.minLat)},${Math.round(bbox.minLon)},${Math.round(bbox.maxLat)},${Math.round(bbox.maxLon)},z${Math.floor(zoom)}`;

  const query = useQuery({
    queryKey: ['layer-data', 'fires', bboxKey],
    queryFn: async () => {
      const url = buildFirmsUrl(bbox, count);
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Fires fetch failed: ${res.status}`);
      const json = await res.json();
      const features = normalizeFIRMS(json);
      return { type: 'FeatureCollection' as const, features };
    },
    enabled: active,
    refetchInterval: 3600_000, // 1 hour
    staleTime: 1800_000,
  });

  useEffect(() => {
    if (query.data) setData(query.data);
  }, [query.data, setData]);

  return null;
}
