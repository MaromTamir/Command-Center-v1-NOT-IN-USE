const express = require('express');
const pool = require('../db/pool');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/finance
router.get('/', async (req, res) => {
  try {
    const [finResult, goalsResult] = await Promise.all([
      pool.query('SELECT * FROM finance WHERE user_id = $1', [req.userId]),
      pool.query('SELECT * FROM finance_goals WHERE user_id = $1', [req.userId]),
    ]);
    const f = finResult.rows[0] || { networth: 0, monthly_income: 0 };
    res.json({
      networth: Number(f.networth),
      monthly_income: Number(f.monthly_income),
      goals: goalsResult.rows.map(g => ({
        id: g.id,
        label: g.label,
        current: Number(g.current),
        target: Number(g.target),
        color: g.color,
      })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/finance
router.put('/', async (req, res) => {
  const { networth, monthly_income } = req.body;
  try {
    await pool.query(
      `INSERT INTO finance (user_id, networth, monthly_income)
       VALUES ($1,$2,$3)
       ON CONFLICT (user_id) DO UPDATE
       SET networth=$2, monthly_income=$3`,
      [req.userId, networth, monthly_income]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/finance/goals
router.post('/goals', async (req, res) => {
  const { label, current, target, color } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO finance_goals (user_id, label, current, target, color) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [req.userId, label, current, target, color]
    );
    const g = result.rows[0];
    res.status(201).json({ id: g.id, label: g.label, current: Number(g.current), target: Number(g.target), color: g.color });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/finance/goals/:id
router.put('/goals/:id', async (req, res) => {
  const { label, current, target, color } = req.body;
  try {
    const result = await pool.query(
      'UPDATE finance_goals SET label=$1, current=$2, target=$3, color=$4 WHERE id=$5 AND user_id=$6 RETURNING *',
      [label, current, target, color, req.params.id, req.userId]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Not found' });
    const g = result.rows[0];
    res.json({ id: g.id, label: g.label, current: Number(g.current), target: Number(g.target), color: g.color });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/finance/goals/:id
router.delete('/goals/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM finance_goals WHERE id=$1 AND user_id=$2', [req.params.id, req.userId]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
