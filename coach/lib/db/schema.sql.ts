// Postgres schema. Created automatically on first use (idempotent).
export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS user_profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT '',
  weight REAL NOT NULL,
  height REAL NOT NULL,
  age INT NOT NULL,
  sex TEXT NOT NULL,
  activity_level TEXT NOT NULL,
  goal TEXT NOT NULL,
  dietary_preferences TEXT NOT NULL DEFAULT 'none',
  allergies JSONB NOT NULL DEFAULT '[]',
  conditions JSONB NOT NULL DEFAULT '[]',
  manual_targets BOOLEAN NOT NULL DEFAULT false,
  calorie_target INT NOT NULL,
  protein_target INT NOT NULL,
  carb_target INT NOT NULL,
  fat_target INT NOT NULL,
  fiber_target INT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS food_entries (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  meal_type TEXT NOT NULL,
  food_name TEXT NOT NULL,
  portion TEXT NOT NULL,
  estimated_weight REAL NOT NULL,
  calories REAL NOT NULL, protein REAL NOT NULL, carbs REAL NOT NULL, fat REAL NOT NULL,
  fiber REAL NOT NULL, sugar REAL NOT NULL, saturated_fat REAL NOT NULL, cholesterol REAL NOT NULL,
  sodium REAL NOT NULL, potassium REAL NOT NULL DEFAULT 0, calcium REAL NOT NULL DEFAULT 0,
  iron REAL NOT NULL DEFAULT 0, magnesium REAL NOT NULL DEFAULT 0, zinc REAL NOT NULL DEFAULT 0,
  phosphorus REAL NOT NULL DEFAULT 0,
  confidence REAL NOT NULL,
  source TEXT NOT NULL,
  items JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS food_entries_user_date ON food_entries(user_id, date);

CREATE TABLE IF NOT EXISTS weight_logs (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  weight REAL NOT NULL,
  PRIMARY KEY (user_id, date)
);
`;
