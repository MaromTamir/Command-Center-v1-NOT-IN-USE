const express = require('express');
const pool = require('../db/pool');
const auth = require('../middleware/auth');
const { validateId, requireFields } = require('../middleware/validate');

const router = express.Router();
router.use(auth);

const PRIORITY_ORDER = `CASE priority WHEN 'high' THEN 1 WHEN 'med' THEN 2 ELSE 3 END`;

const toProject = p => ({
  id: p.id,
  name: p.name,
  desc: p.description,
  stage: p.stage,
  priority: p.priority,
  target: p.target_date,
  notes: p.notes,
  created_at: p.created_at,
});

// GET /api/tracker
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM tracker_projects WHERE user_id = $1 ORDER BY ${PRIORITY_ORDER}, name`,
      [req.userId]
    );
    res.json(result.rows.map(toProject));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/tracker
router.post('/', requireFields('name'), async (req, res) => {
  const { name, desc, stage, priority, target, notes } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO tracker_projects (user_id, name, description, stage, priority, target_date, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [req.userId, name.trim(), desc ?? '', stage ?? 0, priority ?? 'med', target ?? null, notes ?? '']
    );
    res.status(201).json(toProject(result.rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/tracker/:id
router.put('/:id', validateId, requireFields('name'), async (req, res) => {
  const { name, desc, stage, priority, target, notes } = req.body;
  try {
    const result = await pool.query(
      `UPDATE tracker_projects
       SET name=$1, description=$2, stage=$3, priority=$4, target_date=$5, notes=$6
       WHERE id=$7 AND user_id=$8 RETURNING *`,
      [name.trim(), desc ?? '', stage, priority, target ?? null, notes ?? '', req.params.id, req.userId]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Not found' });
    res.json(toProject(result.rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/tracker/:id
router.delete('/:id', validateId, async (req, res) => {
  try {
    await pool.query('DELETE FROM tracker_projects WHERE id=$1 AND user_id=$2', [req.params.id, req.userId]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
