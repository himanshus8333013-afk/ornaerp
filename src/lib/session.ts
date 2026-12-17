import { createHmac, timingSafeEqual } from "crypto";
import { AsyncLocalStorage } from "async_hooks";

export const SESSION_COOKIE = "orna_session";

export type SessionIdentity =
  | { kind: "super" }
  | { kind: "org"; storeId: string; userId: string };

const sessionStore = new AsyncLocalStorage<{ identity: SessionIdentity | null }>();

export function requireLogin() {
  return process.env.ORNAERP_REQUIRE_LOGIN === "1" || process.env.NODE_ENV === "production";
}

export function requireEntry() {
  return true;
}

function sessionSecret() {
  const secret = process.env.SESSION_SECRET || "";
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET is required in production");
  }
  return "ornaerp-local-session";
}

function sign(payload: string) {
  return createHmac("sha256", sessionSecret()).update(payload).digest("hex");
}

function payloadOf(identity: SessionIdentity) {
  if (identity.kind === "super") return "v2|super";
  return `v2|org|${identity.storeId}|${identity.userId}`;
}

export function createSessionToken(identity: SessionIdentity) {
  const payload = payloadOf(identity);
  return `${payload}.${sign(payload)}`;
}

function cookieToken(cookieHeader: string | null) {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";").map((part) => part.trim());
  const raw = parts.find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  if (!raw) return null;
  return decodeURIComponent(raw.slice(SESSION_COOKIE.length + 1));
}

function validSignature(payload: string, given: string) {
  const expected = sign(payload);
  const left = Buffer.from(given);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function readSession(cookieHeader: string | null): SessionIdentity | null {
  const token = cookieToken(cookieHeader);
  if (!token) return null;
  const split = token.lastIndexOf(".");
  if (split <= 0) return null;
  const payload = token.slice(0, split);
  const given = token.slice(split + 1);
  if (!validSignature(payload, given)) return null;
  if (payload === "v2|super") return { kind: "super" };
  const parts = payload.split("|");
  if (parts.length !== 4 || parts[0] !== "v2" || parts[1] !== "org") return null;
  const storeId = parts[2];
  const userId = parts[3];
  if (!storeId || !userId || storeId.includes(".") || userId.includes(".")) return null;
  return { kind: "org", storeId, userId };
}

export function readSessionUserId(cookieHeader: string | null) {
  const session = readSession(cookieHeader);
  return session?.kind === "org" ? session.userId : null;
}

export function sessionCookie(identity: SessionIdentity) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${encodeURIComponent(createSessionToken(identity))}; Path=/; HttpOnly; SameSite=Lax; Max-Age=43200${secure}`;
}

export function clearSessionCookie() {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

export function withSession<T>(identity: SessionIdentity | null, fn: () => Promise<T>) {
  return sessionStore.run({ identity }, fn);
}

export function sessionIdentity() {
  return sessionStore.getStore()?.identity || null;
}

export function sessionUserId() {
  const identity = sessionIdentity();
  return identity?.kind === "org" ? identity.userId : null;
}

export function sessionStoreId() {
  const identity = sessionIdentity();
  return identity?.kind === "org" ? identity.storeId : null;
}

export function isSuperSession() {
  return sessionIdentity()?.kind === "super";
}
