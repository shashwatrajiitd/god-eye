import { ScatterplotLayer } from '@deck.gl/layers';
import { LayerCategory, type LayerPlugin, type CanonicalFeatureCollection, type LayerOptions } from '@pigeons-eye/geo-types';

const EarthquakePlugin: LayerPlugin = {
  id: 'earthquakes',
  label: 'Earthquakes',
  category: LayerCategory.Risk,
  icon: 'M22 9l-4.55 4.55-2.9-2.9-1.55 1.55-3.15-3.15L7 12.9 4 9.9V22h18V9z',
  defaultVisible: false,
  zIndex: 85,

  buildDeckLayer(data: CanonicalFeatureCollection, options: LayerOptions) {
    const zoom = options.zoom ?? 3;
    // Adaptive radius: bigger when zoomed in for precision, smaller zoomed out to reduce clutter
    const radiusScale = zoom >= 8 ? 1.5 : zoom >= 5 ? 1.0 : 0.6;

    return new ScatterplotLayer({
      id: 'earthquakes-layer',
      data: data.features,
      pickable: true,
      opacity: options.opacity,
      stroked: true,
      filled: true,
      radiusScale,
      radiusMinPixels: zoom >= 6 ? 4 : 2,
      radiusMaxPixels: zoom >= 6 ? 60 : 30,
      lineWidthMinPixels: 1,
      getPosition: (d: any) => d.geometry.coordinates,
      getRadius: (d: any) => {
        const mag = d.properties?.mag ?? d.properties?.magnitude ?? 2;
        return Math.pow(2, mag) * 500;
      },
      getFillColor: (d: any) => {
        const depth = d.properties?.depth_km ?? d.geometry?.coordinates?.[2] ?? 0;
        if (depth < 10) return [250, 204, 21, 180];
        if (depth < 50) return [251, 146, 60, 180];
        if (depth < 100) return [248, 113, 113, 180];
        return [220, 38, 38, 180];
      },
      getLineColor: [248, 113, 113, 100],
      updateTriggers: {
        getRadius: [data.features.length, zoom],
        getFillColor: [data.features.length],
      },
    });
  },
};

export default EarthquakePlugin;
