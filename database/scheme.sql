CREATE TABLE buildings (
    building_id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    address VARCHAR(255) NOT NULL,
    total_area_sqm DECIMAL(10, 2) CHECK (total_area_sqm > 0)
);

CREATE TABLE sensors (
    sensor_id UUID PRIMARY KEY,
    building_id INT NOT NULL REFERENCES buildings(building_id) ON DELETE CASCADE,
    room_number VARCHAR(20),
    sensor_type VARCHAR(50) NOT NULL CHECK (sensor_type IN ('electricity_kwh', 'temperature_c', 'co2_ppm', 'water_m3')),
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'maintenance', 'offline')),
    installed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE sensor_readings (
    reading_id BIGSERIAL PRIMARY KEY,
    sensor_id UUID NOT NULL REFERENCES sensors(sensor_id) ON DELETE CASCADE,
    recorded_at TIMESTAMPTZ NOT NULL,
    value DECIMAL(12, 4) NOT NULL CHECK (value >= 0),
    unit VARCHAR(15) NOT NULL,
    CONSTRAINT uq_sensor_timestamp UNIQUE (sensor_id, recorded_at)
);

CREATE INDEX idx_readings_sensor_time ON sensor_readings(sensor_id, recorded_at DESC);

CREATE TABLE alerts (
    alert_id SERIAL PRIMARY KEY,
    sensor_id UUID NOT NULL REFERENCES sensors(sensor_id) ON DELETE CASCADE,
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('warning', 'critical')),
    message TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    is_resolved BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE MATERIALIZED VIEW hourly_building_energy AS
SELECT
    b.building_id,
    b.name AS building_name,
    date_trunc('hour', r.recorded_at) AS hour_bucket,
    ROUND(SUM(r.value), 2) AS total_kwh
FROM sensor_readings r
JOIN sensors s ON r.sensor_id = s.sensor_id
JOIN buildings b ON s.building_id = b.building_id
WHERE s.sensor_type = 'electricity_kwh'
GROUP BY b.building_id, b.name, date_trunc('hour', r.recorded_at);