# Pigeon's Eye – Product Requirements Document (PRD)

## 1. Overview

Pigeon's Eye is a unified geospatial intelligence platform that aggregates heterogeneous open data streams into a single, interactive map interface. The system enables users to visualize, overlay, and interact with multi-domain datasets (real-time and static) to derive situational awareness, insights, and decision support.

---

## 2. Vision

Create a "God's-eye" (or pigeon’s-eye) operational layer over the physical world where users can:

* Observe real-time conditions
* Correlate cross-domain signals
* Perform exploratory and analytical workflows
* Build actionable intelligence

---

## 3. Target Users

### Primary

* Urban planners
* Disaster response teams
* Government agencies
* Mobility & logistics companies

### Secondary

* Researchers & analysts
* OSINT investigators
* Climate & environmental scientists
* Smart city developers

---

## 4. Core Use Cases

1. Disaster Monitoring (floods, earthquakes, storms)
2. Urban Traffic & Mobility Analysis
3. Environmental Monitoring (deforestation, air quality)
4. Surveillance & OSINT workflows
5. Infrastructure Planning
6. Aviation and maritime tracking
7. Public health monitoring

---

## 5. Data Layers (Core + Extended)

### 5.1 Base Layers

* Maps (vector tiles)
* Satellite imagery
* Street View

### 5.2 Real-time Data Layers

* Traffic flow
* Public transport (GTFS real-time)
* Flight tracking (OpenSky Network)
* Maritime tracking (AIS)
* Weather (live radar, forecasts)
* Air quality (AQI sensors)
* IoT sensors (noise, pollution, energy)
* CCTV / public camera feeds
* Social media signals (geo-tagged)

### 5.3 Environmental & Physical Layers

* Terrain & elevation (DEM)
* Hydrology (rivers, flood zones)
* Forestry cover
* Biodiversity hotspots
* Soil & geology
* Climate zones

### 5.4 Socio-economic Layers

* Population density (gridded)
* Demographics (age, gender, income)
* Economic indicators (GDP, employment)
* Land use / zoning
* Real estate data

### 5.5 Health & Risk Layers

* Disease outbreaks
* Hospital infrastructure
* Disaster risk zones
* Emergency response infrastructure

### 5.6 Mobility & Movement

* Mobility heatmaps
* Ride-hailing density
* Footfall analytics

### 5.7 Advanced / Differentiated Layers

* Satellite change detection (time slider)
* Night-time lights (economic proxy)
* Supply chain flows
* Energy grid (power plants, outages)
* Internet outages / network health
* Crime data (if available)

---

## 6. Key Features

### 6.1 Layer Management System

* Toggle layers on/off
* Layer grouping (categories)
* Opacity control
* Priority stacking (z-index control)

### 6.2 Interactive Map UI

* Clickable entities (camera, aircraft, sensors)
* Drill-down panels
* Multi-layer correlation
* Time slider for temporal datasets

### 6.3 Live Feed Viewer

* Embedded camera streams
* Aircraft trajectories
* Sensor data streaming

### 6.4 Search & Navigation

* Location search
* Entity search (flight ID, sensor ID)

### 6.5 Analytics Engine

* Cross-layer correlation
* Alerts (threshold-based)
* Heatmaps & clustering

### 6.6 Scenario Builder (Advanced)

* Simulate flooding, traffic rerouting, etc.

### 6.7 API & Extensibility

* Plugin architecture for new data layers
* Public API for developers

---

## 7. System Architecture

### 7.1 Frontend

* Map renderer: Mapbox GL JS / Deck.gl
* UI: React
* WebGL for high-performance rendering

### 7.2 Backend

* Data ingestion pipelines (Kafka)
* ETL/ELT pipelines
* Real-time processing (Flink / Spark Streaming)
* API layer (GraphQL + REST)

### 7.3 Storage

* Time-series DB (InfluxDB / TimescaleDB)
* Geospatial DB (PostGIS)
* Object storage (S3 for imagery)

### 7.4 Data Integration Layer

* Standardization (GeoJSON, vector tiles)
* Schema normalization
* Data validation

### 7.5 Streaming Infrastructure

* WebSockets for real-time updates

---

## 8. Data Sources (Examples)

* OpenStreetMap
* OpenSky Network
* NASA / USGS (satellite data)
* Copernicus (EU)
* NOAA (weather)
* Local government open data portals
* GTFS feeds

---

## 9. UX Principles

* Progressive disclosure (avoid clutter)
* High-performance rendering
* Contextual drill-down
* Minimal latency for real-time feeds

---

## 10. Monetization Strategy

* SaaS subscription (enterprise)
* API usage pricing
* Premium data integrations

---

## 11. Metrics of Success

* Active users
* Layer usage frequency
* Session duration
* Query latency
* Data freshness

---

## 12. Risks & Challenges

* Data reliability and consistency
* Latency in real-time feeds
* Privacy concerns (camera feeds, tracking)
* Licensing restrictions
* Scalability of rendering

---

## 13. Roadmap

### Phase 1 (MVP)

* Base map + 5–6 key layers
* Basic layer toggling
* Limited real-time feeds

### Phase 2

* Advanced analytics
* More datasets
* Time-series visualization

### Phase 3

* AI insights (prediction, anomaly detection)
* Scenario simulation

---

## 14. Future Enhancements

* AI copilots for geospatial queries
* Natural language interface
* AR/VR visualization
* Mobile application

---

## 15. Differentiation

Unlike traditional GIS tools, Pigeon's Eye focuses on:

* Real-time multi-domain integration
* Ease of use (non-GIS experts)
* Cross-layer intelligence
* OSINT + smart city convergence

---

## 16. Summary

Pigeon's Eye aims to become a unified observability layer for the physical world by combining geospatial, real-time, and socio-economic datasets into a single, interactive intelligence platform.
