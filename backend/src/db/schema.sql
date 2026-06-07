-- Command Center v1 — PostgreSQL Schema

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── Users ───────────────────────────────────────────────────────────────────

CREATE TABLE users (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email        TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Metrics ─────────────────────────────────────────────────────────────────

CREATE TABLE metrics (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mrr        NUMERIC(12,2) NOT NULL DEFAULT 0,
  leads      INTEGER NOT NULL DEFAULT 0,
  customers  INTEGER NOT NULL DEFAULT 0,
  growth     NUMERIC(6,2) NOT NULL DEFAULT 0,
  UNIQUE (user_id)
);

CREATE TABLE metrics_history (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  month_label TEXT NOT NULL,
  value       NUMERIC(12,2) NOT NULL DEFAULT 0,
  sort_order  INTEGER NOT NULL DEFAULT 0
);

-- ─── Finance ─────────────────────────────────────────────────────────────────

CREATE TABLE finance (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  networth        NUMERIC(15,2) NOT NULL DEFAULT 0,
  monthly_income  NUMERIC(12,2) NOT NULL DEFAULT 0,
  UNIQUE (user_id)
);

CREATE TABLE finance_goals (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label     TEXT NOT NULL,
  current   NUMERIC(12,2) NOT NULL DEFAULT 0,
  target    NUMERIC(12,2) NOT NULL DEFAULT 0,
  color     TEXT NOT NULL DEFAULT 'teal'
);

-- ─── Dashboard Projects ───────────────────────────────────────────────────────

CREATE TABLE dashboard_projects (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name      TEXT NOT NULL,
  pct       INTEGER NOT NULL DEFAULT 0 CHECK (pct >= 0 AND pct <= 100),
  color     TEXT NOT NULL DEFAULT 'teal'
);

-- ─── Habits ──────────────────────────────────────────────────────────────────

CREATE TABLE habits (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  streak          INTEGER NOT NULL DEFAULT 0,
  done            BOOLEAN NOT NULL DEFAULT FALSE,
  last_reset_date DATE
);

-- ─── Personal Finance ─────────────────────────────────────────────────────────

CREATE TABLE income_sources (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name      TEXT NOT NULL,
  amount    NUMERIC(12,2) NOT NULL DEFAULT 0,
  type      TEXT NOT NULL DEFAULT 'Other',
  color     TEXT NOT NULL DEFAULT 'teal'
);

CREATE TABLE expenses (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name      TEXT NOT NULL,
  amount    NUMERIC(12,2) NOT NULL DEFAULT 0,
  cat       TEXT NOT NULL DEFAULT 'other'
);

CREATE TABLE investments (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ticker    TEXT NOT NULL,
  name      TEXT NOT NULL,
  value     NUMERIC(15,2) NOT NULL DEFAULT 0,
  cost      NUMERIC(15,2) NOT NULL DEFAULT 0,
  color     TEXT NOT NULL DEFAULT 'teal'
);

-- ─── Project Tracker ─────────────────────────────────────────────────────────

CREATE TABLE tracker_projects (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  stage       INTEGER NOT NULL DEFAULT 0 CHECK (stage >= 0 AND stage <= 6),
  priority    TEXT NOT NULL DEFAULT 'med',
  target_date DATE,
  notes       TEXT NOT NULL DEFAULT ''
);

-- ─── Nutrition ───────────────────────────────────────────────────────────────

CREATE TABLE nutrition_targets (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  calories  INTEGER NOT NULL DEFAULT 2000,
  protein   INTEGER NOT NULL DEFAULT 150,
  carbs     INTEGER NOT NULL DEFAULT 250,
  fat       INTEGER NOT NULL DEFAULT 70,
  sugar     INTEGER NOT NULL DEFAULT 40,
  UNIQUE (user_id)
);

CREATE TABLE meals (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name      TEXT NOT NULL,
  type      TEXT NOT NULL DEFAULT 'Snack',
  cal       INTEGER NOT NULL DEFAULT 0,
  protein   INTEGER NOT NULL DEFAULT 0,
  carbs     INTEGER NOT NULL DEFAULT 0,
  fat       INTEGER NOT NULL DEFAULT 0,
  sugar     INTEGER NOT NULL DEFAULT 0,
  date      DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE workouts (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name      TEXT NOT NULL,
  area      TEXT NOT NULL DEFAULT 'full',
  date      DATE NOT NULL DEFAULT CURRENT_DATE,
  notes     TEXT NOT NULL DEFAULT ''
);

CREATE TABLE workout_exercises (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_id  UUID NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  sets        INTEGER NOT NULL DEFAULT 1,
  reps        INTEGER NOT NULL DEFAULT 1,
  weight      NUMERIC(6,2) NOT NULL DEFAULT 0
);

-- ─── Gas Tracker ─────────────────────────────────────────────────────────────

CREATE TABLE gas_trackers (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  start_odometer   NUMERIC(10,1) NOT NULL DEFAULT 0,
  UNIQUE (user_id)
);

CREATE TABLE refuels (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date      DATE NOT NULL DEFAULT CURRENT_DATE,
  gallons   NUMERIC(6,3) NOT NULL DEFAULT 0,
  cost      NUMERIC(8,2) NOT NULL DEFAULT 0,
  miles     NUMERIC(8,1) NOT NULL DEFAULT 0
);

-- ─── Indexes ─────────────────────────────────────────────────────────────────

CREATE INDEX ON metrics_history (user_id, sort_order);
CREATE INDEX ON finance_goals (user_id);
CREATE INDEX ON dashboard_projects (user_id);
CREATE INDEX ON habits (user_id);
CREATE INDEX ON income_sources (user_id);
CREATE INDEX ON expenses (user_id);
CREATE INDEX ON investments (user_id);
CREATE INDEX ON tracker_projects (user_id);
CREATE INDEX ON meals (user_id, date);
CREATE INDEX ON workouts (user_id, date);
CREATE INDEX ON workout_exercises (workout_id);
CREATE INDEX ON refuels (user_id, date);
