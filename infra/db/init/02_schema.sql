-- Layer registry table
CREATE TABLE IF NOT EXISTS layer_registry (
  id          TEXT PRIMARY KEY,
  label       TEXT NOT NULL,
  category    TEXT NOT NULL,
  source      TEXT NOT NULL,
  description TEXT,
  update_frequency TEXT,
  enabled     BOOLEAN DEFAULT true,
  config      JSONB DEFAULT '{}',
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);

-- Real-time entity snapshots (partitioned by layer_id)
CREATE TABLE IF NOT EXISTS entity_snapshots (
  id          UUID DEFAULT gen_random_uuid(),
  layer_id    TEXT NOT NULL,
  entity_id   TEXT NOT NULL,
  geom        GEOMETRY(Point, 4326) NOT NULL,
  properties  JSONB NOT NULL,
  captured_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (layer_id, id, captured_at)
) PARTITION BY LIST (layer_id);

CREATE INDEX IF NOT EXISTS idx_entity_snapshots_geom ON entity_snapshots USING GIST (geom);
CREATE INDEX IF NOT EXISTS idx_entity_snapshots_entity ON entity_snapshots (entity_id, captured_at DESC);

-- Create partitions for Phase 1 layers
CREATE TABLE IF NOT EXISTS entity_snapshots_flights PARTITION OF entity_snapshots FOR VALUES IN ('flights');
CREATE TABLE IF NOT EXISTS entity_snapshots_ais PARTITION OF entity_snapshots FOR VALUES IN ('ais');
CREATE TABLE IF NOT EXISTS entity_snapshots_earthquakes PARTITION OF entity_snapshots FOR VALUES IN ('earthquakes');
CREATE TABLE IF NOT EXISTS entity_snapshots_disasters PARTITION OF entity_snapshots FOR VALUES IN ('disasters');
CREATE TABLE IF NOT EXISTS entity_snapshots_aqi PARTITION OF entity_snapshots FOR VALUES IN ('aqi');
CREATE TABLE IF NOT EXISTS entity_snapshots_weather PARTITION OF entity_snapshots FOR VALUES IN ('weather');
CREATE TABLE IF NOT EXISTS entity_snapshots_transit PARTITION OF entity_snapshots FOR VALUES IN ('transit');
CREATE TABLE IF NOT EXISTS entity_snapshots_fires PARTITION OF entity_snapshots FOR VALUES IN ('fires');
CREATE TABLE IF NOT EXISTS entity_snapshots_disease PARTITION OF entity_snapshots FOR VALUES IN ('disease');

-- Static / reference geometries
CREATE TABLE IF NOT EXISTS geo_features (
  id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  layer_id   TEXT NOT NULL,
  source_id  TEXT,
  geom       GEOMETRY NOT NULL,
  properties JSONB NOT NULL,
  valid_from TIMESTAMPTZ,
  valid_to   TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_geo_features_geom ON geo_features USING GIST (geom);
CREATE INDEX IF NOT EXISTS idx_geo_features_layer ON geo_features (layer_id);

-- Sensor readings (for TimescaleDB-like usage, plain table for now)
CREATE TABLE IF NOT EXISTS sensor_readings (
  time       TIMESTAMPTZ NOT NULL,
  sensor_id  TEXT NOT NULL,
  layer_id   TEXT NOT NULL,
  metric     TEXT NOT NULL,
  value      DOUBLE PRECISION,
  geom       GEOMETRY(Point, 4326)
);

CREATE INDEX IF NOT EXISTS idx_sensor_readings_sensor ON sensor_readings (sensor_id, time DESC);
CREATE INDEX IF NOT EXISTS idx_sensor_readings_layer ON sensor_readings (layer_id, time DESC);

-- Alert rules
CREATE TABLE IF NOT EXISTS alert_rules (
  id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  layer_id   TEXT NOT NULL,
  field      TEXT NOT NULL,
  operator   TEXT NOT NULL CHECK (operator IN ('gt', 'lt', 'eq', 'gte', 'lte')),
  threshold  DOUBLE PRECISION NOT NULL,
  enabled    BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
