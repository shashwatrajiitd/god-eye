import { GeoJsonLayer } from '@deck.gl/layers';
import { LayerCategory, type LayerPlugin, type CanonicalFeatureCollection, type LayerOptions } from '@pigeons-eye/geo-types';

const AdminBoundariesPlugin: LayerPlugin = {
  id: 'admin_boundaries',
  label: 'Admin Boundaries',
  category: LayerCategory.Base,
  icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z',
  defaultVisible: false,
  zIndex: 2,

  buildDeckLayer(data: CanonicalFeatureCollection, options: LayerOptions) {
    return new GeoJsonLayer({
      id: 'admin-boundaries-layer',
      data: data as any,
      pickable: true,
      opacity: options.opacity,
      stroked: true,
      filled: false,
      lineWidthMinPixels: 1,
      lineWidthMaxPixels: 2,
      getLineColor: [148, 163, 184, 100], // slate-400
      getLineWidth: 1,
    });
  },
};

export default AdminBoundariesPlugin;
