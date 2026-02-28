CREATE DATABASE IF NOT EXISTS ev_bms
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE ev_bms;

CREATE TABLE IF NOT EXISTS batteries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  battery_name VARCHAR(100) NOT NULL,
  rated_capacity FLOAT NOT NULL,
  initial_resistance FLOAT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS telemetry (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  battery_id INT NOT NULL,
  voltage FLOAT NOT NULL,
  current FLOAT NOT NULL,
  temperature FLOAT NOT NULL,
  soh FLOAT NOT NULL,
  internal_resistance FLOAT NOT NULL,
  timestamp DATETIME NOT NULL,
  FOREIGN KEY (battery_id) REFERENCES batteries(id)
    ON DELETE CASCADE,
  INDEX idx_telemetry_battery_time (battery_id, timestamp)
);

CREATE TABLE IF NOT EXISTS alerts (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  battery_id INT NOT NULL,
  alert_type VARCHAR(50) NOT NULL,
  alert_message VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (battery_id) REFERENCES batteries(id)
    ON DELETE CASCADE,
  INDEX idx_alerts_battery_time (battery_id, created_at)
);

