# 02 — System Architecture

## Data Flow Diagram

```mermaid
flowchart LR
    S[Smart Energy Sensors / seed_data.py] -->|POST /telemetry| API[Ingestion API<br/>OpenAPI 3.0]
    API -->|Publish JSON Event| MQ[(RabbitMQ<br/>AMQP :5672)]
    MQ -->|Consume & Validate| W[Background Worker]
    W -->|INSERT| DB[(PostgreSQL :5433)]
    W -->|Threshold Check| AL[Alerts Table]
    DB -->|REFRESH| MV[Materialized View<br/>hourly_building_energy]
    MV -->|GET /consumption| UI[Dashboard UI<br/>HTML / Tailwind / Chart.js]
    AL -->|GET /alerts & PATCH /resolve| UI