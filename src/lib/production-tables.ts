import type { PoolClient } from "pg";
import type { StoreData } from "./types";

type Row = Record<string, unknown>;

export const PRODUCTION_TABLE_SQL = `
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
`;

const COLUMNS = ["id", "bag_no", "department_id", "status", "party_name", "created_at", "payload"];

function row(
  id: string,
  bagNo: string,
  departmentId: string,
  status: string,
  partyName: string,
  createdAt: string,
  payload: unknown,
): Row {
  return {
    id,
    bag_no: bagNo || "",
    department_id: departmentId || "",
    status: status || "",
    party_name: partyName || "",
    created_at: createdAt || "",
    payload,
  };
}

export function projectProduction(data: StoreData) {
  const cards = new Map((data.jobCards || []).map((card) => [card.id, card]));
  return {
    bags: (data.bags || []).map((bag) =>
      row(bag.id, bag.bagNo, bag.departmentId, bag.status, bag.clientName, bag.createdAt, bag),
    ),
    bag_movements: (data.bagMovements || []).map((move) =>
      row(move.id, move.bagNo, move.toDeptId || move.fromDeptId, "moved", move.userName, move.at, move),
    ),
    bag_loss_books: (data.bagLossBooks || []).map((loss) =>
      row(loss.id, loss.bagNo, loss.departmentId, loss.stage, "", loss.at, loss),
    ),
    job_cards: (data.jobCards || []).map((card) =>
      row(card.id, card.bagNo, card.departmentId, card.status, card.karigarName, card.createdAt, card),
    ),
    job_txns: (data.jobTxns || []).map((txn) => {
      const card = cards.get(txn.cardId);
      return row(txn.id, card?.bagNo || "", card?.departmentId || "", txn.kind, card?.karigarName || "", txn.at, txn);
    }),
    prod_lots: (data.prodLots || []).map((lot) =>
      row(lot.id, lot.lotNo, "", lot.status, lot.design, lot.createdAt, lot),
    ),
    material_lots: (data.materialLots || []).map((lot) =>
      row(lot.id, lot.code, lot.departmentId || "", lot.type, lot.name, lot.updatedAt, lot),
    ),
    metal_issues: (data.metalIssues || []).map((issue) =>
      row(issue.id, issue.bagNo, issue.departmentId, issue.metal, issue.userName, issue.at, issue),
    ),
    metal_stock_posts: (data.metalStockPosts || []).map((post) =>
      row(post.id, post.sourceId, "", post.direction, post.metal, post.at, post),
    ),
  };
}

async function syncTable(client: PoolClient, table: string, rows: Row[]) {
  if (rows.length) {
    const updates = COLUMNS.filter((column) => column !== "id")
      .map((column) => `${column} = EXCLUDED.${column}`)
      .join(", ");
    for (let start = 0; start < rows.length; start += 400) {
      const chunk = rows.slice(start, start + 400);
      await client.query(
        `INSERT INTO ${table} (${COLUMNS.join(", ")})
         SELECT ${COLUMNS.map((column) => `x.${column}`).join(", ")}
         FROM jsonb_to_recordset($1::jsonb) AS x(
           id text,
           bag_no text,
           department_id text,
           status text,
           party_name text,
           created_at text,
           payload jsonb
         )
         ON CONFLICT (id) DO UPDATE SET ${updates}`,
        [JSON.stringify(chunk)],
      );
    }
  }
  await client.query(`DELETE FROM ${table} WHERE NOT (id = ANY($1::text[]))`, [rows.map((item) => String(item.id))]);
}

export async function syncProductionTables(client: PoolClient, data: StoreData) {
  const projected = projectProduction(data);
  for (const [table, rows] of Object.entries(projected)) {
    await syncTable(client, table, rows);
  }
}

export async function appendProductionEvent(
  client: PoolClient,
  entry: { id: string; action: string; entity: string; entityId: string; detail: string; at: string } | undefined,
) {
  if (!entry) return;
  await client.query(
    `INSERT INTO production_events (kind, payload)
     SELECT $1, $2::jsonb
     WHERE NOT EXISTS (
       SELECT 1 FROM production_events WHERE payload->>'auditId' = $3
     )`,
    [
      entry.action,
      JSON.stringify({
        auditId: entry.id,
        entity: entry.entity,
        entityId: entry.entityId,
        detail: entry.detail,
        at: entry.at,
      }),
      entry.id,
    ],
  );
}
