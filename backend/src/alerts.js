import { config } from './config.js';
import { query } from './db.js';

export async function evaluateAndStoreAlerts(telemetry) {
  const alerts = [];
  const { battery_id, soh, temperature } = telemetry;

  if (soh < config.alertThresholds.sohLow) {
    alerts.push({
      alert_type: 'SOH_LOW',
      alert_message: `SoH dropped below ${config.alertThresholds.sohLow}% (current: ${soh.toFixed(
        1
      )}%)`
    });
  }

  if (temperature > config.alertThresholds.tempHigh) {
    alerts.push({
      alert_type: 'TEMP_HIGH',
      alert_message: `Temperature above ${config.alertThresholds.tempHigh}°C (current: ${temperature.toFixed(
        1
      )}°C)`
    });
  }

  for (const a of alerts) {
    await query(
      'INSERT INTO alerts (battery_id, alert_type, alert_message) VALUES (?, ?, ?)',
      [battery_id, a.alert_type, a.alert_message]
    );
  }

  return alerts;
}

