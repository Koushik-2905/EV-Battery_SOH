import express from 'express';
import { query } from '../db.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const rows = await query('SELECT * FROM batteries ORDER BY id', []);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to list batteries' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { battery_name, rated_capacity, initial_resistance } = req.body;
    const result = await query(
      `INSERT INTO batteries (battery_name, rated_capacity, initial_resistance)
       VALUES (?, ?, ?)`,
      [battery_name, rated_capacity, initial_resistance]
    );
    const [created] = await query('SELECT * FROM batteries WHERE id = ?', [
      result.insertId
    ]);
    res.status(201).json(created);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create battery' });
  }
});

export default router;

