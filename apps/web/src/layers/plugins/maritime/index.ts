import { IconLayer } from '@deck.gl/layers';
import { LayerCategory, type LayerPlugin, type CanonicalFeatureCollection, type LayerOptions } from '@pigeons-eye/geo-types';

const VESSEL_SVG = 'data:image/svg+xml;base64,' + btoa(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="48" height="48">
  <path fill="#ffffff" d="M20 21c-1.39 0-2.78-.47-4-1.32-2.44 1.71-5.56 1.71-8 0C6.78 20.53 5.39 21 4 21H2v2h2c1.38 0 2.74-.35 4-.99 2.52 1.29 5.48 1.29 8 0 1.26.65 2.62.99 4 .99h2v-2h-2zM3.95 19H4c1.6 0 3.02-.88 4-2 .98 1.12 2.4 2 4 2s3.02-.88 4-2c.98 1.12 2.4 2 4 2h.05l1.89-6.68c.08-.26.06-.54-.06-.78s-.34-.42-.6-.5L20 10.62V6c0-1.1-.9-2-2-2h-3V1H9v3H6c-1.1 0-2 .9-2 2v4.62l-1.29.42c-.26.08-.48.26-.6.5s-.13.52-.05.78L3.95 19z"/>
</svg>
`);

function getVesselColor(speed: number): [number, number, number, number] {
  if (speed < 1) return [148, 163, 184, 180];   // slate (anchored)
  if (speed < 10) return [56, 189, 248, 200];   // sky-400
  if (speed < 20) return [34, 197, 94, 200];    // green-500
  return [250, 204, 21, 200];                     // yellow (fast)
}

const MaritimePlugin: LayerPlugin = {
  id: 'ais',
  label: 'Maritime Vessels',
  category: LayerCategory.Maritime,
  icon: 'M20 21c-1.39 0-2.78-.47-4-1.32-2.44 1.71-5.56 1.71-8 0C6.78 20.53 5.39 21 4 21H2v2h2',
  defaultVisible: false,
  zIndex: 75,
  wsTopic: 'raw.ais.vessels',

  buildDeckLayer(data: CanonicalFeatureCollection, options: LayerOptions) {
    return new IconLayer({
      id: 'maritime-layer',
      data: data.features,
      pickable: true,
      opacity: options.opacity,
      iconAtlas: VESSEL_SVG,
      iconMapping: {
        vessel: { x: 0, y: 0, width: 48, height: 48, anchorY: 24 },
      },
      getIcon: () => 'vessel',
      getPosition: (d: any) => d.geometry.coordinates,
      getSize: 20,
      getAngle: (d: any) => -(d.properties?.course ?? d.properties?.heading ?? 0),
      getColor: (d: any) => getVesselColor(d.properties?.speed ?? 0),
      sizeMinPixels: 6,
      sizeMaxPixels: 28,
      billboard: false,
      updateTriggers: {
        getAngle: [data.features.length],
        getColor: [data.features.length],
      },
    });
  },
};

export default MaritimePlugin;
