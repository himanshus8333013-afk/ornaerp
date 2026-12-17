/** Aggregations & filters for casting owner reports */

import { round2 } from "./money";
import { METAL_OPTIONS, metalOption } from "./wax-tree";
import type { WaxTreeCalc } from "./types";

export type CastingFilters = {
  from: string;
  to: string;
  metalCode: string; // "" = all
  partyName: string; // "" = all
  colour: string;
  item: string;
  minLossG: number;
  maxLossG: number; // 0 = no max
  search: string;
};

export function defaultCastingFilters(today = new Date()): CastingFilters {
  const y = today.getFullYear();
  const m = String(today.getMonth() + 1).padStart(2, "0");
  const lastDay = new Date(y, today.getMonth() + 1, 0).getDate();
  return {
    from: `${y}-${m}-01`,
    to: `${y}-${m}-${String(lastDay).padStart(2, "0")}`,
    metalCode: "",
    partyName: "",
    colour: "",
    item: "",
    minLossG: 0,
    maxLossG: 0,
    search: "",
  };
}

export function presetRange(kind: "this_month" | "last_month" | "last_30" | "this_year" | "all"): Pick<CastingFilters, "from" | "to"> {
  const now = new Date();
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  if (kind === "all") return { from: "2000-01-01", to: "2099-12-31" };
  if (kind === "last_30") {
    const a = new Date(now);
    a.setDate(a.getDate() - 30);
    return { from: iso(a), to: iso(now) };
  }
  if (kind === "this_year") return { from: `${now.getFullYear()}-01-01`, to: iso(now) };
  if (kind === "last_month") {
    const y = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
    const m = now.getMonth() === 0 ? 12 : now.getMonth();
    const from = `${y}-${String(m).padStart(2, "0")}-01`;
    const last = new Date(y, m, 0).getDate();
    return { from, to: `${y}-${String(m).padStart(2, "0")}-${String(last).padStart(2, "0")}` };
  }
  return defaultCastingFilters(now);
}

function rowDate(t: WaxTreeCalc) {
  return String(t.date || t.createdAt || "").slice(0, 10);
}

function issueTotal(t: WaxTreeCalc) {
  return Number(t.result?.issueTotalG) || 0;
}
function receiveTotal(t: WaxTreeCalc) {
  return Number(t.result?.receiveTotalG) || 0;
}
function castingLoss(t: WaxTreeCalc) {
  return Number(t.result?.castingLossG) || 0;
}
function reqMetal(t: WaxTreeCalc) {
  return Number(t.result?.metalWithLossG) || 0;
}
function leftoverUsed(t: WaxTreeCalc) {
  return Number(t.result?.leftoverUsedG) || 0;
}
function fineAdd(t: WaxTreeCalc) {
  return Number(t.result?.fineNeededG) || 0;
}
function alloyAdd(t: WaxTreeCalc) {
  return Number(t.result?.alloyNeededG) || 0;
}
function leftoverLots(t: WaxTreeCalc) {
  return (t.leftovers || []).filter((l) => (Number(l.weightG) || 0) > 0).length;
}

export function filterCastings(rows: WaxTreeCalc[], f: CastingFilters): WaxTreeCalc[] {
  const q = f.search.trim().toLowerCase();
  return rows.filter((t) => {
    const d = rowDate(t);
    if (f.from && d && d < f.from) return false;
    if (f.to && d && d > f.to) return false;
    if (f.metalCode && t.metalCode !== f.metalCode) return false;
    if (f.partyName && String(t.partyName || "") !== f.partyName) return false;
    if (f.colour && String(t.colour || "") !== f.colour) return false;
    if (f.item && !String(t.item || "").toLowerCase().includes(f.item.toLowerCase())) return false;
    const loss = castingLoss(t);
    if (f.minLossG > 0 && loss < f.minLossG) return false;
    if (f.maxLossG > 0 && loss > f.maxLossG) return false;
    if (q) {
      const hay = [t.number, t.name, t.partyName, t.item, t.metalCode, t.colour, t.note].map((x) => String(x || "").toLowerCase()).join(" ");
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export type CastingKpis = {
  trees: number;
  pcs: number;
  bags: number;
  scrapLots: number;
  waxG: number;
  reqMetalG: number;
  scrapUsedG: number;
  pureG: number;
  alloyG: number;
  issueG: number;
  ghatG: number;
  receiveG: number;
  lossG: number;
  dustG: number;
  lossPct: number;
  avgLossPerTree: number;
  dmMissing: number;
};

export function castingKpis(rows: WaxTreeCalc[]): CastingKpis {
  const trees = rows.length;
  let pcs = 0;
  let bags = 0;
  let scrapLots = 0;
  let waxG = 0;
  let reqMetalG = 0;
  let scrapUsedG = 0;
  let pureG = 0;
  let alloyG = 0;
  let issueG = 0;
  let ghatG = 0;
  let receiveG = 0;
  let lossG = 0;
  let dustG = 0;
  let dmMissing = 0;
  for (const t of rows) {
    pcs += Number(t.quantity) || 0;
    bags += Number(t.bagQty) || 0;
    scrapLots += leftoverLots(t);
    waxG += Number(t.waxWeightG) || 0;
    reqMetalG += reqMetal(t);
    scrapUsedG += leftoverUsed(t);
    pureG += fineAdd(t);
    alloyG += alloyAdd(t);
    issueG += issueTotal(t);
    ghatG += Number(t.receiveGhatG) || 0;
    receiveG += receiveTotal(t);
    lossG += castingLoss(t);
    dustG += Number(t.receiveDustG) || 0;
    dmMissing += Number(t.dmMissing) || 0;
  }
  return {
    trees,
    pcs,
    bags,
    scrapLots,
    waxG: round2(waxG),
    reqMetalG: round2(reqMetalG),
    scrapUsedG: round2(scrapUsedG),
    pureG: round2(pureG),
    alloyG: round2(alloyG),
    issueG: round2(issueG),
    ghatG: round2(ghatG),
    receiveG: round2(receiveG),
    lossG: round2(lossG),
    dustG: round2(dustG),
    lossPct: issueG > 0 ? round2((lossG / issueG) * 100) : 0,
    avgLossPerTree: trees > 0 ? round2(lossG / trees) : 0,
    dmMissing,
  };
}

function groupSum(rows: WaxTreeCalc[], keyFn: (t: WaxTreeCalc) => string) {
  const map = new Map<string, { name: string; trees: number; waxG: number; issueG: number; ghatG: number; lossG: number; pureG: number; alloyG: number; scrapG: number; pcs: number }>();
  for (const t of rows) {
    const name = keyFn(t) || "—";
    const cur = map.get(name) || { name, trees: 0, waxG: 0, issueG: 0, ghatG: 0, lossG: 0, pureG: 0, alloyG: 0, scrapG: 0, pcs: 0 };
    cur.trees += 1;
    cur.waxG += Number(t.waxWeightG) || 0;
    cur.issueG += issueTotal(t);
    cur.ghatG += Number(t.receiveGhatG) || 0;
    cur.lossG += castingLoss(t);
    cur.pureG += fineAdd(t);
    cur.alloyG += alloyAdd(t);
    cur.scrapG += leftoverUsed(t);
    cur.pcs += Number(t.quantity) || 0;
    map.set(name, cur);
  }
  return Array.from(map.values())
    .map((r) => ({
      ...r,
      waxG: round2(r.waxG),
      issueG: round2(r.issueG),
      ghatG: round2(r.ghatG),
      lossG: round2(r.lossG),
      pureG: round2(r.pureG),
      alloyG: round2(r.alloyG),
      scrapG: round2(r.scrapG),
      lossPct: r.issueG > 0 ? round2((r.lossG / r.issueG) * 100) : 0,
    }))
    .sort((a, b) => b.trees - a.trees);
}

export function byMetal(rows: WaxTreeCalc[]) {
  return groupSum(rows, (t) => metalOption(t.metalCode).label);
}

export function byParty(rows: WaxTreeCalc[]) {
  return groupSum(rows, (t) => String(t.partyName || "").trim() || "(No party)");
}

export function byColour(rows: WaxTreeCalc[]) {
  return groupSum(rows, (t) => String(t.colour || "").trim() || "—");
}

export function byItem(rows: WaxTreeCalc[]) {
  return groupSum(rows, (t) => String(t.item || "").trim() || "(No item)");
}

export function byMonth(rows: WaxTreeCalc[]) {
  const map = new Map<string, { month: string; trees: number; lossG: number; issueG: number; waxG: number; ghatG: number }>();
  for (const t of rows) {
    const d = rowDate(t);
    const month = d ? d.slice(0, 7) : "unknown";
    const cur = map.get(month) || { month, trees: 0, lossG: 0, issueG: 0, waxG: 0, ghatG: 0 };
    cur.trees += 1;
    cur.lossG += castingLoss(t);
    cur.issueG += issueTotal(t);
    cur.waxG += Number(t.waxWeightG) || 0;
    cur.ghatG += Number(t.receiveGhatG) || 0;
    map.set(month, cur);
  }
  return Array.from(map.values())
    .map((r) => ({
      ...r,
      lossG: round2(r.lossG),
      issueG: round2(r.issueG),
      waxG: round2(r.waxG),
      ghatG: round2(r.ghatG),
      label: r.month,
    }))
    .sort((a, b) => a.month.localeCompare(b.month));
}

export function byDay(rows: WaxTreeCalc[]) {
  const map = new Map<string, { day: string; trees: number; lossG: number; issueG: number; receiveG: number }>();
  for (const t of rows) {
    const day = rowDate(t) || "—";
    const cur = map.get(day) || { day, trees: 0, lossG: 0, issueG: 0, receiveG: 0 };
    cur.trees += 1;
    cur.lossG += castingLoss(t);
    cur.issueG += issueTotal(t);
    cur.receiveG += receiveTotal(t);
    map.set(day, cur);
  }
  return Array.from(map.values())
    .map((r) => ({
      ...r,
      lossG: round2(r.lossG),
      issueG: round2(r.issueG),
      receiveG: round2(r.receiveG),
    }))
    .sort((a, b) => a.day.localeCompare(b.day));
}

export function metalPie(rows: WaxTreeCalc[]) {
  const colors = ["#0d7c78", "#c9922a", "#2563eb", "#b91c1c", "#0f7b4b", "#64748b"];
  return byMetal(rows).map((r, i) => ({
    name: r.name.replace("Gold ", "").replace(" (585)", "").replace(" (750)", "").replace(" (916)", "").replace(" (999)", ""),
    value: r.trees,
    color: colors[i % colors.length],
  }));
}

export function uniqueParties(rows: WaxTreeCalc[]) {
  return Array.from(new Set(rows.map((t) => String(t.partyName || "").trim()).filter(Boolean))).sort();
}

export function uniqueColours(rows: WaxTreeCalc[]) {
  return Array.from(new Set(rows.map((t) => String(t.colour || "").trim()).filter(Boolean))).sort();
}

export { METAL_OPTIONS };
