const express = require('express');
const pool = require('../db/pool');
const auth = require('../middleware/auth');
const { validateId, requireFields } = require('../middleware/validate');

const router = express.Router();
router.use(auth);

const toHabit = h => ({ id: h.id, name: h.name, streak: h.streak, done: h.done, last_reset_date: h.last_reset_date });

// GET /api/habits
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM habits WHERE user_id = $1 ORDER BY created_at',
      [req.userId]
    );
    res.json(result.rows.map(toHabit));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/habits
router.post('/', requireFields('name'), async (req, res) => {
  const { name } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO habits (user_id, name, streak, done) VALUES ($1,$2,0,false) RETURNING *',
      [req.userId, name.trim()]
    );
    res.status(201).json(toHabit(result.rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/habits/:id
router.put('/:id', validateId, requireFields('name'), async (req, res) => {
  const { name, streak, done, last_reset_date } = req.body;
  try {
    const result = await pool.query(
      'UPDATE habits SET name=$1, streak=$2, done=$3, last_reset_date=$4 WHERE id=$5 AND user_id=$6 RETURNING *',
      [name.trim(), streak ?? 0, done ?? false, last_reset_date ?? null, req.params.id, req.userId]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Not found' });
    res.json(toHabit(result.rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/habits/:id
router.delete('/:id', validateId, async (req, res) => {
  try {
    await pool.query('DELETE FROM habits WHERE id=$1 AND user_id=$2', [req.params.id, req.userId]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
