-- PostgreSQL schema for OrnaERP.
-- The application creates these tables on first connection when DATABASE_URL is set.
-- Point DATABASE_POOL_URL at PgBouncer when a connection pooler sits in front of PostgreSQL.
-- Point DATABASE_REPLICA_URL at a read replica for report queries.

CREATE TABLE IF NOT EXISTS erp_store (
  id text PRIMARY KEY,
  payload jsonb NOT NULL,
  version bigint NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS production_events (
  id bigserial PRIMARY KEY,
  kind text NOT NULL,
  payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS erp_files (
  name text PRIMARY KEY,
  kind text NOT NULL,
  payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS production_events_kind_created_idx
  ON production_events (kind, created_at DESC);

CREATE TABLE IF NOT EXISTS bags (
  id text PRIMARY KEY,
  bag_no text NOT NULL DEFAULT '',
  department_id text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT '',
  party_name text NOT NULL DEFAULT '',
  created_at text NOT NULL DEFAULT '',
  payload jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS bags_bag_no_idx ON bags (bag_no);
CREATE INDEX IF NOT EXISTS bags_department_idx ON bags (department_id);
CREATE INDEX IF NOT EXISTS bags_status_idx ON bags (status);
CREATE INDEX IF NOT EXISTS bags_party_idx ON bags (party_name);
CREATE INDEX IF NOT EXISTS bags_created_idx ON bags (created_at);
CREATE INDEX IF NOT EXISTS bags_dept_status_idx ON bags (department_id, status);
CREATE INDEX IF NOT EXISTS bags_party_created_idx ON bags (party_name, created_at);

CREATE TABLE IF NOT EXISTS bag_movements (
  id text PRIMARY KEY,
  bag_no text NOT NULL DEFAULT '',
  department_id text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT '',
  party_name text NOT NULL DEFAULT '',
  created_at text NOT NULL DEFAULT '',
  payload jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS bag_movements_bag_no_idx ON bag_movements (bag_no);
CREATE INDEX IF NOT EXISTS bag_movements_department_idx ON bag_movements (department_id);
CREATE INDEX IF NOT EXISTS bag_movements_created_idx ON bag_movements (created_at);

CREATE TABLE IF NOT EXISTS bag_loss_books (
  id text PRIMARY KEY,
  bag_no text NOT NULL DEFAULT '',
  department_id text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT '',
  party_name text NOT NULL DEFAULT '',
  created_at text NOT NULL DEFAULT '',
  payload jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS bag_loss_books_bag_no_idx ON bag_loss_books (bag_no);
CREATE INDEX IF NOT EXISTS bag_loss_books_department_idx ON bag_loss_books (department_id);
CREATE INDEX IF NOT EXISTS bag_loss_books_created_idx ON bag_loss_books (created_at);

CREATE TABLE IF NOT EXISTS job_cards (
  id text PRIMARY KEY,
  bag_no text NOT NULL DEFAULT '',
  department_id text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT '',
  party_name text NOT NULL DEFAULT '',
  created_at text NOT NULL DEFAULT '',
  payload jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS job_cards_bag_no_idx ON job_cards (bag_no);
CREATE INDEX IF NOT EXISTS job_cards_department_idx ON job_cards (department_id);
CREATE INDEX IF NOT EXISTS job_cards_status_idx ON job_cards (status);
CREATE INDEX IF NOT EXISTS job_cards_party_idx ON job_cards (party_name);
CREATE INDEX IF NOT EXISTS job_cards_created_idx ON job_cards (created_at);

CREATE TABLE IF NOT EXISTS job_txns (
  id text PRIMARY KEY,
  bag_no text NOT NULL DEFAULT '',
  department_id text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT '',
  party_name text NOT NULL DEFAULT '',
  created_at text NOT NULL DEFAULT '',
  payload jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS job_txns_bag_no_idx ON job_txns (bag_no);
CREATE INDEX IF NOT EXISTS job_txns_status_idx ON job_txns (status);
CREATE INDEX IF NOT EXISTS job_txns_created_idx ON job_txns (created_at);

CREATE TABLE IF NOT EXISTS prod_lots (
  id text PRIMARY KEY,
  bag_no text NOT NULL DEFAULT '',
  department_id text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT '',
  party_name text NOT NULL DEFAULT '',
  created_at text NOT NULL DEFAULT '',
  payload jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS prod_lots_bag_no_idx ON prod_lots (bag_no);
CREATE INDEX IF NOT EXISTS prod_lots_status_idx ON prod_lots (status);
CREATE INDEX IF NOT EXISTS prod_lots_created_idx ON prod_lots (created_at);

CREATE TABLE IF NOT EXISTS material_lots (
  id text PRIMARY KEY,
  bag_no text NOT NULL DEFAULT '',
  department_id text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT '',
  party_name text NOT NULL DEFAULT '',
  created_at text NOT NULL DEFAULT '',
  payload jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS material_lots_bag_no_idx ON material_lots (bag_no);
CREATE INDEX IF NOT EXISTS material_lots_department_idx ON material_lots (department_id);
CREATE INDEX IF NOT EXISTS material_lots_status_idx ON material_lots (status);
CREATE INDEX IF NOT EXISTS material_lots_created_idx ON material_lots (created_at);

CREATE TABLE IF NOT EXISTS metal_issues (
  id text PRIMARY KEY,
  bag_no text NOT NULL DEFAULT '',
  department_id text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT '',
  party_name text NOT NULL DEFAULT '',
  created_at text NOT NULL DEFAULT '',
  payload jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS metal_issues_bag_no_idx ON metal_issues (bag_no);
CREATE INDEX IF NOT EXISTS metal_issues_department_idx ON metal_issues (department_id);
CREATE INDEX IF NOT EXISTS metal_issues_created_idx ON metal_issues (created_at);

CREATE TABLE IF NOT EXISTS metal_stock_posts (
  id text PRIMARY KEY,
  bag_no text NOT NULL DEFAULT '',
  department_id text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT '',
  party_name text NOT NULL DEFAULT '',
  created_at text NOT NULL DEFAULT '',
  payload jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS metal_stock_posts_status_idx ON metal_stock_posts (status);
CREATE INDEX IF NOT EXISTS metal_stock_posts_created_idx ON metal_stock_posts (created_at);

CREATE OR REPLACE FUNCTION production_events_append_only()
RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'production_events is append-only';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS production_events_no_mutate ON production_events;
CREATE TRIGGER production_events_no_mutate
  BEFORE UPDATE OR DELETE ON production_events
  FOR EACH ROW EXECUTE PROCEDURE production_events_append_only();

CREATE UNIQUE INDEX IF NOT EXISTS production_events_audit_idx
  ON production_events ((payload->>'auditId'))
  WHERE payload ? 'auditId';
