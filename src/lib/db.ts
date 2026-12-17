import { Pool, type PoolClient } from "pg";
import { PRODUCTION_TABLE_SQL } from "./production-tables";

let pool: Pool | null = null;
let replicaPool: Pool | null = null;
let ready: Promise<void> | null = null;

export function databaseUrl() {
  return process.env.DATABASE_POOL_URL || process.env.DATABASE_URL || "";
}

export function replicaUrl() {
  return process.env.DATABASE_REPLICA_URL || "";
}

export function usingPostgres() {
  return Boolean(process.env.DATABASE_URL || process.env.DATABASE_POOL_URL);
}

export function usingPooler() {
  return Boolean(process.env.DATABASE_POOL_URL);
}

export function usingReplica() {
  return Boolean(replicaUrl());
}

function needsSsl(connectionString: string) {
  if (process.env.DATABASE_SSL === "0") return false;
  if (process.env.DATABASE_SSL === "1") return true;
  return /sslmode=require|supabase|neon\.tech|render\.com|amazonaws\.com|pooler\./i.test(connectionString);
}

function poolConnectionString(connectionString: string) {
  try {
    const url = new URL(connectionString);
    url.searchParams.delete("sslmode");
    return url.toString();
  } catch {
    return connectionString.replace(/([?&])sslmode=[^&]*/gi, "").replace(/\?&/, "?").replace(/[?&]$/, "");
  }
}

function makePool(connectionString: string, max: number) {
  return new Pool({
    connectionString: poolConnectionString(connectionString),
    max,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 8_000,
    allowExitOnIdle: false,
    application_name: "ornaerp",
    ssl: needsSsl(connectionString) ? { rejectUnauthorized: false } : undefined,
  });
}

export function getPool() {
  if (!usingPostgres()) return null;
  if (!pool) {
    pool = makePool(databaseUrl(), Number(process.env.PG_POOL_MAX || (usingPooler() ? 10 : 20)));
  }
  return pool;
}

export function getReplicaPool() {
  if (!usingPostgres()) return null;
  if (!replicaUrl()) return getPool();
  if (!replicaPool) {
    replicaPool = makePool(replicaUrl(), Number(process.env.PG_REPLICA_POOL_MAX || 10));
  }
  return replicaPool;
}

export async function ensureSchema() {
  const db = getPool();
  if (!db) return;
  if (!ready) {
    ready = db.query(`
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
      ${PRODUCTION_TABLE_SQL}
    `).then(() => undefined);
  }
  await ready;
}

export async function withStoreLock<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const db = getPool();
  if (!db) throw new Error("PostgreSQL is not configured");
  await ensureSchema();
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(8142201)");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
