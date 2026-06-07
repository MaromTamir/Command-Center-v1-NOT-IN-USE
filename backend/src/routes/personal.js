const express = require('express');
const pool = require('../db/pool');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// ─── Income ──────────────────────────────────────────────────────────────────

// GET /api/personal/income
router.get('/income', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM income_sources WHERE user_id = $1',
      [req.userId]
    );
    res.json(result.rows.map(r => ({ id: r.id, name: r.name, amount: Number(r.amount), type: r.type, color: r.color })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/personal/income
router.post('/income', async (req, res) => {
  const { name, amount, type, color } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO income_sources (user_id, name, amount, type, color) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [req.userId, name, amount, type, color]
    );
    const r = result.rows[0];
    res.status(201).json({ id: r.id, name: r.name, amount: Number(r.amount), type: r.type, color: r.color });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/personal/income/:id
router.put('/income/:id', async (req, res) => {
  const { name, amount, type, color } = req.body;
  try {
    const result = await pool.query(
      'UPDATE income_sources SET name=$1, amount=$2, type=$3, color=$4 WHERE id=$5 AND user_id=$6 RETURNING *',
      [name, amount, type, color, req.params.id, req.userId]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Not found' });
    const r = result.rows[0];
    res.json({ id: r.id, name: r.name, amount: Number(r.amount), type: r.type, color: r.color });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/personal/income/:id
router.delete('/income/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM income_sources WHERE id=$1 AND user_id=$2', [req.params.id, req.userId]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── Expenses ────────────────────────────────────────────────────────────────

// GET /api/personal/expenses
router.get('/expenses', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM expenses WHERE user_id = $1',
      [req.userId]
    );
    res.json(result.rows.map(r => ({ id: r.id, name: r.name, amount: Number(r.amount), cat: r.cat })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/personal/expenses
router.post('/expenses', async (req, res) => {
  const { name, amount, cat } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO expenses (user_id, name, amount, cat) VALUES ($1,$2,$3,$4) RETURNING *',
      [req.userId, name, amount, cat]
    );
    const r = result.rows[0];
    res.status(201).json({ id: r.id, name: r.name, amount: Number(r.amount), cat: r.cat });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/personal/expenses/:id
router.put('/expenses/:id', async (req, res) => {
  const { name, amount, cat } = req.body;
  try {
    const result = await pool.query(
      'UPDATE expenses SET name=$1, amount=$2, cat=$3 WHERE id=$4 AND user_id=$5 RETURNING *',
      [name, amount, cat, req.params.id, req.userId]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Not found' });
    const r = result.rows[0];
    res.json({ id: r.id, name: r.name, amount: Number(r.amount), cat: r.cat });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/personal/expenses/:id
router.delete('/expenses/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM expenses WHERE id=$1 AND user_id=$2', [req.params.id, req.userId]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── Investments ─────────────────────────────────────────────────────────────

// GET /api/personal/investments
router.get('/investments', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM investments WHERE user_id = $1',
      [req.userId]
    );
    res.json(result.rows.map(r => ({
      id: r.id, ticker: r.ticker, name: r.name,
      value: Number(r.value), cost: Number(r.cost), color: r.color,
    })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/personal/investments
router.post('/investments', async (req, res) => {
  const { ticker, name, value, cost, color } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO investments (user_id, ticker, name, value, cost, color) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
      [req.userId, ticker, name, value, cost, color]
    );
    const r = result.rows[0];
    res.status(201).json({ id: r.id, ticker: r.ticker, name: r.name, value: Number(r.value), cost: Number(r.cost), color: r.color });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/personal/investments/:id
router.put('/investments/:id', async (req, res) => {
  const { ticker, name, value, cost, color } = req.body;
  try {
    const result = await pool.query(
      'UPDATE investments SET ticker=$1, name=$2, value=$3, cost=$4, color=$5 WHERE id=$6 AND user_id=$7 RETURNING *',
      [ticker, name, value, cost, color, req.params.id, req.userId]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Not found' });
    const r = result.rows[0];
    res.json({ id: r.id, ticker: r.ticker, name: r.name, value: Number(r.value), cost: Number(r.cost), color: r.color });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/personal/investments/:id
router.delete('/investments/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM investments WHERE id=$1 AND user_id=$2', [req.params.id, req.userId]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
