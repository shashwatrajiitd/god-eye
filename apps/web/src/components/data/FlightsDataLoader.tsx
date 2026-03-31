import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSetAtom } from 'jotai';
import { useMapStore } from '../../stores/map-store';
import { getLayerAtom } from '../../stores/layer-atoms';
import { useViewportBBox, bboxToOpenSkyParams } from '../../hooks/useViewportBBox';
import type { CanonicalFeature } from '@pigeons-eye/geo-types';

// OpenSky REST API -- free, CORS-friendly, supports bbox filtering
const OPENSKY_BASE = 'https://opensky-network.org/api/states/all';

function normalizeOpenSky(data: any): CanonicalFeature[] {
  const states = data?.states ?? [];
  return states
    .map((s: any[]) => {
      const lon = s[5];
      const lat = s[6];
      if (lon == null || lat == null) return null;

      return {
        type: 'Feature' as const,
        geometry: {
          type: 'Point' as const,
          coordinates: [lon, lat],
        },
        properties: {
          _source: 'opensky',
          _layer: 'flights',
          _ts: Date.now(),
          _ttl: 15,
          icao24: s[0] ?? '',
          callsign: (s[1] ?? '').trim(),
          origin_country: s[2] ?? '',
          time_position: s[3],
          last_contact: s[4],
          longitude: lon,
          latitude: lat,
          baro_altitude: s[7] ?? 0,
          on_ground: s[8] ?? false,
          velocity: s[9] ?? 0,
          true_track: s[10] ?? 0,
          heading: s[10] ?? 0,
          vertical_rate: s[11] ?? 0,
          geo_altitude: s[13] ?? 0,
          squawk: s[14] ?? '',
          altitude: s[13] ?? s[7] ?? 0,
          entity_id: s[0] ?? '',
        },
      };
    })
    .filter(Boolean) as CanonicalFeature[];
}

export function FlightsDataLoader() {
  const active = useMapStore((s) => s.activeLayers.has('flights'));
  const { bbox, zoom, pollInterval } = useViewportBBox();
  const setData = useSetAtom(getLayerAtom('flights'));
  const lastFetchRef = useRef<string>('');

  // Build URL with bbox when zoomed in, global when zoomed out
  const bboxParams = bboxToOpenSkyParams(bbox);
  const useGlobal = zoom < 3;
  const url = useGlobal
    ? OPENSKY_BASE
    : `${OPENSKY_BASE}?lamin=${bboxParams.lamin}&lomin=${bboxParams.lomin}&lamax=${bboxParams.lamax}&lomax=${bboxParams.lomax}`;

  // Debounce bbox changes to avoid hammering the API
  const stableBBoxKey = useGlobal
    ? 'global'
    : `${Math.round(bbox.minLat)},${Math.round(bbox.minLon)},${Math.round(bbox.maxLat)},${Math.round(bbox.maxLon)}`;

  const query = useQuery({
    queryKey: ['layer-data', 'flights', stableBBoxKey],
    queryFn: async () => {
      const res = await fetch(url);
      if (!res.ok) {
        // OpenSky rate limits aggressively -- fall back gracefully
        if (res.status === 429) {
          console.warn('OpenSky rate limited, will retry');
          throw new Error('Rate limited');
        }
        throw new Error(`Flights fetch failed: ${res.status}`);
      }
      const json = await res.json();
      return normalizeOpenSky(json);
    },
    enabled: active,
    refetchInterval: Math.max(pollInterval, 10_000), // OpenSky min 10s
    staleTime: 8_000,
    retry: 2,
    retryDelay: 5000,
  });

  useEffect(() => {
    if (query.data && query.data.length > 0) {
      setData({ type: 'FeatureCollection', features: query.data });
    }
  }, [query.data, setData]);

  return null;
}
