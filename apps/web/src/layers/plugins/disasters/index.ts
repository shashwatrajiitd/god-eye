import { IconLayer } from '@deck.gl/layers';
import { LayerCategory, type LayerPlugin, type CanonicalFeatureCollection, type LayerOptions } from '@pigeons-eye/geo-types';

function getDisasterIcon(eventType: string): string {
  switch (eventType?.toLowerCase()) {
    case 'eq': return 'earthquake';
    case 'tc': return 'cyclone';
    case 'fl': return 'flood';
    case 'vo': return 'volcano';
    case 'dr': return 'drought';
    case 'wf': return 'wildfire';
    default: return 'warning';
  }
}

function getDisasterColor(eventType: string): [number, number, number, number] {
  switch (eventType?.toLowerCase()) {
    case 'eq': return [248, 113, 113, 220];   // red
    case 'tc': return [147, 51, 234, 220];    // purple
    case 'fl': return [56, 189, 248, 220];    // blue
    case 'vo': return [251, 146, 60, 220];    // orange
    case 'dr': return [250, 204, 21, 220];    // yellow
    case 'wf': return [239, 68, 68, 220];     // red-500
    default: return [244, 114, 182, 220];      // pink
  }
}

// Generate simple triangle warning SVG icon atlas
const WARNING_SVG = 'data:image/svg+xml;base64,' + btoa(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="48" height="48">
  <path fill="#ffffff" d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/>
</svg>
`);

const DisastersPlugin: LayerPlugin = {
  id: 'disasters',
  label: 'Disasters',
  category: LayerCategory.Risk,
  icon: 'M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z',
  defaultVisible: false,
  zIndex: 90,
  wsTopic: 'raw.disasters.events',

  buildDeckLayer(data: CanonicalFeatureCollection, options: LayerOptions) {
    return new IconLayer({
      id: 'disasters-layer',
      data: data.features,
      pickable: true,
      opacity: options.opacity,
      iconAtlas: WARNING_SVG,
      iconMapping: {
        warning: { x: 0, y: 0, width: 48, height: 48, anchorY: 24 },
        earthquake: { x: 0, y: 0, width: 48, height: 48, anchorY: 24 },
        cyclone: { x: 0, y: 0, width: 48, height: 48, anchorY: 24 },
        flood: { x: 0, y: 0, width: 48, height: 48, anchorY: 24 },
        volcano: { x: 0, y: 0, width: 48, height: 48, anchorY: 24 },
        drought: { x: 0, y: 0, width: 48, height: 48, anchorY: 24 },
        wildfire: { x: 0, y: 0, width: 48, height: 48, anchorY: 24 },
      },
      getIcon: (d: any) => getDisasterIcon(d.properties?.event_type),
      getPosition: (d: any) => d.geometry.coordinates,
      getSize: 32,
      getColor: (d: any) => getDisasterColor(d.properties?.event_type),
      sizeMinPixels: 16,
      sizeMaxPixels: 48,
      updateTriggers: {
        getColor: [data.features.length],
        getIcon: [data.features.length],
      },
    });
  },
};

export default DisastersPlugin;
