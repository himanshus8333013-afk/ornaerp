import type { MaterialLot, MaterialTxn, StoreData } from "./types";
import { OPENING_NOTE } from "./material-stock";
const round3 = (v: number) => Math.round(v * 1000) / 1000;

/** Local calendar day (YYYY-MM-DD) of an ISO timestamp. */
export function dayOf(at: string) {
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return String(at || "").slice(0, 10);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export type LedgerRow = {
  txn: MaterialTxn;
  day: string;
  inWt: number;
  outWt: number;
  inQty: number;
  outQty: number;
  balWt: number;
  balQty: number;
  deptId?: string;
  siteId?: string;
};

type Replay = { rows: LedgerRow[]; baseWt: number; baseQty: number; baseDept?: string; baseSite?: string };

function txnsOf(data: Pick<StoreData, "materialTxns">, lotId: string) {
  return (data.materialTxns || []).filter((t) => t.lotId === lotId).sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id));
}

/**
 * Replays a lot's ledger from the start. Lots kept before the ledger existed have no opening entry; when they
 * also have no adjust, the stock they started with is worked back from today's balance.
 */
function replay(data: Pick<StoreData, "materialTxns">, lot: MaterialLot): Replay {
  const txns = txnsOf(data, lot.id);
  const hasOpening = txns.some((t) => t.kind === "in" && t.note === OPENING_NOTE);
  const hasAdjust = txns.some((t) => t.kind === "adjust");
  let baseWt = 0;
  let baseQty = 0;
  if (!hasOpening && !hasAdjust) {
    const net = (k: "weight" | "qty") => txns.reduce((s, t) => s + (t.kind === "in" ? t[k] : t.kind === "out" ? -t[k] : 0), 0);
    baseWt = round3(lot.weight - net("weight"));
    baseQty = round3(lot.qty - net("qty"));
  }
  const firstMove = txns.find((t) => t.kind === "transfer");
  const baseDept = firstMove ? firstMove.fromDeptId : lot.departmentId;
  const baseSite = firstMove ? firstMove.fromSiteId : lot.siteId;
  let wt = baseWt;
  let qty = baseQty;
  let dept = baseDept;
  let site = baseSite;
  const rows: LedgerRow[] = txns.map((t) => {
    let inWt = 0, outWt = 0, inQty = 0, outQty = 0;
    if (t.kind === "in") { inWt = t.weight; inQty = t.qty; }
    else if (t.kind === "out") { outWt = t.weight; outQty = t.qty; }
    else if (t.kind === "adjust") {
      const dw = round3(t.weight - wt);
      const dq = round3(t.qty - qty);
      if (dw >= 0) inWt = dw; else outWt = -dw;
      if (dq >= 0) inQty = dq; else outQty = -dq;
    } else if (t.kind === "transfer") {
      if (t.toDeptId) dept = t.toDeptId;
      if (t.toSiteId) site = t.toSiteId;
    }
    wt = round3(wt + inWt - outWt);
    qty = round3(qty + inQty - outQty);
    return { txn: t, day: dayOf(t.at), inWt, outWt, inQty, outQty, balWt: wt, balQty: qty, deptId: dept, siteId: site };
  });
  return { rows, baseWt, baseQty, baseDept, baseSite };
}

export type LotLedger = { lot: MaterialLot; openingWt: number; openingQty: number; rows: LedgerRow[]; closingWt: number; closingQty: number };

/** One lot's entries between two days (inclusive), with the balance brought forward and a running balance. */
export function lotLedger(data: Pick<StoreData, "materialTxns">, lot: MaterialLot, from: string, to: string): LotLedger {
  const r = replay(data, lot);
  const before = r.rows.filter((x) => from && x.day < from);
  const last = before[before.length - 1];
  const openingWt = last ? last.balWt : r.baseWt;
  const openingQty = last ? last.balQty : r.baseQty;
  const rows = r.rows.filter((x) => (!from || x.day >= from) && (!to || x.day <= to));
  const end = rows[rows.length - 1];
  return { lot, openingWt, openingQty, rows, closingWt: end ? end.balWt : openingWt, closingQty: end ? end.balQty : openingQty };
}

export type RegisterRow = {
  lot: MaterialLot;
  openingWt: number;
  inWt: number;
  outWt: number;
  closingWt: number;
  openingQty: number;
  inQty: number;
  outQty: number;
  closingQty: number;
  deptId?: string;
  siteId?: string;
};

/** Every lot's opening, in, out, and closing for a period. Adjust and count changes are counted as in or out. */
export function stockRegister(data: Pick<StoreData, "materialLots" | "materialTxns">, from: string, to: string): RegisterRow[] {
  return (data.materialLots || []).map((lot) => {
    const led = lotLedger(data, lot, from, to);
    const sum = (k: "inWt" | "outWt" | "inQty" | "outQty") => round3(led.rows.reduce((s, x) => s + x[k], 0));
    const r = replay(data, lot);
    const upto = r.rows.filter((x) => !to || x.day <= to);
    const at = upto[upto.length - 1];
    return {
      lot,
      openingWt: led.openingWt,
      inWt: sum("inWt"),
      outWt: sum("outWt"),
      closingWt: led.closingWt,
      openingQty: led.openingQty,
      inQty: sum("inQty"),
      outQty: sum("outQty"),
      closingQty: led.closingQty,
      deptId: at ? at.deptId : r.baseDept,
      siteId: at ? at.siteId : r.baseSite,
    };
  });
}
