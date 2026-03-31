export { LayerCategory, LAYER_CATEGORY_COLORS, LAYER_CATEGORY_LABELS } from './layer-category.js';

export type {
  CanonicalProperties,
  CanonicalGeometry,
  CanonicalFeature,
  CanonicalFeatureCollection,
} from './canonical-envelope.js';

export type {
  LayerOptions,
  LegendProps,
  EntityPanelProps,
  LayerPlugin,
  LayerCatalogEntry,
} from './layer-plugin.js';

export type { ClientMessage, ServerMessage, Alert, AlertRule } from './ws-messages.js';

export type {
  LayerMetadata,
  LayerListResponse,
  FeaturesResponse,
  HeatmapRequest,
  HeatmapCell,
  HeatmapResponse,
  TimeseriesRequest,
  TimeseriesPoint,
  TimeseriesResponse,
  SearchResult,
  SearchResponse,
} from './api-types.js';
