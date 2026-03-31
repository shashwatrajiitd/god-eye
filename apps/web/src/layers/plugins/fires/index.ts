import { ScatterplotLayer } from '@deck.gl/layers';
import { LayerCategory, type LayerPlugin, type CanonicalFeatureCollection, type LayerOptions } from '@pigeons-eye/geo-types';

function getFireColor(brightness: number): [number, number, number, number] {
  if (brightness < 320) return [251, 146, 60, 180];   // orange
  if (brightness < 350) return [239, 68, 68, 200];    // red
  if (brightness < 400) return [220, 38, 38, 220];    // red-600
  return [185, 28, 28, 240];                            // red-800
}

const FiresPlugin: LayerPlugin = {
  id: 'fires',
  label: 'Active Fires',
  category: LayerCategory.Environment,
  icon: 'M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67z',
  defaultVisible: false,
  zIndex: 65,

  buildDeckLayer(data: CanonicalFeatureCollection, options: LayerOptions) {
    return new ScatterplotLayer({
      id: 'fires-layer',
      data: data.features,
      pickable: true,
      opacity: options.opacity,
      stroked: false,
      filled: true,
      radiusMinPixels: 2,
      radiusMaxPixels: 20,
      getPosition: (d: any) => d.geometry.coordinates,
      getRadius: (d: any) => {
        const frp = d.properties?.frp ?? 10;
        return Math.max(200, frp * 50);
      },
      getFillColor: (d: any) => getFireColor(d.properties?.brightness ?? 300),
      updateTriggers: {
        getRadius: [data.features.length],
        getFillColor: [data.features.length],
      },
    });
  },
};

export default FiresPlugin;
