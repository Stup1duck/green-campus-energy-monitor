# 04 — QA Test Plan & Verification Cases

## 1. API Contract & Validation Cases (`POST /telemetry`)
| ID | Scenario | Input / Condition | Expected Result |
|----|----------|-------------------|-----------------|
| TC-01 | Valid reading | Valid `sensor_id`, `recorded_at`, `value: 24.5`, `unit: "kWh"` | `201 Created`, JSON response with `status: "accepted"` and `reading_id` |
| TC-02 | Missing required field | Payload missing `sensor_id` or `recorded_at` | `400 Bad Request` |
| TC-03 | Duplicate reading | Same `sensor_id` + `recorded_at` sent twice | `409 Conflict` |
| TC-04 | BVA — negative value | `value: -0.1` | `422 Unprocessable Entity` |
| TC-05 | BVA — zero boundary | `value: 0.0` | `201 Created` (valid idle load) |
| TC-06 | Unknown sensor type | `sensor_type: "invalid_type"` | `422 Unprocessable Entity` |

## 2. Dashboard & Integration Cases
| ID | Scenario | Steps | Expected Result |
|----|----------|-------|-----------------|
| TC-07 | Data seeding | Run `python database/seed_data.py` | Console outputs `Done! Generated 672 readings and 3 alerts.`; creates `seed.sql` and `mock-data.json` |
| TC-08 | Building filter | Select `5th Academic Building` in custom dropdown | KPI cards (`Total Energy`, `CO₂`) and hourly chart update to reflect only building 4 |
| TC-09 | Alert resolution | Click **Resolve** on an active alert row | Status changes to `Resolved` (violet), button changes to `Done`, `Active Alerts` KPI decrements by 1 |
| TC-10 | Cache freshness | Regenerate `mock-data.json` and hard-refresh (`Ctrl+F5`) | `fetch('./mock-data.json?t=' + Date.now())` loads updated data with no stale cache |