import type { LayerPlugin } from '@pigeons-eye/geo-types';

type PluginFactory = () => Promise<{ default: LayerPlugin }>;

class LayerRegistryImpl {
  private factories = new Map<string, PluginFactory>();
  private loaded = new Map<string, LayerPlugin>();

  register(id: string, factory: PluginFactory) {
    this.factories.set(id, factory);
  }

  async get(id: string): Promise<LayerPlugin | undefined> {
    if (this.loaded.has(id)) {
      return this.loaded.get(id);
    }
    const factory = this.factories.get(id);
    if (!factory) return undefined;
    const module = await factory();
    this.loaded.set(id, module.default);
    return module.default;
  }

  has(id: string): boolean {
    return this.factories.has(id);
  }

  getLoaded(id: string): LayerPlugin | undefined {
    return this.loaded.get(id);
  }

  getAllIds(): string[] {
    return Array.from(this.factories.keys());
  }
}

export const LayerRegistry = new LayerRegistryImpl();

// Register all Phase 1 layer plugins (lazy-loaded via dynamic import)
LayerRegistry.register('earthquakes', () => import('./plugins/earthquakes'));
LayerRegistry.register('flights', () => import('./plugins/flights'));
LayerRegistry.register('ais', () => import('./plugins/maritime'));
LayerRegistry.register('aqi', () => import('./plugins/air-quality'));
LayerRegistry.register('weather_forecast', () => import('./plugins/weather-forecast'));
LayerRegistry.register('fires', () => import('./plugins/fires'));
LayerRegistry.register('disasters', () => import('./plugins/disasters'));
LayerRegistry.register('disease_outbreaks', () => import('./plugins/disease-outbreaks'));
LayerRegistry.register('population', () => import('./plugins/population'));
LayerRegistry.register('admin_boundaries', () => import('./plugins/admin-boundaries'));
// Remaining raster-only plugins (need TiTiler/MinIO backend):
// LayerRegistry.register('weather_radar', () => import('./plugins/weather-radar'));
// LayerRegistry.register('transit', () => import('./plugins/transit'));
// LayerRegistry.register('satellite_imagery', () => import('./plugins/satellite-imagery'));
// LayerRegistry.register('night_lights', () => import('./plugins/night-lights'));
// LayerRegistry.register('elevation', () => import('./plugins/elevation'));
// LayerRegistry.register('land_use', () => import('./plugins/land-use'));
