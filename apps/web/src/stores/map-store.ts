import { create } from 'zustand';
import type { CanonicalFeature } from '@pigeons-eye/geo-types';

export interface ViewportState {
  latitude: number;
  longitude: number;
  zoom: number;
  bearing: number;
  pitch: number;
}

export interface LayerOptions {
  opacity: number;
  visible: boolean;
  filters?: Record<string, unknown>;
}

export interface TimeRange {
  start: number;
  end: number;
  isLive: boolean;
}

interface MapState {
  viewport: ViewportState;
  activeLayers: Set<string>;
  layerOptions: Map<string, LayerOptions>;
  selectedEntity: CanonicalFeature | null;
  selectedLayerId: string | null;
  timeRange: TimeRange;
  sidePanelCollapsed: boolean;
  detailPanelOpen: boolean;

  setViewport: (viewport: Partial<ViewportState>) => void;
  toggleLayer: (layerId: string) => void;
  setLayerOpacity: (layerId: string, opacity: number) => void;
  selectEntity: (feature: CanonicalFeature | null, layerId: string | null) => void;
  setTimeRange: (timeRange: Partial<TimeRange>) => void;
  toggleSidePanel: () => void;
  closeDetailPanel: () => void;
}

export const useMapStore = create<MapState>((set) => ({
  viewport: {
    latitude: 20,
    longitude: 0,
    zoom: 2.5,
    bearing: 0,
    pitch: 0,
  },
  activeLayers: new Set<string>(['earthquakes', 'weather_forecast', 'disasters', 'fires', 'flights', 'population']),
  layerOptions: new Map<string, LayerOptions>([
    ['earthquakes', { opacity: 1, visible: true }],
    ['weather_forecast', { opacity: 0.8, visible: true }],
    ['disasters', { opacity: 1, visible: true }],
    ['fires', { opacity: 0.9, visible: true }],
    ['flights', { opacity: 1, visible: true }],
    ['population', { opacity: 0.7, visible: true }],
  ]),
  selectedEntity: null,
  selectedLayerId: null,
  timeRange: { start: Date.now() - 3600_000, end: Date.now(), isLive: true },
  sidePanelCollapsed: false,
  detailPanelOpen: false,

  setViewport: (partial) =>
    set((state) => ({
      viewport: { ...state.viewport, ...partial },
    })),

  toggleLayer: (layerId) =>
    set((state) => {
      const next = new Set(state.activeLayers);
      if (next.has(layerId)) {
        next.delete(layerId);
      } else {
        next.add(layerId);
      }
      if (!state.layerOptions.has(layerId)) {
        const opts = new Map(state.layerOptions);
        opts.set(layerId, { opacity: 1, visible: true });
        return { activeLayers: next, layerOptions: opts };
      }
      return { activeLayers: next };
    }),

  setLayerOpacity: (layerId, opacity) =>
    set((state) => {
      const opts = new Map(state.layerOptions);
      const current = opts.get(layerId) ?? { opacity: 1, visible: true };
      opts.set(layerId, { ...current, opacity });
      return { layerOptions: opts };
    }),

  selectEntity: (feature, layerId) =>
    set({
      selectedEntity: feature,
      selectedLayerId: layerId,
      detailPanelOpen: feature !== null,
    }),

  setTimeRange: (partial) =>
    set((state) => ({
      timeRange: { ...state.timeRange, ...partial },
    })),

  toggleSidePanel: () =>
    set((state) => ({ sidePanelCollapsed: !state.sidePanelCollapsed })),

  closeDetailPanel: () =>
    set({ detailPanelOpen: false, selectedEntity: null, selectedLayerId: null }),
}));
