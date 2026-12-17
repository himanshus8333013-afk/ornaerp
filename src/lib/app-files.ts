import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import { AsyncLocalStorage } from "async_hooks";
import type { PoolClient } from "pg";
import { usingPostgres } from "./db";

type FileJob = {
  kind: string;
  name: string;
  payload: unknown;
};

type FileScope = {
  jobs: FileJob[];
  loaded: Map<string, unknown>;
};

const fileScope = new AsyncLocalStorage<FileScope>();

function folderFor(kind: string) {
  if (kind === "backup") return path.join(process.cwd(), "data", "backups");
  if (kind === "transfer") return path.join(process.cwd(), "data", "transfers");
  return path.join(process.cwd(), "data", "mobile");
}

function safeName(name: string) {
  if (!name || name.includes("..") || name.includes("/") || name.includes("\\")) {
    throw new Error("Choose a file");
  }
  return name;
}

export function withAppFiles<T>(fn: () => Promise<T>) {
  return fileScope.run({ jobs: [], loaded: new Map() }, fn);
}

export function rememberAppFile(kind: string, name: string, payload: unknown) {
  const scope = fileScope.getStore();
  if (!scope) return;
  scope.loaded.set(`${kind}:${safeName(name)}`, payload);
}

export function saveAppFile(kind: string, name: string, payload: unknown) {
  const fileName = safeName(name);
  if (usingPostgres()) {
    const scope = fileScope.getStore();
    if (!scope) throw new Error("File save is not ready");
    scope.jobs.push({ kind, name: fileName, payload });
    scope.loaded.set(`${kind}:${fileName}`, payload);
    return;
  }
  const dir = folderFor(kind);
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, fileName), JSON.stringify(payload), "utf8");
}

export function readAppFile(kind: string, name: string) {
  const fileName = safeName(name);
  const cached = fileScope.getStore()?.loaded.get(`${kind}:${fileName}`);
  if (cached !== undefined) return cached;
  if (usingPostgres()) throw new Error("File not found");
  const file = path.join(folderFor(kind), fileName);
  if (!existsSync(file)) throw new Error(kind === "backup" ? "Backup file not found" : "Transfer file not found");
  return JSON.parse(readFileSync(file, "utf8")) as unknown;
}

export async function loadAppFile(kind: string, name: string) {
  const fileName = safeName(name);
  if (!usingPostgres()) {
    const payload = readAppFile(kind, fileName);
    rememberAppFile(kind, fileName, payload);
    return payload;
  }
  const { getPool, ensureSchema } = await import("./db");
  await ensureSchema();
  const db = getPool();
  if (!db) throw new Error("PostgreSQL is not configured");
  const found = await db.query("SELECT payload FROM erp_files WHERE name = $1 AND kind = $2", [fileName, kind]);
  if (!found.rows[0]) throw new Error(kind === "backup" ? "Backup file not found" : "Transfer file not found");
  rememberAppFile(kind, fileName, found.rows[0].payload);
  return found.rows[0].payload;
}

export async function flushAppFiles(client?: PoolClient) {
  const scope = fileScope.getStore();
  if (!scope || !scope.jobs.length) return;
  if (!usingPostgres()) {
    scope.jobs = [];
    return;
  }
  const db = client;
  if (!db) throw new Error("PostgreSQL is not configured");
  for (const job of scope.jobs) {
    await db.query(
      `INSERT INTO erp_files (name, kind, payload, created_at)
       VALUES ($1, $2, $3::jsonb, now())
       ON CONFLICT (name) DO UPDATE SET kind = EXCLUDED.kind, payload = EXCLUDED.payload, created_at = now()`,
      [job.name, job.kind, JSON.stringify(job.payload)],
    );
  }
  scope.jobs = [];
}
