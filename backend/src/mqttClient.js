import mqtt from 'mqtt';
import { config } from './config.js';
import { query } from './db.js';
import { evaluateAndStoreAlerts } from './alerts.js';

let ioInstance;

export function attachSocket(io) {
  ioInstance = io;
}

export function initMqtt() {
  const options = {};
  if (config.mqtt.username) options.username = config.mqtt.username;
  if (config.mqtt.password) options.password = config.mqtt.password;

  const client = mqtt.connect(config.mqtt.brokerUrl, options);

  client.on('connect', () => {
    console.log('MQTT connected');
    client.subscribe(config.mqtt.topics, err => {
      if (err) console.error('MQTT subscribe error', err);
    });
  });

  client.on('error', err => {
    console.error('MQTT error', err);
  });

  client.on('message', async (topic, message) => {
    try {
      const payload = JSON.parse(message.toString());

      const {
        batteryId,
        voltage,
        current,
        temperature,
        soh,
        internalResistance,
        timestamp
      } = payload;

      if (!batteryId) {
        console.warn('Telemetry without batteryId ignored');
        return;
      }

      const ts = timestamp ? new Date(timestamp) : new Date();

      const result = await query(
        `INSERT INTO telemetry
         (battery_id, voltage, current, temperature, soh, internal_resistance, timestamp)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          batteryId,
          voltage,
          current,
          temperature,
          soh,
          internalResistance,
          ts
        ]
      );

      const telemetryRecord = {
        id: result.insertId,
        battery_id: batteryId,
        voltage,
        current,
        temperature,
        soh,
        internal_resistance: internalResistance,
        timestamp: ts
      };

      const alerts = await evaluateAndStoreAlerts(telemetryRecord);

      if (ioInstance) {
        ioInstance.to(`battery_${batteryId}`).emit('telemetry', telemetryRecord);
        alerts.forEach(alert => {
          ioInstance.to(`battery_${batteryId}`).emit('alert', {
            ...alert,
            battery_id: batteryId,
            created_at: new Date()
          });
        });
      }
    } catch (err) {
      console.error('Error handling MQTT message', err);
    }
  });

  return client;
}

