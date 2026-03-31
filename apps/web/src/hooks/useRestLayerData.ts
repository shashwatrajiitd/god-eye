import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSetAtom } from 'jotai';
import type { CanonicalFeatureCollection, CanonicalFeature } from '@pigeons-eye/geo-types';
import { getLayerAtom } from '../stores/layer-atoms';

interface UseRestLayerDataOptions {
  layerId: string;
  endpoint: string;
  enabled: boolean;
  refetchInterval?: number;
  normalize?: (rawFeature: any) => CanonicalFeature;
}

export function useRestLayerData({
  layerId,
  endpoint,
  enabled,
  refetchInterval = 60_000,
  normalize,
}: UseRestLayerDataOptions) {
  const setData = useSetAtom(getLayerAtom(layerId));

  const query = useQuery({
    queryKey: ['layer-data', layerId],
    queryFn: async (): Promise<CanonicalFeatureCollection> => {
      const res = await fetch(endpoint);
      if (!res.ok) throw new Error(`Failed to fetch ${layerId}: ${res.status}`);
      const json = await res.json();

      if (normalize && json.features) {
        return {
          type: 'FeatureCollection',
          features: json.features.map(normalize),
        };
      }

      return json as CanonicalFeatureCollection;
    },
    enabled,
    refetchInterval,
    staleTime: refetchInterval / 2,
  });

  useEffect(() => {
    if (query.data) {
      setData(query.data);
    }
  }, [query.data, setData]);

  return query;
}
