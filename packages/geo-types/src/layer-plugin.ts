import type { LayerCategory } from './layer-category.js';
import type { CanonicalFeature, CanonicalFeatureCollection } from './canonical-envelope.js';

export interface LayerOptions {
  opacity: number;
  visible: boolean;
  zoom?: number;
  filters?: Record<string, unknown>;
  colorScheme?: string;
}

export interface LegendProps {
  layerId: string;
  options: LayerOptions;
}

export interface EntityPanelProps {
  feature: CanonicalFeature;
  layerId: string;
  onClose: () => void;
}

/**
 * Interface that all data layer plugins must implement.
 * Legend and EntityPanel are component types defined at the app level
 * since they depend on React (which this package does not include).
 */
export interface LayerPlugin {
  id: string;
  label: string;
  category: LayerCategory;
  icon: string;
  defaultVisible: boolean;
  zIndex: number;

  buildDeckLayer(data: CanonicalFeatureCollection, options: LayerOptions): unknown;

  wsTopic?: string;

  // React components - typed as `unknown` here; cast to React.FC in the app
  Legend?: unknown;
  EntityPanel?: unknown;
}

export interface LayerCatalogEntry {
  id: string;
  label: string;
  category: LayerCategory;
  icon: string;
  defaultVisible: boolean;
  zIndex: number;
  wsTopic?: string;
  restEndpoint?: string;
  updateFrequency?: string;
  description?: string;
}
