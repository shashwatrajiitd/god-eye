import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSetAtom } from 'jotai';
import { useMapStore } from '../../stores/map-store';
import { getLayerAtom } from '../../stores/layer-atoms';
import { useViewportBBox } from '../../hooks/useViewportBBox';

// Natural Earth country boundaries via public GeoJSON (simplified at different zoom levels)
const NE_110M = 'https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson';
// Lighter weight: just country centroids with ISO codes at low zoom
const NE_SIMPLE = 'https://d2ad6b4ur7yvpq.cloudfront.net/naturalearth-3.3.0/ne_110m_admin_0_countries.geojson';

export function AdminBoundariesDataLoader() {
  const active = useMapStore((s) => s.activeLayers.has('admin_boundaries'));
  const { zoom } = useViewportBBox();
  const setData = useSetAtom(getLayerAtom('admin_boundaries'));

  const query = useQuery({
    queryKey: ['layer-data', 'admin_boundaries'],
    queryFn: async () => {
      // Use simplified 110m boundaries -- they're lightweight and sufficient
      const res = await fetch(NE_SIMPLE);
      if (!res.ok) throw new Error(`Admin boundaries fetch failed: ${res.status}`);
      const geojson = await res.json();
      // Tag each feature with canonical properties
      const features = (geojson.features ?? []).map((f: any) => ({
        ...f,
        properties: {
          ...f.properties,
          _source: 'natural_earth',
          _layer: 'admin_boundaries',
          _ts: Date.now(),
          _ttl: 86400 * 90,
          entity_id: f.properties?.iso_a3 ?? f.properties?.NAME ?? '',
          name: f.properties?.name ?? f.properties?.NAME ?? '',
        },
      }));
      return { type: 'FeatureCollection' as const, features };
    },
    enabled: active,
    staleTime: Infinity, // static data
  });

  useEffect(() => {
    if (query.data) setData(query.data as any);
  }, [query.data, setData]);

  return null;
}
