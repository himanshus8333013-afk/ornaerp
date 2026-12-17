import { createHash, timingSafeEqual } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { ensureSchema, getPool, usingPostgres, withStoreLock } from "./db";
import { uid } from "./money";
import { createBlankOrganisation } from "./org";
import { withStoreScope } from "./org-scope";
import { hashPassword, verifyPassword } from "./passwords";
import { readStore, writeStore } from "./store";
import type { User } from "./types";

export type OrgStatus = "pending" | "approved" | "rejected";

export type OrgRecord = {
  id: string;
  storeId: string;
  orgName: string;
  ownerName: string;
  ownerEmail: string;
  ownerPassword: string;
  status: OrgStatus;
  requestedAt: string;
  decidedAt?: string;
  note?: string;
  emails: string[];
};

type PlatformData = {
  orgs: OrgRecord[];
};

const DATA_DIR = path.join(process.cwd(), "data");
const PLATFORM_PATH = path.join(DATA_DIR, "platform.json");
const PLATFORM_ID = "platform";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

let writeChain: Promise<unknown> = Promise.resolve();

function enqueueWrite<T>(task: () => Promise<T>): Promise<T> {
  const run = writeChain.then(task, task);
  writeChain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

function text(value: unknown) {
  return String(value ?? "").trim();
}

function emailOf(value: unknown) {
  return text(value).toLowerCase();
}

function emptyPlatform(): PlatformData {
  return { orgs: [] };
}

function sameSecret(left: string, right: string) {
  const a = createHash("sha256").update(left).digest();
  const b = createHash("sha256").update(right).digest();
  return timingSafeEqual(a, b);
}

export function superAdminEmail() {
  return emailOf(process.env.SUPERADMIN_EMAIL);
}

function superAdminPassword() {
  return String(process.env.SUPERADMIN_PASSWORD || "");
}

export function superAdminConfigured() {
  return Boolean(superAdminEmail() && superAdminPassword());
}

export function isSuperAdminLogin(email: string, password: string) {
  if (!superAdminConfigured()) return false;
  return sameSecret(emailOf(email), superAdminEmail()) && sameSecret(password, superAdminPassword());
}

async function readFilePlatform(): Promise<PlatformData> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(PLATFORM_PATH, "utf8");
    const parsed = JSON.parse(raw) as PlatformData;
    return { orgs: Array.isArray(parsed.orgs) ? parsed.orgs : [] };
  } catch {
    return emptyPlatform();
  }
}

async function writeFilePlatform(data: PlatformData) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${PLATFORM_PATH}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data), "utf8");
  await fs.rename(tmp, PLATFORM_PATH);
}

async function readPlatform(): Promise<PlatformData> {
  if (!usingPostgres()) return readFilePlatform();
  await ensureSchema();
  const db = getPool();
  if (!db) return readFilePlatform();
  const found = await db.query("SELECT payload FROM erp_store WHERE id = $1", [PLATFORM_ID]);
  const payload = found.rows[0]?.payload as PlatformData | undefined;
  if (!payload || !Array.isArray(payload.orgs)) return emptyPlatform();
  return payload;
}

async function writePlatform(data: PlatformData) {
  if (!usingPostgres()) {
    await writeFilePlatform(data);
    return;
  }
  await withStoreLock(async (client) => {
    await client.query(
      `INSERT INTO erp_store (id, payload, version, updated_at)
       VALUES ($1, $2::jsonb, 1, now())
       ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, version = erp_store.version + 1, updated_at = now()`,
      [PLATFORM_ID, JSON.stringify(data)],
    );
  });
}

async function updatePlatform(mutator: (data: PlatformData) => void | PlatformData) {
  return enqueueWrite(async () => {
    const data = await readPlatform();
    const maybe = mutator(data);
    const result = maybe || data;
    await writePlatform(result);
    return result;
  });
}

function publicOrg(org: OrgRecord) {
  return {
    id: org.id,
    storeId: org.storeId,
    orgName: org.orgName,
    ownerName: org.ownerName,
    ownerEmail: org.ownerEmail,
    status: org.status,
    requestedAt: org.requestedAt,
    decidedAt: org.decidedAt || "",
    note: org.note || "",
  };
}

export function platformDirectory(data: PlatformData) {
  const pending = data.orgs.filter((org) => org.status === "pending").map(publicOrg);
  const approved = data.orgs.filter((org) => org.status === "approved").map(publicOrg);
  const rejected = data.orgs.filter((org) => org.status === "rejected").map(publicOrg);
  return { pending, approved, rejected };
}

export async function listPlatformOrgs() {
  await ensurePlatform();
  return platformDirectory(await readPlatform());
}

export async function ensurePlatform() {
  const current = await readPlatform();
  if (current.orgs.some((org) => org.storeId === "main")) return current;
  const store = await readStore();
  const emails = (store.users || []).map((user) => emailOf(user.email)).filter(Boolean);
  return updatePlatform((data) => {
    if (data.orgs.some((org) => org.storeId === "main")) return data;
    data.orgs.push({
      id: "org_main",
      storeId: "main",
      orgName: text(store.settings?.name) || "Current organisation",
      ownerName: store.users.find((user) => user.role === "owner")?.name || "Owner",
      ownerEmail: emailOf(store.users.find((user) => user.role === "owner")?.email) || "owner@ornaerp.local",
      ownerPassword: "",
      status: "approved",
      requestedAt: new Date().toISOString(),
      decidedAt: new Date().toISOString(),
      emails,
    });
    return data;
  });
}

export async function approvedOrg(storeId: string) {
  await ensurePlatform();
  const data = await readPlatform();
  return data.orgs.find((org) => org.storeId === storeId && org.status === "approved") || null;
}

function emailTaken(data: PlatformData, email: string, exceptId?: string) {
  if (superAdminEmail() && email === superAdminEmail()) return true;
  return data.orgs.some((org) => {
    if (exceptId && org.id === exceptId) return false;
    if (org.status === "rejected") return false;
    return org.ownerEmail === email || org.emails.includes(email);
  });
}

export async function requestOrganisation(payload: Record<string, unknown>) {
  const orgName = text(payload.orgName);
  const ownerName = text(payload.ownerName);
  const ownerEmail = emailOf(payload.ownerEmail);
  const password = String(payload.password || "");
  const confirm = payload.confirm === undefined ? undefined : String(payload.confirm);
  if (!orgName) throw new Error("Enter the organisation name");
  if (!ownerName) throw new Error("Enter the owner name");
  if (!EMAIL.test(ownerEmail)) throw new Error("Enter a valid email address");
  if (password.length < 8) throw new Error("Password must be at least 8 characters");
  if (confirm !== undefined && password !== confirm) throw new Error("Password and confirmation do not match");
  await ensurePlatform();
  await updatePlatform((data) => {
    if (emailTaken(data, ownerEmail)) throw new Error("That email is already used by an organisation or member");
    data.orgs.unshift({
      id: uid("org"),
      storeId: "",
      orgName,
      ownerName,
      ownerEmail,
      ownerPassword: hashPassword(password),
      status: "pending",
      requestedAt: new Date().toISOString(),
      emails: [ownerEmail],
    });
    return data;
  });
}

function ownerMember(org: OrgRecord): User {
  return {
    id: uid("us"),
    name: org.ownerName,
    email: org.ownerEmail,
    role: "owner",
    branchId: "",
    active: true,
    permissions: ["*"],
    password: org.ownerPassword,
  };
}

export async function approveOrganisation(id: string) {
  await ensurePlatform();
  const before = await readPlatform();
  const org = before.orgs.find((item) => item.id === text(id));
  if (!org) throw new Error("Organisation request not found");
  if (org.status === "approved") return platformDirectory(before);
  if (org.status === "rejected") throw new Error("A rejected request cannot be approved");
  const storeId = org.storeId || org.id;
  const blank = createBlankOrganisation();
  blank.settings.name = org.orgName;
  blank.settings.companyEmail = org.ownerEmail;
  const owner = ownerMember(org);
  blank.users = [owner];
  blank.settings.currentUserId = owner.id;
  await withStoreScope(storeId, () => writeStore(blank));
  const next = await updatePlatform((data) => {
    const row = data.orgs.find((item) => item.id === org.id);
    if (!row) throw new Error("Organisation request not found");
    row.storeId = storeId;
    row.status = "approved";
    row.decidedAt = new Date().toISOString();
    row.emails = [row.ownerEmail];
    return data;
  });
  return platformDirectory(next);
}

export async function rejectOrganisation(id: string, note: unknown) {
  await ensurePlatform();
  const next = await updatePlatform((data) => {
    const row = data.orgs.find((item) => item.id === text(id));
    if (!row) throw new Error("Organisation request not found");
    if (row.status === "approved") throw new Error("An approved organisation cannot be rejected here");
    row.status = "rejected";
    row.decidedAt = new Date().toISOString();
    row.note = text(note);
    return data;
  });
  return platformDirectory(next);
}

export async function syncOrgEmails(storeId: string, emails: string[], orgName?: string) {
  await updatePlatform((data) => {
    const row = data.orgs.find((org) => org.storeId === storeId && org.status === "approved");
    if (!row) return data;
    row.emails = [...new Set(emails.map(emailOf).filter(Boolean))];
    if (orgName) row.orgName = orgName;
    return data;
  });
}

export async function findLogin(email: string, password: string) {
  const address = emailOf(email);
  if (!address) throw new Error("Enter the member email");
  if (superAdminEmail() && address === superAdminEmail()) {
    if (!superAdminConfigured()) throw new Error("Super admin sign-in is not configured");
    if (!isSuperAdminLogin(address, password)) throw new Error("Email or password does not match");
    return { kind: "super" as const };
  }
  await ensurePlatform();
  const data = await readPlatform();
  const pending = data.orgs.find((org) => org.status === "pending" && (org.ownerEmail === address || org.emails.includes(address)));
  if (pending) throw new Error("This organisation is waiting for super admin approval");
  const rejected = data.orgs.find((org) => org.status === "rejected" && org.ownerEmail === address);
  if (rejected) throw new Error("This organisation request was not approved");
  const org = data.orgs.find((item) => item.status === "approved" && item.emails.includes(address));
  if (!org) throw new Error("Email or password does not match");
  const store = await withStoreScope(org.storeId || "main", () => readStore());
  const user = store.users.find((item) => emailOf(item.email) === address);
  if (!user) throw new Error("Email or password does not match");
  if (!user.active) throw new Error("This user is inactive");
  if (user.password && !verifyPassword(user.password, password)) throw new Error("Email or password does not match");
  return { kind: "org" as const, storeId: org.storeId || "main", userId: user.id, store };
}

export function entryDirectory() {
  return {
    loginRequired: true,
    entryRequired: true,
    setupNeeded: false,
    superAdmin: false,
    settings: {
      name: "OrnaERP",
      currentUserId: "",
      enforceRights: true,
      featureSwitches: {},
      fyFrom: "2026-04-01",
      fyTo: "2027-03-31",
      orgSetupComplete: true,
    },
    users: [],
    branches: [],
    departments: [],
    bags: [],
    jobCards: [],
    purchaseOrders: [],
    voucherSeries: [],
  };
}

export function superDirectory(orgs: ReturnType<typeof platformDirectory>) {
  return {
    ...entryDirectory(),
    loginRequired: false,
    entryRequired: false,
    superAdmin: true,
    deskRole: "superadmin",
    allowedDesks: ["/app", "/app/login"],
    platformOrgs: orgs,
    settings: {
      name: "OrnaERP",
      currentUserId: "super",
      enforceRights: true,
      featureSwitches: {},
      fyFrom: "2026-04-01",
      fyTo: "2027-03-31",
      orgSetupComplete: true,
    },
    users: [
      {
        id: "super",
        name: "Super admin",
        email: superAdminEmail(),
        role: "owner",
        branchId: "",
        active: true,
        permissions: [],
        hasPassword: true,
      },
    ],
  };
}
