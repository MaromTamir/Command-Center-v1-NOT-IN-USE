const express = require('express');
const pool = require('../db/pool');
const auth = require('../middleware/auth');
const { validateId, requireFields } = require('../middleware/validate');

const router = express.Router();
router.use(auth);

// ─── Targets ─────────────────────────────────────────────────────────────────

// GET /api/nutrition/targets
router.get('/targets', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM nutrition_targets WHERE user_id = $1',
      [req.userId]
    );
    const t = result.rows[0] || { calories: 2200, protein: 150, carbs: 250, fat: 70, sugar: 40 };
    res.json({ calories: t.calories, protein: t.protein, carbs: t.carbs, fat: t.fat, sugar: t.sugar });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/nutrition/targets
router.put('/targets', async (req, res) => {
  const { calories, protein, carbs, fat, sugar } = req.body;
  try {
    await pool.query(
      `INSERT INTO nutrition_targets (user_id, calories, protein, carbs, fat, sugar)
       VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT (user_id) DO UPDATE
       SET calories=$2, protein=$3, carbs=$4, fat=$5, sugar=$6`,
      [req.userId, calories, protein, carbs, fat, sugar]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── Meals ───────────────────────────────────────────────────────────────────

const toMeal = m => ({
  id: m.id, name: m.name, type: m.type,
  cal: m.cal, pro: m.protein, carb: m.carbs, fat: m.fat, sug: m.sugar,
  date: m.date,
});

// GET /api/nutrition/meals?date=YYYY-MM-DD
router.get('/meals', async (req, res) => {
  try {
    const { date } = req.query;
    const query = date
      ? 'SELECT * FROM meals WHERE user_id = $1 AND date = $2 ORDER BY type, created_at'
      : 'SELECT * FROM meals WHERE user_id = $1 ORDER BY date DESC, type, created_at';
    const params = date ? [req.userId, date] : [req.userId];
    const result = await pool.query(query, params);
    res.json(result.rows.map(toMeal));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/nutrition/meals
router.post('/meals', requireFields('name', 'type', 'date'), async (req, res) => {
  const { name, type, cal, pro, carb, fat, sug, date } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO meals (user_id, name, type, cal, protein, carbs, fat, sugar, date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [req.userId, name.trim(), type, cal ?? 0, pro ?? 0, carb ?? 0, fat ?? 0, sug ?? 0, date]
    );
    res.status(201).json(toMeal(result.rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/nutrition/meals/:id
router.put('/meals/:id', validateId, requireFields('name', 'type', 'date'), async (req, res) => {
  const { name, type, cal, pro, carb, fat, sug, date } = req.body;
  try {
    const result = await pool.query(
      `UPDATE meals SET name=$1, type=$2, cal=$3, protein=$4, carbs=$5, fat=$6, sugar=$7, date=$8
       WHERE id=$9 AND user_id=$10 RETURNING *`,
      [name.trim(), type, cal ?? 0, pro ?? 0, carb ?? 0, fat ?? 0, sug ?? 0, date, req.params.id, req.userId]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Not found' });
    res.json(toMeal(result.rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/nutrition/meals/:id
router.delete('/meals/:id', validateId, async (req, res) => {
  try {
    await pool.query('DELETE FROM meals WHERE id=$1 AND user_id=$2', [req.params.id, req.userId]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── Workouts ────────────────────────────────────────────────────────────────

const toWorkout = (w, exercises = []) => ({
  id: w.id, name: w.name, area: w.area, date: w.date, notes: w.notes,
  exercises: exercises.map(e => ({
    id: e.id, name: e.name, sets: e.sets, reps: e.reps, weight: Number(e.weight),
  })),
});

// GET /api/nutrition/workouts?date=YYYY-MM-DD
router.get('/workouts', async (req, res) => {
  try {
    const { date } = req.query;
    const query = date
      ? 'SELECT * FROM workouts WHERE user_id = $1 AND date = $2 ORDER BY name'
      : 'SELECT * FROM workouts WHERE user_id = $1 ORDER BY date DESC, name';
    const params = date ? [req.userId, date] : [req.userId];
    const workouts = (await pool.query(query, params)).rows;

    if (workouts.length === 0) return res.json([]);

    const ids = workouts.map(w => w.id);
    const exercises = (await pool.query(
      'SELECT * FROM workout_exercises WHERE workout_id = ANY($1) ORDER BY workout_id, sort_order',
      [ids]
    )).rows;

    const exerciseMap = {};
    for (const e of exercises) {
      if (!exerciseMap[e.workout_id]) exerciseMap[e.workout_id] = [];
      exerciseMap[e.workout_id].push(e);
    }

    res.json(workouts.map(w => toWorkout(w, exerciseMap[w.id] || [])));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/nutrition/workouts
router.post('/workouts', requireFields('name', 'area', 'date'), async (req, res) => {
  const { name, area, date, notes, exercises } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const wResult = await client.query(
      'INSERT INTO workouts (user_id, name, area, date, notes) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [req.userId, name.trim(), area, date, notes ?? '']
    );
    const workout = wResult.rows[0];
    const savedExercises = [];
    if (Array.isArray(exercises)) {
      for (let i = 0; i < exercises.length; i++) {
        const e = exercises[i];
        const eResult = await client.query(
          'INSERT INTO workout_exercises (workout_id, name, sets, reps, weight, sort_order) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
          [workout.id, e.name, e.sets ?? 1, e.reps ?? 1, e.weight ?? 0, i]
        );
        savedExercises.push(eResult.rows[0]);
      }
    }
    await client.query('COMMIT');
    res.status(201).json(toWorkout(workout, savedExercises));
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  } finally {
    client.release();
  }
});

// PUT /api/nutrition/workouts/:id
router.put('/workouts/:id', validateId, requireFields('name', 'area', 'date'), async (req, res) => {
  const { name, area, date, notes, exercises } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const wResult = await client.query(
      'UPDATE workouts SET name=$1, area=$2, date=$3, notes=$4 WHERE id=$5 AND user_id=$6 RETURNING *',
      [name.trim(), area, date, notes ?? '', req.params.id, req.userId]
    );
    if (!wResult.rows[0]) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Not found' });
    }
    const workout = wResult.rows[0];
    await client.query('DELETE FROM workout_exercises WHERE workout_id = $1', [workout.id]);
    const savedExercises = [];
    if (Array.isArray(exercises)) {
      for (let i = 0; i < exercises.length; i++) {
        const e = exercises[i];
        const eResult = await client.query(
          'INSERT INTO workout_exercises (workout_id, name, sets, reps, weight, sort_order) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
          [workout.id, e.name, e.sets ?? 1, e.reps ?? 1, e.weight ?? 0, i]
        );
        savedExercises.push(eResult.rows[0]);
      }
    }
    await client.query('COMMIT');
    res.json(toWorkout(workout, savedExercises));
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  } finally {
    client.release();
  }
});

// DELETE /api/nutrition/workouts/:id
router.delete('/workouts/:id', validateId, async (req, res) => {
  try {
    await pool.query('DELETE FROM workouts WHERE id=$1 AND user_id=$2', [req.params.id, req.userId]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
