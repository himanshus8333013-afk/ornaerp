import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import type { StoreData } from "./types";
import { requireLogin, sessionUserId } from "./session";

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
      currentUserId: signedIn ? String(userId) : requireLogin() ? "" : data.settings.currentUserId,
    },
    users: (data.users || []).map((user) => {
      const { password: _password, ...rest } = user;
      return rest;
    }),
  };
}

export function loginDirectory(data: StoreData) {
  const pub = publicStore(data, null);
  return {
    loginRequired: true,
    settings: {
      name: pub.settings.name,
      currentUserId: "",
      enforceRights: pub.settings.enforceRights,
      featureSwitches: pub.settings.featureSwitches || {},
      fyFrom: pub.settings.fyFrom,
      fyTo: pub.settings.fyTo,
    },
    users: pub.users,
    bags: [],
    jobCards: [],
    purchaseOrders: [],
    voucherSeries: [],
  };
}
