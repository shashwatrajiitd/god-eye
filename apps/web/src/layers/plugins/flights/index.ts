import { IconLayer } from '@deck.gl/layers';
import { LayerCategory, type LayerPlugin, type CanonicalFeatureCollection, type LayerOptions } from '@pigeons-eye/geo-types';

function getAltitudeColor(alt: number): [number, number, number, number] {
  if (alt < 1000) return [56, 189, 248, 220];
  if (alt < 5000) return [34, 211, 238, 220];
  if (alt < 10000) return [52, 211, 153, 220];
  if (alt < 15000) return [250, 204, 21, 220];
  return [248, 113, 113, 220];
}

const AIRPLANE_ICON = 'data:image/svg+xml;base64,' + btoa(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="48" height="48">
  <path fill="#ffffff" d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/>
</svg>
`);

const FlightsPlugin: LayerPlugin = {
  id: 'flights',
  label: 'Flights',
  category: LayerCategory.Aviation,
  icon: 'M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z',
  defaultVisible: false,
  zIndex: 80,
  wsTopic: 'raw.flights.positions',

  buildDeckLayer(data: CanonicalFeatureCollection, options: LayerOptions) {
    const zoom = options.zoom ?? 3;
    // When zoomed in, show larger icons with more detail
    const sizeMin = zoom >= 7 ? 12 : zoom >= 4 ? 8 : 4;
    const sizeMax = zoom >= 7 ? 40 : 24;

    return new IconLayer({
      id: 'flights-layer',
      data: data.features,
      pickable: true,
      opacity: options.opacity,
      iconAtlas: AIRPLANE_ICON,
      iconMapping: {
        airplane: { x: 0, y: 0, width: 48, height: 48, anchorY: 24 },
      },
      getIcon: () => 'airplane',
      getPosition: (d: any) => d.geometry.coordinates,
      getSize: zoom >= 7 ? 28 : zoom >= 4 ? 20 : 14,
      getAngle: (d: any) => -(d.properties?.heading ?? d.properties?.true_track ?? 0),
      getColor: (d: any) => getAltitudeColor(d.properties?.altitude ?? d.properties?.baro_altitude ?? 0),
      sizeScale: 1,
      sizeMinPixels: sizeMin,
      sizeMaxPixels: sizeMax,
      billboard: false,
      updateTriggers: {
        getAngle: [data.features.length],
        getColor: [data.features.length],
        getSize: [zoom],
      },
    });
  },
};

export default FlightsPlugin;
