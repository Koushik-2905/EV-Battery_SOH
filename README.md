## Edge-Based EV Battery SoH Estimator

Full-stack hackathon project: ESP32 edge SoH estimation + Node.js backend + MySQL + real-time dashboard.

### 1. Stack Overview

- **Edge**: ESP32 (`edge/esp32_firmware.ino`) computing SoH from simulated voltage, current, temperature.
- **Transport**: MQTT (`ev/batteries/<batteryId>/telemetry`).
- **Backend**: Node.js + Express + MQTT client + MySQL (`backend/`).
- **Realtime UI**: Socket.io + Chart.js dashboard (`backend/src/public`).

### 2. Setup – Backend & Database

1. Install MySQL and create schema:
   - Open a MySQL client and run:
     - `SOURCE sql/schema.sql;`
2. In `backend/`:
   - Copy `.env.example` to `.env` and fill:
     - `MYSQL_*` with your DB settings.
     - `MQTT_BROKER_URL` (e.g. `mqtt://localhost:1883`).
     - `HTTP_PORT` (default `3000`).
   - Install dependencies:
     - `npm install`
   - Start server:
     - `npm start`
3. Create at least one battery row (either via SQL or API):
   - SQL example:
     ```sql
     INSERT INTO batteries (battery_name, rated_capacity, initial_resistance)
     VALUES ('Demo Pack 1', 50.0, 0.04);
     ```

### 3. Setup – MQTT Broker

- Use Mosquitto or any MQTT broker reachable by both ESP32 and backend.
- Configure broker credentials if needed and update `.env` accordingly.

### 4. Setup – ESP32

1. Open `edge/esp32_firmware.ino` in Arduino IDE / PlatformIO.
2. Install libraries:
   - `PubSubClient`
   - `ArduinoJson`
3. Edit the config at the top:
   - `ssid`, `password`
   - `mqtt_server` (IP of your PC / broker)
   - `batteryId` to match the row in `batteries` table.
4. Flash to ESP32 and open Serial Monitor to confirm telemetry is being sent.

### 5. Running the Dashboard

- With backend running, open:
  - `http://<your-laptop-ip>:<HTTP_PORT>/`
- Features:
  - Real-time SoH gauge.
  - SoH trend and temperature charts.
  - Alerts when SoH < 80% or temperature > 45°C.
  - Simple RUL estimation (hours until 80% SoH).

### 6. Demo Flow

1. Show live SoH and temperature from ESP32.
2. Switch ESP32 to `FAST` mode (via firmware or MQTT control topic).
3. Watch SoH fall faster, temperature rise, and alerts + RUL update live.

