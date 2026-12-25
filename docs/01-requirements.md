# 01 — Requirements & Project Scope

## 1. Overview
**Green Campus Energy Monitor** is a System Design portfolio project aligned with **SE4GD (Software Engineering for Green Deal)**. It models an energy telemetry and anomaly-detection platform for **Lviv Polytechnic National University** academic buildings:
- Main Academic Building (`building_id: 1`)
- 1st Academic Building (`building_id: 2`)
- 4th Academic Building (`building_id: 3`)
- 5th Academic Building / IKNI (`building_id: 4`)

The goal is to track hourly electricity consumption, estimate associated CO₂ emissions, and surface abnormal loads (e.g., high nighttime usage or daytime peak threshold breaches).

## 2. Functional Requirements
- **FR-1 (Telemetry Ingestion):** The system shall accept sensor readings via REST API (`POST /telemetry`) and queue events asynchronously through RabbitMQ.
- **FR-2 (Deduplication & Validation):** Readings must be validated against JSON Schema (`sensor-event.schema.json`). Duplicate `(sensor_id, recorded_at)` pairs must be rejected with `409 Conflict`.
- **FR-3 (Storage & Aggregation):** Readings are stored in PostgreSQL and aggregated into hourly per-building series using the `hourly_building_energy` materialized view.
- **FR-4 (CO₂ Estimation):** Estimated carbon footprint is computed using a configurable emission factor (`0.40 kg CO₂ / kWh`).
- **FR-5 (Anomaly Alerts):** The system shall generate `warning` and `critical` alerts for peak daytime thresholds and abnormal nighttime loads, and allow marking alerts as resolved (`PATCH /alerts/{alert_id}/resolve`).
- **FR-6 (Dashboard UI):** Users shall filter consumption metrics by building (`All Buildings` or an individual building), inspect the 7-day hourly chart, and resolve active alerts in the web prototype.

## 3. Non-Functional Requirements
- **NFR-1 (Reliability):** Decoupled ingestion via RabbitMQ prevents telemetry loss during temporary database spikes.
- **NFR-2 (Portability):** Core infrastructure (`PostgreSQL` on port `5433`, `RabbitMQ` on ports `5672`/`15672`) runs via Docker Compose.
- **NFR-3 (Clarity & Usability):** Minimalist dark-theme dashboard UI with consistent purple accents, custom accessible dropdown filtering, and cache-busted JSON fetching for reliable local testing.