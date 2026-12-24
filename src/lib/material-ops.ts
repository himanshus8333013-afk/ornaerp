import { normalizeMainMasters, qualityForMetal } from "./main-masters";
import { addToLot, assertLotOpen, isMetalRaw, liveLot, lotRaw, purityPct, takeFromLot } from "./material-stock";
import { todayISO, uid } from "./money";
import type { MaterialLot, MaterialRequisition, StoreData, User } from "./types";

const text = (v: unknown) => (v === undefined || v === null ? "" : String(v).trim());
const round3 = (v: number) => Math.round(v * 1000) / 1000;
const blank = (v: unknown) => v === undefined || v === null || v === "";

function amount(v: unknown, label: string) {
  if (blank(v)) return 0;
  const n = Number(v);
  if (!Number.isFinite(n)) throw new Error(`${label} must be a number`);
  if (n < 0) throw new Error(`${label} cannot be below 0`);
  return n;
}

function department(data: StoreData, id: string) {
  if (!id) throw new Error("Choose the department");
  const dept = (data.departments || []).find((d) => d.id === id);
  if (!dept) throw new Error("That department no longer exists. Pick another.");
  return dept;
}

function dustLotFor(data: StoreData, departmentId: string) {
  return (data.materialLots || []).find((l) => !l.mergedInto && l.type === "dust" && l.departmentId === departmentId);
}

/** Dust swept from a department goes into that department's dust lot, through the ledger. */
export function recordDust(data: StoreData, p: Record<string, unknown>, user?: User | null) {
  const dept = department(data, text(p.departmentId));
  const grams = round3(amount(p.grams, "Grams"));
  if (grams <= 0) throw new Error("Dust grams must be more than 0");
  const lot = dustLotFor(data, dept.id);
  const at = new Date().toISOString();
  data.dustLogs.unshift({ id: uid("du"), departmentId: dept.id, grams, note: text(p.note), at, userId: user?.id || "", lotId: lot?.id });
  if (lot) {
    addToLot(data, lot, grams, 0);
    data.materialTxns.unshift({ id: uid("mt"), lotId: lot.id, kind: "in", qty: 0, weight: grams, toDeptId: dept.id, toSiteId: lot.siteId, note: `Dust collected · ${dept.name}`, at, userId: user?.id || "" });
  }
  return { dept, grams, lot };
}

/**
 * Refining dust gives back pure metal. The grams leave the department's dust lot, and the pure metal can be
 * put into a gram metal lot.
 */
export function recordRecovery(data: StoreData, p: Record<string, unknown>, user?: User | null) {
  const dept = department(data, text(p.departmentId));
  const grams = round3(amount(p.grams, "Grams"));
  if (grams <= 0) throw new Error("Dust grams must be more than 0");
  if (blank(p.pureGrams)) throw new Error("Enter the pure grams recovered");
  const pure = round3(amount(p.pureGrams, "Pure grams"));
  if (pure > grams) throw new Error("Pure grams cannot be more than the dust grams");
  const collectorId = text(p.dustCollectorTypeId);
  if (collectorId && !(data.dustCollectorTypes || []).some((c) => c.id === collectorId)) throw new Error("That collector type no longer exists");
  const toLotId = text(p.toLotId);
  let toLot: MaterialLot | undefined;
  if (toLotId) {
    toLot = (data.materialLots || []).find((l) => l.id === toLotId);
    if (!toLot) throw new Error("That metal lot no longer exists. Refresh the list.");
    assertLotOpen(data, toLot);
    const raw = lotRaw(normalizeMainMasters(data.mainMasters), toLot);
    if (raw ? !isMetalRaw(raw) : toLot.type !== "metal") throw new Error(`Lot ${toLot.code} is not a metal lot`);
    if (toLot.unit !== "g") throw new Error(`Lot ${toLot.code} is kept in ${toLot.unit}, not g`);
    if (pure <= 0) throw new Error("Nothing to put into the lot: pure grams is 0");
  }
  const dustLot = dustLotFor(data, dept.id);
  const at = new Date().toISOString();
  const note = text(p.note);
  if (dustLot) {
    takeFromLot(data, dustLot, grams, 0, { confirm: p.confirmMinus === true, legacy: "block" });
    data.materialTxns.unshift({ id: uid("mt"), lotId: dustLot.id, kind: "out", qty: 0, weight: grams, fromDeptId: dept.id, fromSiteId: dustLot.siteId, note: `Sent for recovery · ${pure} g pure`, at, userId: user?.id || "" });
  }
  if (toLot && pure > 0) {
    addToLot(data, toLot, pure, 0);
    data.materialTxns.unshift({ id: uid("mt"), lotId: toLot.id, kind: "in", qty: 0, weight: pure, toDeptId: toLot.departmentId, toSiteId: toLot.siteId, note: `Recovered from ${dept.name} dust`, at, userId: user?.id || "" });
  }
  const row = { id: uid("rc"), departmentId: dept.id, dustCollectorTypeId: collectorId || undefined, grams, pureGrams: pure, at, note, userId: user?.id || "", dustLotId: dustLot?.id, toLotId: toLot?.id };
  data.recoveryTxns.unshift(row);
  return row;
}

function nextReqNumber(data: StoreData) {
  const max = (data.materialRequisitions || []).reduce((m, r) => Math.max(m, Number(/^REQ-(\d+)$/.exec(r.number || "")?.[1] || 0)), 0);
  return `REQ-${String(max + 1).padStart(3, "0")}`;
}

/** Raise or edit a pending requisition. Stock moves only when it is issued. */
export function saveRequisition(data: StoreData, input: Record<string, unknown>) {
  data.materialRequisitions = data.materialRequisitions || [];
  const id = text(input.id);
  const existing = id ? data.materialRequisitions.find((r) => r.id === id) : undefined;
  if (existing && existing.status !== "pending") throw new Error(`Requisition ${existing.number} is ${existing.status} and cannot be changed`);
  const dept = department(data, text(input.departmentId));
  const bagId = text(input.bagId);
  const bag = bagId ? data.bags.find((b) => b.id === bagId) : undefined;
  if (bagId && !bag) throw new Error("That bag no longer exists");
  const lotId = text(input.lotId);
  const lot = lotId ? (data.materialLots || []).find((l) => l.id === lotId) : undefined;
  if (lotId && !lot) throw new Error("That lot no longer exists. Refresh the list.");
  if (lot) assertLotOpen(data, lot);
  const raw = lot ? lotRaw(normalizeMainMasters(data.mainMasters), lot) : undefined;
  const weight = raw && !raw.fields.weight ? 0 : round3(amount(input.weight, "Weight"));
  const qty = raw && !raw.fields.pieces ? 0 : amount(input.qty, "Qty");
  if (!Number.isInteger(qty)) throw new Error("Qty must be a whole number");
  if (weight <= 0 && qty <= 0) throw new Error("Enter the weight or qty needed");
  const materialName = text(input.materialName) || lot?.name || "";
  if (!materialName) throw new Error("Enter the material name or choose a lot");
  const row: MaterialRequisition = {
    id: existing?.id || uid("rq"),
    number: existing?.number || nextReqNumber(data),
    departmentId: dept.id,
    bagId: bag?.id,
    bagNo: bag?.bagNo,
    lotId: lot?.id,
    materialName,
    qty,
    weight,
    status: "pending",
    requestedAt: existing?.requestedAt || todayISO(),
    note: text(input.note),
  };
  if (existing) Object.assign(existing, row);
  else data.materialRequisitions.unshift(row);
  return row;
}

export function issueRequisition(data: StoreData, p: Record<string, unknown>, user?: User | null) {
  const r = (data.materialRequisitions || []).find((x) => x.id === text(p.id));
  if (!r) throw new Error("Requisition not found");
  if (r.status !== "pending") throw new Error(`Requisition ${r.number} is already ${r.status}`);
  if (r.lotId) {
    const lot = liveLot(data, r.lotId);
    if (!lot) throw new Error(`The lot on ${r.number} no longer exists. Edit the requisition and choose another lot.`);
    takeFromLot(data, lot, Math.max(0, r.weight || 0), Math.max(0, r.qty || 0), { confirm: p.confirmMinus === true, legacy: "block" });
    data.materialTxns.unshift({
      id: uid("mt"),
      lotId: lot.id,
      kind: "out",
      qty: r.qty,
      weight: r.weight,
      fromDeptId: lot.departmentId,
      fromSiteId: lot.siteId,
      toDeptId: r.departmentId,
      note: `Issued ${r.number}${r.bagNo ? ` · bag ${r.bagNo}` : ""}`,
      at: new Date().toISOString(),
      userId: user?.id || "",
    });
  }
  r.status = "issued";
  return r;
}

type BomPick = { material: string; unit: string; weight: number; lot: MaterialLot; purityPct?: number };

/**
 * Issue a bag's design BOM from stock. Metal lines take a lot of the same metal quality; other lines take the
 * lot whose raw material, code, or name matches the line exactly. Nothing moves unless every line has a lot.
 */
export function issueBomToBag(data: StoreData, p: Record<string, unknown>, user?: User | null) {
  const bag = data.bags.find((b) => b.id === text(p.bagId));
  if (!bag) throw new Error("Bag not found");
  if (bag.status === "cancelled" || bag.status === "done") throw new Error(`Bag ${bag.bagNo} is closed`);
  if (bag.bomIssuedAt) throw new Error(`The BOM for bag ${bag.bagNo} was already issued on ${bag.bomIssuedAt.slice(0, 10)}`);
  const mm = normalizeMainMasters(data.mainMasters);
  const design = data.designs.find((d) => d.code === bag.styleNo || d.id === text(p.designId));
  const lines = design?.bom?.length ? design.bom : [{ material: bag.goldQty, qty: bag.grossWt, unit: "g" }];
  const open = (data.materialLots || []).filter((l) => !l.mergedInto);
  const best = (rows: MaterialLot[]) =>
    [...rows].sort((a, b) => Number(b.departmentId === bag.departmentId) - Number(a.departmentId === bag.departmentId) || b.weight - a.weight)[0];
  const picks: BomPick[] = [];
  const missing: string[] = [];
  for (const line of lines) {
    const weight = round3(Number(line.qty));
    const unit = text(line.unit).toLowerCase();
    if (!Number.isFinite(weight) || weight <= 0 || (unit !== "g" && unit !== "ct")) continue;
    const material = text(line.material);
    const quality = unit === "g" ? qualityForMetal(mm, material) : undefined;
    let lot: MaterialLot | undefined;
    if (quality) {
      lot = best(open.filter((l) => l.unit === "g" && (l.qualityId === quality.id || (!l.rawMaterialId && l.type === "metal" && purityPct(l.purity) === quality.clarityPct))));
    } else {
      const key = material.toUpperCase();
      lot = best(open.filter((l) => {
        if (l.unit !== unit) return false;
        const raw = lotRaw(mm, l);
        return l.code.toUpperCase() === key || l.name.toUpperCase() === key || raw?.name.toUpperCase() === key || raw?.code.toUpperCase() === key;
      }));
    }
    if (!lot) missing.push(`${material || "unnamed"} ${weight} ${unit}`);
    else picks.push({ material, unit, weight, lot, purityPct: quality?.clarityPct });
  }
  if (missing.length) throw new Error(`No stock lot matches: ${missing.join(", ")}. Open a lot for it on Material lots first.`);
  if (!picks.length) throw new Error(`The BOM for ${bag.styleNo || bag.bagNo} has no weight to issue`);
  const need = new Map<string, number>();
  for (const pick of picks) need.set(pick.lot.id, (need.get(pick.lot.id) || 0) + pick.weight);
  for (const pick of picks) {
    if (!pick.lot.rawMaterialId && pick.lot.weight - (need.get(pick.lot.id) || 0) < -0.0005) throw new Error(`Lot ${pick.lot.code} has only ${pick.lot.weight} ${pick.lot.unit}`);
  }
  const at = new Date().toISOString();
  let metalGrams = 0;
  let pureGrams = 0;
  for (const pick of picks) {
    takeFromLot(data, pick.lot, pick.weight, 0, { confirm: p.confirmMinus === true, legacy: "block", unit: pick.unit });
    data.materialTxns.unshift({
      id: uid("mt"), lotId: pick.lot.id, kind: "out", qty: 0, weight: pick.weight,
      fromDeptId: pick.lot.departmentId, fromSiteId: pick.lot.siteId, toDeptId: bag.departmentId,
      note: `BOM issue to bag ${bag.bagNo}: ${pick.material}`, at, userId: user?.id || "",
    });
    if (pick.purityPct !== undefined) {
      metalGrams += pick.weight;
      pureGrams += (pick.weight * pick.purityPct) / 100;
    }
  }
  bag.bomIssuedAt = at;
  if (metalGrams > 0) {
    data.karigarMetalLedger.unshift({
      id: uid("km"), employeeId: bag.employeeId || "", employeeName: bag.employeeName || "Floor", bagId: bag.id, bagNo: bag.bagNo,
      kind: "issue", metal: bag.goldQty, grams: round3(metalGrams), pureGrams: round3(pureGrams), at, note: "BOM issue",
    });
  }
  return { bag, picks };
}

export function cancelRequisition(data: StoreData, p: Record<string, unknown>) {
  const r = (data.materialRequisitions || []).find((x) => x.id === text(p.id));
  if (!r) throw new Error("Requisition not found");
  if (r.status !== "pending") throw new Error(`Requisition ${r.number} is already ${r.status}`);
  r.status = "cancelled";
  return r;
}
