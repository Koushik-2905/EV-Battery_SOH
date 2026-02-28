import { query } from './db.js';

export async function estimateRUL(batteryId, sohEnd = 80, points = 20) {
  const rows = await query(
    `SELECT soh, timestamp 
     FROM telemetry 
     WHERE battery_id = ? 
     ORDER BY timestamp DESC 
     LIMIT ?`,
    [batteryId, points]
  );

  if (rows.length < 2) {
    return null;
  }

  const series = rows
    .map(r => ({
      soh: r.soh,
      t: new Date(r.timestamp).getTime() / 1000
    }))
    .reverse();

  const first = series[0];
  const last = series[series.length - 1];
  const slope = (last.soh - first.soh) / (last.t - first.t);

  if (slope >= 0) {
    return null;
  }

  const currentSoH = last.soh;
  const secondsToThreshold = (currentSoH - sohEnd) / Math.abs(slope);

  return {
    currentSoH,
    targetSoH: sohEnd,
    secondsToThreshold,
    hoursToThreshold: secondsToThreshold / 3600
  };
}

