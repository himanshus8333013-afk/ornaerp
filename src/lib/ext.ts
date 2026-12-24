"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useState } from "react";
import { round2 } from "./money";

/**
 * Loose helpers for the "extended" store arrays (tags, wholesale, mfg, OTP, messages, audit …).
 * These pages must keep working while core types/actions are still being upgraded, so every
 * read goes through `list()` / `rec()` and every number through `n()`.
 */
export type Rec = Record<string, any>;

export function list(store: unknown, key: string): Rec[] {
  const v = (store as Rec | null | undefined)?.[key];
  return Array.isArray(v) ? (v as Rec[]) : [];
}

export function rec(store: unknown, key: string): Rec {
  const v = (store as Rec | null | undefined)?.[key];
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Rec) : {};
}

export function n(v: unknown): number {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
}

export function s(v: unknown, fallback = ""): string {
  if (v === undefined || v === null || v === "") return fallback;
  return String(v);
}

export function fmtDT(v: unknown): string {
  if (!v) return "—";
  const d = new Date(String(v));
  return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString("en-IN");
}

export function fmtD(v: unknown): string {
  if (!v) return "—";
  const d = new Date(String(v));
  return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleDateString("en-IN");
}

export function edition(store: unknown): string {
  const st = rec(store, "settings");
  return s(st.edition ?? (store as Rec | null)?.edition, "retail");
}

/** "22K" → 0.9167, "916" → 0.916, "999" → 0.999, "92.5" → 0.925 */
export function purityFactor(purity: string): number {
  const p = String(purity || "").trim().toUpperCase();
  const k = p.match(/^(\d{1,2})\s*K/);
  if (k) return Math.min(1, Number(k[1]) / 24);
  const num = Number(p.replace(/[^0-9.]/g, ""));
  if (!num) return 1;
  if (num <= 1) return num;
  if (num <= 100) return num / 100;
  return Math.min(1, num / 1000);
}

export function daysBetween(fromISO: string, to = new Date()): number {
  const a = new Date(fromISO.length <= 10 ? fromISO + "T00:00:00" : fromISO).getTime();
  if (Number.isNaN(a)) return 0;
  return Math.max(0, Math.floor((to.getTime() - a) / 86400000));
}

export function monthsBetween(fromISO: string, to = new Date()): number {
  const a = new Date(fromISO.length <= 10 ? fromISO + "T00:00:00" : fromISO);
  if (Number.isNaN(a.getTime())) return 1;
  return Math.max(1, (to.getFullYear() - a.getFullYear()) * 12 + (to.getMonth() - a.getMonth()));
}

/** English calendar + Hindi (Vikram Samvat / Saka) rendering of one ISO date. */
export function dualDate(iso: string): { en: string; hi: string } {
  if (!iso) return { en: "—", hi: "—" };
  const d = new Date(iso.length <= 10 ? iso + "T00:00:00" : iso);
  if (Number.isNaN(d.getTime())) return { en: iso, hi: "—" };
  const en = d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  const vs = d.getFullYear() + (d.getMonth() >= 3 ? 57 : 56);
  let saka = "";
  try {
    saka = new Intl.DateTimeFormat("hi-IN-u-ca-indian", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(d);
  } catch {
    saka = "";
  }
  return { en, hi: `वि.सं. ${vs}${saka ? ` · ${saka}` : ""}` };
}

/** Interest under both reckonings used at the counter. */
export function girviDual(principal: number, monthlyRate: number, startISO: string, asOf = new Date()) {
  const days = daysBetween(startISO, asOf);
  const enMonths = monthsBetween(startISO, asOf);
  const hiMonths = Math.max(1, Math.ceil(days / 30));
  return {
    days,
    enMonths,
    hiMonths,
    enInterest: round2(principal * (monthlyRate / 100) * enMonths),
    hiInterest: round2(principal * (monthlyRate / 100) * hiMonths),
  };
}

export type Msg = { tone: "ok" | "err"; text: string } | null;

/** Wraps `run()` with busy + success/error message handling. */
export function useDo(run: (action: string, payload?: Record<string, unknown>) => Promise<unknown>) {
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);
  const exec = useCallback(
    async (action: string, payload: Record<string, unknown>, okText = "Saved") => {
      setBusy(true);
      setMsg(null);
      try {
        let next: unknown;
        try {
          next = await run(action, payload);
        } catch (e) {
          const code = e && typeof e === "object" && "code" in e ? (e as { code?: unknown }).code : undefined;
          if (code !== "MINUS_CONFIRM" || payload.confirmMinus === true) throw e;
          if (!window.confirm(`${(e as Error).message}\n\nGo ahead anyway?`)) {
            setMsg({ tone: "err", text: "Not posted. Stock was not changed." });
            return null;
          }
          next = await run(action, { ...payload, confirmMinus: true });
        }
        setMsg({ tone: "ok", text: okText });
        return next;
      } catch (e) {
        setMsg({ tone: "err", text: e instanceof Error ? e.message : "Action failed" });
        return null;
      } finally {
        setBusy(false);
      }
    },
    [run],
  );
  return { msg, busy, exec, setMsg };
}

/** OTP challenges that are neither consumed nor expired. */
export function pendingOtps(store: unknown): Rec[] {
  const now = Date.now();
  return list(store, "otpChallenges").filter((o) => {
    if (o.consumed === true) return false;
    if (o.expiresAt && new Date(o.expiresAt).getTime() < now) return false;
    return true;
  });
}

/** Outbox messages that still need attention (queued or failed). */
export function unreadMessages(store: unknown): Rec[] {
  return list(store, "messages").filter(
    (m) => m.read === false || (m.read === undefined && (m.status === "queued" || m.status === "failed")),
  );
}

/** Manufacturing departments in production order. */
export function deptSequence(store: unknown): Rec[] {
  return list(store, "departments")
    .slice()
    .sort((a, b) => n(a.sequence) - n(b.sequence));
}
