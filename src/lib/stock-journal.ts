import type { MaterialLot, StockJournal, StockJournalLine, StoreData, User } from "./types";
import { normalizeMainMasters } from "./main-masters";
import { addToLot, assertLotOpen, describeLot, isMetalRaw, ledgerAt, takeFromLot } from "./material-stock";
import { takeVoucherNumber } from "./books";
import { uid } from "./money";

const EPS = 0.0005;
const text = (v: unknown) => (v === undefined || v === null ? "" : String(v).trim());
const roundTo = (v: number, decimals: number) => {
  const f = 10 ** Math.max(0, Math.min(6, decimals));
  return Math.round((v + Math.sign(v) * Number.EPSILON) * f) / f;
};
const fmt = (v: number) => String(Math.round(v * 1000) / 1000);

function amount(v: unknown, label: string) {
  if (v === undefined || v === null || v === "") return 0;
  const n = Number(v);
  if (!Number.isFinite(n)) throw new Error(`${label} must be a number`);
  if (n < 0) throw new Error(`${label} cannot be below 0`);
  return n;
}

/** Next number from the "stock_journal" series on Login, never reusing a number already posted. */
export function nextJournalNumber(data: StoreData) {
  return takeVoucherNumber(data, "stock_journal", "SJ", (data.stockJournals || []).map((j) => j.number));
}

type Line = { side: "from" | "to"; lot: MaterialLot; weight: number; qty: number; purity?: number };

/**
 * Convert stock from one set of lots into another (e.g. 24K + alloy into 22K, or re-sorting a diamond parcel).
 * Weight can be lost in the process but never created, and for metal the fine weight cannot grow.
 */
export function postStockJournal(data: StoreData, p: Record<string, unknown>, date: string, user?: User | null) {
  data.materialLots = data.materialLots || [];
  data.materialTxns = data.materialTxns || [];
  data.stockJournals = data.stockJournals || [];
  const mm = normalizeMainMasters(data.mainMasters);
  const seen = new Set<string>();
  const read = (side: "from" | "to"): Line[] => {
    const rows = Array.isArray(p[side]) ? (p[side] as Record<string, unknown>[]) : [];
    return rows.map((row, i) => {
      const where = `${side === "from" ? "Source" : "Target"} line ${i + 1}`;
      const lot = data.materialLots.find((l) => l.id === text(row?.lotId));
      if (!lot) throw new Error(`${where}: choose a lot`);
      assertLotOpen(data, lot);
      if (seen.has(lot.id)) throw new Error(`Lot ${lot.code} is used twice. Each lot can appear once in a journal.`);
      seen.add(lot.id);
      const { raw, purityPct } = describeLot(mm, lot);
      if (!raw) throw new Error(`Link lot ${lot.code} to a raw material before using it in a journal`);
      const weightIn = raw.fields.weight ? amount(row.weight, `${where} weight`) : 0;
      const weight = roundTo(weightIn, raw.decimals);
      if (weightIn > 0 && weight === 0) throw new Error(`${where}: weight ${weightIn} rounds to 0 at ${raw.decimals} decimals`);
      const qty = raw.fields.pieces ? amount(row.qty, `${where} pieces`) : 0;
      if (!Number.isInteger(qty)) throw new Error(`${where}: pieces must be a whole number`);
      if (weight <= 0 && qty <= 0) throw new Error(`${where}: enter a weight or pieces for lot ${lot.code}`);
      if (isMetalRaw(raw) && purityPct === undefined) throw new Error(`Lot ${lot.code} has no metal quality, so its fine weight is unknown. Set its quality first.`);
      return { side, lot, weight, qty, purity: isMetalRaw(raw) ? purityPct : 0 };
    });
  };
  const from = read("from");
  const to = read("to");
  if (!from.length) throw new Error("Add at least one source lot");
  if (!to.length) throw new Error("Add at least one target lot");
  const unit = from[0].lot.unit;
  const odd = [...from, ...to].find((l) => l.lot.unit !== unit);
  if (odd) throw new Error(`Lot ${odd.lot.code} is kept in ${odd.lot.unit} but ${from[0].lot.code} is in ${unit}. A journal converts within one unit.`);

  const sum = (rows: Line[], f: (l: Line) => number) => roundTo(rows.reduce((s, l) => s + f(l), 0), 3);
  const fromWt = sum(from, (l) => l.weight);
  const toWt = sum(to, (l) => l.weight);
  if (toWt > fromWt + EPS) throw new Error(`Target weight ${fmt(toWt)} ${unit} is more than source weight ${fmt(fromWt)} ${unit}. A journal cannot create stock.`);
  const fineOut = sum(from, (l) => (l.weight * (l.purity || 0)) / 100);
  const fineIn = sum(to, (l) => (l.weight * (l.purity || 0)) / 100);
  if (fineIn > fineOut + EPS) throw new Error(`Target fine ${fmt(fineIn)} ${unit} is more than source fine ${fmt(fineOut)} ${unit}. Check the qualities and weights.`);

  for (const l of from) takeFromLot(data, l.lot, l.weight, l.qty, { confirm: p.confirmMinus === true, legacy: "block" });
  for (const l of to) addToLot(data, l.lot, l.weight, l.qty);

  const number = nextJournalNumber(data);
  const at = ledgerAt(date);
  const note = text(p.note);
  const codes = (rows: Line[]) => rows.map((l) => l.lot.code).join(", ");
  for (const l of from) {
    data.materialTxns.unshift({
      id: uid("mt"), lotId: l.lot.id, kind: "out", weight: l.weight, qty: l.qty,
      fromDeptId: l.lot.departmentId, fromSiteId: l.lot.siteId, note: `Stock journal ${number} · to ${codes(to)}`, at, userId: user?.id || "",
    });
  }
  for (const l of to) {
    data.materialTxns.unshift({
      id: uid("mt"), lotId: l.lot.id, kind: "in", weight: l.weight, qty: l.qty,
      toDeptId: l.lot.departmentId, toSiteId: l.lot.siteId, note: `Stock journal ${number} · from ${codes(from)}`, at, userId: user?.id || "",
    });
  }
  const lines: StockJournalLine[] = [...from, ...to].map((l) => ({ side: l.side, lotId: l.lot.id, lotCode: l.lot.code, weight: l.weight, qty: l.qty }));
  const journal: StockJournal = {
    id: uid("sj"),
    number,
    fromItem: codes(from),
    toItem: codes(to),
    netWt: toWt,
    note,
    date,
    lines,
    unit,
    fromWt,
    lossWt: roundTo(fromWt - toWt, 3),
    fineOut,
    fineIn,
    status: "posted",
    userId: user?.id || "",
  };
  data.stockJournals.unshift(journal);
  return journal;
}

/** Undo a lot journal: targets give the stock back to the sources. Refused if a target has since used that stock. */
export function cancelStockJournal(data: StoreData, id: string, user?: User | null) {
  const journal = (data.stockJournals || []).find((j) => j.id === id);
  if (!journal) throw new Error("That journal no longer exists. Refresh the list.");
  if (!journal.lines?.length) throw new Error("This older journal did not move any stock, so there is nothing to cancel");
  if (journal.status === "cancelled") throw new Error(`${journal.number} is already cancelled`);
  const lots = data.materialLots || [];
  const rows = journal.lines.map((line) => {
    const lot = lots.find((l) => l.id === line.lotId);
    if (!lot) throw new Error(`Lot ${line.lotCode} has been deleted, so ${journal.number} cannot be cancelled`);
    if (lot.mergedInto) throw new Error(`Lot ${line.lotCode} was merged into another lot, so ${journal.number} cannot be cancelled`);
    return { line, lot };
  });
  for (const { line, lot } of rows.filter((r) => r.line.side === "to")) {
    if (line.weight > 0 && lot.weight < line.weight - EPS) throw new Error(`Lot ${lot.code} now holds ${fmt(lot.weight)} ${lot.unit}, less than the ${fmt(line.weight)} ${lot.unit} this journal added. Cancel what used it first.`);
    if (line.qty > 0 && lot.qty < line.qty - EPS) throw new Error(`Lot ${lot.code} now holds ${fmt(lot.qty)} pcs, less than the ${fmt(line.qty)} pcs this journal added.`);
  }
  const at = new Date().toISOString();
  for (const { line, lot } of rows) {
    if (line.side === "to") takeFromLot(data, lot, line.weight, line.qty, { legacy: "block", confirm: true });
    else addToLot(data, lot, line.weight, line.qty);
    data.materialTxns.unshift({
      id: uid("mt"), lotId: lot.id, kind: line.side === "to" ? "out" : "in", weight: line.weight, qty: line.qty,
      ...(line.side === "to" ? { fromDeptId: lot.departmentId, fromSiteId: lot.siteId } : { toDeptId: lot.departmentId, toSiteId: lot.siteId }),
      note: `Cancelled stock journal ${journal.number}`, at, userId: user?.id || "",
    });
  }
  journal.status = "cancelled";
  journal.cancelledAt = at;
  return journal;
}
