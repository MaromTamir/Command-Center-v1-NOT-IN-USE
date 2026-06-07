const express = require('express');
const pool = require('../db/pool');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/projects
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM dashboard_projects WHERE user_id = $1',
      [req.userId]
    );
    res.json(result.rows.map(p => ({ id: p.id, name: p.name, pct: p.pct, color: p.color })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/projects
router.post('/', async (req, res) => {
  const { name, pct, color } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO dashboard_projects (user_id, name, pct, color) VALUES ($1,$2,$3,$4) RETURNING *',
      [req.userId, name, pct, color]
    );
    const p = result.rows[0];
    res.status(201).json({ id: p.id, name: p.name, pct: p.pct, color: p.color });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/projects/:id
router.put('/:id', async (req, res) => {
  const { name, pct, color } = req.body;
  try {
    const result = await pool.query(
      'UPDATE dashboard_projects SET name=$1, pct=$2, color=$3 WHERE id=$4 AND user_id=$5 RETURNING *',
      [name, pct, color, req.params.id, req.userId]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Not found' });
    const p = result.rows[0];
    res.json({ id: p.id, name: p.name, pct: p.pct, color: p.color });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/projects/:id
router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM dashboard_projects WHERE id=$1 AND user_id=$2', [req.params.id, req.userId]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
