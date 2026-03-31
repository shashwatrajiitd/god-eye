import type { CanonicalFeature, CanonicalFeatureCollection } from './canonical-envelope.js';

// Client → Server
export type ClientMessage =
  | { type: 'subscribe'; topics: string[] }
  | { type: 'unsubscribe'; topics: string[] }
  | { type: 'ping' };

// Server → Client
export type ServerMessage =
  | { type: 'feature_update'; layer: string; data: CanonicalFeature }
  | { type: 'feature_batch'; layer: string; data: CanonicalFeatureCollection }
  | { type: 'alert'; alert: Alert }
  | { type: 'pong' }
  | { type: 'error'; code: string; message: string };

export interface Alert {
  id: string;
  ruleId: string;
  layer: string;
  field: string;
  operator: 'gt' | 'lt' | 'eq' | 'gte' | 'lte';
  threshold: number;
  actualValue: number;
  entityId: string;
  triggeredAt: number;
  message: string;
}

export interface AlertRule {
  id: string;
  layer: string;
  field: string;
  operator: 'gt' | 'lt' | 'eq' | 'gte' | 'lte';
  threshold: number;
  enabled: boolean;
  createdAt: number;
}
