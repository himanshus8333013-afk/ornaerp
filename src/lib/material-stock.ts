import type { MaterialLot, MaterialLotType, MaterialTxn, OpeningStock, StoreData, User } from "./types";
import { normalizeMainMasters, type MainMastersData, type MinusRule, type RawMaterialMaster } from "./main-masters";
import { todayISO, uid } from "./money";

/** Thrown when a Raw material is set to "Warn, then allow" and the user has not confirmed yet. */
export class MinusConfirmError extends Error {
  readonly code = "MINUS_CONFIRM";
}

const EPS = 0.0005;
export const OPENING_NOTE = "Opening stock";
export const OPENING_UNDO_NOTE = "Opening stock removed";
const STONE_TYPES = new Set(["Diamond", "Client Diamond", "Cubic Zirconia(Cz)", "Stone(Color Stone)"]);

const text = (v: unknown) => (v === undefined || v === null ? "" : String(v).trim());
const roundTo = (v: number, decimals: number) => {
  const f = 10 ** Math.max(0, Math.min(6, decimals));
  return Math.round((v + Math.sign(v) * Number.EPSILON) * f) / f;
};
const fmt = (v: number) => String(Math.round(v * 1000) / 1000);

function numberIn(v: unknown, label: string): number {
  if (v === undefined || v === null || v === "") return 0;
  const n = Number(v);
  if (!Number.isFinite(n)) throw new Error(`${label} must be a number`);
  if (n < 0) throw new Error(`${label} cannot be below 0`);
  return n;
}

export function isMetalRaw(raw: RawMaterialMaster) {
  return raw.rawType === "Metal";
}

export function unitFor(raw: RawMaterialMaster) {
  return raw.weightInCarat ? "ct" : "g";
}

export function lotTypeFor(raw: RawMaterialMaster): MaterialLotType {
  if (isMetalRaw(raw)) return "metal";
  if (raw.weightInCarat || STONE_TYPES.has(raw.rawType)) return "diamond";
  return "other";
}

export function stockableRaw(raw: RawMaterialMaster) {
  return raw.stockMaintain && raw.rawType !== "X-Charges";
}

type Option = { id: string; code: string; name: string };
type QualityOption = Option & { shapeIds: string[]; clarityPct?: number };

/** The master lists a lot of this raw material may pick from. Metal uses metal lists, stones use stone lists. */
export function lotOptions(mm: MainMastersData, raw: RawMaterialMaster) {
  const metal = isMetalRaw(raw);
  const qualities: QualityOption[] = metal
    ? mm.metalQualities.map((q) => ({ id: q.id, code: q.code, name: q.name, shapeIds: [], clarityPct: q.clarityPct }))
    : mm.stoneQualities
        .filter((q) => !q.rawMaterialIds.length || q.rawMaterialIds.includes(raw.id))
        .map((q) => ({ id: q.id, code: q.code, name: q.name, shapeIds: q.shapeIds }));
  const shapes: Option[] = metal ? mm.metalShapes : mm.stoneShapes;
  const colors: Option[] = metal ? mm.metalColors : mm.stoneColors;
  const sizes: Option[] = metal ? mm.metalSizes : mm.stoneSizes;
  return { qualities, shapes, colors, sizes };
}

export function lotRaw(mm: MainMastersData, lot: Pick<MaterialLot, "rawMaterialId">) {
  return lot.rawMaterialId ? mm.rawMaterials.find((r) => r.id === lot.rawMaterialId) : undefined;
}

/** Master rows behind a lot, looked up live so renamed masters show their new names. */
export function describeLot(mm: MainMastersData, lot: MaterialLot) {
  const raw = lotRaw(mm, lot);
  if (!raw) return { raw: undefined, quality: undefined, shape: undefined, color: undefined, size: undefined, purityPct: undefined };
  const opts = lotOptions(mm, raw);
  const quality = opts.qualities.find((q) => q.id === lot.qualityId) ||
    (isMetalRaw(raw) ? undefined : mm.stoneQualities.find((q) => q.id === lot.qualityId));
  const shape = opts.shapes.find((x) => x.id === lot.shapeId);
  const color = opts.colors.find((x) => x.id === lot.colorId);
  const size = opts.sizes.find((x) => x.id === lot.sizeId);
  const purityPct = isMetalRaw(raw) ? mm.metalQualities.find((q) => q.id === lot.qualityId)?.clarityPct : undefined;
  return { raw, quality, shape, color, size, purityPct };
}

function ruleFor(raw: RawMaterialMaster): { weight: MinusRule; pcs: MinusRule } {
  return { weight: raw.rawType === "Client Diamond" ? raw.clientWtMinus : raw.weightMinus, pcs: raw.pcsMinus };
}

/**
 * Take weight and pieces out of a lot, honouring the Raw material minus-stock rules.
 * Lots not yet linked to a raw material keep the behaviour their screen always had.
 */
export function takeFromLot(
  data: StoreData,
  lot: MaterialLot,
  weight: number,
  qty: number,
  opts: { confirm?: boolean; legacy: "clamp" | "negative" | "block"; unit?: string },
) {
  assertLotOpen(data, lot);
  const mm = normalizeMainMasters(data.mainMasters);
  const raw = lotRaw(mm, lot);
  if (raw && opts.unit && lot.unit !== opts.unit) throw new Error(`Lot ${lot.code} is kept in ${lot.unit}, not ${opts.unit}. Choose a ${opts.unit} lot.`);
  const nextWt = lot.weight - weight;
  const nextQty = lot.qty - qty;
  if (!raw) {
    if (opts.legacy === "block" && weight > 0 && nextWt < -EPS) throw new Error(`Lot ${lot.code} has only ${fmt(lot.weight)} ${lot.unit}`);
    lot.weight = roundTo(opts.legacy === "clamp" ? Math.max(0, nextWt) : nextWt, 3);
    lot.qty = roundTo(opts.legacy === "clamp" ? Math.max(0, nextQty) : nextQty, 3);
    lot.updatedAt = todayISO();
    return;
  }
  const rule = ruleFor(raw);
  const blocked: string[] = [];
  const warned: string[] = [];
  if (weight > 0 && nextWt < -EPS) {
    const line = `${lot.code} has ${fmt(lot.weight)} ${lot.unit}; taking ${fmt(weight)} ${lot.unit} leaves ${fmt(nextWt)} ${lot.unit}`;
    if (rule.weight === "Block") blocked.push(line);
    else if (rule.weight === "Warn") warned.push(line);
  }
  if (qty > 0 && nextQty < -EPS) {
    const line = `${lot.code} has ${fmt(lot.qty)} pcs; taking ${fmt(qty)} pcs leaves ${fmt(nextQty)} pcs`;
    if (rule.pcs === "Block") blocked.push(line);
    else if (rule.pcs === "Warn") warned.push(line);
  }
  if (blocked.length) throw new Error(`${blocked.join(". ")}. ${raw.name} does not allow stock below zero (Raw material master).`);
  if (warned.length && !opts.confirm) throw new MinusConfirmError(`${warned.join(". ")}. Stock will go below zero.`);
  lot.weight = roundTo(nextWt, raw.decimals);
  lot.qty = roundTo(nextQty, 3);
  lot.updatedAt = todayISO();
}

export type LowStockRow = { raw: RawMaterialMaster; unit: string; weight: number; qty: number; minWeight?: number; minPcs?: number; shortWeight: number; shortPcs: number };

/** Raw materials whose open lots together hold less than the minimum set in the Raw material master. */
export function lowStockRaws(data: Pick<StoreData, "materialLots" | "mainMasters">): LowStockRow[] {
  const mm = normalizeMainMasters(data.mainMasters);
  const out: LowStockRow[] = [];
  for (const raw of mm.rawMaterials) {
    if (!stockableRaw(raw) || !(raw.minWeight || raw.minPcs)) continue;
    const lots = (data.materialLots || []).filter((l) => l.rawMaterialId === raw.id && !l.mergedInto);
    const weight = roundTo(lots.reduce((s, l) => s + l.weight, 0), raw.decimals);
    const qty = lots.reduce((s, l) => s + l.qty, 0);
    const shortWeight = raw.minWeight && raw.fields.weight ? Math.max(0, roundTo(raw.minWeight - weight, raw.decimals)) : 0;
    const shortPcs = raw.minPcs && raw.fields.pieces ? Math.max(0, raw.minPcs - qty) : 0;
    if (shortWeight > EPS || shortPcs > EPS) out.push({ raw, unit: unitFor(raw), weight, qty, minWeight: raw.minWeight, minPcs: raw.minPcs, shortWeight, shortPcs });
  }
  return out;
}

/** A lot's stored purity as a percent. Older lots sometimes hold fineness per thousand (585, 916). */
export function purityPct(value: unknown): number | undefined {
  const v = Number(value);
  if (!Number.isFinite(v) || v <= 0) return undefined;
  if (v <= 100) return v;
  if (v <= 1000) return Math.round(v * 100) / 1000;
  return undefined;
}

export type MetalStockRow = { key: string; metal: string; quality: string; site: string; lots: number; weight: number; fine: number | null };

/** Metal held in open lots, by raw material, quality and site. Fine is shown only when every lot's purity is known. */
export function metalLotStock(data: Pick<StoreData, "materialLots" | "mainMasters" | "sites">): MetalStockRow[] {
  const mm = normalizeMainMasters(data.mainMasters);
  const rows = new Map<string, MetalStockRow>();
  for (const lot of data.materialLots || []) {
    if (lot.mergedInto || lot.type !== "metal" || Math.abs(lot.weight) < EPS) continue;
    const { raw, quality, purityPct: qualityPct } = describeLot(mm, lot);
    const purity = qualityPct ?? purityPct(lot.purity);
    const metal = raw?.name || lot.name;
    const q = quality?.code || (purity !== undefined ? `${purity}%` : "—");
    const site = (data.sites || []).find((x) => x.id === lot.siteId)?.name || "—";
    const key = `${metal}|${q}|${site}`;
    const row = rows.get(key) || { key, metal, quality: q, site, lots: 0, weight: 0, fine: 0 };
    row.lots += 1;
    row.weight = roundTo(row.weight + lot.weight, 3);
    row.fine = row.fine === null || purity === undefined ? null : roundTo(row.fine + (lot.weight * purity) / 100, 3);
    rows.set(key, row);
  }
  return [...rows.values()].sort((a, b) => a.metal.localeCompare(b.metal) || a.quality.localeCompare(b.quality) || a.site.localeCompare(b.site));
}

/** A merged lot is closed: its stock now lives in the lot it was merged into. */
export function assertLotOpen(data: Pick<StoreData, "materialLots">, lot: MaterialLot) {
  if (!lot.mergedInto) return;
  const into = (data.materialLots || []).find((l) => l.id === lot.mergedInto);
  throw new Error(`Lot ${lot.code} was merged into ${into?.code || "another lot"}. Use ${into?.code || "that lot"} instead.`);
}

/** The lot that now holds this lot's stock: itself, or the lot it was merged into. */
export function liveLot(data: Pick<StoreData, "materialLots">, id: string | undefined) {
  const lots = data.materialLots || [];
  let lot = id ? lots.find((l) => l.id === id) : undefined;
  const seen = new Set<string>();
  while (lot?.mergedInto && !seen.has(lot.id)) {
    seen.add(lot.id);
    lot = lots.find((l) => l.id === lot?.mergedInto);
  }
  return lot;
}

/** Put weight and pieces back into a lot, with the lot's own decimals. */
export function addToLot(data: StoreData, lot: MaterialLot, weight: number, qty: number) {
  assertLotOpen(data, lot);
  const raw = lotRaw(normalizeMainMasters(data.mainMasters), lot);
  lot.weight = roundTo(lot.weight + weight, raw ? raw.decimals : 3);
  lot.qty = roundTo(lot.qty + qty, 3);
  lot.updatedAt = todayISO();
}

function siteExists(data: StoreData, id: string) {
  return (data.sites || []).some((s) => s.id === id);
}

function isOpeningTxn(t: MaterialTxn) {
  return (t.kind === "in" && t.note === OPENING_NOTE) || (t.kind === "out" && t.note.startsWith(OPENING_UNDO_NOTE));
}

/** True once anything other than opening entries (and their removal) has moved this lot. */
export function hasMovements(data: Pick<StoreData, "materialTxns">, lotId: string) {
  return (data.materialTxns || []).some((t) => t.lotId === lotId && !isOpeningTxn(t));
}

/** Ledger time for an entry dated `date`: now for today, the start of that local day for an earlier date. */
export function ledgerAt(date: string) {
  if (!date || date === todayISO()) return new Date().toISOString();
  const d = new Date(`${date}T00:00:00`);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

/**
 * The one way opening stock enters a lot: the lot grows, the ledger gets an "Opening stock" entry on the opening
 * date, and an Opening stock row records it, so it lists and reverses the same way wherever it was entered.
 */
export function bookLotOpening(
  data: StoreData,
  lot: MaterialLot,
  input: { weight: number; qty: number; date: string; name?: string; tunch?: number; grossWt?: number; stamp?: string },
  user?: User | null,
) {
  addToLot(data, lot, input.weight, input.qty);
  data.materialTxns = data.materialTxns || [];
  data.materialTxns.unshift({
    id: uid("mt"),
    lotId: lot.id,
    kind: "in",
    qty: input.qty,
    weight: input.weight,
    toDeptId: lot.departmentId,
    toSiteId: lot.siteId,
    note: OPENING_NOTE,
    at: ledgerAt(input.date),
    userId: user?.id || "",
  });
  const tunch = input.tunch ?? purityPct(lot.purity) ?? 0;
  const row: OpeningStock = {
    id: uid("os"),
    kind: lot.type === "metal" ? "metal" : "diamond",
    name: input.name || lot.code,
    site: (data.sites || []).find((s) => s.id === lot.siteId)?.name || "",
    stamp: input.stamp || "",
    grossWt: Math.max(input.grossWt || 0, input.weight),
    netWt: input.weight,
    tunch,
    fineWt: lot.type === "metal" ? Math.round(((input.weight * tunch) / 100) * 1000) / 1000 : 0,
    qty: input.qty,
    amount: 0,
    partyName: "",
    date: input.date,
    lotId: lot.id,
  };
  data.openingStocks = data.openingStocks || [];
  data.openingStocks.unshift(row);
  return row;
}

function departmentExists(data: StoreData, id: string) {
  return (data.departments || []).some((d) => d.id === id);
}

function nextLotCode(data: StoreData, prefix: string) {
  const taken = new Set(data.materialLots.map((l) => l.code.trim().toUpperCase()));
  for (let i = 1; ; i += 1) {
    const code = `${prefix}-${String(i).padStart(3, "0")}`;
    if (!taken.has(code)) return code;
  }
}

/** Create or edit a lot. Stock only changes through the ledger, so editing never touches weight or pieces. */
export function saveMaterialLot(data: StoreData, input: Record<string, unknown>, user?: User | null) {
  data.materialLots = data.materialLots || [];
  data.materialTxns = data.materialTxns || [];
  const mm = normalizeMainMasters(data.mainMasters);
  const id = text(input.id);
  const existing = id ? data.materialLots.find((l) => l.id === id) : undefined;
  if (id && !existing) throw new Error("That lot no longer exists. Refresh the list.");
  if (existing) assertLotOpen(data, existing);

  const rawId = text(input.rawMaterialId);
  const raw = rawId ? mm.rawMaterials.find((r) => r.id === rawId) : undefined;
  if (rawId && !raw) throw new Error("That raw material is not in the Main master any more. Pick another.");
  if (!raw && !(existing && !existing.rawMaterialId)) throw new Error("Choose a raw material from the Main master");
  if (existing?.rawMaterialId && !raw) throw new Error("A linked lot must keep a raw material");

  const departmentId = text(input.departmentId);
  if (departmentId && !departmentExists(data, departmentId)) throw new Error("That department no longer exists. Pick another.");
  const siteId = text(input.siteId);
  if (siteId && !siteExists(data, siteId)) throw new Error("That site no longer exists. Pick another.");
  if (existing && hasMovements(data, existing.id)) {
    if ((existing.siteId || "") !== siteId) throw new Error(`Lot ${existing.code} already has movements. Use Transfer on the Stock ledger to move it to another site.`);
    if ((existing.departmentId || "") !== departmentId) throw new Error(`Lot ${existing.code} already has movements. Use Transfer on the Stock ledger to move it to another department.`);
  }

  const code = text(input.code).toUpperCase();
  if (code.length > 40) throw new Error("Lot code can be at most 40 characters");
  if (code && data.materialLots.some((l) => l.id !== existing?.id && l.code.trim().toUpperCase() === code)) {
    throw new Error(`Lot code ${code} is already used. Pick another code.`);
  }

  const common = {
    departmentId: departmentId || undefined,
    siteId: siteId || undefined,
    location: text(input.location),
    certBatchNo: text(input.certBatchNo) || undefined,
    slab: text(input.slab) || undefined,
    updatedAt: todayISO(),
  };

  if (!raw) {
    const lot = existing as MaterialLot;
    Object.assign(lot, common, { code: code || lot.code, name: text(input.name) || lot.name });
    return { lot, created: false };
  }

  const keepsSameRaw = existing?.rawMaterialId === raw.id;
  if (!stockableRaw(raw) && !keepsSameRaw) {
    throw new Error(
      raw.rawType === "X-Charges"
        ? `${raw.name} is a charge, not stock`
        : `${raw.name} is set to not keep stock. Turn on "Keep stock for this material" in the Raw material master first.`,
    );
  }
  const unit = unitFor(raw);
  if (existing && !keepsSameRaw && Math.abs(existing.weight) > EPS && existing.unit !== unit) {
    throw new Error(
      `Lot ${existing.code} holds ${fmt(existing.weight)} ${existing.unit}, but ${raw.name} is weighed in ${unit}. Adjust this lot to zero and open a new lot instead.`,
    );
  }
  if (!raw.fields.weight && !raw.fields.pieces) {
    throw new Error(`${raw.name} asks for neither weight nor pieces. Turn one on in the Raw material master.`);
  }

  const opts = lotOptions(mm, raw);
  const pick = <T extends Option>(field: "quality" | "shape" | "color" | "size", list: T[], label: string): T | undefined => {
    if (!raw.fields[field]) return undefined;
    const v = text(input[`${field}Id`]);
    if (!v) return undefined;
    const row = list.find((x) => x.id === v);
    if (!row) throw new Error(`That ${label} is not allowed for ${raw.name}. Pick one from the list.`);
    return row;
  };
  const quality = pick("quality", opts.qualities, "quality");
  const shape = pick("shape", opts.shapes, "shape");
  const color = pick("color", opts.colors, "colour");
  const size = pick("size", opts.sizes, "size");
  if (existing?.rawMaterialId && hasMovements(data, existing.id)) {
    if (existing.rawMaterialId !== raw.id) throw new Error(`Lot ${existing.code} already has stock movements, so its raw material cannot change. Open a new lot instead.`);
    if ((existing.qualityId || "") !== (quality?.id || "")) throw new Error(`Lot ${existing.code} already has stock movements, so its quality cannot change. Open a new lot instead.`);
  }
  if (isMetalRaw(raw) && raw.fields.quality && !quality) throw new Error("Choose the metal quality so the purity is known");
  if (quality && shape && quality.shapeIds.length && !quality.shapeIds.includes(shape.id)) {
    throw new Error(`Quality ${quality.code} is not used for shape ${shape.name} (Stone quality master)`);
  }
  const rate = raw.fields.rate ? numberIn(input.rate, "Rate") : 0;
  const description = raw.fields.description ? text(input.description) : "";

  let weight = existing ? existing.weight : 0;
  let qty = existing ? existing.qty : 0;
  if (!existing) {
    const wIn = raw.fields.weight ? numberIn(input.weight, "Weight") : 0;
    weight = roundTo(wIn, raw.decimals);
    if (wIn > 0 && weight === 0) throw new Error(`Weight ${wIn} rounds to 0 at ${raw.decimals} decimals (Raw material master)`);
    qty = raw.fields.pieces ? numberIn(input.qty, "Pieces") : 0;
    if (!Number.isInteger(qty)) throw new Error("Pieces must be a whole number");
  }

  const autoName = [raw.name, quality?.code, shape?.name, size?.name, color?.name].filter(Boolean).join(" ");
  const lot: MaterialLot = {
    ...(existing || ({} as MaterialLot)),
    ...common,
    id: existing?.id || uid("ml"),
    code: code || existing?.code || nextLotCode(data, raw.code.toUpperCase()),
    name: text(input.name) || autoName,
    type: lotTypeFor(raw),
    unit,
    weight: existing ? weight : 0,
    qty: existing ? qty : 0,
    rawMaterialId: raw.id,
    qualityId: quality?.id,
    shapeId: shape?.id,
    colorId: color?.id,
    sizeId: size?.id,
    rate: raw.fields.rate ? rate : undefined,
    description: description || undefined,
    purity: isMetalRaw(raw) && quality?.clarityPct !== undefined ? String(quality.clarityPct) : existing?.purity,
  };

  if (existing) {
    data.materialLots[data.materialLots.indexOf(existing)] = lot;
    return { lot, created: false };
  }
  data.materialLots.unshift(lot);
  if (weight > 0 || qty > 0) bookLotOpening(data, lot, { weight, qty, date: todayISO(), name: lot.name }, user);
  return { lot, created: true };
}

/** Delete a lot only while nothing but its opening entries refer to it. Those opening rows go with it. */
export function deleteMaterialLot(data: StoreData, id: string) {
  const lot = (data.materialLots || []).find((l) => l.id === id);
  if (!lot) throw new Error("That lot no longer exists. Refresh the list.");
  const moves = (data.materialTxns || []).filter((t) => t.lotId === id && !isOpeningTxn(t));
  if (hasMovements(data, id)) {
    throw new Error(`Lot ${lot.code} has ${moves.length} stock movement${moves.length === 1 ? "" : "s"}. Adjust it to zero instead of deleting.`);
  }
  let uses = 0;
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== "object") return;
    const o = node as Record<string, unknown>;
    if (o.lotId === id) uses += 1;
    Object.values(o).forEach(walk);
  };
  for (const [key, value] of Object.entries(data)) {
    if (key === "openingStocks") walk(((value as OpeningStock[]) || []).filter((r) => r.lotId !== id));
    else if (key !== "materialLots" && key !== "materialTxns" && key !== "auditLog") walk(value);
  }
  if (uses) throw new Error(`Lot ${lot.code} is used in ${uses} record${uses === 1 ? "" : "s"}. It cannot be deleted.`);
  data.materialLots = data.materialLots.filter((l) => l.id !== id);
  data.materialTxns = data.materialTxns.filter((t) => t.lotId !== id);
  data.openingStocks = (data.openingStocks || []).filter((r) => r.lotId !== id);
  return lot;
}

/** Physical count of a lot. Records the variance and books it to the ledger as an adjust entry. */
export function reconcileMaterialLot(data: StoreData, p: Record<string, unknown>, user?: User | null) {
  const lot = (data.materialLots || []).find((x) => x.id === text(p.lotId));
  if (!lot) throw new Error("Choose a material lot");
  assertLotOpen(data, lot);
  if (p.physicalWeight === undefined || p.physicalWeight === null || p.physicalWeight === "") throw new Error("Enter the physical weight");
  const raw = lotRaw(normalizeMainMasters(data.mainMasters), lot);
  if (raw && !raw.fields.weight) throw new Error(`${raw.name} does not track weight. Use Adjust on the Stock ledger for pieces.`);
  const decimals = raw ? raw.decimals : 3;
  const physical = roundTo(numberIn(p.physicalWeight, "Physical weight"), decimals);
  const book = lot.weight;
  const variance = roundTo(physical - book, decimals);
  const at = new Date().toISOString();
  const note = text(p.note);
  data.stockReconciliations.unshift({ id: uid("sr"), lotId: lot.id, bookWeight: book, physicalWeight: physical, variance, at, note, userId: user?.id || "" });
  if (Math.abs(variance) >= EPS) {
    const change = `Physical count: set from ${fmt(book)} ${lot.unit} to ${fmt(physical)} ${lot.unit}`;
    data.materialTxns.unshift({
      id: uid("mt"),
      lotId: lot.id,
      kind: "adjust",
      qty: lot.qty,
      weight: physical,
      fromDeptId: lot.departmentId,
      note: note ? `${note} (${change})` : change,
      at,
      userId: user?.id || "",
    });
    lot.weight = physical;
    lot.updatedAt = todayISO();
  }
  return { lot, variance };
}

/** In, out, transfer, and adjust on one lot, with the lot's own decimals and minus rules. */
export function postMaterialTxn(data: StoreData, p: Record<string, unknown>, user?: User | null) {
  const lot = (data.materialLots || []).find((x) => x.id === text(p.lotId));
  if (!lot) throw new Error("Choose a material lot");
  assertLotOpen(data, lot);
  const kind = text(p.kind) as MaterialTxn["kind"];
  if (!["in", "out", "transfer", "adjust"].includes(kind)) throw new Error("Choose In, Out, Transfer, or Adjust");
  const mm = normalizeMainMasters(data.mainMasters);
  const raw = lotRaw(mm, lot);
  const decimals = raw ? raw.decimals : 3;
  const usesWeight = raw ? raw.fields.weight : true;
  const usesPcs = raw ? raw.fields.pieces : true;
  const hasWeight = p.weight !== undefined && p.weight !== null && p.weight !== "";
  const hasQty = p.qty !== undefined && p.qty !== null && p.qty !== "";
  const weightIn = usesWeight ? numberIn(p.weight, "Weight") : 0;
  const weight = roundTo(weightIn, decimals);
  const qty = usesPcs ? numberIn(p.qty, "Pieces") : 0;
  if (raw && usesPcs && !Number.isInteger(qty)) throw new Error("Pieces must be a whole number");
  if (weightIn > 0 && weight === 0) throw new Error(`Weight ${weightIn} rounds to 0 at ${decimals} decimals`);
  const toDeptId = text(p.toDeptId);
  if (toDeptId && !departmentExists(data, toDeptId)) throw new Error("That department no longer exists. Pick another.");
  const toSiteId = text(p.toSiteId);
  if (toSiteId && !siteExists(data, toSiteId)) throw new Error("That site no longer exists. Pick another.");
  const fromDeptId = lot.departmentId;
  const fromSiteId = lot.siteId;
  let note = text(p.note);
  let recordWeight = weight;
  let recordQty = qty;

  if (kind === "in" || kind === "out") {
    if (weight <= 0 && qty <= 0) throw new Error("Enter a weight or pieces to move");
    if (kind === "in") {
      lot.weight = roundTo(lot.weight + weight, decimals);
      lot.qty = roundTo(lot.qty + qty, 3);
      lot.updatedAt = todayISO();
    } else {
      takeFromLot(data, lot, weight, qty, { confirm: p.confirmMinus === true, legacy: "clamp" });
    }
  } else if (kind === "transfer") {
    if (!toDeptId && !toSiteId) throw new Error("Choose the department or site to move this lot to");
    const deptMoves = Boolean(toDeptId) && toDeptId !== lot.departmentId;
    const siteMoves = Boolean(toSiteId) && toSiteId !== lot.siteId;
    if (!deptMoves && !siteMoves) throw new Error("The lot is already in that department and site");
    if (deptMoves) lot.departmentId = toDeptId;
    if (siteMoves) lot.siteId = toSiteId;
    lot.updatedAt = todayISO();
    recordWeight = lot.weight;
    recordQty = lot.qty;
  } else {
    if (!(usesWeight && hasWeight) && !(usesPcs && hasQty)) throw new Error("Enter the correct weight or pieces");
    const nextWt = usesWeight && hasWeight ? weight : lot.weight;
    const nextQty = usesPcs && hasQty ? qty : lot.qty;
    if (Math.abs(nextWt - lot.weight) < EPS && Math.abs(nextQty - lot.qty) < EPS) throw new Error("Nothing changed. The lot already holds that much.");
    const change = `Set from ${fmt(lot.weight)} ${lot.unit} / ${fmt(lot.qty)} pcs to ${fmt(nextWt)} ${lot.unit} / ${fmt(nextQty)} pcs`;
    note = note ? `${note} (${change})` : change;
    lot.weight = nextWt;
    lot.qty = nextQty;
    lot.updatedAt = todayISO();
  }

  data.materialTxns.unshift({
    id: uid("mt"),
    lotId: lot.id,
    kind,
    qty: recordQty,
    weight: recordWeight,
    fromDeptId: kind === "in" ? undefined : fromDeptId,
    toDeptId: kind === "transfer" ? lot.departmentId : kind === "out" ? toDeptId || undefined : kind === "in" ? lot.departmentId : undefined,
    fromSiteId: kind === "in" ? undefined : fromSiteId,
    toSiteId: kind === "transfer" || kind === "in" ? lot.siteId : undefined,
    note,
    at: new Date().toISOString(),
    userId: user?.id || "",
  });
  return lot;
}

/**
 * Merge lots of the same material into one lot. The source lots hand over all their stock through the ledger
 * and are closed; the kept lot's rate becomes the weight-averaged rate.
 */
export function mergeMaterialLots(data: StoreData, p: Record<string, unknown>, user?: User | null) {
  const lots = data.materialLots || [];
  const into = lots.find((l) => l.id === text(p.intoId));
  if (!into) throw new Error("Choose the lot to keep");
  assertLotOpen(data, into);
  const fromIds = [...new Set((Array.isArray(p.fromIds) ? p.fromIds : []).map(text).filter(Boolean))];
  if (!fromIds.length) throw new Error("Choose at least one lot to merge");
  if (fromIds.includes(into.id)) throw new Error("A lot cannot be merged into itself");
  const from = fromIds.map((id) => {
    const lot = lots.find((l) => l.id === id);
    if (!lot) throw new Error("One of the chosen lots no longer exists. Refresh the list.");
    return lot;
  });
  if (!into.rawMaterialId) throw new Error(`Link lot ${into.code} to a raw material before merging`);
  const raw = lotRaw(normalizeMainMasters(data.mainMasters), into);
  if (!raw) throw new Error(`The raw material of lot ${into.code} is no longer in the Main master`);
  if (into.weight < -EPS || into.qty < -EPS) throw new Error(`Lot ${into.code} is below zero. Correct it before merging.`);
  for (const lot of from) {
    assertLotOpen(data, lot);
    const why = [
      lot.rawMaterialId !== into.rawMaterialId && "raw material",
      (lot.qualityId || "") !== (into.qualityId || "") && "quality",
      (lot.shapeId || "") !== (into.shapeId || "") && "shape",
      (lot.sizeId || "") !== (into.sizeId || "") && "size",
      (lot.colorId || "") !== (into.colorId || "") && "colour",
      lot.unit !== into.unit && "unit",
      (lot.departmentId || "") !== (into.departmentId || "") && "department",
      (lot.siteId || "") !== (into.siteId || "") && "site",
    ].filter(Boolean);
    if (why.length) throw new Error(`Lot ${lot.code} differs from ${into.code} in ${why.join(", ")}. Only identical lots can be merged; transfer first if only the place differs.`);
    if (lot.weight < -EPS || lot.qty < -EPS) throw new Error(`Lot ${lot.code} is below zero. Correct it before merging.`);
    if (Math.abs(lot.weight) < EPS && Math.abs(lot.qty) < EPS) throw new Error(`Lot ${lot.code} is empty. Nothing to merge.`);
  }
  const at = new Date().toISOString();
  let weight = into.weight;
  let value = Math.max(0, into.weight) * (into.rate || 0);
  for (const lot of from) {
    value += lot.weight * (lot.rate || 0);
    weight += lot.weight;
    data.materialTxns.unshift({
      id: uid("mt"), lotId: lot.id, kind: "out", qty: lot.qty, weight: lot.weight,
      fromDeptId: lot.departmentId, fromSiteId: lot.siteId, note: `Merged into ${into.code}`, at, userId: user?.id || "",
    });
    data.materialTxns.unshift({
      id: uid("mt"), lotId: into.id, kind: "in", qty: lot.qty, weight: lot.weight,
      toDeptId: into.departmentId, toSiteId: into.siteId, note: `Merged from ${lot.code}`, at, userId: user?.id || "",
    });
    into.weight = roundTo(into.weight + lot.weight, raw.decimals);
    into.qty = roundTo(into.qty + lot.qty, 3);
    lot.weight = 0;
    lot.qty = 0;
    lot.mergedInto = into.id;
    lot.updatedAt = todayISO();
  }
  if (raw.fields.rate && weight > EPS) into.rate = Math.round((value / Math.max(weight, EPS)) * 100) / 100;
  into.updatedAt = todayISO();
  return { into, from };
}

export type LotBatchRow = { lot: MaterialLot; opening: number; inWt: number; outWt: number; countWt: number; openingQty: number; inQty: number; outQty: number };

/** Item + batch view of each lot from its ledger. "countWt" is everything set by adjust or physical count. */
export function lotBatchRows(data: Pick<StoreData, "materialLots" | "materialTxns">): LotBatchRow[] {
  const byLot = new Map<string, MaterialTxn[]>();
  for (const t of data.materialTxns || []) {
    const rows = byLot.get(t.lotId) || [];
    rows.push(t);
    byLot.set(t.lotId, rows);
  }
  return (data.materialLots || []).map((lot) => {
    const txns = byLot.get(lot.id) || [];
    const opening = txns.filter((t) => t.kind === "in" && t.note === OPENING_NOTE);
    const ins = txns.filter((t) => t.kind === "in" && t.note !== OPENING_NOTE);
    const outs = txns.filter((t) => t.kind === "out");
    const sum = (rows: MaterialTxn[], k: "weight" | "qty") => rows.reduce((s, t) => s + (t[k] || 0), 0);
    const i = sum(ins, "weight");
    const x = sum(outs, "weight");
    const preLedger = !opening.length && !txns.some((t) => t.kind === "adjust");
    const o = preLedger ? lot.weight - i + x : sum(opening, "weight");
    return {
      lot,
      opening: roundTo(o, 3),
      inWt: roundTo(i, 3),
      outWt: roundTo(x, 3),
      countWt: preLedger ? 0 : roundTo(lot.weight - (o + i - x), 3),
      openingQty: roundTo(preLedger ? lot.qty - sum(ins, "qty") + sum(outs, "qty") : sum(opening, "qty"), 3),
      inQty: roundTo(sum(ins, "qty"), 3),
      outQty: roundTo(sum(outs, "qty"), 3),
    };
  });
}
