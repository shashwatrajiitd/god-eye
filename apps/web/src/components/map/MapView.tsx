import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { MapboxOverlay } from '@deck.gl/mapbox';
import { useMapStore } from '../../stores/map-store';
import { MAP_BOUNDS } from '../../lib/constants';
import { DeckOverlay } from './DeckOverlay';
import { EarthquakeDataLoader } from '../data/EarthquakeDataLoader';
import { WeatherForecastDataLoader } from '../data/WeatherDataLoader';
import { DisasterDataLoader } from '../data/DisasterDataLoader';
import { AqiDataLoader } from '../data/AqiDataLoader';
import { FiresDataLoader } from '../data/FiresDataLoader';
import { FlightsDataLoader } from '../data/FlightsDataLoader';
import { PopulationDataLoader } from '../data/PopulationDataLoader';
import { AdminBoundariesDataLoader } from '../data/AdminBoundariesDataLoader';
import { RealtimeDataLoader } from '../data/RealtimeDataLoader';

// Operational Dark style using CARTO Dark Matter (free, no API key)
const DARK_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  name: 'Operational Dark',
  sources: {
    'carto-dark': {
      type: 'raster',
      tiles: [
        'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
        'https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
        'https://c.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
      ],
      tileSize: 256,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
      maxzoom: 20,
    },
  },
  layers: [
    {
      id: 'background',
      type: 'background',
      paint: { 'background-color': '#0a0c0f' },
    },
    {
      id: 'carto-dark-layer',
      type: 'raster',
      source: 'carto-dark',
      paint: {
        'raster-opacity': 1,
        'raster-brightness-max': 0.85,
        'raster-contrast': 0.1,
        'raster-saturation': -0.3,
      },
    },
  ],
};

export function MapView() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [deckOverlay, setDeckOverlay] = useState<MapboxOverlay | null>(null);
  const setViewport = useMapStore((s) => s.setViewport);
  const selectEntity = useMapStore((s) => s.selectEntity);

  useEffect(() => {
    if (!mapContainer.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: DARK_STYLE,
      center: [0, 20],
      zoom: 2.5,
      minZoom: MAP_BOUNDS.minZoom,
      maxZoom: MAP_BOUNDS.maxZoom,
      attributionControl: false,
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left');

    const overlay = new MapboxOverlay({
      interleaved: true,
      layers: [],
      onClick: (info: any) => {
        if (info.object) {
          selectEntity(info.object, info.layer?.id?.split('-')[0] ?? null);
        }
      },
    });
    map.addControl(overlay as unknown as maplibregl.IControl);
    setDeckOverlay(overlay);

    map.on('moveend', () => {
      const center = map.getCenter();
      setViewport({
        latitude: center.lat,
        longitude: center.lng,
        zoom: map.getZoom(),
        bearing: map.getBearing(),
        pitch: map.getPitch(),
      });
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      setDeckOverlay(null);
    };
  }, [setViewport, selectEntity]);

  return (
    <>
      <div ref={mapContainer} style={{ width: '100%', height: '100%' }} />
      <DeckOverlay deckOverlay={deckOverlay} />
      <EarthquakeDataLoader />
      <WeatherForecastDataLoader />
      <DisasterDataLoader />
      <AqiDataLoader />
      <FiresDataLoader />
      <FlightsDataLoader />
      <PopulationDataLoader />
      <AdminBoundariesDataLoader />
      <RealtimeDataLoader />
    </>
  );
}
