-- db/migrations/001_initial_schema.sql

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE transactions (
  id                UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  reference         TEXT        NOT NULL UNIQUE,
  provider          VARCHAR(50) NOT NULL,
  amount            INTEGER     NOT NULL,       -- in smallest unit
  currency          CHAR(3)     NOT NULL,
  email             TEXT        NOT NULL,
  status            VARCHAR(50) NOT NULL DEFAULT 'pending',
  provider_reference TEXT,
  authorization_url  TEXT,
  failure_reason    TEXT,
  metadata          JSONB       NOT NULL DEFAULT '{}',
  settled_at        TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_tx_reference ON transactions(reference);
CREATE INDEX idx_tx_status    ON transactions(status);
CREATE INDEX idx_tx_created   ON transactions(created_at DESC);

CREATE TABLE audit_log (
  id         BIGSERIAL   PRIMARY KEY,
  reference  TEXT        NOT NULL,
  event      TEXT        NOT NULL,
  actor      TEXT,
  data       JSONB       NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_reference ON audit_log(reference);

-- Trigger: auto-update updated_at on transactions
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON transactions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
