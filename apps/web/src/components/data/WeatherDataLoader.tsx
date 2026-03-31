import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSetAtom } from 'jotai';
import { useMapStore } from '../../stores/map-store';
import { getLayerAtom } from '../../stores/layer-atoms';
import type { CanonicalFeature } from '@pigeons-eye/geo-types';

// Grid of major cities -- matches the ingestion service connector
const GRID_POINTS = [
  { lat: 40.71, lon: -74.01, city: 'New York' },
  { lat: 51.51, lon: -0.13, city: 'London' },
  { lat: 48.86, lon: 2.35, city: 'Paris' },
  { lat: 35.68, lon: 139.69, city: 'Tokyo' },
  { lat: 28.61, lon: 77.21, city: 'New Delhi' },
  { lat: -33.87, lon: 151.21, city: 'Sydney' },
  { lat: 55.76, lon: 37.62, city: 'Moscow' },
  { lat: -23.55, lon: -46.63, city: 'São Paulo' },
  { lat: 30.04, lon: 31.24, city: 'Cairo' },
  { lat: 39.90, lon: 116.40, city: 'Beijing' },
  { lat: 37.57, lon: 126.98, city: 'Seoul' },
  { lat: 1.35, lon: 103.82, city: 'Singapore' },
  { lat: 19.43, lon: -99.13, city: 'Mexico City' },
  { lat: 41.01, lon: 28.98, city: 'Istanbul' },
  { lat: -1.29, lon: 36.82, city: 'Nairobi' },
  { lat: 34.05, lon: -118.24, city: 'Los Angeles' },
  { lat: 52.52, lon: 13.40, city: 'Berlin' },
  { lat: 25.20, lon: 55.27, city: 'Dubai' },
  { lat: -34.60, lon: -58.38, city: 'Buenos Aires' },
  { lat: 13.76, lon: 100.50, city: 'Bangkok' },
];

const lats = GRID_POINTS.map((p) => p.lat).join(',');
const lons = GRID_POINTS.map((p) => p.lon).join(',');
const ENDPOINT = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation,weather_code&timezone=auto`;

function normalizeWeatherResponse(raw: any): CanonicalFeature[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item: any, i: number) => ({
    type: 'Feature' as const,
    geometry: {
      type: 'Point' as const,
      coordinates: [item.longitude ?? GRID_POINTS[i].lon, item.latitude ?? GRID_POINTS[i].lat],
    },
    properties: {
      _source: 'open_meteo',
      _layer: 'weather_forecast',
      _ts: Date.now(),
      _ttl: 900,
      city: GRID_POINTS[i]?.city ?? '',
      temperature_c: item.current?.temperature_2m ?? 0,
      humidity_pct: item.current?.relative_humidity_2m ?? 0,
      wind_speed_kmh: item.current?.wind_speed_10m ?? 0,
      precipitation_mm: item.current?.precipitation ?? 0,
      weather_code: item.current?.weather_code ?? 0,
      entity_id: `${item.latitude}_${item.longitude}`,
    },
  }));
}

export function WeatherForecastDataLoader() {
  const active = useMapStore((s) => s.activeLayers.has('weather_forecast'));
  const setData = useSetAtom(getLayerAtom('weather_forecast'));

  const query = useQuery({
    queryKey: ['layer-data', 'weather_forecast'],
    queryFn: async () => {
      const res = await fetch(ENDPOINT);
      if (!res.ok) throw new Error(`Weather fetch failed: ${res.status}`);
      const json = await res.json();
      const features = normalizeWeatherResponse(json);
      return { type: 'FeatureCollection' as const, features };
    },
    enabled: active,
    refetchInterval: 900_000,
    staleTime: 450_000,
  });

  useEffect(() => {
    if (query.data) setData(query.data);
  }, [query.data, setData]);

  return null;
}
