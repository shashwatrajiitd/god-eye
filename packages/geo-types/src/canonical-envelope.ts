export interface CanonicalProperties {
  _source: string;
  _layer: string;
  _ts: number;
  _ttl: number;
  [key: string]: unknown;
}

export interface CanonicalGeometry {
  type: 'Point' | 'LineString' | 'Polygon' | 'MultiPoint' | 'MultiLineString' | 'MultiPolygon';
  coordinates: number[] | number[][] | number[][][] | number[][][][];
}

export interface CanonicalFeature {
  type: 'Feature';
  geometry: CanonicalGeometry;
  properties: CanonicalProperties;
}

export interface CanonicalFeatureCollection {
  type: 'FeatureCollection';
  features: CanonicalFeature[];
}
