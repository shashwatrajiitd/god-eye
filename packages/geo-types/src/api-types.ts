import type { CanonicalFeatureCollection } from './canonical-envelope.js';

// Layer API
export interface LayerMetadata {
  id: string;
  label: string;
  category: string;
  source: string;
  updateFrequency: string;
  description: string;
  enabled: boolean;
}

export interface LayerListResponse {
  layers: LayerMetadata[];
}

export interface FeaturesResponse {
  layer: string;
  data: CanonicalFeatureCollection;
  total: number;
}

// Analytics API
export interface HeatmapRequest {
  layer: string;
  bbox: [number, number, number, number];
  resolution: number;
  timeRange?: { start: string; end: string };
}

export interface HeatmapCell {
  h3Index: string;
  count: number;
  lat: number;
  lng: number;
}

export interface HeatmapResponse {
  cells: HeatmapCell[];
  resolution: number;
  total: number;
}

export interface TimeseriesRequest {
  layer: string;
  entityId: string;
  metric: string;
  timeRange: { start: string; end: string };
  interval: string;
}

export interface TimeseriesPoint {
  time: string;
  value: number;
}

export interface TimeseriesResponse {
  points: TimeseriesPoint[];
  metric: string;
}

// Search API
export interface SearchResult {
  type: 'entity' | 'location';
  id: string;
  label: string;
  layer?: string;
  coordinates: [number, number];
  properties?: Record<string, unknown>;
}

export interface SearchResponse {
  results: SearchResult[];
  total: number;
}
