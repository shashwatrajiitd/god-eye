import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSetAtom } from 'jotai';
import { useMapStore } from '../../stores/map-store';
import { getLayerAtom } from '../../stores/layer-atoms';
import { useViewportBBox } from '../../hooks/useViewportBBox';
import type { CanonicalFeature } from '@pigeons-eye/geo-types';

// Use the World Cities / GeoNames API for population data
// This provides city-level population which we render as graduated circles
const GEONAMES_SEARCH = 'https://secure.geonames.org/searchJSON';
const GEONAMES_USER = 'pigeonseye_demo'; // free demo account

// Major world cities with population data as fallback
const MAJOR_CITIES = [
  { name: 'Tokyo', lat: 35.68, lon: 139.69, pop: 37400000 },
  { name: 'Delhi', lat: 28.61, lon: 77.21, pop: 32900000 },
  { name: 'Shanghai', lat: 31.23, lon: 121.47, pop: 29200000 },
  { name: 'São Paulo', lat: -23.55, lon: -46.63, pop: 22400000 },
  { name: 'Mexico City', lat: 19.43, lon: -99.13, pop: 21800000 },
  { name: 'Cairo', lat: 30.04, lon: 31.24, pop: 21300000 },
  { name: 'Dhaka', lat: 23.81, lon: 90.41, pop: 21000000 },
  { name: 'Mumbai', lat: 19.08, lon: 72.88, pop: 20700000 },
  { name: 'Beijing', lat: 39.90, lon: 116.40, pop: 20400000 },
  { name: 'Osaka', lat: 34.69, lon: 135.50, pop: 19100000 },
  { name: 'New York', lat: 40.71, lon: -74.01, pop: 18800000 },
  { name: 'Karachi', lat: 24.86, lon: 67.01, pop: 16100000 },
  { name: 'Chongqing', lat: 29.56, lon: 106.55, pop: 16000000 },
  { name: 'Istanbul', lat: 41.01, lon: 28.98, pop: 15600000 },
  { name: 'Buenos Aires', lat: -34.60, lon: -58.38, pop: 15400000 },
  { name: 'Kolkata', lat: 22.57, lon: 88.36, pop: 15100000 },
  { name: 'Lagos', lat: 6.52, lon: 3.38, pop: 14900000 },
  { name: 'Kinshasa', lat: -4.32, lon: 15.31, pop: 14300000 },
  { name: 'Manila', lat: 14.60, lon: 120.98, pop: 14200000 },
  { name: 'Tianjin', lat: 39.14, lon: 117.18, pop: 13600000 },
  { name: 'Guangzhou', lat: 23.13, lon: 113.26, pop: 13500000 },
  { name: 'Rio de Janeiro', lat: -22.91, lon: -43.17, pop: 13400000 },
  { name: 'Lahore', lat: 31.55, lon: 74.35, pop: 13100000 },
  { name: 'Bangalore', lat: 12.97, lon: 77.59, pop: 12800000 },
  { name: 'Shenzhen', lat: 22.54, lon: 114.06, pop: 12600000 },
  { name: 'Moscow', lat: 55.76, lon: 37.62, pop: 12500000 },
  { name: 'Chennai', lat: 13.08, lon: 80.27, pop: 11500000 },
  { name: 'Bogotá', lat: 4.71, lon: -74.07, pop: 11300000 },
  { name: 'Paris', lat: 48.86, lon: 2.35, pop: 11000000 },
  { name: 'Jakarta', lat: -6.21, lon: 106.85, pop: 10900000 },
  { name: 'Lima', lat: -12.05, lon: -77.04, pop: 10700000 },
  { name: 'Bangkok', lat: 13.76, lon: 100.50, pop: 10500000 },
  { name: 'Hyderabad', lat: 17.38, lon: 78.49, pop: 10300000 },
  { name: 'Seoul', lat: 37.57, lon: 126.98, pop: 9900000 },
  { name: 'Nagoya', lat: 35.18, lon: 136.91, pop: 9500000 },
  { name: 'London', lat: 51.51, lon: -0.13, pop: 9500000 },
  { name: 'Chengdu', lat: 30.57, lon: 104.07, pop: 9100000 },
  { name: 'Tehran', lat: 35.69, lon: 51.39, pop: 9000000 },
  { name: 'Nanjing', lat: 32.06, lon: 118.80, pop: 8800000 },
  { name: 'Ho Chi Minh City', lat: 10.82, lon: 106.63, pop: 8600000 },
  { name: 'Luanda', lat: -8.84, lon: 13.23, pop: 8400000 },
  { name: 'Wuhan', lat: 30.59, lon: 114.31, pop: 8300000 },
  { name: 'Ahmedabad', lat: 23.02, lon: 72.57, pop: 8200000 },
  { name: 'Kuala Lumpur', lat: 3.14, lon: 101.69, pop: 8000000 },
  { name: 'Hong Kong', lat: 22.32, lon: 114.17, pop: 7500000 },
  { name: 'Hangzhou', lat: 30.27, lon: 120.15, pop: 7400000 },
  { name: 'Riyadh', lat: 24.71, lon: 46.67, pop: 7300000 },
  { name: 'Surat', lat: 21.17, lon: 72.83, pop: 7100000 },
  { name: 'Baghdad', lat: 33.34, lon: 44.37, pop: 7100000 },
  { name: 'Santiago', lat: -33.45, lon: -70.67, pop: 6900000 },
  { name: 'Pune', lat: 18.52, lon: 73.86, pop: 6800000 },
  { name: 'Madrid', lat: 40.42, lon: -3.70, pop: 6600000 },
  { name: 'Toronto', lat: 43.65, lon: -79.38, pop: 6300000 },
  { name: 'Dar es Salaam', lat: -6.79, lon: 39.28, pop: 6200000 },
  { name: 'Johannesburg', lat: -26.20, lon: 28.05, pop: 6100000 },
  { name: 'Khartoum', lat: 15.50, lon: 32.56, pop: 5800000 },
  { name: 'Nairobi', lat: -1.29, lon: 36.82, pop: 5400000 },
  { name: 'Singapore', lat: 1.35, lon: 103.82, pop: 5300000 },
  { name: 'Berlin', lat: 52.52, lon: 13.40, pop: 3600000 },
  { name: 'Sydney', lat: -33.87, lon: 151.21, pop: 5300000 },
  { name: 'Los Angeles', lat: 34.05, lon: -118.24, pop: 12400000 },
  { name: 'Chicago', lat: 41.88, lon: -87.63, pop: 8900000 },
];

function citiesToFeatures(cities: typeof MAJOR_CITIES, bbox?: { minLon: number; minLat: number; maxLon: number; maxLat: number }): CanonicalFeature[] {
  let filtered = cities;
  if (bbox) {
    filtered = cities.filter(
      (c) => c.lon >= bbox.minLon && c.lon <= bbox.maxLon && c.lat >= bbox.minLat && c.lat <= bbox.maxLat
    );
  }
  return filtered.map((c) => ({
    type: 'Feature' as const,
    geometry: {
      type: 'Point' as const,
      coordinates: [c.lon, c.lat],
    },
    properties: {
      _source: 'worldpop',
      _layer: 'population',
      _ts: Date.now(),
      _ttl: 86400,
      city: c.name,
      population: c.pop,
      population_millions: +(c.pop / 1_000_000).toFixed(1),
      density_class: c.pop > 15_000_000 ? 'mega' : c.pop > 5_000_000 ? 'major' : 'large',
      entity_id: c.name,
    },
  }));
}

export function PopulationDataLoader() {
  const active = useMapStore((s) => s.activeLayers.has('population'));
  const { bbox, zoom } = useViewportBBox();
  const setData = useSetAtom(getLayerAtom('population'));

  // When zoomed in beyond z5, try to fetch more granular city data from GeoNames
  const useDetailed = zoom >= 5;
  const bboxKey = useDetailed
    ? `${Math.round(bbox.minLat * 2)},${Math.round(bbox.minLon * 2)},${Math.round(bbox.maxLat * 2)},${Math.round(bbox.maxLon * 2)}`
    : 'global';

  const query = useQuery({
    queryKey: ['layer-data', 'population', bboxKey],
    queryFn: async () => {
      if (useDetailed) {
        // Try GeoNames for granular cities in viewport
        try {
          const url = `${GEONAMES_SEARCH}?south=${bbox.minLat.toFixed(2)}&north=${bbox.maxLat.toFixed(2)}&west=${bbox.minLon.toFixed(2)}&east=${bbox.maxLon.toFixed(2)}&maxRows=200&cities=cities5000&orderby=population&username=${GEONAMES_USER}`;
          const res = await fetch(url);
          if (res.ok) {
            const json = await res.json();
            const cities = (json.geonames ?? []).map((g: any) => ({
              name: g.name,
              lat: parseFloat(g.lat),
              lon: parseFloat(g.lng),
              pop: parseInt(g.population) || 0,
            }));
            if (cities.length > 0) {
              return { type: 'FeatureCollection' as const, features: citiesToFeatures(cities) };
            }
          }
        } catch {
          // Fall through to static data
        }
      }
      // Fallback: static major cities
      const features = citiesToFeatures(MAJOR_CITIES, useDetailed ? bbox : undefined);
      return { type: 'FeatureCollection' as const, features };
    },
    enabled: active,
    refetchInterval: useDetailed ? 0 : 0, // Static data, refetch on viewport change only
    staleTime: 300_000,
  });

  useEffect(() => {
    if (query.data) setData(query.data);
  }, [query.data, setData]);

  return null;
}
