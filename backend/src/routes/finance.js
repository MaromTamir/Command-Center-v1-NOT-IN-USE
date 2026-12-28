const express = require('express');
const pool = require('../db/pool');
const auth = require('../middleware/auth');
const { validateId, requireFields } = require('../middleware/validate');

const router = express.Router();
router.use(auth);

const toGoal = g => ({
  id: g.id,
  label: g.label,
  current: Number(g.current),
  target: Number(g.target),
  color: g.color,
  sort_order: g.sort_order,
});

// GET /api/finance
router.get('/', async (req, res) => {
  try {
    const [finResult, goalsResult] = await Promise.all([
      pool.query('SELECT * FROM finance WHERE user_id = $1', [req.userId]),
      pool.query('SELECT * FROM finance_goals WHERE user_id = $1 ORDER BY sort_order, created_at', [req.userId]),
    ]);
    const f = finResult.rows[0] || { networth: 0, monthly_income: 0 };
    res.json({
      networth: Number(f.networth),
      monthly_income: Number(f.monthly_income),
      goals: goalsResult.rows.map(toGoal),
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

// PUT /api/finance/goals — bulk replace all goals atomically (matches app's save pattern)
router.put('/goals', async (req, res) => {
  const { goals } = req.body;
  if (!Array.isArray(goals)) return res.status(400).json({ error: 'goals must be an array' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM finance_goals WHERE user_id = $1', [req.userId]);
    const saved = [];
    for (let i = 0; i < goals.length; i++) {
      const { label, current, target, color } = goals[i];
      if (!label || label.trim() === '') {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: `goals[${i}].label is required` });
      }
      const result = await client.query(
        `INSERT INTO finance_goals (user_id, label, current, target, color, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
        [req.userId, label.trim(), current ?? 0, target ?? 0, color ?? 'teal', i]
      );
      saved.push(toGoal(result.rows[0]));
    }
    await client.query('COMMIT');
    res.json(saved);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  } finally {
    client.release();
  }
});

// POST /api/finance/goals — add a single goal
router.post('/goals', requireFields('label'), async (req, res) => {
  const { label, current, target, color } = req.body;
  try {
    const countResult = await pool.query(
      'SELECT COUNT(*) FROM finance_goals WHERE user_id = $1',
      [req.userId]
    );
    const sort_order = Number(countResult.rows[0].count);
    const result = await pool.query(
      `INSERT INTO finance_goals (user_id, label, current, target, color, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [req.userId, label.trim(), current ?? 0, target ?? 0, color ?? 'teal', sort_order]
    );
    res.status(201).json(toGoal(result.rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/finance/goals/:id — update a single goal
router.put('/goals/:id', validateId, requireFields('label'), async (req, res) => {
  const { label, current, target, color } = req.body;
  try {
    const result = await pool.query(
      `UPDATE finance_goals SET label=$1, current=$2, target=$3, color=$4
       WHERE id=$5 AND user_id=$6 RETURNING *`,
      [label.trim(), current, target, color, req.params.id, req.userId]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Not found' });
    res.json(toGoal(result.rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/finance/goals/:id
router.delete('/goals/:id', validateId, async (req, res) => {
  try {
    await pool.query('DELETE FROM finance_goals WHERE id=$1 AND user_id=$2', [req.params.id, req.userId]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
