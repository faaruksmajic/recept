-- Readable copy of the statements the Postgres store runs on first use
-- (SCHEMA in store.ts); a test keeps the two identical. Each record lives
-- whole in a `data` JSON column; the other columns exist for lookups and order.

-- The single user's profile, always row 1.
CREATE TABLE IF NOT EXISTS profile (
  id smallint PRIMARY KEY CHECK (id = 1),
  data jsonb NOT NULL
);

-- Goal history: the goal for a day is the latest version valid on or before it.
CREATE TABLE IF NOT EXISTS goal_versions (
  seq bigserial PRIMARY KEY,
  valid_from date NOT NULL,
  data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS goal_versions_valid_from ON goal_versions (valid_from);

CREATE TABLE IF NOT EXISTS dishes (
  id text PRIMARY KEY,
  name text NOT NULL,
  data jsonb NOT NULL
);

-- Items are copies of the dish values at logging time, so meals do not reference dishes.
CREATE TABLE IF NOT EXISTS meals (
  id text PRIMARY KEY,
  eaten_at timestamptz NOT NULL,
  day date NOT NULL,
  data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS meals_day ON meals (day, eaten_at);
