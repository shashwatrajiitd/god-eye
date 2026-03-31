import { ScatterplotLayer } from '@deck.gl/layers';
import { LayerCategory, type LayerPlugin, type CanonicalFeatureCollection, type LayerOptions } from '@pigeons-eye/geo-types';

function getTempColor(tempC: number): [number, number, number, number] {
  if (tempC < -10) return [59, 130, 246, 200];     // blue-500
  if (tempC < 0) return [96, 165, 250, 200];       // blue-400
  if (tempC < 10) return [56, 189, 248, 200];      // sky-400
  if (tempC < 20) return [34, 197, 94, 200];       // green-500
  if (tempC < 30) return [250, 204, 21, 200];      // yellow-400
  if (tempC < 40) return [251, 146, 60, 200];      // orange-400
  return [239, 68, 68, 200];                         // red-500
}

const WeatherForecastPlugin: LayerPlugin = {
  id: 'weather_forecast',
  label: 'Weather Forecast',
  category: LayerCategory.Weather,
  icon: 'M6.76 4.84l-1.8-1.79-1.41 1.41 1.79 1.79 1.42-1.41zM4 10.5H1v2h3v-2zm9-9.95h-2V3.5h2V.55z',
  defaultVisible: false,
  zIndex: 25,

  buildDeckLayer(data: CanonicalFeatureCollection, options: LayerOptions) {
    return new ScatterplotLayer({
      id: 'weather-forecast-layer',
      data: data.features,
      pickable: true,
      opacity: options.opacity,
      stroked: true,
      filled: true,
      radiusMinPixels: 12,
      radiusMaxPixels: 40,
      lineWidthMinPixels: 2,
      getPosition: (d: any) => d.geometry.coordinates,
      getRadius: 50000,
      getFillColor: (d: any) => getTempColor(d.properties?.temperature_c ?? 20),
      getLineColor: [255, 255, 255, 80],
      updateTriggers: {
        getFillColor: [data.features.length],
      },
    });
  },
};

export default WeatherForecastPlugin;
