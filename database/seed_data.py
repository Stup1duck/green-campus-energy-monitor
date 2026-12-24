import json
import random
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

BUILDINGS = [
    {"building_id": 1, "name": "Main Academic Building", "address": "Stepana Bandery St, 12", "area": 18500.0},
    {"building_id": 2, "name": "1st Academic Building", "address": "Karpinskoho St, 2/4", "area": 9200.0},
    {"building_id": 3, "name": "4th Academic Building", "address": "Ustiyanovycha St, 5", "area": 7400.0},
    {"building_id": 4, "name": "5th Academic Building (IKNI)", "address": "Stepana Bandery St, 28a", "area": 11300.0},
]

SENSORS = []
for b in BUILDINGS:
    SENSORS.append({
        "sensor_id": str(uuid.uuid4()),
        "building_id": b["building_id"],
        "building_name": b["name"],
        "room_number": "Main Panel",
        "sensor_type": "electricity_kwh",
        "status": "active",
    })

now = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
start_time = now - timedelta(days=7)

readings = []
alerts = []

CO2_FACTOR = 0.40

for hour_offset in range(7 * 24):
    ts = start_time + timedelta(hours=hour_offset)
    hour = ts.hour
    is_weekend = ts.weekday() >= 5

    for s in SENSORS:
        if is_weekend:
            base = random.uniform(4.0, 9.0)
        elif 9 <= hour <= 18:
            base = random.uniform(28.0, 52.0)
        elif 7 <= hour < 9 or 18 < hour <= 20:
            base = random.uniform(14.0, 24.0)
        else:
            base = random.uniform(5.0, 10.0)

        if s["building_id"] == 4 and hour == 2 and hour_offset in (50, 122):
            base = round(random.uniform(36.0, 44.0), 2)
            alerts.append({
                "sensor_id": s["sensor_id"],
                "building_name": s["building_name"],
                "severity": "critical",
                "message": f"Abnormal night load ({base} kWh) detected in {s['building_name']} at {ts.strftime('%Y-%m-%d %H:00 UTC')}",
                "created_at": ts.isoformat(),
                "is_resolved": False,
            })

        if s["building_id"] == 1 and hour == 14 and hour_offset == 86:
            base = 61.5
            alerts.append({
                "sensor_id": s["sensor_id"],
                "building_name": s["building_name"],
                "severity": "warning",
                "message": f"Peak power threshold exceeded ({base} kWh) in {s['building_name']}",
                "created_at": ts.isoformat(),
                "is_resolved": False,
            })

        readings.append({
            "sensor_id": s["sensor_id"],
            "building_id": s["building_id"],
            "recorded_at": ts.isoformat(),
            "value": round(base, 2),
            "unit": "kWh",
        })

root = Path(__file__).resolve().parent.parent
dashboard_dir = root / "dashboard"
dashboard_dir.mkdir(exist_ok=True)

total_kwh = round(sum(r["value"] for r in readings), 2)
mock_payload = {
    "generated_at": now.isoformat(),
    "period_days": 7,
    "summary": {
        "total_kwh": total_kwh,
        "estimated_co2_kg": round(total_kwh * CO2_FACTOR, 2),
        "savings_vs_last_week_pct": 6.4,
        "active_alerts": len(alerts),
    },
    "buildings": BUILDINGS,
    "readings": readings,
    "alerts": alerts,
}

with open(dashboard_dir / "mock-data.json", "w", encoding="utf-8") as f:
    json.dump(mock_payload, f, indent=2)

sql_lines = ["-- Auto-generated seed data for Green Campus Energy Monitor\n"]

for b in BUILDINGS:
    sql_lines.append(
        f"INSERT INTO buildings (building_id, name, address, total_area_sqm) "
        f"VALUES ({b['building_id']}, '{b['name']}', '{b['address']}', {b['area']});"
    )

sql_lines.append("")
for s in SENSORS:
    sql_lines.append(
        f"INSERT INTO sensors (sensor_id, building_id, room_number, sensor_type, status) "
        f"VALUES ('{s['sensor_id']}', {s['building_id']}, '{s['room_number']}', '{s['sensor_type']}', '{s['status']}');"
    )

sql_lines.append("")
for r in readings:
    sql_lines.append(
        f"INSERT INTO sensor_readings (sensor_id, recorded_at, value, unit) "
        f"VALUES ('{r['sensor_id']}', '{r['recorded_at']}', {r['value']}, '{r['unit']}');"
    )

sql_lines.append("")
for a in alerts:
    msg = a["message"].replace("'", "''")
    sql_lines.append(
        f"INSERT INTO alerts (sensor_id, severity, message, created_at, is_resolved) "
        f"VALUES ('{a['sensor_id']}', '{a['severity']}', '{msg}', '{a['created_at']}', FALSE);"
    )

sql_lines.append("\nREFRESH MATERIALIZED VIEW hourly_building_energy;")

with open(root / "database" / "seed.sql", "w", encoding="utf-8") as f:
    f.write("\n".join(sql_lines))

print(f"Done! Generated {len(readings)} readings and {len(alerts)} alerts.")
print("Files created: dashboard/mock-data.json and database/seed.sql")