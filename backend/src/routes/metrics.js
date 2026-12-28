const express = require('express');
const pool = require('../db/pool');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/metrics
router.get('/', async (req, res) => {
  try {
    const [metricsResult, historyResult] = await Promise.all([
      pool.query('SELECT * FROM metrics WHERE user_id = $1', [req.userId]),
      pool.query(
        'SELECT month_label, value FROM metrics_history WHERE user_id = $1 ORDER BY sort_order',
        [req.userId]
      ),
    ]);
    const m = metricsResult.rows[0] || { mrr: 0, leads: 0, customers: 0, growth: 0 };
    res.json({
      mrr: Number(m.mrr),
      leads: m.leads,
      customers: m.customers,
      growth: Number(m.growth),
      history: historyResult.rows.map(r => Number(r.value)),
      histLabels: historyResult.rows.map(r => r.month_label),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/metrics
router.put('/', async (req, res) => {
  const { mrr, leads, customers, growth, history, histLabels } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `INSERT INTO metrics (user_id, mrr, leads, customers, growth)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (user_id) DO UPDATE
       SET mrr=$2, leads=$3, customers=$4, growth=$5`,
      [req.userId, mrr, leads, customers, growth]
    );
    await client.query('DELETE FROM metrics_history WHERE user_id = $1', [req.userId]);
    if (Array.isArray(history)) {
      for (let i = 0; i < history.length; i++) {
        await client.query(
          'INSERT INTO metrics_history (user_id, month_label, value, sort_order) VALUES ($1,$2,$3,$4)',
          [req.userId, histLabels?.[i] ?? '', history[i], i]
        );
      }
    }
    await client.query('COMMIT');
    res.json({ ok: true });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  } finally {
    client.release();
  }
});

module.exports = router;
