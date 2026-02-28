import express from 'express';
import { query } from '../db.js';
import { estimateRUL } from '../rul.js';

const router = express.Router();

router.get('/:batteryId/recent', async (req, res) => {
  const { batteryId } = req.params;
  try {
    const rows = await query(
      `SELECT * FROM telemetry
       WHERE battery_id = ?
       ORDER BY timestamp DESC
       LIMIT 100`,
      [batteryId]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch telemetry' });
  }
});

router.get('/:batteryId/trend', async (req, res) => {
  const { batteryId } = req.params;
  try {
    const rows = await query(
      `SELECT timestamp, soh, temperature
       FROM telemetry
       WHERE battery_id = ?
       ORDER BY timestamp ASC`,
      [batteryId]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch trend' });
  }
});

router.get('/:batteryId/alerts', async (req, res) => {
  const { batteryId } = req.params;
  try {
    const rows = await query(
      `SELECT * FROM alerts
       WHERE battery_id = ?
       ORDER BY created_at DESC
       LIMIT 50`,
      [batteryId]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch alerts' });
  }
});

router.get('/:batteryId/rul', async (req, res) => {
  const { batteryId } = req.params;
  try {
    const rul = await estimateRUL(batteryId);
    res.json(rul || { message: 'Not enough data for RUL' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to estimate RUL' });
  }
});

export default router;

