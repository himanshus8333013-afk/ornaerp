import { hashPassword } from "./passwords";
import { uid } from "./money";
import { createSeed } from "./seed";
import type { Department, Role, StoreData, User } from "./types";

export const ORG_ACTIONS = new Set([
  "org_save_company",
  "org_save_branch",
  "org_save_departments",
  "org_add_member",
  "org_update_member",
  "org_finish_setup",
  "org_start_blank",
  "logout",
]);

export const ORG_SETUP_ACTIONS = new Set([
  "org_save_company",
  "org_save_branch",
  "org_save_departments",
  "org_add_member",
  "org_finish_setup",
]);

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ROLE_RIGHTS: Record<Role, string[]> = {
  owner: ["*"],
  manager: ["inventory", "reports", "schemes", "girvi", "pos", "production", "accounts", "stock", "trade", "books"],
  cashier: ["pos", "customers", "catalog", "trade", "books"],
  karigar: ["production"],
  viewer: ["reports"],
};

export function orgSetupComplete(data: StoreData) {
  if (data.settings?.orgSetupComplete === false) return false;
  if (data.settings?.orgSetupComplete === true) return true;
  return Boolean(data.users?.length && data.departments?.length && data.settings?.name);
}

export function setupNeeded(data: StoreData) {
  return !orgSetupComplete(data);
}

export function setupSummary(data: StoreData) {
  return {
    setupNeeded: setupNeeded(data),
    orgSetupComplete: orgSetupComplete(data),
    step: data.settings?.orgSetupStep || (setupNeeded(data) ? "company" : "done"),
    companyName: data.settings?.name || "",
    branchCount: data.branches?.length || 0,
    departmentCount: data.departments?.length || 0,
    memberCount: data.users?.length || 0,
    hasOwner: Boolean(data.users?.some((user) => user.role === "owner" && user.active)),
    company: {
      name: data.settings?.name || "",
      gstin: data.settings?.gstin || "",
      address: data.settings?.address || "",
      phone: data.settings?.phone || "",
      pan: data.settings?.pan || "",
      companyEmail: data.settings?.companyEmail || "",
      stateName: data.settings?.stateName || "",
      edition: data.settings?.edition || "manufacturing",
      fyFrom: data.settings?.fyFrom || "2026-04-01",
      fyTo: data.settings?.fyTo || "2027-03-31",
    },
    branches: (data.branches || []).map((branch) => ({
      id: branch.id,
      name: branch.name,
      city: branch.city,
      phone: branch.phone,
    })),
    departments: (data.departments || []).map((dept) => ({
      id: dept.id,
      name: dept.name,
      code: dept.code || "",
      sequence: dept.sequence,
      kind: dept.kind || "process",
      headName: dept.headName || "",
      active: dept.active !== false,
    })),
  };
}

function text(value: unknown) {
  return String(value ?? "").trim();
}

function emailOf(value: unknown) {
  return text(value).toLowerCase();
}

function assertPassword(password: string, confirm?: string) {
  if (password.length < 8) throw new Error("Password must be at least 8 characters");
  if (confirm !== undefined && password !== confirm) throw new Error("Password and confirmation do not match");
}

function assertEmail(email: string) {
  if (!EMAIL.test(email)) throw new Error("Enter a valid email address");
}

function ownerOf(data: StoreData, user?: User | null) {
  if (!user || (user.role !== "owner" && !user.permissions.includes("*"))) {
    throw new Error("Only the owner can change organisation members");
  }
  return user;
}

function roleOf(value: unknown): Role {
  const role = text(value) as Role;
  if (!["owner", "manager", "cashier", "karigar", "viewer"].includes(role)) throw new Error("Choose a login type");
  return role;
}

export function createBlankOrganisation(): StoreData {
  const data = createSeed();
  const series = data.voucherSeries || [];
  for (const key of Object.keys(data) as (keyof StoreData)[]) {
    const value = data[key];
    if (Array.isArray(value)) {
      (data[key] as unknown[]) = [];
    }
  }
  data.voucherSeries = series.length
    ? series
    : [
        { id: "vs-sale", kind: "sale", prefix: "GS", nextNo: 1 },
        { id: "vs-purchase", kind: "purchase", prefix: "GP", nextNo: 1 },
      ];
  data.metalRates = {
    gold24k: 0,
    gold22k: 0,
    gold18k: 0,
    silver: 0,
    updatedAt: new Date().toISOString(),
  };
  data.settings = {
    name: "",
    gstin: "",
    address: "",
    phone: "",
    hsnDefault: "7113",
    gstPercent: 3,
    loyaltyEarnPer100: 1,
    loyaltyRedeemValue: 1,
    insuranceDefaultPercent: 0.5,
    edition: "manufacturing",
    currentUserId: "",
    enforceRights: true,
    rightsReady: true,
    fyFrom: "2026-04-01",
    fyTo: "2027-03-31",
    orgSetupComplete: false,
    orgBlank: true,
    orgSetupStep: "company",
  };
  data.branches = [];
  data.users = [];
  data.departments = [];
  return data;
}

export function applyOrgAction(data: StoreData, action: string, payload: Record<string, unknown>, user?: User | null) {
  if (action === "logout") {
    data.settings.currentUserId = "";
    return;
  }

  if (action === "org_start_blank") {
    ownerOf(data, user);
    const confirmName = text(payload.confirmName);
    if (!confirmName || confirmName !== text(data.settings.name)) {
      throw new Error("Type the current organisation name to start a blank organisation");
    }
    const blank = createBlankOrganisation();
    Object.assign(data, blank);
    return;
  }

  const incomplete = setupNeeded(data);

  if (action === "org_save_company") {
    if (!incomplete) ownerOf(data, user);
    const name = text(payload.name);
    if (!name) throw new Error("Enter the organisation name");
    data.settings.name = name;
    data.settings.gstin = text(payload.gstin);
    data.settings.address = text(payload.address);
    data.settings.phone = text(payload.phone);
    data.settings.pan = text(payload.pan);
    data.settings.companyEmail = emailOf(payload.companyEmail);
    if (data.settings.companyEmail) assertEmail(data.settings.companyEmail);
    data.settings.stateName = text(payload.stateName);
    const edition = text(payload.edition);
    if (edition === "retail" || edition === "wholesale" || edition === "manufacturing" || edition === "girvi") {
      data.settings.edition = edition;
    }
    const fyFrom = text(payload.fyFrom);
    const fyTo = text(payload.fyTo);
    if (fyFrom) data.settings.fyFrom = fyFrom;
    if (fyTo) data.settings.fyTo = fyTo;
    if (incomplete) data.settings.orgSetupStep = "branch";
    return;
  }

  if (action === "org_save_branch") {
    if (!incomplete) ownerOf(data, user);
    if (!text(data.settings.name)) throw new Error("Save the organisation details first");
    const name = text(payload.name);
    const city = text(payload.city);
    if (!name || !city) throw new Error("Enter the branch name and city");
    const incomingId = text(payload.id);
    const existing = data.branches.find((branch) => branch.id === incomingId) || data.branches[0];
    const row = {
      id: existing?.id || uid("br"),
      name,
      city,
      phone: text(payload.phone) || data.settings.phone,
    };
    if (existing) data.branches = data.branches.map((branch) => (branch.id === existing.id ? row : branch));
    else data.branches.push(row);
    if (incomplete) data.settings.orgSetupStep = "departments";
    return;
  }

  if (action === "org_save_departments") {
    if (!incomplete) ownerOf(data, user);
    if (!data.branches.length) throw new Error("Save the branch first");
    const rows = Array.isArray(payload.departments) ? payload.departments : [];
    if (!rows.length) throw new Error("Add at least the Central department");
    const next: Department[] = [];
    const names = new Set<string>();
    for (const raw of rows) {
      const item = raw as Record<string, unknown>;
      const name = text(item.name).toUpperCase();
      if (!name) throw new Error("Each department needs a name");
      if (names.has(name)) throw new Error(`Department ${name} is listed twice`);
      names.add(name);
      const kind = text(item.kind) === "central" || name === "CENTRAL" ? "central" : text(item.kind) === "vault" ? "vault" : "process";
      next.push({
        id: text(item.id) || uid("dep"),
        name,
        code: text(item.code).toUpperCase() || name.slice(0, 6),
        sequence: Number.isFinite(Number(item.sequence)) ? Number(item.sequence) : next.length,
        kind,
        headName: text(item.headName),
        active: item.active !== false,
        note: text(item.note),
      });
    }
    if (!next.some((dept) => dept.kind === "central" || dept.name === "CENTRAL")) {
      throw new Error("Keep one Central department");
    }
    if (next.filter((dept) => dept.kind === "central" || dept.name === "CENTRAL").length > 1) {
      throw new Error("Only one Central department is allowed");
    }
    if (!next.some((dept) => dept.kind !== "central" && dept.active !== false)) {
      throw new Error("Add at least one working department besides Central");
    }
    data.departments = next.sort((a, b) => a.sequence - b.sequence);
    if (incomplete) data.settings.orgSetupStep = "members";
    return;
  }

  if (action === "org_add_member") {
    const name = text(payload.name);
    const email = emailOf(payload.email);
    const password = String(payload.password || "");
    const role = roleOf(payload.role);
    assertEmail(email);
    assertPassword(password, payload.confirm === undefined ? undefined : String(payload.confirm));
    if (!name) throw new Error("Enter the member name");
    if (data.users.some((item) => item.email.toLowerCase() === email)) throw new Error("That email is already a member");
    if (!data.users.length && role !== "owner") throw new Error("The first member must be the owner");
    if (data.users.length) ownerOf(data, user);
    if (!incomplete && data.users.length) ownerOf(data, user);
    const branchId = text(payload.branchId) || data.branches[0]?.id || "";
    if (!branchId || !data.branches.some((branch) => branch.id === branchId)) throw new Error("Choose the member branch");
    const departmentId = text(payload.departmentId);
    if (role === "karigar" && !departmentId) throw new Error("Choose the department for this floor member");
    if (departmentId && !data.departments.some((dept) => dept.id === departmentId)) throw new Error("Choose a department that exists");
    const member: User = {
      id: uid("us"),
      name,
      email,
      role,
      branchId,
      departmentId: departmentId || undefined,
      active: true,
      permissions: ROLE_RIGHTS[role],
      password: hashPassword(password),
    };
    data.users.push(member);
    if (!data.settings.currentUserId) data.settings.currentUserId = member.id;
    return;
  }

  if (action === "org_update_member") {
    ownerOf(data, user);
    const target = data.users.find((item) => item.id === text(payload.id));
    if (!target) throw new Error("Member not found");
    if (text(payload.name)) target.name = text(payload.name);
    if (payload.email !== undefined) {
      const email = emailOf(payload.email);
      assertEmail(email);
      if (data.users.some((item) => item.id !== target.id && item.email.toLowerCase() === email)) {
        throw new Error("That email is already a member");
      }
      target.email = email;
    }
    if (payload.role) {
      const role = roleOf(payload.role);
      if (target.role === "owner" && role !== "owner") {
        const owners = data.users.filter((item) => item.role === "owner" && item.active && item.id !== target.id);
        if (!owners.length) throw new Error("Keep at least one owner");
      }
      target.role = role;
      target.permissions = ROLE_RIGHTS[role];
    }
    if (payload.branchId) {
      const branchId = text(payload.branchId);
      if (!data.branches.some((branch) => branch.id === branchId)) throw new Error("Choose the member branch");
      target.branchId = branchId;
    }
    if (payload.departmentId !== undefined) {
      const departmentId = text(payload.departmentId);
      if (departmentId && !data.departments.some((dept) => dept.id === departmentId)) throw new Error("Choose a department that exists");
      target.departmentId = departmentId || undefined;
    }
    if (payload.active === false || payload.active === true) {
      if (payload.active === false && target.role === "owner") {
        const owners = data.users.filter((item) => item.role === "owner" && item.active && item.id !== target.id);
        if (!owners.length) throw new Error("Keep at least one active owner");
      }
      target.active = Boolean(payload.active);
    }
    if (text(payload.password)) {
      assertPassword(text(payload.password), payload.confirm === undefined ? undefined : String(payload.confirm));
      target.password = hashPassword(text(payload.password));
    }
    return;
  }

  if (action === "org_finish_setup") {
    if (!text(data.settings.name)) throw new Error("Save the organisation details first");
    if (!data.branches.length) throw new Error("Save the branch first");
    if (!data.departments.some((dept) => dept.kind === "central" || dept.name.toUpperCase() === "CENTRAL")) {
      throw new Error("Keep one Central department");
    }
    const owner = data.users.find((item) => item.role === "owner" && item.active && item.password);
    if (!owner) throw new Error("Add the owner with an email and password");
    if (user && user.id !== owner.id && user.role !== "owner") throw new Error("Only the owner can finish setup");
    data.settings.orgSetupComplete = true;
    data.settings.orgSetupStep = "done";
    data.settings.enforceRights = true;
    data.settings.currentUserId = owner.id;
    return;
  }

  throw new Error(`Unknown organisation action: ${action}`);
}
