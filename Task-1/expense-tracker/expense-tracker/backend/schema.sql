-- Personal Expense / Budget Tracker : PostgreSQL schema
-- Run with:  npm run db:init   (or psql -f schema.sql)

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(100)  NOT NULL,
  email         VARCHAR(255)  NOT NULL UNIQUE,
  password_hash TEXT          NOT NULL,
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categories (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       VARCHAR(50)  NOT NULL,
  type       VARCHAR(7)   NOT NULL CHECK (type IN ('income', 'expense')),
  color      VARCHAR(7)   NOT NULL DEFAULT '#6366f1' CHECK (color ~ '^#[0-9a-fA-F]{6}$'),
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, name, type)
);

CREATE TABLE IF NOT EXISTS transactions (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  -- RESTRICT: a category that still has transactions cannot be deleted
  category_id INTEGER        NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  amount      NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  txn_date    DATE           NOT NULL,
  note        VARCHAR(255)   NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transactions_user_date ON transactions (user_id, txn_date DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_category  ON transactions (category_id);
CREATE INDEX IF NOT EXISTS idx_categories_user        ON categories (user_id);
