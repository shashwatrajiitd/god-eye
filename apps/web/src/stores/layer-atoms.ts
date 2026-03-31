import { atom } from 'jotai';
import type { CanonicalFeatureCollection } from '@pigeons-eye/geo-types';

const emptyCollection: CanonicalFeatureCollection = {
  type: 'FeatureCollection',
  features: [],
};

// Per-layer data atoms
const layerDataStore = new Map<string, ReturnType<typeof atom<CanonicalFeatureCollection>>>();

export function getLayerAtom(layerId: string) {
  if (!layerDataStore.has(layerId)) {
    layerDataStore.set(layerId, atom<CanonicalFeatureCollection>({ ...emptyCollection }));
  }
  return layerDataStore.get(layerId)!;
}
