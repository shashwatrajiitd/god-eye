import { useEffect, useRef, useCallback } from 'react';
import { useSetAtom } from 'jotai';
import type { CanonicalFeature, CanonicalFeatureCollection, ServerMessage } from '@pigeons-eye/geo-types';
import { getLayerAtom } from '../stores/layer-atoms';
import { useWebSocket } from './useWebSocket';

interface UseRealtimeLayerDataOptions {
  layerId: string;
  wsTopic: string;
  enabled: boolean;
  maxFeatures?: number;
}

export function useRealtimeLayerData({
  layerId,
  wsTopic,
  enabled,
  maxFeatures = 10000,
}: UseRealtimeLayerDataOptions) {
  const { subscribe, unsubscribe, onMessage, connected } = useWebSocket();
  const setData = useSetAtom(getLayerAtom(layerId));
  const featuresRef = useRef<Map<string, CanonicalFeature>>(new Map());

  const handleMessage = useCallback(
    (msg: ServerMessage) => {
      if (msg.type === 'feature_update' && msg.layer === layerId) {
        const feature = msg.data as unknown as CanonicalFeature;
        const entityId = feature.properties?.entity_id as string || `${Date.now()}`;
        featuresRef.current.set(entityId, feature);

        // Enforce max features limit (evict oldest)
        if (featuresRef.current.size > maxFeatures) {
          const firstKey = featuresRef.current.keys().next().value;
          if (firstKey !== undefined) featuresRef.current.delete(firstKey);
        }

        const collection: CanonicalFeatureCollection = {
          type: 'FeatureCollection',
          features: Array.from(featuresRef.current.values()),
        };
        setData(collection);
      }
    },
    [layerId, maxFeatures, setData]
  );

  useEffect(() => {
    if (!enabled) return;
    const unsub = onMessage(handleMessage);
    subscribe([wsTopic]);

    return () => {
      unsub();
      unsubscribe([wsTopic]);
    };
  }, [enabled, wsTopic, subscribe, unsubscribe, onMessage, handleMessage]);

  return { connected };
}
