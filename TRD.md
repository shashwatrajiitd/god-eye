# Pigeon's Eye – Technical Requirements Document (TRD)

**Version:** 1.0  
**Status:** Draft  
**Last Updated:** March 2026  
**Companion Document:** Pigeon's Eye PRD v1.0

---

## Table of Contents

1. [Document Purpose & Scope](#1-document-purpose--scope)
2. [Architectural Philosophy](#2-architectural-philosophy)
3. [System Architecture Overview](#3-system-architecture-overview)
4. [Frontend Technical Specification](#4-frontend-technical-specification)
5. [Backend Services Architecture](#5-backend-services-architecture)
6. [Data Ingestion & Pipeline Layer](#6-data-ingestion--pipeline-layer)
7. [Geospatial & Storage Infrastructure](#7-geospatial--storage-infrastructure)
8. [Real-time Streaming Infrastructure](#8-real-time-streaming-infrastructure)
9. [API Design Specification](#9-api-design-specification)
10. [Open-Source Data Feeds & Integration](#10-open-source-data-feeds--integration)
11. [Performance & Latency Requirements](#11-performance--latency-requirements)
12. [UX/UI Technical Design System](#12-uxui-technical-design-system)
13. [Security & Privacy](#13-security--privacy)
14. [Infrastructure & Deployment](#14-infrastructure--deployment)
15. [Observability & Reliability](#15-observability--reliability)
16. [Testing Strategy](#16-testing-strategy)
17. [Tech Stack Summary](#17-tech-stack-summary)
18. [Open Questions & Decisions Log](#18-open-questions--decisions-log)

---

## 1. Document Purpose & Scope

This Technical Requirements Document (TRD) translates the Pigeon's Eye PRD into precise engineering specifications. It defines the technology choices, interface contracts, data flow architecture, performance SLAs, and implementation constraints required to build the platform.

### 1.1 Guiding Constraints

| Constraint | Requirement |
|---|---|
| Licensing | Open-source stack only for core infrastructure; no vendor lock-in |
| Data Sources | Open/public feeds only in MVP; licensed feeds in Phase 2+ |
| Latency | Sub-500ms map tile delivery; sub-2s real-time entity updates |
| Scalability | Horizontally scalable from day one; cloud-agnostic |
| UX bar | Cartographically precise, zero-clutter, Figma-quality rendered UI |

---

## 2. Architectural Philosophy

### 2.1 Design Principles

**Event-driven over request-driven.** All real-time layers are push-based via WebSocket or SSE. REST is used only for static resource retrieval and management operations.

**Edge-first rendering.** Map tiles, vector data, and static assets are distributed via CDN edge nodes. The browser does the heaviest rendering work using the GPU (WebGL via Deck.gl).

**Layer isolation.** Each data domain (aviation, weather, mobility, etc.) is an independent microservice. Failures are contained; new layers can be added without redeployment of core services.

**Schema-first.** All data, regardless of source, is normalized to GeoJSON Feature / FeatureCollection with a canonical metadata envelope before reaching the frontend. No layer-specific parsing logic on the client.

**Observe everything.** All services emit structured logs, metrics, and traces. Latency, freshness, and error rates are first-class SLOs.

---

## 3. System Architecture Overview

```
┌──────────────────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER                                     │
│   React + Deck.gl + MapLibre GL JS  │  WebWorkers  │  WebSocket Client  │
└─────────────────────────┬────────────────────────────────────────────────┘
                          │ HTTPS / WSS
┌─────────────────────────▼────────────────────────────────────────────────┐
│                         EDGE / CDN LAYER                                 │
│      Cloudflare / Nginx  │  Vector Tile Cache  │  Static Assets          │
└─────────────────────────┬────────────────────────────────────────────────┘
                          │
┌─────────────────────────▼────────────────────────────────────────────────┐
│                    API GATEWAY LAYER                                     │
│           Kong (OSS)  │  Rate Limiting  │  Auth  │  Routing              │
└───┬─────────┬──────────┬──────────┬─────────┬────────┬───────────────────┘
    │         │          │          │         │        │
┌───▼──┐ ┌───▼──┐ ┌─────▼───┐ ┌───▼──┐ ┌───▼──┐ ┌──▼────────┐
│Layer │ │Tile  │ │Analytics│ │Alert │ │Auth  │ │Scenario   │
│Svc   │ │Svc   │ │Svc      │ │Svc   │ │Svc   │ │Builder    │
└───┬──┘ └───┬──┘ └─────┬───┘ └───┬──┘ └───┬──┘ └──┬────────┘
    │        │          │          │        │        │
┌───▼────────▼──────────▼──────────▼────────▼────────▼────────┐
│                     MESSAGE BUS (Kafka)                       │
│   Topics: flights | weather | ais | traffic | sensors | ...  │
└───┬──────────────────────────────────────────────────────────┘
    │
┌───▼──────────────────────────────────────────────────────────┐
│              INGESTION / CONNECTOR LAYER                     │
│  OpenSky  │  AIS  │  GTFS-RT  │  NOAA  │  AQICN  │  OSM    │
└───┬──────────────────────────────────────────────────────────┘
    │
┌───▼──────────────────────────────────────────────────────────┐
│                   STORAGE LAYER                              │
│  PostGIS  │  TimescaleDB  │  Redis  │  MinIO  │  ClickHouse │
└──────────────────────────────────────────────────────────────┘
```

---

## 4. Frontend Technical Specification

### 4.1 Technology Stack

| Component | Technology | Rationale |
|---|---|---|
| Map Engine | **MapLibre GL JS** | OSS fork of Mapbox GL; full WebGL, supports vector tiles, no API key lock-in |
| Visualization Layer | **Deck.gl** (v9) | GPU-accelerated overlays: ScatterplotLayer, HexagonLayer, TripsLayer, ArcLayer |
| UI Framework | **React 19** + TypeScript | Concurrent rendering; server components for static panels |
| State Management | **Zustand** + **Jotai** | Zustand for global map/layer state; Jotai for atomic per-layer derived state |
| Styling | **CSS Modules** + **vanilla-extract** | Type-safe, zero-runtime CSS; no Tailwind to keep bundle lean |
| Animation | **Motion One** (OSS) | WAAPI-based; performant transitions for panel reveals, layer fades |
| Data Fetching | **TanStack Query v5** | Cache, stale-while-revalidate, background refetch for REST endpoints |
| Real-time | Native **WebSocket** + custom hook | Reconnect logic, message queuing, selective subscription |
| WebWorkers | **Comlink** | Offload GeoJSON parsing, clustering, and geometry operations off main thread |
| Charts | **Observable Plot** | D3-powered, composable; used in drill-down panels and analytics sidebar |
| Build | **Vite 6** + **Rollup** | Sub-1s HMR; tree-shaking; manual chunk splitting for map engine isolation |
| Testing | **Vitest** + **Playwright** | Unit + E2E; visual regression via Playwright screenshots |

### 4.2 Map Engine Architecture

```
MapLibre GL JS (Base Map)
  └── Custom Layer Hooks: useLayer(layerId, options)
        └── Deck.gl Overlay (MapboxOverlay adapter)
              ├── FlightLayer       → ScatterplotLayer + TripsLayer
              ├── WeatherLayer      → BitmapLayer (radar tiles)
              ├── TrafficLayer      → PathLayer (colored by speed)
              ├── AQILayer          → HexagonLayer (aggregated sensors)
              ├── MaritimeLayer     → IconLayer (vessel icons)
              ├── HeatmapLayer      → HeatmapLayer
              └── [pluggable]       → LayerPlugin interface
```

**Tile Server:** `Martin` (Rust-based PostGIS vector tile server) serves dynamic vector tiles over HTTP. Tiles are cached in Redis with a 60s TTL for real-time layers, 24h for static.

**Style:** Custom MapLibre style JSON defining dark basemap tokens, road hierarchy, label density controls. Based on a fork of `openstreetmap-americana` style, adapted for operational/intelligence aesthetics.

### 4.3 Layer Plugin Interface

Every data layer implements a TypeScript interface to ensure composability:

```typescript
interface LayerPlugin {
  id: string;
  label: string;
  category: LayerCategory;
  icon: string; // SVG string
  defaultVisible: boolean;
  zIndex: number;

  // Deck.gl layer factory — called on each render tick
  buildDeckLayer(data: FeatureCollection, options: LayerOptions): Layer;

  // WebSocket topic to subscribe to (if real-time)
  wsTopic?: string;

  // Legend component
  Legend?: React.FC<LegendProps>;

  // Drill-down panel component
  EntityPanel?: React.FC<EntityPanelProps>;
}
```

New layers are registered at runtime via a `LayerRegistry` — no core bundle changes required. Supports dynamic import for code splitting per-layer.

### 4.4 State Architecture

```
GlobalMapStore (Zustand)
├── viewport: { latitude, longitude, zoom, bearing, pitch }
├── activeLayers: Set<string>
├── layerOptions: Map<layerId, { opacity, filters, colorScheme }>
├── timeRange: { start: Date | null, end: Date | null, isLive: boolean }
├── selectedEntity: GeoJSON.Feature | null
└── alerts: Alert[]

LayerDataAtoms (Jotai)
├── flightDataAtom: Atom<FeatureCollection>
├── weatherDataAtom: Atom<FeatureCollection>
├── aqiDataAtom: Atom<FeatureCollection>
└── [per-layer atoms updated by WebSocket subscriptions]
```

Real-time data flows: `WebSocket message → JSON.parse (WebWorker) → Atom update → Deck.gl re-render (requestAnimationFrame)`. Main thread is never blocked by data parsing.

### 4.5 Time Slider Architecture

The time slider controls historical playback for temporal datasets:

- Uses `requestAnimationFrame`-driven playback loop (not `setInterval`)
- Temporal data is pre-fetched in 15-min chunks with lookahead buffering
- Layer-specific `TimeFilter` is applied in the Deck.gl layer `updateTriggers`
- Live mode bypasses the slider and uses direct WebSocket feed

---

## 5. Backend Services Architecture

### 5.1 Service Decomposition

All services are independently deployable containers communicating via Kafka (async) and gRPC (sync internal calls).

| Service | Responsibility | Language | Notes |
|---|---|---|---|
| `layer-service` | Layer metadata, registry, auth | Go | Low latency; stateless |
| `tile-service` | Vector tile generation & caching | Rust (Martin) | Direct PostGIS → pbf |
| `ingestion-service` | Connector orchestration | Python | One process per connector |
| `stream-processor` | Event enrichment, geo-indexing | Java (Flink) | Stateful; exactly-once |
| `analytics-service` | Aggregations, correlation queries | Python | ClickHouse read path |
| `alert-service` | Threshold evaluation, notifications | Go | Sub-100ms eval latency |
| `auth-service` | JWT / OAuth2, API keys | Go | Keycloak-backed |
| `scenario-service` | Simulation state, playback | Python | Phase 3 |
| `ws-gateway` | WebSocket fanout, subscriptions | Rust (Tokio) | Handles 100k+ connections |

### 5.2 API Gateway

**Kong (OSS)** serves as the unified API gateway:

- Route-based plugin pipeline: Auth → Rate Limit → Transform → Upstream
- JWT validation delegated to `auth-service` via Kong plugin
- gzip compression enforced at gateway for all JSON responses
- Prometheus metrics exported via Kong plugin

### 5.3 WebSocket Gateway (`ws-gateway`)

Built on Tokio + tokio-tungstenite (Rust). Key design decisions:

- Each client connection maintains a **subscription set** of Kafka topics
- Topics map to layer IDs (e.g., `layer.flights`, `layer.ais`, `layer.weather.radar`)
- Kafka consumer group per gateway pod; messages fan-out via in-process broadcast channel
- Backpressure: slow clients are dropped from fast topics (lossy) but queued for control messages (reliable)
- Heartbeat: 30s ping/pong; client reconnects with exponential backoff (1s → 32s cap)

```
Client subscribes to: ["layer.flights", "layer.aqi"]
                            │
                    ws-gateway maps to Kafka topics
                            │
                    Kafka Consumer (per pod)
                            │
                    Broadcast channel (tokio::sync::broadcast)
                            │
                    Fan-out to matching client connections
```

---

## 6. Data Ingestion & Pipeline Layer

### 6.1 Ingestion Architecture

Each connector is an independent Python process following the **Connector Protocol**:

```python
class ConnectorBase(ABC):
    source_id: str
    output_topic: str
    poll_interval_seconds: float  # or None if push-based

    @abstractmethod
    async def fetch(self) -> list[dict]: ...

    @abstractmethod
    def normalize(self, raw: dict) -> GeoJSONFeature: ...

    def run(self):
        # Handles polling, error recovery, rate limiting, Kafka produce
```

Normalization output — the **canonical envelope**:

```json
{
  "type": "Feature",
  "geometry": { "type": "Point", "coordinates": [lon, lat] },
  "properties": {
    "_source": "opensky",
    "_layer": "flights",
    "_ts": 1711800000000,
    "_ttl": 60,
    "icao24": "a1234b",
    "callsign": "AI302",
    "altitude_m": 10500,
    "velocity_ms": 245,
    "heading_deg": 312,
    "on_ground": false
  }
}
```

### 6.2 Stream Processing (Apache Flink)

Flink jobs perform stateful enrichment between raw ingestion and storage/serving:

**Job: `GeoEnrichmentJob`**
- Spatial join of point features against polygon datasets (admin boundaries, flood zones, risk zones)
- Adds properties: `admin_region`, `risk_zone_id`, `grid_cell_h3`
- H3 hexagonal indexing at resolution 7 for all point features (for heatmap aggregation)

**Job: `AnomalyDetectionJob`** (Phase 2)
- Sliding window (5 min) statistics per layer
- Z-score anomaly flagging → alert topic

**Job: `ChangeDetectionJob`** (Phase 2)
- Compares sequential satellite-derived rasters per AOI
- Outputs delta GeoJSON features to `layer.change_detection` topic

Flink checkpointing to S3/MinIO every 60 seconds. Exactly-once semantics with Kafka transactions.

### 6.3 ETL for Static / Batch Datasets

Static datasets (population density, land use, biodiversity) are loaded via **dbt** pipelines running on schedule:

- Source: file downloads (GeoTIFF, Shapefile, CSV)
- Transform: GDAL → PostGIS via `raster2pgsql` or `ogr2ogr`
- dbt models handle aggregation, H3 indexing, and materialized views
- Schedule: Airflow DAGs (daily or on-publish triggers)

---

## 7. Geospatial & Storage Infrastructure

### 7.1 Primary Geospatial Database: PostGIS

- PostgreSQL 16 + PostGIS 3.4
- Spatial indexes: GIST on all geometry columns
- Partitioned by layer_id + time for time-series entities
- Read replicas for tile-service and analytics-service
- Key extensions: `pg_partman` (partition management), `timescaledb` (continuous aggregates on time-series)

**Core Tables:**

```sql
-- Real-time entity snapshots (partitioned by layer, time)
CREATE TABLE entity_snapshots (
  id          UUID DEFAULT gen_random_uuid(),
  layer_id    TEXT NOT NULL,
  entity_id   TEXT NOT NULL,
  geom        GEOMETRY(Point, 4326) NOT NULL,
  properties  JSONB NOT NULL,
  captured_at TIMESTAMPTZ NOT NULL
) PARTITION BY LIST (layer_id);

CREATE INDEX ON entity_snapshots USING GIST (geom);
CREATE INDEX ON entity_snapshots (entity_id, captured_at DESC);

-- Static / reference geometries
CREATE TABLE geo_features (
  id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  layer_id   TEXT NOT NULL,
  source_id  TEXT,
  geom       GEOMETRY NOT NULL,
  properties JSONB NOT NULL,
  valid_from TIMESTAMPTZ,
  valid_to   TIMESTAMPTZ
);

CREATE INDEX ON geo_features USING GIST (geom);
CREATE INDEX ON geo_features (layer_id);
```

### 7.2 Time-series Database: TimescaleDB

Used for sensor readings (AQI, weather stations, IoT). Hypertables with 1-hour chunks:

```sql
CREATE TABLE sensor_readings (
  time       TIMESTAMPTZ NOT NULL,
  sensor_id  TEXT NOT NULL,
  layer_id   TEXT NOT NULL,
  metric     TEXT NOT NULL,
  value      DOUBLE PRECISION,
  geom       GEOMETRY(Point, 4326)
);

SELECT create_hypertable('sensor_readings', 'time');
CREATE INDEX ON sensor_readings (sensor_id, time DESC);
```

Continuous aggregates provide 5-min, 1-hour, and 1-day rollups for analytics queries with <50ms response.

### 7.3 Cache Layer: Redis (Valkey)

- **Valkey** (OSS Redis fork) for cache and pub/sub
- Use cases:
  - Vector tile cache (key: `tile:{layer}:{z}/{x}/{y}`, TTL: layer-dependent)
  - Entity deduplication (key: `entity:{layer}:{entity_id}`, TTL: `_ttl` from envelope)
  - Session state for WebSocket connections
  - Rate limiting counters (sliding window in Lua)
- Cluster mode: 3 primary + 3 replica nodes

### 7.4 Analytical Store: ClickHouse

Used for large-scale aggregation queries (heatmaps, cross-layer correlation, historical analytics):

- Columnar storage; MergeTree engine with ORDER BY (layer_id, h3_cell, timestamp)
- Materialized views for pre-aggregated H3 heatmaps at resolutions 5–9
- Query API accessed only by `analytics-service`; not exposed to frontend directly

### 7.5 Object Storage: MinIO

- Satellite imagery tiles (COG — Cloud Optimized GeoTIFF)
- Raster layer archives
- Flink checkpoints
- S3-compatible API; switchable to AWS S3 in production

**Imagery Tile Pipeline:**
```
Raw GeoTIFF → GDAL translate (COG) → MinIO → TiTiler (OSS dynamic tiler) → Raster tiles → Frontend BitmapLayer
```

`TiTiler` (FastAPI-based) dynamically renders raster tiles on demand with color mapping, band math, and histogram stretch. Supports WMTS interface.

---

## 8. Real-time Streaming Infrastructure

### 8.1 Apache Kafka

- **Kafka 3.7** (KRaft mode — no ZooKeeper)
- Topic structure: `{domain}.{layer}.{qualifier}` (e.g., `raw.flights.positions`, `enriched.flights.positions`, `alerts.flights.geofence`)
- Partitioning: by H3 cell (resolution 3) for geo-locality; enables consumer parallelism that mirrors geographic sharding
- Retention: 24h for real-time topics; 7 days for enriched topics; 90 days for alerts
- Replication factor: 3 (fault tolerant to 1 broker failure)

**Topic Inventory (Phase 1):**

| Topic | Producer | Consumers | Partitions | Retention |
|---|---|---|---|---|
| `raw.flights.positions` | OpenSky connector | Flink GeoEnrichment | 12 | 1h |
| `enriched.flights.positions` | Flink | ws-gateway, PostGIS writer | 12 | 24h |
| `raw.weather.radar` | NOAA connector | Flink, MinIO writer | 6 | 6h |
| `raw.ais.vessels` | AIS connector | Flink GeoEnrichment | 12 | 24h |
| `raw.aqi.sensors` | AQICN connector | Flink, TimescaleDB writer | 6 | 7d |
| `raw.gtfs.vehicles` | GTFS-RT connector | Flink | 6 | 1h |
| `alerts.all` | alert-service | notification, ws-gateway | 6 | 7d |

### 8.2 Schema Registry

**Confluent Schema Registry** (OSS) enforces Avro schemas on all Kafka topics. Schema evolution follows backward-compatible rules. Prevents connector bugs from corrupting downstream consumers.

### 8.3 Backpressure & Flow Control

- Flink operators use bounded queues with configurable capacity
- ws-gateway uses per-client send buffers; clients slower than 500ms/frame are put in degraded mode (receive 1-in-N messages)
- Connectors implement exponential backoff on upstream API rate limit (429) responses

---

## 9. API Design Specification

### 9.1 REST API (Layer Management & Queries)

Base URL: `/api/v1`

#### Layers

```
GET    /layers                    → List all registered layers + metadata
GET    /layers/{id}               → Layer detail (schema, sources, update frequency)
GET    /layers/{id}/features      → GeoJSON FeatureCollection (static/snapshot)
GET    /layers/{id}/features/{fid} → Single entity detail
```

#### Tiles

```
GET    /tiles/{layer}/{z}/{x}/{y}.mvt   → Vector tile (pbf/mvt)
GET    /tiles/{layer}/{z}/{x}/{y}.png   → Raster tile (imagery layers)
```

#### Analytics

```
POST   /analytics/heatmap         → H3 hexagon density map for a layer + bbox + time range
POST   /analytics/correlate       → Cross-layer correlation by spatial proximity
POST   /analytics/timeseries      → Metric timeseries for a sensor/entity
GET    /analytics/summary         → Dashboard-level aggregate stats
```

#### Alerts

```
GET    /alerts                    → List active alerts
POST   /alerts                    → Create alert rule
DELETE /alerts/{id}               → Remove alert rule
```

#### Search

```
GET    /search?q=&layers=&bbox=   → Unified entity + location search
```

### 9.2 WebSocket API

**Connection:** `wss://api.pigeonseye.io/ws`

**Authentication:** Token in query param `?token=<jwt>` (upgraded to header-based in v2)

**Message Envelope:**

```typescript
// Client → Server
type ClientMessage =
  | { type: "subscribe";   topics: string[] }
  | { type: "unsubscribe"; topics: string[] }
  | { type: "ping" }

// Server → Client
type ServerMessage =
  | { type: "feature_update"; layer: string; data: GeoJSON.Feature }
  | { type: "feature_batch";  layer: string; data: GeoJSON.FeatureCollection }
  | { type: "alert";          alert: Alert }
  | { type: "pong" }
  | { type: "error";          code: string; message: string }
```

**Subscription topics map 1:1 to Kafka topics** but exposed with friendly names:
```
subscribe: ["layer.flights", "layer.weather", "layer.ais"]
```

### 9.3 GraphQL API (Advanced Queries — Phase 2)

Expose a GraphQL endpoint via **Hasura** (OSS) over PostGIS for complex relational queries:
- Spatial operators: `st_within`, `st_dwithin`, `st_intersects`
- Subscriptions for live data (over WebSocket transport)
- Restricts to read-only queries in public API; write access only for internal services

---

## 10. Open-Source Data Feeds & Integration

### 10.1 Phase 1 Data Sources

| Layer | Source | Protocol | Update Freq | Notes |
|---|---|---|---|---|
| Base Map | **OpenStreetMap** via Protomaps | Static tiles | Weekly OSM dump | Self-hosted Protomaps PMTiles |
| Flights | **OpenSky Network** REST API | REST poll | 10s | Free tier: 100 req/day; state vectors |
| Maritime (AIS) | **AISHub** / **MarineTraffic OSS** | UDP/TCP feed | 5s | AISHub free for non-commercial |
| Weather Radar | **NOAA MRMS** | HTTP (GRIB2) | 2 min | Global radar mosaic |
| Weather Forecast | **Open-Meteo** | REST | 15 min | Fully OSS, no key required |
| Air Quality | **AQICN** / **OpenAQ** | REST | 15–60 min | OpenAQ: fully open, 17k+ stations |
| Public Transit | **GTFS-RT feeds** (city-specific) | Protobuf/HTTP | 30s | 100s of cities publish free GTFS-RT |
| Satellite Imagery | **Copernicus (Sentinel-2)** | STAC API | 5-day revisit | ESA open data; COG format |
| Night-time Lights | **VIIRS / NASA FIRMS** | HTTP | Daily | NASA Earthdata open access |
| Elevation / DEM | **OpenTopography / SRTM** | REST / COG | Static | 30m resolution globally |
| Population Density | **WorldPop** / **GHSL** | COG/GeoTIFF | Annual | Open license |
| Land Use | **ESA WorldCover** | COG | Annual | 10m resolution |
| Disasters | **GDACS** / **ReliefWeb** | REST/RSS | Real-time | UN-backed feeds |
| Earthquake | **USGS Earthquake Hazards** | GeoJSON Feed | Real-time | Free, no key |
| Fire / FIRMS | **NASA FIRMS** | JSON/CSV | 1h | Active fire locations globally |
| Disease Outbreaks | **WHO / ProMED** | RSS/API | Daily | Aggregated alerts |
| Admin Boundaries | **GADM** / **Natural Earth** | Shapefile/GeoJSON | Quarterly | Open license |

### 10.2 Connector Configuration Schema

Each connector is declared in a YAML registry:

```yaml
connectors:
  - id: opensky_flights
    class: OpenSkyConnector
    enabled: true
    output_topic: raw.flights.positions
    config:
      endpoint: https://opensky-network.org/api/states/all
      poll_interval_s: 10
      bbox: null  # null = global; or [lon_min, lat_min, lon_max, lat_max]
      rate_limit_rps: 0.1
    auth:
      type: basic
      secret_ref: opensky/credentials
```

---

## 11. Performance & Latency Requirements

### 11.1 SLAs by Component

| Metric | Target | Hard Limit |
|---|---|---|
| Map tile load (vector, p95) | < 200ms | 500ms |
| Map tile load (raster imagery, p95) | < 400ms | 1000ms |
| WebSocket entity update delivery | < 500ms from source | 2000ms |
| REST API response (entity list, p95) | < 300ms | 1000ms |
| Analytics query (heatmap, p95) | < 1500ms | 5000ms |
| Time-to-interactive (app load) | < 2.5s | 4s |
| WebSocket reconnect | < 3s | 10s |
| Alert rule evaluation latency | < 100ms | 500ms |

### 11.2 Rendering Performance Targets

| Metric | Target |
|---|---|
| Frame rate (map interaction) | 60fps (desktop), 30fps (mobile) |
| Max concurrent Deck.gl objects | 500,000 points before LOD kick-in |
| LOD strategy | H3 aggregation at zoom < 8; individual entities at zoom ≥ 8 |
| JS main thread budget | < 16ms/frame; all parsing in WebWorkers |
| Initial bundle size (gzipped) | < 600KB (map engine lazy-loaded separately) |

### 11.3 Optimization Strategies

**Tile Caching:**
- L1: CDN edge (Cloudflare cache, 5-min TTL for real-time tiles)
- L2: Redis (60s TTL for real-time, 24h for static)
- L3: Martin in-memory tile cache

**Data LOD (Level of Detail):**
- Zoom < 4: Country-level aggregates only
- Zoom 4–8: H3 resolution 5 hexagon aggregates (ClickHouse materialized view)
- Zoom 8–12: H3 resolution 7 hex + individual high-importance entities
- Zoom > 12: Full entity dataset with all properties

**WebSocket Message Optimization:**
- Delta-encoding for position updates (only changed fields)
- Binary MessagePack encoding over JSON for high-frequency layers (flights, AIS) — 60% payload reduction
- Topic backpressure: client specifies `max_fps` per subscription

**Frontend Bundle Strategy:**
```
core.js           ~200KB  (React, Zustand, routing)
map-engine.js     ~350KB  (MapLibre, loaded after first render)
deck-layers.js    ~280KB  (Deck.gl, lazy-loaded per layer activation)
charts.js         ~120KB  (Observable Plot, loaded on first panel open)
```

---

## 12. UX/UI Technical Design System

### 12.1 Design Language: "Operational Dark"

The visual language takes inspiration from mission-critical monitoring systems — satellite ground control, naval operations rooms — while remaining approachable to non-specialist users. The aesthetic is:

- **Dark by default** — near-black background preserves map contrast and reduces eye strain during extended monitoring sessions
- **Cartographic precision** — typography and overlay elements never compete with the map; they annotate it
- **Data-ink maximalism** — every pixel either communicates data or creates necessary breathing room
- **Surgical color use** — a restrained palette of ~5 accent colors, each semantically bound to a data category

### 12.2 Design Tokens

```css
:root {
  /* Surfaces */
  --surface-base:        #0a0c0f;
  --surface-raised:      #111417;
  --surface-overlay:     #181c22;
  --surface-border:      #252a33;

  /* Text */
  --text-primary:        #e8ecf0;
  --text-secondary:      #7a8899;
  --text-muted:          #4a5568;

  /* Layer category colors (semantic) */
  --layer-mobility:      #38bdf8;  /* sky blue */
  --layer-weather:       #a78bfa;  /* violet */
  --layer-environment:   #4ade80;  /* green */
  --layer-maritime:      #22d3ee;  /* cyan */
  --layer-aviation:      #fb923c;  /* orange */
  --layer-socio:         #f472b6;  /* pink */
  --layer-risk:          #f87171;  /* red */
  --layer-energy:        #facc15;  /* amber */

  /* System */
  --accent-primary:      #3b82f6;
  --accent-success:      #22c55e;
  --accent-warning:      #f59e0b;
  --accent-danger:       #ef4444;

  /* Map basemap dark tokens (injected into MapLibre style) */
  --map-water:           #0d1520;
  --map-land:            #131820;
  --map-road-minor:      #1e2530;
  --map-road-major:      #252e3d;
  --map-label:           #6b7a8d;
}
```

### 12.3 Typography

| Role | Typeface | Weight | Notes |
|---|---|---|---|
| UI Labels | **IBM Plex Mono** | 400, 500 | Monospace for data values; precise |
| Panel Headers | **Syne** | 700 | Geometric, authoritative |
| Body / Descriptions | **DM Sans** | 400, 500 | Readable, neutral |
| Map Labels | **Noto Sans** subset | 400 | Loaded by MapLibre style |
| Alert / Status | **IBM Plex Mono** | 600 | Consistent with data labels |

### 12.4 Layout Architecture

```
┌──────────────────────────────────────────────────────────┐
│  TOPBAR (48px)  Logo | Search | Time Controls | Profile  │
├──────┬───────────────────────────────────────┬───────────┤
│      │                                       │           │
│ SIDE │           MAP CANVAS                  │  DETAIL   │
│ PANEL│         (fills remaining)             │  PANEL    │
│(280px│                                       │ (380px)   │
│ col) │                                       │ (slide-in)│
│      │                                       │           │
│      ├───────────────────────────────────────┤           │
│      │  TIME SLIDER (collapsed by default)   │           │
└──────┴───────────────────────────────────────┴───────────┘
          FLOATING: Alert Toast Stack (bottom-right)
          FLOATING: Map Controls (zoom, compass, 3D toggle)
          FLOATING: Layer Quick-Toggle (bottom-center)
```

**Side Panel (Layer Manager):**
- Layer categories accordion
- Per-layer: toggle, opacity slider, color scheme selector, info tooltip
- Drag-to-reorder stack
- Collapse to icon rail (64px) for more map space

**Detail Panel (Entity Drill-Down):**
- Slides in from right on entity click
- Header: entity type icon + ID + live badge
- Property table with formatted values (altitude in meters/feet toggle)
- Embedded mini time-series chart for sensor entities
- Quick actions: track, alert, share

### 12.5 Micro-interaction Specifications

| Interaction | Behavior | Duration |
|---|---|---|
| Layer toggle ON | Layer fades in (opacity 0→1) + side panel row highlight | 250ms ease-out |
| Layer toggle OFF | Opacity 1→0, entities dissolve | 200ms ease-in |
| Entity click | Map flies to entity + detail panel slides in | 400ms ease-in-out |
| Alert arrival | Toast slides in from bottom-right with pulse animation | 300ms spring |
| New entity appear | Scale 0→1 with brief glow in layer color | 400ms spring |
| Time slider scrub | Map updates at 30fps during scrub; full quality on release | — |
| Panel open/close | CSS `clip-path` animation for crisp edge reveal | 300ms ease |

### 12.6 Accessibility

- WCAG AA contrast compliance for all text on dark surfaces
- Full keyboard navigation for layer panel and entity selection
- ARIA live regions for alert announcements
- Reduced motion mode: all animations replaced with instant transitions

---

## 13. Security & Privacy

### 13.1 Authentication & Authorization

- **Keycloak** (OSS) as identity provider
- JWT tokens (RS256), 15-min access token + 7-day refresh token
- Roles: `viewer`, `analyst`, `admin`, `api_consumer`
- API keys for programmatic access (hashed in DB, shown once at creation)
- Rate limiting per API key via Kong plugin (sliding window in Redis)

### 13.2 Data Privacy

- Camera feed metadata (if integrated): streams are proxy-only; raw RTSP never exposed to browser
- No PII stored in entity snapshots (no user tracking data)
- GDPR compliance: data retention policies enforced via partition drops (TimescaleDB) and TTL expiry (Valkey)
- Social media geo-signals: aggregated at H3 cell level before storage; raw post content never retained

### 13.3 Transport Security

- TLS 1.3 enforced on all connections (HTTPS + WSS)
- HSTS with preload
- CSP headers restricting script sources to self + defined CDNs
- WebSocket origin validation

### 13.4 Operational Security

- All secrets in **HashiCorp Vault** (OSS); no secrets in env vars or config files
- Container images scanned via **Trivy** in CI
- Kafka mTLS between brokers and services
- PostGIS: row-level security for multi-tenant layer isolation (Phase 2+)

---

## 14. Infrastructure & Deployment

### 14.1 Containerization & Orchestration

- All services containerized via **Docker** (multi-stage builds, distroless base images)
- Orchestrated on **Kubernetes** (K8s 1.30+)
- Helm charts per service; Helmfile for environment management
- Namespace isolation: `ingestion`, `streaming`, `api`, `storage`, `observability`

### 14.2 Cluster Architecture (Production)

```
Control Plane: 3 nodes (HA)
Worker Pools:
  - general:    4 × 8vCPU/32GB   (API services, connectors)
  - compute:    3 × 16vCPU/64GB  (Flink, ClickHouse)
  - storage:    3 × 8vCPU/128GB  (PostGIS, TimescaleDB, Valkey)
  - gpu:        2 × 8vCPU/32GB + GPU (ML, Phase 3)
```

### 14.3 GitOps Deployment

- **ArgoCD** for declarative continuous delivery
- Branch strategy: `main` → staging auto-deploy; `release/*` → production manual gate
- Canary deployments via Argo Rollouts (5% → 25% → 100% traffic shift)
- Feature flags via **Unleash** (OSS) for progressive feature rollout

### 14.4 Environment Configuration

| Environment | Purpose | Notes |
|---|---|---|
| `dev` | Local development | Docker Compose; mocked real-time feeds |
| `staging` | Integration testing | Full K8s; reduced connector poll rates |
| `production` | Live system | Full scale; alert paging enabled |

**Local Dev:** `docker-compose up` brings up a complete local stack with Kafka, PostGIS, Valkey, Martin, and frontend — no external dependencies except data feeds.

---

## 15. Observability & Reliability

### 15.1 Metrics

- **Prometheus** scrapes all services (Go: native; Python: `prometheus-client`; Rust: `metrics-rs`)
- **Grafana** dashboards (self-hosted) for:
  - Data freshness per layer (time since last message)
  - Kafka consumer lag per topic
  - WebSocket connection count + message throughput
  - Tile cache hit rate
  - API latency histograms (p50, p95, p99)

### 15.2 Logging

- Structured JSON logs everywhere (no plaintext log lines)
- **OpenTelemetry** SDK in all services for trace + log correlation
- Aggregated in **Grafana Loki** (OSS)
- Log levels: `ERROR` always paged; `WARN` aggregated in weekly review

### 15.3 Tracing

- **Tempo** (Grafana OSS) for distributed trace storage
- Trace propagation via W3C TraceContext headers
- Every WebSocket message carries a trace ID for end-to-end latency debugging
- Tile service traces include cache hit/miss, PostGIS query time, serialization time

### 15.4 Alerting

- **Grafana Alerting** (OSS) → PagerDuty / OpsGenie
- Critical alerts: data freshness breach, Kafka lag > 10k messages, API error rate > 1%, tile p95 > 500ms
- Dead man's switch on each connector: alert if no message produced in 2× expected poll interval

### 15.5 SLO Framework

| Service | SLO | Measurement Window |
|---|---|---|
| API availability | 99.9% | 30 days |
| WebSocket delivery (flights) | 95% of updates < 1s | 24 hours |
| Tile cache hit rate | > 85% | 1 hour |
| Data freshness (flights) | < 30s stale, 99% of time | 1 hour |

---

## 16. Testing Strategy

### 16.1 Unit Tests

- All business logic (normalization, enrichment, alert evaluation): Vitest (frontend) / pytest (Python) / go test (Go)
- Target: 80% line coverage on core service logic

### 16.2 Integration Tests

- Kafka connector tests: spin up embedded Kafka (Testcontainers) and assert output topic messages
- PostGIS query tests: Testcontainers with PostGIS image; assert spatial query correctness
- WebSocket gateway: load test with k6 WebSocket scenario (1000 concurrent connections)

### 16.3 End-to-End Tests

- **Playwright** E2E: map loads, layer toggles, entity click drill-down, alert creation
- Visual regression: Playwright screenshot diffing for map render consistency
- Run against staging environment post-deploy

### 16.4 Performance Tests

- **k6** load tests for REST API: ramp to 1000 RPS, assert p95 < SLA
- Deck.gl render benchmark: `@deck.gl/test-utils` frame rate test with 100k entities
- Tile service stress test: 100 concurrent tile requests, assert < 200ms p95

### 16.5 Chaos Engineering (Phase 2)

- **Chaos Monkey** / **Chaos Mesh** for K8s: random pod kills, network partitions
- Validate connector failover and Flink checkpoint recovery

---

## 17. Tech Stack Summary

### Open-Source Stack

| Category | Technology |
|---|---|
| **Frontend Framework** | React 19, TypeScript, Vite |
| **Map Engine** | MapLibre GL JS |
| **GPU Visualization** | Deck.gl v9 |
| **State Management** | Zustand, Jotai |
| **Animation** | Motion One |
| **Charts** | Observable Plot |
| **API Gateway** | Kong (OSS) |
| **Backend Services** | Go, Python, Rust (Tokio) |
| **Stream Processing** | Apache Flink |
| **Message Broker** | Apache Kafka (KRaft) |
| **Schema Registry** | Confluent Schema Registry (OSS) |
| **Primary DB** | PostgreSQL 16 + PostGIS |
| **Time-series DB** | TimescaleDB |
| **Analytical DB** | ClickHouse |
| **Cache / Pub-sub** | Valkey (Redis OSS fork) |
| **Tile Server** | Martin (Rust) |
| **Raster Tile Server** | TiTiler |
| **Object Storage** | MinIO |
| **Auth/Identity** | Keycloak |
| **Secret Management** | HashiCorp Vault |
| **Container Runtime** | Docker |
| **Orchestration** | Kubernetes |
| **GitOps** | ArgoCD |
| **Feature Flags** | Unleash |
| **Metrics** | Prometheus + Grafana |
| **Logging** | Grafana Loki + OpenTelemetry |
| **Tracing** | Grafana Tempo |
| **Data Transforms** | dbt |
| **Workflow Orchestration** | Apache Airflow |
| **CI/CD** | GitHub Actions |
| **Testing (E2E)** | Playwright |
| **Load Testing** | k6 |

---

## 18. Open Questions & Decisions Log

| # | Question | Options | Status | Owner |
|---|---|---|---|---|
| 1 | Raster tile serving: Martin vs TiTiler vs pg_tileserv | Martin (vectors) + TiTiler (rasters) appears optimal | **Decided** | Infra |
| 2 | WebSocket binary protocol: MessagePack vs FlatBuffers | MessagePack simpler; FlatBuffers faster for high-frequency | **Open** | Backend |
| 3 | H3 vs S2 for spatial indexing | H3 has better OSS tooling + Deck.gl native support | **Decided** | Backend |
| 4 | GraphQL (Hasura) in Phase 1 or Phase 2 | Defer to Phase 2; REST + WS sufficient for MVP | **Decided** | Backend |
| 5 | OpenSky rate limits for global bbox | Free tier may need regional bbox rotation strategy | **Open** | Data |
| 6 | GTFS-RT feed aggregation service vs per-city connectors | Connector template + registry; one process per city | **Decided** | Data |
| 7 | CDN provider for tile edge caching | Cloudflare (OSS-friendly); self-hosted Nginx fallback | **Open** | Infra |
| 8 | Mobile app (React Native vs PWA) | PWA first; native app in Phase 3 | **Decided** | Product |
| 9 | AI inference hardware (Phase 3) | GPU node pool in K8s; ONNX Runtime for model serving | **Open** | ML |

---

*This TRD is a living document. All decisions in §18 should be resolved before Phase 1 implementation begins. Architecture diagrams should be maintained in the `/docs/architecture/` directory of the monorepo as code (Mermaid / D3 / Excalidraw).*
