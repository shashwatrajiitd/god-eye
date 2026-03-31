-- Martin tile source views
-- Each view provides the latest snapshot per entity for a given layer

CREATE OR REPLACE VIEW martin_flights AS
SELECT entity_id, geom, properties, captured_at
FROM entity_snapshots
WHERE layer_id = 'flights'
  AND captured_at > now() - interval '5 minutes';

CREATE OR REPLACE VIEW martin_ais AS
SELECT entity_id, geom, properties, captured_at
FROM entity_snapshots
WHERE layer_id = 'ais'
  AND captured_at > now() - interval '10 minutes';

CREATE OR REPLACE VIEW martin_earthquakes AS
SELECT entity_id, geom, properties, captured_at
FROM entity_snapshots
WHERE layer_id = 'earthquakes'
  AND captured_at > now() - interval '24 hours';

CREATE OR REPLACE VIEW martin_disasters AS
SELECT entity_id, geom, properties, captured_at
FROM entity_snapshots
WHERE layer_id = 'disasters'
  AND captured_at > now() - interval '7 days';

CREATE OR REPLACE VIEW martin_aqi AS
SELECT entity_id, geom, properties, captured_at
FROM entity_snapshots
WHERE layer_id = 'aqi'
  AND captured_at > now() - interval '1 hour';

CREATE OR REPLACE VIEW martin_weather AS
SELECT entity_id, geom, properties, captured_at
FROM entity_snapshots
WHERE layer_id = 'weather'
  AND captured_at > now() - interval '30 minutes';

CREATE OR REPLACE VIEW martin_transit AS
SELECT entity_id, geom, properties, captured_at
FROM entity_snapshots
WHERE layer_id = 'transit'
  AND captured_at > now() - interval '5 minutes';

CREATE OR REPLACE VIEW martin_fires AS
SELECT entity_id, geom, properties, captured_at
FROM entity_snapshots
WHERE layer_id = 'fires'
  AND captured_at > now() - interval '24 hours';

CREATE OR REPLACE VIEW martin_disease AS
SELECT entity_id, geom, properties, captured_at
FROM entity_snapshots
WHERE layer_id = 'disease'
  AND captured_at > now() - interval '7 days';

-- Admin boundaries view for Martin (static data)
CREATE OR REPLACE VIEW martin_admin_boundaries AS
SELECT source_id, geom, properties
FROM geo_features
WHERE layer_id = 'admin_boundaries';
