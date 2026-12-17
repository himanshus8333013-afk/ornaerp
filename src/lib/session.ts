import { createHmac, timingSafeEqual } from "crypto";
import { AsyncLocalStorage } from "async_hooks";

export const SESSION_COOKIE = "orna_session";

type SessionState = {
  userId: string | null;
};

const sessionStore = new AsyncLocalStorage<SessionState>();

export function requireLogin() {
  return process.env.ORNAERP_REQUIRE_LOGIN === "1" || process.env.NODE_ENV === "production";
}

function sessionSecret() {
  const secret = process.env.SESSION_SECRET || "";
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET is required in production");
  }
  return "ornaerp-local-session";
}

function sign(userId: string) {
  return createHmac("sha256", sessionSecret()).update(userId).digest("hex");
}

export function createSessionToken(userId: string) {
  return `${userId}.${sign(userId)}`;
}

export function readSessionUserId(cookieHeader: string | null) {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";").map((part) => part.trim());
  const raw = parts.find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  if (!raw) return null;
  const token = decodeURIComponent(raw.slice(SESSION_COOKIE.length + 1));
  const split = token.lastIndexOf(".");
  if (split <= 0) return null;
  const userId = token.slice(0, split);
  const given = token.slice(split + 1);
  const expected = sign(userId);
  const left = Buffer.from(given);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  return userId;
}

export function sessionCookie(userId: string) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${encodeURIComponent(createSessionToken(userId))}; Path=/; HttpOnly; SameSite=Lax; Max-Age=43200${secure}`;
}

export function withSession<T>(userId: string | null, fn: () => Promise<T>) {
  return sessionStore.run({ userId }, fn);
}

export function sessionUserId() {
  return sessionStore.getStore()?.userId || null;
}
