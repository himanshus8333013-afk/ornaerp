import { round2, todayISO, uid } from "./money";
import type { Department, GhatBag, GhatLot, GhatMove, StoreData, WaxTreeCalc } from "./types";

export const FLOOR_DEPARTMENTS: { name: string; sequence: number; kind: Department["kind"] }[] = [
  { name: "CENTRAL", sequence: 0, kind: "central" },
  { name: "FILING", sequence: 7, kind: "process" },
  { name: "QC", sequence: 8, kind: "process" },
  { name: "VAULT", sequence: 9, kind: "vault" },
];

export function ensureFloorDepartments(data: StoreData) {
  data.departments = data.departments || [];
  for (const spec of FLOOR_DEPARTMENTS) {
    const found = data.departments.find((d) => d.name.toUpperCase() === spec.name);
    if (found) {
      found.kind = spec.kind;
      continue;
    }
    data.departments.push({
      id: uid("dep"),
      name: spec.name,
      sequence: spec.sequence,
      kind: spec.kind,
    });
  }
  data.departments.sort((a, b) => a.sequence - b.sequence);
}

export function centralDept(data: StoreData): Department {
  ensureFloorDepartments(data);
  return data.departments.find((d) => d.kind === "central" || d.name.toUpperCase() === "CENTRAL") || data.departments[0];
}

export function syncLotsFromCastings(data: StoreData) {
  data.ghatLots = data.ghatLots || [];
  data.ghatBags = data.ghatBags || [];
  data.ghatMoves = data.ghatMoves || [];
  const central = centralDept(data);
  for (const tree of data.waxTrees || []) {
    const ghat = Number(tree.receiveGhatG) || 0;
    if (ghat <= 0) continue;
    const existing = data.ghatLots.find((l) => l.castingId === tree.id);
    if (!existing) {
      data.ghatLots.unshift(lotFromCasting(tree, central.id, data.ghatLots.length + 1));
      continue;
    }
    // If nothing has been split yet, keep the lot in sync with receive weight edits
    existing.treeName = tree.name;
    existing.partyName = tree.partyName || "";
    existing.metalCode = tree.metalCode;
    existing.colour = tree.colour || "";
    existing.castingNo = tree.number;
    existing.ghatCount = Number(tree.receiveGhatCount) || existing.ghatCount || 0;
    existing.receiveBy = tree.receiveBy || existing.receiveBy || "";
    existing.itemSummary = (tree.receiveItems || [])
      .filter((row) => row.itemName)
      .map((row) => `${row.pcs} ${row.itemName}`)
      .join(", ");
    if (existing.distributedG <= 0 && existing.status === "central") {
      existing.receiveGhatG = ghat;
      existing.remainingG = ghat;
    } else if (ghat + 0.009 >= existing.distributedG + existing.centralLossG) {
      const delta = round2(ghat - existing.receiveGhatG);
      existing.receiveGhatG = ghat;
      existing.remainingG = round2(Math.max(0, existing.remainingG + delta));
      if (existing.status !== "closed") {
        existing.status = existing.remainingG <= 0.009 ? "split" : existing.distributedG > 0 ? "partial" : "central";
      }
    }
  }
}

export function lotFromCasting(tree: WaxTreeCalc, centralId: string, seq: number): GhatLot {
  const ghat = round2(Number(tree.receiveGhatG) || 0);
  return {
    id: `gl_${tree.id}`,
    number: `GL-${String(seq).padStart(3, "0")}`,
    castingId: tree.id,
    castingNo: tree.number,
    treeName: tree.name,
    partyName: tree.partyName || "",
    metalCode: tree.metalCode,
    colour: tree.colour || "",
    receiveGhatG: ghat,
    remainingG: ghat,
    distributedG: 0,
    centralLossG: 0,
    status: "central",
    departmentId: centralId,
    receivedAt: tree.receiveAt || tree.date || tree.updatedAt || todayISO(),
    note: tree.receiveNote || "",
    ghatCount: Number(tree.receiveGhatCount) || 0,
    receiveBy: tree.receiveBy || "",
    itemSummary: (tree.receiveItems || [])
      .filter((row) => row.itemName)
      .map((row) => `${row.pcs} ${row.itemName}`)
      .join(", "),
  };
}

export function nextFloorBagNo(bags: { bagNo: string }[]) {
  let max = 5700;
  const used = new Set(bags.map((bag) => String(bag.bagNo)));
  for (const bag of bags) {
    if (!/^\d+$/.test(String(bag.bagNo))) continue;
    const value = Number(bag.bagNo);
    if (value > max) max = value;
  }
  let next = max + 1;
  while (used.has(String(next))) next += 1;
  return String(next);
}

export function nextBagNo(bags: GhatBag[]) {
  const nums = bags.map((b) => Number(String(b.bagNo).replace(/\D/g, ""))).filter((n) => Number.isFinite(n));
  const max = nums.length ? Math.max(...nums) : 1000;
  return `GB-${max + 1}`;
}

export function deptName(data: { departments: Department[] }, id: string) {
  return data.departments.find((d) => d.id === id)?.name || id || "—";
}

export function canManageDepartments(role?: string) {
  return role === "owner" || role === "manager";
}

export const RECEIVE_ITEMS = [
  "Rings",
  "Necklace",
  "Earrings",
  "Nosepin",
  "Pendant",
  "Bangle",
  "Bracelet",
  "Chain",
  "Studs",
  "Hoops",
  "Lockets",
  "Mangalsutra",
  "Other",
] as const;

export function bagMetalWt(gross: number, tare: number, stone: number) {
  return round2(Math.max(0, (Number(gross) || 0) - (Number(tare) || 0) - (Number(stone) || 0)));
}

function deptByName(data: StoreData, name: string) {
  return data.departments.find((d) => d.name.toUpperCase() === name.toUpperCase());
}

/** Demo floor: split a few received trees and park bags in departments */
export function seedGhatDemo(data: StoreData) {
  syncLotsFromCastings(data);
  if (data.ghatBags.length) return;
  const central = centralDept(data);
  const filing = deptByName(data, "FILING") || deptByName(data, "PRE POL");
  const setting = deptByName(data, "SETTING") || filing;
  const polish = deptByName(data, "POLISH") || setting;
  const qc = deptByName(data, "QC") || polish;
  if (!filing || !setting || !polish) return;

  const lots = data.ghatLots.filter((l) => l.remainingG > 0).slice(0, 4);
  const samples: { itemName: string; pcs: number; share: number; path: Department[] }[][] = [
    [
      { itemName: "Rings", pcs: 2, share: 0.34, path: [filing, setting] },
      { itemName: "Nosepin", pcs: 1, share: 0.12, path: [filing] },
      { itemName: "Earrings", pcs: 2, share: 0.38, path: [filing, setting, polish] },
    ],
    [
      { itemName: "Pendant", pcs: 1, share: 0.42, path: [filing, polish] },
      { itemName: "Chain links", pcs: 8, share: 0.4, path: [filing] },
    ],
    [
      { itemName: "Bangle", pcs: 1, share: 0.55, path: [setting, polish, qc || polish] },
      { itemName: "Studs", pcs: 4, share: 0.28, path: [filing, setting] },
    ],
    [
      { itemName: "Hoops", pcs: 2, share: 0.48, path: [polish] },
      { itemName: "Lockets", pcs: 2, share: 0.36, path: [filing] },
    ],
  ];

  lots.forEach((lot, li) => {
    const plan = samples[li] || samples[0];
    let used = 0;
    plan.forEach((spec, bi) => {
      const wt = round2(Math.min(lot.remainingG - 0.05, lot.receiveGhatG * spec.share));
      if (wt <= 0.2) return;
      used = round2(used + wt);
      const bag: GhatBag = {
        id: uid("gb"),
        bagNo: nextBagNo(data.ghatBags),
        lotId: lot.id,
        castingId: lot.castingId,
        treeName: lot.treeName,
        partyName: lot.partyName,
        metalCode: lot.metalCode,
        colour: lot.colour,
        itemName: spec.itemName,
        pcs: spec.pcs,
        startWt: wt,
        currentWt: wt,
        lossWt: 0,
        departmentId: central.id,
        status: "active",
        employeeName: "",
        note: `${spec.pcs} ${spec.itemName.toLowerCase()}`,
        createdAt: lot.receivedAt,
        updatedAt: lot.receivedAt,
      };
      data.ghatBags.unshift(bag);
      spec.path.forEach((dest, step) => {
        if (!dest) return;
        const loss = round2(0.04 + step * 0.03 + bi * 0.01);
        const outWt = round2(Math.max(0.1, bag.currentWt - loss));
        const move: GhatMove = {
          id: uid("gm"),
          bagId: bag.id,
          bagNo: bag.bagNo,
          lotId: lot.id,
          fromDeptId: bag.departmentId,
          toDeptId: dest.id,
          inWt: bag.currentWt,
          outWt,
          lossWt: round2(bag.currentWt - outWt),
          employeeName: step === 0 ? "Central desk" : "Floor",
          note: `To ${dest.name}`,
          at: new Date(Date.now() - (lots.length - li) * 86400000 - step * 3600000).toISOString(),
        };
        data.ghatMoves.unshift(move);
        bag.lossWt = round2(bag.lossWt + move.lossWt);
        bag.currentWt = outWt;
        bag.departmentId = dest.id;
        bag.employeeName = move.employeeName;
        bag.updatedAt = move.at;
      });
    });
    lot.distributedG = used;
    lot.remainingG = round2(Math.max(0, lot.receiveGhatG - used));
    lot.status = lot.remainingG > 0.05 ? "partial" : "split";
  });
}

export type DeptStock = {
  id: string;
  name: string;
  bags: number;
  pcs: number;
  weightG: number;
  lossG: number;
  items: string[];
};

export function departmentStock(bags: GhatBag[], moves: GhatMove[], departments: Department[]): DeptStock[] {
  return departments
    .slice()
    .filter((d) => d.active !== false || bags.some((b) => b.departmentId === d.id && b.status === "active"))
    .sort((a, b) => a.sequence - b.sequence)
    .map((d) => {
      const here = bags.filter((b) => b.departmentId === d.id && b.status === "active");
      const lossG = round2(moves.filter((m) => m.fromDeptId === d.id).reduce((s, m) => s + (Number(m.lossWt) || 0), 0));
      return {
        id: d.id,
        name: d.name,
        bags: here.length,
        pcs: here.reduce((s, b) => s + (Number(b.pcs) || 0), 0),
        weightG: round2(here.reduce((s, b) => s + (Number(b.currentWt) || 0), 0)),
        lossG,
        items: Array.from(new Set(here.map((b) => b.itemName).filter(Boolean))),
      };
    });
}
