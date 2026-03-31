import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSetAtom } from 'jotai';
import { useMapStore } from '../../stores/map-store';
import { getLayerAtom } from '../../stores/layer-atoms';
import type { CanonicalFeature } from '@pigeons-eye/geo-types';

// GDACS GeoJSON feed (CORS-friendly)
const GDACS_GEOJSON = 'https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH?eventlist=EQ,TC,FL,VO,WF,DR&fromDate=2024-01-01&alertlevel=Green;Orange;Red&limit=100';

// Fallback: use ReliefWeb API which has CORS support
const RELIEFWEB_ENDPOINT = 'https://api.reliefweb.int/v1/disasters?appname=pigeonseye&limit=50&fields[include][]=name&fields[include][]=country.name&fields[include][]=country.location&fields[include][]=type.name&fields[include][]=status&fields[include][]=date.created&filter[field]=status&filter[value]=current';

function normalizeReliefWeb(raw: any): CanonicalFeature[] {
  const data = raw?.data ?? [];
  return data
    .map((item: any) => {
      const fields = item.fields ?? {};
      const countries = fields.country ?? [];
      const firstCountry = countries[0];
      const location = firstCountry?.location;

      if (!location) return null;

      return {
        type: 'Feature' as const,
        geometry: {
          type: 'Point' as const,
          coordinates: [location.lon, location.lat],
        },
        properties: {
          _source: 'reliefweb',
          _layer: 'disasters',
          _ts: Date.now(),
          _ttl: 86400,
          title: fields.name ?? '',
          event_type: (fields.type ?? []).map((t: any) => t.name).join(', '),
          severity: 'unknown',
          country: countries.map((c: any) => c.name).join(', '),
          description: '',
          link: `https://reliefweb.int/disaster/${item.id}`,
          entity_id: String(item.id),
        },
      };
    })
    .filter(Boolean) as CanonicalFeature[];
}

export function DisasterDataLoader() {
  const active = useMapStore((s) => s.activeLayers.has('disasters'));
  const setData = useSetAtom(getLayerAtom('disasters'));

  const query = useQuery({
    queryKey: ['layer-data', 'disasters'],
    queryFn: async () => {
      const res = await fetch(RELIEFWEB_ENDPOINT);
      if (!res.ok) throw new Error(`Disasters fetch failed: ${res.status}`);
      const json = await res.json();
      const features = normalizeReliefWeb(json);
      return { type: 'FeatureCollection' as const, features };
    },
    enabled: active,
    refetchInterval: 300_000, // 5 min
    staleTime: 150_000,
  });

  useEffect(() => {
    if (query.data) setData(query.data);
  }, [query.data, setData]);

  return null;
}
