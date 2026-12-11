CREATE TABLE IF NOT EXISTS meals (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL,
  name TEXT NOT NULL,
  meal_type TEXT NOT NULL DEFAULT 'وجبة خفيفة',
  meal_date TEXT NOT NULL,
  meal_time TEXT NOT NULL,
  foods_json TEXT NOT NULL DEFAULT '[]',
  calories REAL NOT NULL DEFAULT 0,
  protein_g REAL NOT NULL DEFAULT 0,
  carbs_g REAL NOT NULL DEFAULT 0,
  fat_g REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_meals_client_date ON meals(client_id, meal_date, created_at);
