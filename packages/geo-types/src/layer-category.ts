export enum LayerCategory {
  Aviation = 'aviation',
  Maritime = 'maritime',
  Mobility = 'mobility',
  Weather = 'weather',
  Environment = 'environment',
  Risk = 'risk',
  Socio = 'socio',
  Base = 'base',
}

export const LAYER_CATEGORY_COLORS: Record<LayerCategory, string> = {
  [LayerCategory.Aviation]: '#fb923c',
  [LayerCategory.Maritime]: '#22d3ee',
  [LayerCategory.Mobility]: '#38bdf8',
  [LayerCategory.Weather]: '#a78bfa',
  [LayerCategory.Environment]: '#4ade80',
  [LayerCategory.Risk]: '#f87171',
  [LayerCategory.Socio]: '#f472b6',
  [LayerCategory.Base]: '#7a8899',
};

export const LAYER_CATEGORY_LABELS: Record<LayerCategory, string> = {
  [LayerCategory.Aviation]: 'Aviation',
  [LayerCategory.Maritime]: 'Maritime',
  [LayerCategory.Mobility]: 'Mobility',
  [LayerCategory.Weather]: 'Weather',
  [LayerCategory.Environment]: 'Environment',
  [LayerCategory.Risk]: 'Risk & Disasters',
  [LayerCategory.Socio]: 'Socio-economic',
  [LayerCategory.Base]: 'Base Layers',
};
