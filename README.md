# Green Campus Energy Monitor

![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![RabbitMQ](https://img.shields.io/badge/RabbitMQ-3.13-FF6600?style=flat-square&logo=rabbitmq&logoColor=white)
![OpenAPI](https://img.shields.io/badge/OpenAPI-3.0-6BA539?style=flat-square&logo=openapiinitiative&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.x-3776AB?style=flat-square&logo=python&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white)
![Chart.js](https://img.shields.io/badge/Chart.js-4.x-FF6384?style=flat-square&logo=chartdotjs&logoColor=white)

It models an end-to-end energy telemetry platform for **Lviv Polytechnic National University** academic buildings (**Main**, **1st**, **4th**, and **5th / IKNI**) to monitor hourly electricity consumption, estimate carbon emissions, and surface abnormal power loads in real time.

---

## Visual Preview

### Dashboard Prototype (Dark Theme)
Minimalist dark-mode analytics interface with violet accents, custom accessible building filter dropdown, 7-day hourly consumption chart, and interactive alert resolution.

![Dashboard Preview](docs/images/dashboard-preview.png)

### OpenAPI 3.0 Specification (Swagger Editor)
Validated REST API contract covering telemetry ingestion, consumption analytics, and alert management with explicit error schemas (`400`, `409`, `422`).

![Swagger Preview](docs/images/swagger-preview.png)

---

## Key Features

- **Decoupled Telemetry Ingestion:** Sensor payloads are accepted via `POST /telemetry` and queued asynchronously in **RabbitMQ**, preventing data loss during database write spikes.
- **Strict Payload Validation & Deduplication:** Events follow `api/sensor-event.schema.json`. Duplicate `(sensor_id, recorded_at)` records are rejected with `409 Conflict`.
- **Pre-Aggregated Analytics:** Raw readings are stored in **PostgreSQL** and rolled up into hourly per-building series via the `hourly_building_energy` materialized view.
- **Carbon Footprint Estimation:** Converts electricity consumption into estimated CO₂ emissions (`0.40 kg CO₂ / kWh`).
- **Anomaly Detection & Alerting:** Automatically flags daytime peak threshold breaches (`warning`) and abnormal nighttime loads (`critical`), with full lifecycle tracking (`Active` → `Resolved`).
- **Zero-Build Interactive Dashboard:** Lightweight HTML5 / Tailwind CSS / Chart.js frontend with building-level filtering, cache-busted JSON fetching (`?t=<timestamp>`), and inline alert resolution.
- **QA & Documentation Ready:** Includes structured requirements, architecture diagrams, ERD, and a boundary-value-analysis (BVA) test plan.

---

## Architecture Overview

```mermaid
flowchart LR
    S[Smart Sensors / seed_data.py] -->|POST /telemetry| API[Ingestion API<br/>OpenAPI 3.0]
    API -->|Publish JSON Event| MQ[(RabbitMQ<br/>AMQP :5672)]
    MQ -->|Consume & Validate| W[Background Worker]
    W -->|INSERT| DB[(PostgreSQL :5433)]
    W -->|Threshold Check| AL[Alerts Table]
    DB -->|REFRESH| MV[Materialized View<br/>hourly_building_energy]
    MV -->|GET /consumption| UI[Dashboard UI<br/>HTML / Tailwind / Chart.js]
    AL -->|GET /alerts & PATCH /resolve| UI
```

---

## API Endpoints Summary

Full specification is available in [`api/openapi.yaml`](api/openapi.yaml) and can be explored interactively at [editor.swagger.io](https://editor.swagger.io/).

| Method | Endpoint | Description | Key Status Codes |
|--------|----------|-------------|------------------|
| `POST` | `/telemetry` | Ingest a sensor reading and queue it for processing | `201`, `400`, `409`, `422` |
| `GET` | `/buildings/{building_id}/consumption` | Retrieve hourly aggregated kWh and CO₂ series for a building | `200`, `404` |
| `GET` | `/alerts` | List anomaly alerts (filterable by status/severity) | `200` |
| `PATCH` | `/alerts/{alert_id}/resolve` | Mark an active anomaly alert as resolved | `200`, `404` |

---

## Tech Stack

| Layer | Technology | Details |
|-------|------------|---------|
| **Database** | PostgreSQL | Runs in Docker on port `5433`; uses UUID keys, composite uniqueness, and a materialized view |
| **Message Broker** | RabbitMQ | Runs in Docker (`5672` AMQP, `15672` Management UI); decouples ingestion from persistence |
| **API & Contracts** | OpenAPI 3.0 & JSON Schema | `api/openapi.yaml` and `api/sensor-event.schema.json` |
| **Data Generator** | Python 3 | `database/seed_data.py` generates 672 hourly readings + 3 guaranteed alerts |
| **Frontend Prototype** | HTML5, Tailwind CSS, Chart.js | Dark minimalist UI (`#111113` background, `#8b5cf6` accents), zero build step |
| **Local Hosting** | Python HTTP Server / IIS | Verified on both `http.server` and Windows IIS |

---

## Project Structure

```text
green-campus-energy-monitor/
├── api/
│   ├── openapi.yaml                 # REST API contract (OpenAPI 3.0)
│   └── sensor-event.schema.json     # RabbitMQ event payload schema
├── dashboard/
│   ├── app.js                       # Chart.js rendering, custom dropdown, alert resolution
│   ├── index.html                   # Minimalist dark-theme dashboard layout
│   └── mock-data.json               # Auto-generated 7-day telemetry dataset
├── database/
│   ├── schema.sql                   # Tables, constraints, and materialized view
│   ├── seed.sql                     # Auto-generated SQL INSERT script for pgAdmin
│   └── seed_data.py                 # Synthetic telemetry & anomaly generator
├── docs/
│   ├── images/
│   │   ├── dashboard-preview.png
│   │   └── swagger-preview.png
│   ├── 01-requirements.md           # Functional & non-functional requirements
│   ├── 02-architecture.md           # System data flow & component breakdown
│   ├── 03-database-erd.md           # Entity-relationship diagram & DB decisions
│   └── 04-qa-test-plan.md           # API validation & UI test cases (BVA, 409, UI)
├── docker-compose.yml               # PostgreSQL & RabbitMQ local infrastructure
└── README.md
```

---

## Quick Start

### 1. Clone the repository
```bash
git clone [https://github.com/Stup1duck/green-campus-energy-monitor.git](https://github.com/Stup1duck/green-campus-energy-monitor.git)
cd green-campus-energy-monitor
```

### 2. Start Infrastructure (PostgreSQL & RabbitMQ)
```bash
docker compose up -d
```
- **PostgreSQL:** `localhost:5433`
- **RabbitMQ Management UI:** `http://localhost:15672`

### 3. Initialize the Database & Generate Mock Data
Run the generator script:
```bash
python database/seed_data.py
```
This outputs two files:
- `database/seed.sql` — execute in **pgAdmin** (or `psql`) right after `database/schema.sql` to populate all tables and refresh `hourly_building_energy`.
- `dashboard/mock-data.json` — consumed directly by the dashboard prototype.

Expected console output:
```text
Done! Generated 672 readings and 3 alerts.
Files created: dashboard/mock-data.json and database/seed.sql
```

### 4. Run the Dashboard Locally

**Option A — Python HTTP Server (fastest):**
```bash
python -m http.server 8080 --directory dashboard
```
Open **`http://localhost:8080`** in your browser.

**Option B — Windows IIS:**
1. Open **IIS Manager** (`inetmgr`) → **Sites** → **Add Website...** pointing to the `dashboard/` folder (e.g., port `8080`).
2. Set the Application Pool `.NET CLR version` to **No Managed Code**.
3. Ensure **Anonymous Authentication** uses **Application pool identity** (or grant `Read & execute` permissions on `dashboard/` to `IUSR` / `IIS_IUSRS`).
4. Under **MIME Types**, verify `.json` is mapped to `application/json`.

---

## Documentation Index

- **[01 — Requirements & Scope](docs/01-requirements.md):** Project domain, functional (`FR-1`–`FR-6`), and non-functional requirements.
- **[02 — System Architecture](docs/02-architecture.md):** End-to-end Mermaid diagram and component responsibilities.
- **[03 — Database Schema & ERD](docs/03-database-erd.md):** Entity-relationship diagram, composite constraints, and materialized view strategy.
- **[04 — QA Test Plan](docs/04-qa-test-plan.md):** API contract tests (`400`, `409`, `422`), BVA edge cases, and dashboard integration checks.

---

## Roadmap

- [ ] Implement a live FastAPI backend service + RabbitMQ consumer worker to replace static `mock-data.json`.
- [ ] Add automated API & schema validation tests (`pytest` + `jsonschema`).
- [ ] Containerize the dashboard behind Nginx in `docker-compose.yml`.
- [ ] Add date-range filtering and CSV export for campus sustainability reporting.
- [ ] Deploy a live interactive demo on GitHub Pages / Vercel.

---

## Author

**Vasyl Karabinovych** — Computer-Aided Design & Software Engineering student at Lviv Polytechnic National University.