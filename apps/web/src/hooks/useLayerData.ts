import { useAtom } from 'jotai';
import type { CanonicalFeatureCollection } from '@pigeons-eye/geo-types';
import { getLayerAtom } from '../stores/layer-atoms';

export function useLayerData(layerId: string): [CanonicalFeatureCollection, (data: CanonicalFeatureCollection) => void] {
  return useAtom(getLayerAtom(layerId));
}
