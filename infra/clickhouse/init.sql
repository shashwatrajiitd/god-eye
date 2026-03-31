CREATE DATABASE IF NOT EXISTS pigeonseye;

CREATE TABLE IF NOT EXISTS pigeonseye.entity_events (
    event_time DateTime,
    layer_id String,
    entity_id String,
    h3_cell String,
    lon Float64,
    lat Float64,
    properties String
) ENGINE = MergeTree()
ORDER BY (layer_id, event_time, entity_id);

CREATE MATERIALIZED VIEW IF NOT EXISTS pigeonseye.h3_heatmap_mv
ENGINE = SummingMergeTree()
ORDER BY (layer_id, h3_cell, hour)
AS SELECT
    layer_id,
    h3_cell,
    toStartOfHour(event_time) AS hour,
    count() AS event_count
FROM pigeonseye.entity_events
GROUP BY layer_id, h3_cell, hour;
