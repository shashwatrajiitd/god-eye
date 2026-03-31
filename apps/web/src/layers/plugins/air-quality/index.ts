import { ScatterplotLayer } from '@deck.gl/layers';
import { LayerCategory, type LayerPlugin, type CanonicalFeatureCollection, type LayerOptions } from '@pigeons-eye/geo-types';

// AQI color scale (US EPA breakpoints)
function getAqiColor(pm25: number): [number, number, number, number] {
  if (pm25 <= 12) return [34, 197, 94, 200];     // green - Good
  if (pm25 <= 35) return [250, 204, 21, 200];    // yellow - Moderate
  if (pm25 <= 55) return [251, 146, 60, 200];    // orange - USG
  if (pm25 <= 150) return [239, 68, 68, 200];    // red - Unhealthy
  if (pm25 <= 250) return [147, 51, 234, 200];   // purple - Very Unhealthy
  return [127, 29, 29, 200];                       // maroon - Hazardous
}

const AirQualityPlugin: LayerPlugin = {
  id: 'aqi',
  label: 'Air Quality',
  category: LayerCategory.Environment,
  icon: 'M17 7h-4v2h4c1.65 0 3 1.35 3 3s-1.35 3-3 3H7c-2.21 0-4-1.79-4-4s1.79-4 4-4h2V5H7c-3.31 0-6 2.69-6 6s2.69 6 6 6h10c2.76 0 5-2.24 5-5s-2.24-5-5-5z',
  defaultVisible: false,
  zIndex: 60,
  wsTopic: 'raw.aqi.sensors',

  buildDeckLayer(data: CanonicalFeatureCollection, options: LayerOptions) {
    return new ScatterplotLayer({
      id: 'aqi-layer',
      data: data.features,
      pickable: true,
      opacity: options.opacity,
      stroked: true,
      filled: true,
      radiusMinPixels: 4,
      radiusMaxPixels: 30,
      lineWidthMinPixels: 1,
      getPosition: (d: any) => d.geometry.coordinates,
      getRadius: (d: any) => {
        const pm25 = d.properties?.pm25_value ?? d.properties?.pm10_value ?? 10;
        return Math.max(500, pm25 * 100);
      },
      getFillColor: (d: any) => {
        const pm25 = d.properties?.pm25_value ?? d.properties?.pm10_value ?? 0;
        return getAqiColor(pm25);
      },
      getLineColor: [255, 255, 255, 60],
      updateTriggers: {
        getRadius: [data.features.length],
        getFillColor: [data.features.length],
      },
    });
  },
};

export default AirQualityPlugin;
