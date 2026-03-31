export const DEFAULT_VIEWPORT = {
  latitude: 20,
  longitude: 0,
  zoom: 2.5,
  bearing: 0,
  pitch: 0,
} as const;

export const MAP_BOUNDS = {
  minZoom: 1.5,
  maxZoom: 20,
} as const;

export const PROTOMAPS_URL = 'https://api.protomaps.com/tiles/v4.json';
