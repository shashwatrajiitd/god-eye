import { ScatterplotLayer } from '@deck.gl/layers';
import { LayerCategory, type LayerPlugin, type CanonicalFeatureCollection, type LayerOptions } from '@pigeons-eye/geo-types';

function getPopColor(pop: number): [number, number, number, number] {
  if (pop > 20_000_000) return [220, 38, 38, 200];    // red-600 (mega)
  if (pop > 10_000_000) return [239, 68, 68, 180];    // red-500
  if (pop > 5_000_000) return [251, 146, 60, 160];    // orange-400
  if (pop > 1_000_000) return [250, 204, 21, 140];    // yellow-400
  if (pop > 500_000) return [163, 230, 53, 120];      // lime-400
  return [34, 197, 94, 100];                            // green-500
}

const PopulationPlugin: LayerPlugin = {
  id: 'population',
  label: 'Population Density',
  category: LayerCategory.Socio,
  icon: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3z',
  defaultVisible: false,
  zIndex: 20,

  buildDeckLayer(data: CanonicalFeatureCollection, options: LayerOptions) {
    return new ScatterplotLayer({
      id: 'population-layer',
      data: data.features,
      pickable: true,
      opacity: options.opacity,
      stroked: true,
      filled: true,
      radiusMinPixels: 4,
      radiusMaxPixels: 60,
      lineWidthMinPixels: 1,
      getPosition: (d: any) => d.geometry.coordinates,
      getRadius: (d: any) => {
        const pop = d.properties?.population ?? 0;
        return Math.sqrt(pop) * 3;
      },
      getFillColor: (d: any) => getPopColor(d.properties?.population ?? 0),
      getLineColor: [255, 255, 255, 40],
      updateTriggers: {
        getRadius: [data.features.length],
        getFillColor: [data.features.length],
      },
    });
  },
};

export default PopulationPlugin;
