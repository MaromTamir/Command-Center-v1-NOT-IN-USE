const express = require('express');
const pool = require('../db/pool');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/gas
router.get('/', async (req, res) => {
  try {
    const [trackerResult, refuelsResult] = await Promise.all([
      pool.query('SELECT * FROM gas_trackers WHERE user_id = $1', [req.userId]),
      pool.query('SELECT * FROM refuels WHERE user_id = $1 ORDER BY date DESC', [req.userId]),
    ]);
    const t = trackerResult.rows[0] || { start_odometer: 0 };
    res.json({
      startOdometer: Number(t.start_odometer),
      refuels: refuelsResult.rows.map(r => ({
        id: r.id,
        date: r.date,
        gallons: Number(r.gallons),
        cost: Number(r.cost),
        miles: Number(r.miles),
      })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/gas/odometer
router.put('/odometer', async (req, res) => {
  const { startOdometer } = req.body;
  try {
    await pool.query(
      `INSERT INTO gas_trackers (user_id, start_odometer)
       VALUES ($1,$2)
       ON CONFLICT (user_id) DO UPDATE SET start_odometer=$2`,
      [req.userId, startOdometer]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/gas/refuels
router.post('/refuels', async (req, res) => {
  const { date, gallons, cost, miles } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO refuels (user_id, date, gallons, cost, miles) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [req.userId, date, gallons, cost, miles]
    );
    const r = result.rows[0];
    res.status(201).json({ id: r.id, date: r.date, gallons: Number(r.gallons), cost: Number(r.cost), miles: Number(r.miles) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/gas/refuels/:id
router.put('/refuels/:id', async (req, res) => {
  const { date, gallons, cost, miles } = req.body;
  try {
    const result = await pool.query(
      'UPDATE refuels SET date=$1, gallons=$2, cost=$3, miles=$4 WHERE id=$5 AND user_id=$6 RETURNING *',
      [date, gallons, cost, miles, req.params.id, req.userId]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Not found' });
    const r = result.rows[0];
    res.json({ id: r.id, date: r.date, gallons: Number(r.gallons), cost: Number(r.cost), miles: Number(r.miles) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/gas/refuels/:id
router.delete('/refuels/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM refuels WHERE id=$1 AND user_id=$2', [req.params.id, req.userId]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
