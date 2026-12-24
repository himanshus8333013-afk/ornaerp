import { normalizeMainMasters, type MainMastersData } from "./main-masters";
import { addToLot, liveLot, lotRaw, takeFromLot } from "./material-stock";
import { uid } from "./money";
import type { JobCard, JobTxn, MaterialLot, StoreData, User } from "./types";

export type StoneKind = "diamond" | "stone";
export type StoneMode = "return" | "set" | "loss";

const EPS = 0.0005;
const DIAMOND_TYPES = new Set(["Diamond", "Client Diamond"]);
const text = (v: unknown) => (v === undefined || v === null ? "" : String(v).trim());
const round3 = (v: number) => Math.round(v * 1000) / 1000;
const fmt = (v: number) => String(round3(v));

/** Whether a lot can be issued as diamond or as other stone. Unlinked old lots of type diamond fit either. */
export function stoneLotFits(mm: MainMastersData, lot: MaterialLot, kind: StoneKind) {
  const raw = lotRaw(mm, lot);
  if (!raw) return lot.type === "diamond";
  if (raw.rawType === "Metal" || raw.rawType === "X-Charges") return false;
  return kind === "diamond" ? DIAMOND_TYPES.has(raw.rawType) : !DIAMOND_TYPES.has(raw.rawType);
}

const issueKind = (kind: StoneKind): JobTxn["kind"] => (kind === "diamond" ? "dia_issue" : "stn_issue");
const receiveKind = (kind: StoneKind): JobTxn["kind"] => (kind === "diamond" ? "dia_receive" : "stn_receive");
const wtOf = (t: JobTxn, kind: StoneKind) => (kind === "diamond" ? t.diaWt : t.stnWt) || 0;

export type OpenStone = { lotId: string; unit: string; wt: number; pcs: number };

/** What the karigar still holds on one card, per lot. Key "" is stone issued before lots were linked. */
export function openStoneOnCard(data: Pick<StoreData, "jobTxns">, cardId: string, kind: StoneKind) {
  const open = new Map<string, OpenStone>();
  for (const t of data.jobTxns || []) {
    if (t.cardId !== cardId) continue;
    const sign = t.kind === issueKind(kind) ? 1 : t.kind === receiveKind(kind) ? -1 : 0;
    if (!sign) continue;
    const key = t.lotId || "";
    const row = open.get(key) || { lotId: key, unit: t.unit || "", wt: 0, pcs: 0 };
    row.wt = round3(row.wt + sign * wtOf(t, kind));
    row.pcs = round3(row.pcs + sign * (t.pcs || 0));
    if (!row.unit && t.unit) row.unit = t.unit;
    open.set(key, row);
  }
  return open;
}

function readWeight(p: Record<string, unknown>) {
  const wt = round3(Number(p.wt));
  if (!Number.isFinite(wt) || wt <= 0) throw new Error("Weight must be more than 0");
  return wt;
}

function readPcs(p: Record<string, unknown>) {
  if (p.pcs === undefined || p.pcs === null || p.pcs === "") return 0;
  const pcs = Number(p.pcs);
  if (!Number.isFinite(pcs) || pcs < 0 || !Number.isInteger(pcs)) throw new Error("Pieces must be a whole number, 0 or more");
  return pcs;
}

function cardUnit(data: StoreData, card: JobCard, kind: StoneKind) {
  for (const row of openStoneOnCard(data, card.id, kind).values()) if (row.lotId && row.unit && Math.abs(row.wt) > EPS) return row.unit;
  return "";
}

/** Issue diamond or stone from a material lot to the karigar on a job card. */
export function issueStone(data: StoreData, card: JobCard, p: Record<string, unknown>, user?: User | null) {
  const kind: StoneKind = text(p.stoneKind) === "stone" ? "stone" : "diamond";
  const label = kind === "diamond" ? "diamond" : "stone";
  const lot = (data.materialLots || []).find((l) => l.id === text(p.lotId));
  if (!lot) throw new Error(`Choose the ${label} lot to issue from`);
  const mm = normalizeMainMasters(data.mainMasters);
  if (!stoneLotFits(mm, lot, kind)) throw new Error(`Lot ${lot.code} is not a ${label} lot`);
  const wt = readWeight(p);
  const pcs = readPcs(p);
  const raw = lotRaw(mm, lot);
  if (raw && !raw.fields.pieces && pcs) throw new Error(`${raw.name} does not track pieces. Leave pieces at 0.`);
  const held = cardUnit(data, card, kind);
  if (held && held !== lot.unit) {
    throw new Error(`Job ${card.jobNo} already holds ${label} in ${held}. Lot ${lot.code} is in ${lot.unit}. Use another job card so the balance stays in one unit.`);
  }
  takeFromLot(data, lot, wt, pcs, { confirm: p.confirmMinus === true, legacy: "block" });
  const at = new Date().toISOString();
  const who = card.karigarName || "karigar";
  data.materialTxns.unshift({
    id: uid("mt"),
    lotId: lot.id,
    kind: "out",
    qty: pcs,
    weight: wt,
    fromDeptId: lot.departmentId,
    fromSiteId: lot.siteId,
    toDeptId: card.departmentId || undefined,
    note: `Issued to ${who} · job ${card.jobNo}`,
    at,
    userId: user?.id || "",
  });
  if (kind === "diamond") {
    card.diaBalance = round3(card.diaBalance + wt);
    card.diaWt = round3(card.diaWt + wt);
    card.diaPcs = (card.diaPcs || 0) + pcs;
  } else {
    card.stnBalance = round3(card.stnBalance + wt);
    card.stnWt = round3(card.stnWt + wt);
    card.stnPcs = (card.stnPcs || 0) + pcs;
  }
  return { kind, lot, wt, pcs, at };
}

/**
 * Account for stone the karigar held: return it to its lot, mark it set in the piece, or book it as lost.
 * Stone issued before lots were linked can be received without a lot.
 */
export function receiveStone(data: StoreData, card: JobCard, p: Record<string, unknown>, user?: User | null) {
  const kind: StoneKind = text(p.stoneKind) === "stone" ? "stone" : "diamond";
  const label = kind === "diamond" ? "diamond" : "stone";
  const mode = (["return", "set", "loss"].includes(text(p.mode)) ? text(p.mode) : "return") as StoneMode;
  const wt = readWeight(p);
  const pcs = readPcs(p);
  const lotId = text(p.lotId);
  const open = openStoneOnCard(data, card.id, kind).get(lotId);
  const lot = lotId ? (data.materialLots || []).find((l) => l.id === lotId) : undefined;
  if (lotId && !lot) throw new Error("That lot no longer exists. Refresh the list.");
  const name = lot ? `lot ${lot.code}` : `${label} issued before lots were linked`;
  if (!open || open.wt <= EPS) throw new Error(lotId ? `Job ${card.jobNo} holds no ${label} from ${name}` : `Choose the ${label} lot this came from`);
  const unit = open.unit || lot?.unit || "";
  if (wt - open.wt > EPS) throw new Error(`Only ${fmt(open.wt)} ${unit} of ${name} is still with the karigar on job ${card.jobNo}`);
  if (pcs - open.pcs > EPS) throw new Error(`Only ${fmt(Math.max(0, open.pcs))} pcs of ${name} are still with the karigar on job ${card.jobNo}`);
  const balance = kind === "diamond" ? card.diaBalance : card.stnBalance;
  if (wt - balance > EPS) throw new Error(`Only ${fmt(balance)} ${unit} ${label} is open on job ${card.jobNo}`);

  const at = new Date().toISOString();
  const who = card.karigarName || "karigar";
  if (mode === "return" && lot) {
    const target = liveLot(data, lot.id) || lot;
    addToLot(data, target, wt, pcs);
    data.materialTxns.unshift({
      id: uid("mt"),
      lotId: target.id,
      kind: "in",
      qty: pcs,
      weight: wt,
      toDeptId: target.departmentId,
      toSiteId: target.siteId,
      note: `Returned by ${who} · job ${card.jobNo}${target.id !== lot.id ? ` (lot ${lot.code} was merged)` : ""}`,
      at,
      userId: user?.id || "",
    });
  }
  if (kind === "diamond") card.diaBalance = round3(card.diaBalance - wt);
  else card.stnBalance = round3(card.stnBalance - wt);
  return { kind, mode, lot, wt, pcs, unit, at };
}

export type KarigarStoneRow = {
  karigar: string;
  kind: StoneKind;
  lotId: string;
  lotCode: string;
  material: string;
  unit: string;
  issuedWt: number;
  issuedPcs: number;
  returnedWt: number;
  setWt: number;
  lossWt: number;
  openWt: number;
  openPcs: number;
  jobs: string[];
};

/** Diamond and stone held by each karigar, by lot, from job-card issue and receive entries. */
export function karigarStoneBalances(data: Pick<StoreData, "jobTxns" | "jobCards" | "materialLots" | "mainMasters">) {
  const mm = normalizeMainMasters(data.mainMasters);
  const cards = new Map((data.jobCards || []).map((c) => [c.id, c]));
  const rows = new Map<string, KarigarStoneRow>();
  for (const t of data.jobTxns || []) {
    const kind: StoneKind | null = t.kind === "dia_issue" || t.kind === "dia_receive" ? "diamond" : t.kind === "stn_issue" || t.kind === "stn_receive" ? "stone" : null;
    if (!kind) continue;
    const card = cards.get(t.cardId);
    const karigar = card?.karigarName || "Floor";
    const lotId = t.lotId || "";
    const key = `${karigar}|${kind}|${lotId}`;
    const lot = lotId ? (data.materialLots || []).find((l) => l.id === lotId) : undefined;
    const row = rows.get(key) || {
      karigar,
      kind,
      lotId,
      lotCode: lot?.code || (lotId ? "Deleted lot" : "Not linked"),
      material: lot ? lotRaw(mm, lot)?.name || lot.name : kind === "diamond" ? "Diamond" : "Stone",
      unit: t.unit || lot?.unit || "",
      issuedWt: 0,
      issuedPcs: 0,
      returnedWt: 0,
      setWt: 0,
      lossWt: 0,
      openWt: 0,
      openPcs: 0,
      jobs: [],
    };
    const wt = wtOf(t, kind);
    if (t.kind.endsWith("_issue")) {
      row.issuedWt = round3(row.issuedWt + wt);
      row.issuedPcs += t.pcs || 0;
      row.openWt = round3(row.openWt + wt);
      row.openPcs += t.pcs || 0;
    } else {
      if (t.stoneMode === "set") row.setWt = round3(row.setWt + wt);
      else if (t.stoneMode === "loss") row.lossWt = round3(row.lossWt + wt);
      else row.returnedWt = round3(row.returnedWt + wt);
      row.openWt = round3(row.openWt - wt);
      row.openPcs -= t.pcs || 0;
    }
    if (card?.jobNo && !row.jobs.includes(card.jobNo)) row.jobs.push(card.jobNo);
    rows.set(key, row);
  }
  return [...rows.values()].sort((a, b) => a.karigar.localeCompare(b.karigar) || a.kind.localeCompare(b.kind) || a.lotCode.localeCompare(b.lotCode));
}
