import { useMapStore } from '../../stores/map-store';
import { useRealtimeLayerData } from '../../hooks/useRealtimeLayerData';

// Each WS-backed layer gets its own loader component

function FlightsLoader() {
  const active = useMapStore((s) => s.activeLayers.has('flights'));
  useRealtimeLayerData({ layerId: 'flights', wsTopic: 'raw.flights.positions', enabled: active });
  return null;
}

function DisastersLoader() {
  const active = useMapStore((s) => s.activeLayers.has('disasters'));
  useRealtimeLayerData({ layerId: 'disasters', wsTopic: 'raw.disasters.events', enabled: active });
  return null;
}

function AqiLoader() {
  const active = useMapStore((s) => s.activeLayers.has('aqi'));
  useRealtimeLayerData({ layerId: 'aqi', wsTopic: 'raw.aqi.sensors', enabled: active });
  return null;
}

function FiresLoader() {
  const active = useMapStore((s) => s.activeLayers.has('fires'));
  useRealtimeLayerData({ layerId: 'fires', wsTopic: 'raw.fires.active', enabled: active });
  return null;
}

function WeatherForecastLoader() {
  const active = useMapStore((s) => s.activeLayers.has('weather_forecast'));
  useRealtimeLayerData({ layerId: 'weather_forecast', wsTopic: 'raw.weather.forecast', enabled: active });
  return null;
}

function MaritimeLoader() {
  const active = useMapStore((s) => s.activeLayers.has('ais'));
  useRealtimeLayerData({ layerId: 'ais', wsTopic: 'raw.ais.vessels', enabled: active });
  return null;
}

function DiseaseLoader() {
  const active = useMapStore((s) => s.activeLayers.has('disease_outbreaks'));
  useRealtimeLayerData({ layerId: 'disease_outbreaks', wsTopic: 'raw.disease.outbreaks', enabled: active });
  return null;
}

export function RealtimeDataLoader() {
  return (
    <>
      <FlightsLoader />
      <DisastersLoader />
      <AqiLoader />
      <FiresLoader />
      <WeatherForecastLoader />
      <MaritimeLoader />
      <DiseaseLoader />
    </>
  );
}
