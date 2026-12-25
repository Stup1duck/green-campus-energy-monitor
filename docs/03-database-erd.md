# 03 — Database Schema & ERD

## Entity-Relationship Diagram

```mermaid
erDiagram
    BUILDINGS ||--o{ SENSORS : "has"
    SENSORS ||--o{ SENSOR_READINGS : "records"
    SENSORS ||--o{ ALERTS : "triggers"

    BUILDINGS {
        int building_id PK
        string name
        string address
        decimal total_area_sqm
    }

    SENSORS {
        uuid sensor_id PK
        int building_id FK
        string room_number
        string sensor_type
        string status
    }

    SENSOR_READINGS {
        bigserial reading_id PK
        uuid sensor_id FK
        timestamptz recorded_at
        decimal value
        string unit
    }

    ALERTS {
        serial alert_id PK
        uuid sensor_id FK
        string severity
        text message
        timestamptz created_at
        boolean is_resolved
    }