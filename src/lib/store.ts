import { promises as fs } from "fs";
import path from "path";
import { createSeed, normalizeSeed } from "./seed";
import { ensureSchema, getPool, getReplicaPool, usingPostgres, withStoreLock } from "./db";
import { flushAppFiles } from "./app-files";
import { appendProductionEvent, projectProduction, syncProductionTables } from "./production-tables";
import { activeStoreId } from "./org-scope";
import { createBlankOrganisation } from "./org";
import type { StoreData } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");
const STORE_DIR = path.join(DATA_DIR, "stores");
const PROJECTION_PATH = path.join(DATA_DIR, "production-index.json");

let writeChain: Promise<unknown> = Promise.resolve();
const cached = new Map<string, { version: number; data: StoreData }>();

function storeId() {
  return activeStoreId();
}

function filePathFor(id: string) {
  return id === "main" ? STORE_PATH : path.join(STORE_DIR, `${id}.json`);
}

function rememberStore(version: number, data: StoreData) {
  cached.set(storeId(), { version, data: structuredClone(data) });
}

function cachedStore(version: number) {
  const hit = cached.get(storeId());
  if (!hit || hit.version !== version) return null;
  return structuredClone(hit.data);
}

async function seedMissingStore(id: string): Promise<StoreData> {
  if (id === "main") return normalizeSeed(createSeed());
  return normalizeSeed(createBlankOrganisation());
}

async function readFileStore(): Promise<StoreData> {
  const id = storeId();
  const filePath = filePathFor(id);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as StoreData;
    const hadCastings = Array.isArray(parsed.waxTrees) && parsed.waxTrees.length > 0;
    const hadLots = Array.isArray(parsed.ghatLots) && parsed.ghatLots.length > 0;
    const data = normalizeSeed(parsed);
    if (id === "main" && ((!hadCastings && data.waxTrees.length > 0) || (!hadLots && data.ghatLots.length > 0))) {
      await fs.writeFile(filePath, JSON.stringify(data), "utf8");
    }
    return data;
  } catch {
    const seed = await seedMissingStore(id);
    await fs.writeFile(filePath, JSON.stringify(seed), "utf8");
    return seed;
  }
}

async function writeFileStore(data: StoreData) {
  const id = storeId();
  const filePath = filePathFor(id);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const normalized = normalizeSeed(data);
  const tmp = `${filePath}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(normalized), "utf8");
  await fs.rename(tmp, filePath);
  if (id === "main") {
    await fs.writeFile(PROJECTION_PATH, JSON.stringify(projectProduction(normalized)), "utf8");
  }
}

async function loadPostgres(client: { query: (sql: string, params?: unknown[]) => Promise<{ rows: { payload: StoreData }[] }> }) {
  const id = storeId();
  const found = await client.query("SELECT payload FROM erp_store WHERE id = $1", [id]);
  if (found.rows[0]?.payload) return normalizeSeed(found.rows[0].payload);
  let seed: StoreData;
  if (id === "main") {
    try {
      seed = await readFileStore();
    } catch {
      seed = normalizeSeed(createSeed());
    }
  } else {
    seed = await seedMissingStore(id);
  }
  await client.query(
    "INSERT INTO erp_store (id, payload, version) VALUES ($1, $2::jsonb, 1) ON CONFLICT (id) DO NOTHING",
    [id, JSON.stringify(seed)],
  );
  if (id === "main") {
    await syncProductionTables(client as Parameters<typeof syncProductionTables>[0], seed);
  }
  return seed;
}

async function savePostgres(
  client: { query: (sql: string, params?: unknown[]) => Promise<{ rows: { version: string | number }[] }> },
  data: StoreData,
) {
  const id = storeId();
  const saved = await client.query(
    `INSERT INTO erp_store (id, payload, version, updated_at)
     VALUES ($1, $2::jsonb, 1, now())
     ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, version = erp_store.version + 1, updated_at = now()
     RETURNING version`,
    [id, JSON.stringify(data)],
  );
  if (id === "main") {
    await syncProductionTables(client as Parameters<typeof syncProductionTables>[0], data);
    await appendProductionEvent(
      client as Parameters<typeof appendProductionEvent>[0],
      data.auditLog?.[0],
    );
  }
  await flushAppFiles(client as Parameters<typeof flushAppFiles>[0]);
  return Number(saved.rows[0]?.version || 1);
}

async function readPostgresStore(preferReplica: boolean): Promise<StoreData> {
  await ensureSchema();
  const db = preferReplica ? getReplicaPool() : getPool();
  if (!db) return readFileStore();
  const found = await db.query("SELECT version, payload FROM erp_store WHERE id = $1", [storeId()]);
  if (found.rows[0]?.payload) {
    const version = Number(found.rows[0].version || 1);
    const hit = cachedStore(version);
    if (hit) return hit;
    const data = normalizeSeed(found.rows[0].payload as StoreData);
    rememberStore(version, data);
    return structuredClone(data);
  }
  return withStoreLock(async (client) => loadPostgres(client));
}

export async function readStore(): Promise<StoreData> {
  if (!usingPostgres()) return readFileStore();
  return readPostgresStore(false);
}

export async function readReportStore(): Promise<StoreData> {
  if (!usingPostgres()) return readFileStore();
  return readPostgresStore(true);
}

export async function readHealthCounts() {
  if (!usingPostgres()) {
    const store = await readFileStore();
    return {
      bags: store.bags.length,
      jobCards: store.jobCards?.length || 0,
      version: 0,
    };
  }
  await ensureSchema();
  const db = getPool();
  if (!db) {
    const store = await readFileStore();
    return { bags: store.bags.length, jobCards: store.jobCards?.length || 0, version: 0 };
  }
  const found = await db.query(
    `SELECT version,
      CASE WHEN jsonb_typeof(payload->'bags') = 'array' THEN jsonb_array_length(payload->'bags') ELSE 0 END AS bags,
      CASE WHEN jsonb_typeof(payload->'jobCards') = 'array' THEN jsonb_array_length(payload->'jobCards') ELSE 0 END AS job_cards
     FROM erp_store WHERE id = $1`,
    ["main"],
  );
  if (!found.rows[0]) {
    const store = await readStore();
    return { bags: store.bags.length, jobCards: store.jobCards?.length || 0, version: 1 };
  }
  return {
    bags: Number(found.rows[0].bags || 0),
    jobCards: Number(found.rows[0].job_cards || 0),
    version: Number(found.rows[0].version || 1),
  };
}

function enqueueWrite<T>(task: () => Promise<T>): Promise<T> {
  const run = writeChain.then(task, task);
  writeChain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export async function writeStore(data: StoreData): Promise<void> {
  if (!usingPostgres()) {
    await enqueueWrite(() => writeFileStore(data));
    return;
  }
  await withStoreLock(async (client) => {
    const normalized = normalizeSeed(data);
    const version = await savePostgres(client, normalized);
    rememberStore(version, normalized);
  });
}

export async function updateStore(
  mutator: (data: StoreData) => void | StoreData,
): Promise<StoreData> {
  if (!usingPostgres()) {
    return enqueueWrite(async () => {
      const data = normalizeSeed(await readFileStore());
      const maybe = mutator(data);
      const result = normalizeSeed((maybe as StoreData) || data);
      await writeFileStore(result);
      return result;
    });
  }

  return withStoreLock(async (client) => {
    await client.query("SELECT id FROM erp_store WHERE id = $1 FOR UPDATE", [storeId()]);
    const data = await loadPostgres(client);
    const maybe = mutator(data);
    const result = normalizeSeed((maybe as StoreData) || data);
    const version = await savePostgres(client, result);
    rememberStore(version, result);
    return result;
  });
}

export async function resetStore(): Promise<StoreData> {
  const seed = normalizeSeed(createSeed());
  await writeStore(seed);
  return seed;
}

export function storeBackend() {
  return usingPostgres() ? "postgresql" : "file";
}

export type ReportFilter = {
  bagNo?: string;
  department?: string;
  status?: string;
  party?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
};

function likeNeedle(value: string) {
  return value.replace(/[%_]/g, "");
}

function matchesBag(
  bag: Record<string, unknown>,
  filter: ReportFilter,
) {
  const no = String(bag.bag_no ?? bag.bagNo ?? "").toLowerCase();
  const dept = String(bag.department_id ?? bag.departmentId ?? "");
  const state = String(bag.status ?? "");
  const name = String(bag.party_name ?? bag.clientName ?? "").toLowerCase();
  const created = String(bag.created_at ?? bag.createdAt ?? "").slice(0, 10);
  if (filter.bagNo && !no.includes(filter.bagNo.toLowerCase())) return false;
  if (filter.department && dept !== filter.department) return false;
  if (filter.status && state !== filter.status) return false;
  if (filter.party && !name.includes(filter.party.toLowerCase())) return false;
  if (filter.from && created && created < filter.from) return false;
  if (filter.to && created && created > filter.to) return false;
  return true;
}

function slimBag(bag: Record<string, unknown>) {
  return {
    id: bag.id,
    bag_no: bag.bag_no ?? bag.bagNo ?? "",
    department_id: bag.department_id ?? bag.departmentId ?? "",
    status: bag.status ?? "",
    party_name: bag.party_name ?? bag.clientName ?? "",
    created_at: bag.created_at ?? bag.createdAt ?? "",
  };
}

export async function readProductionIndex(filter: ReportFilter = {}) {
  const limit = Math.min(200, Math.max(1, filter.limit || 200));
  const offset = Math.max(0, filter.offset || 0);
  if (!usingPostgres() || storeId() !== "main") {
    const data = await readFileStore();
    const projected = projectProduction(data);
    const matched = projected.bags.filter((bag) => matchesBag(bag, filter));
    return {
      bags: matched.slice(offset, offset + limit).map((bag) => slimBag(bag)),
      total: matched.length,
      movements: projected.bag_movements.length,
      losses: projected.bag_loss_books.length,
      jobCards: projected.job_cards.length,
    };
  }
  await ensureSchema();
  const db = getReplicaPool() || getPool();
  if (!db) return readProductionIndex(filter);
  const values = [
    likeNeedle(filter.bagNo || ""),
    filter.department || "",
    filter.status || "",
    likeNeedle(filter.party || ""),
    filter.from || "",
    filter.to || "",
  ];
  const where = `
    WHERE ($1 = '' OR bag_no ILIKE '%' || $1 || '%')
      AND ($2 = '' OR department_id = $2)
      AND ($3 = '' OR status = $3)
      AND ($4 = '' OR party_name ILIKE '%' || $4 || '%')
      AND ($5 = '' OR left(created_at, 10) >= $5)
      AND ($6 = '' OR left(created_at, 10) <= $6)`;
  const count = await db.query(`SELECT count(*)::int AS n FROM bags ${where}`, values);
  const bags = await db.query(
    `SELECT id, bag_no, department_id, status, party_name, created_at
     FROM bags
     ${where}
     ORDER BY created_at DESC
     LIMIT $7 OFFSET $8`,
    [...values, limit, offset],
  );
  const movements = await db.query("SELECT count(*)::int AS n FROM bag_movements");
  const losses = await db.query("SELECT count(*)::int AS n FROM bag_loss_books");
  const jobs = await db.query("SELECT count(*)::int AS n FROM job_cards");
  return {
    bags: bags.rows,
    total: count.rows[0]?.n || 0,
    movements: movements.rows[0]?.n || 0,
    losses: losses.rows[0]?.n || 0,
    jobCards: jobs.rows[0]?.n || 0,
  };
}
