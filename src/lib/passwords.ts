import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import type { StoreData } from "./types";
import { setupSummary } from "./org";
import { sessionUserId } from "./session";

export function hashPassword(plain: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(plain, salt, 32).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(stored: string | undefined, plain: string) {
  if (!stored) return true;
  if (!stored.startsWith("scrypt$")) return stored === plain;
  const [, salt, hash] = stored.split("$");
  if (!salt || !hash) return false;
  const next = scryptSync(plain, salt, 32);
  const prev = Buffer.from(hash, "hex");
  if (prev.length !== next.length) return false;
  return timingSafeEqual(prev, next);
}

export function publicStore(data: StoreData, userId = sessionUserId()): StoreData {
  const signedIn = Boolean(userId && data.users.some((user) => user.id === userId && user.active));
  return {
    ...data,
    settings: {
      ...data.settings,
      currentUserId: signedIn ? String(userId) : "",
    },
    users: (data.users || []).map((user) => {
      const { password, ...rest } = user;
      return { ...rest, hasPassword: Boolean(password) };
    }),
  };
}

export function loginDirectory(data: StoreData) {
  const pub = publicStore(data, null);
  const setup = setupSummary(data);
  return {
    loginRequired: true,
    setupNeeded: setup.setupNeeded,
    orgSetupComplete: setup.orgSetupComplete,
    setup,
    settings: {
      name: pub.settings.name,
      currentUserId: "",
      enforceRights: pub.settings.enforceRights,
      featureSwitches: {},
      fyFrom: pub.settings.fyFrom,
      fyTo: pub.settings.fyTo,
      orgSetupComplete: setup.orgSetupComplete,
      orgSetupStep: setup.step,
      orgBlank: pub.settings.orgBlank,
    },
    users: [],
    branches: setup.setupNeeded ? setup.branches : [],
    departments: setup.setupNeeded ? setup.departments : [],
    bags: [],
    jobCards: [],
    purchaseOrders: [],
    voucherSeries: [],
  };
}
