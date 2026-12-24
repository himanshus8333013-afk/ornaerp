import { issueStone, receiveStone } from "./karigar-stone";
import { addToLot, describeLot, isMetalRaw, purityPct as lotPurityPct, takeFromLot } from "./material-stock";
import { normalizeMainMasters } from "./main-masters";
import { round2, todayISO, uid } from "./money";
import { bookWageFromHisab, postProductionMetal } from "./accounts";
import { designMatches } from "./stock";
import type {
  AlloyRow,
  BagLossBook,
  JobCard,
  JobMaster,
  KachiEntry,
  LabourRate,
  MeltRange,
  MetalStockPost,
  ProdLot,
  StampMaster,
  StoreData,
  User,
  WaxFeed,
} from "./types";

const round3 = (n: number) => Math.round((n + Number.EPSILON) * 1000) / 1000;

export function fineOf(netWt: number, tunch: number) {
  return round3((Math.max(0, netWt) * Math.max(0, tunch)) / 100);
}

export function ensureProduction(data: StoreData) {
  data.stamps = data.stamps || [];
  data.alloys = data.alloys || [];
  data.labourRates = data.labourRates || [];
  data.meltRanges = data.meltRanges || [];
  data.jobMasters = data.jobMasters || [];
  data.jobItemRules = data.jobItemRules || [];
  data.jobTransferRules = data.jobTransferRules || [];
  data.jobCards = data.jobCards || [];
  data.jobTxns = data.jobTxns || [];
  data.prodLots = data.prodLots || [];
  data.waxFeeds = data.waxFeeds || [];
  data.kachiEntries = data.kachiEntries || [];
  data.metalIssues = data.metalIssues || [];
  data.bagLossBooks = data.bagLossBooks || [];
  data.metalStockPosts = data.metalStockPosts || [];

  if (!data.stamps.length) {
    const stamps: [string, number, "gold" | "silver"][] = [
      ["14K", 58.5, "gold"],
      ["18K", 75, "gold"],
      ["20K", 83.3, "gold"],
      ["22K", 91.6, "gold"],
      ["23K", 95.8, "gold"],
      ["24K", 99.9, "gold"],
      ["925", 92.5, "silver"],
    ];
    data.stamps = stamps.map(([name, tunch, metal]) => ({
      id: uid("st"),
      name,
      tunch,
      metal,
      active: true,
    }));
  }

  if (!data.alloys.length) {
    data.alloys = [
      { id: uid("al"), tunchFrom: 58, tunchTo: 60, alloyName: "Copper", percent: 35, alloyName2: "Silver", percent2: 6.5 },
      { id: uid("al"), tunchFrom: 74, tunchTo: 76, alloyName: "Copper", percent: 18, alloyName2: "Silver", percent2: 7 },
      { id: uid("al"), tunchFrom: 91, tunchTo: 92, alloyName: "Copper", percent: 6, alloyName2: "Silver", percent2: 2.4 },
    ];
  }

  if (!data.meltRanges.length) {
    data.meltRanges = [
      { id: uid("mr"), fromTunch: 50, toTunch: 70, meltTunch: 58.5, note: "Melt toward 14K" },
      { id: uid("mr"), fromTunch: 70.01, toTunch: 85, meltTunch: 75, note: "Melt toward 18K" },
      { id: uid("mr"), fromTunch: 85.01, toTunch: 99.99, meltTunch: 91.6, note: "Melt toward 22K" },
    ];
  }

  if (!data.jobMasters.length) {
    const names = [
      "MELTING",
      "WAX CASTING",
      "WAX CUTTING",
      "FILING",
      "SETTING",
      "PRE POLISH",
      "FINAL POLISH",
      "CHECKING",
      "GRINDING",
      "MEDIA",
      "ASSORT",
      "REPAIRING",
      "FINAL",
    ];
    data.jobMasters = names.map((name, i) => ({
      id: uid("jm"),
      name,
      code: name.slice(0, 3) + String(i + 1).padStart(2, "0"),
      departmentId: data.departments.find((d) => d.name.toUpperCase().includes(name.split(" ")[0]))?.id || data.departments[0]?.id || "",
      allowedLossPct: name === "FINAL" ? 0.5 : name === "MELTING" ? 1 : 2,
      finished: name === "FINAL",
      trackPieces: true,
      active: true,
      sequence: i + 1,
    }));
  }
}

export function bookBagLoss(
  data: StoreData,
  row: Omit<BagLossBook, "id" | "at"> & { metal?: string },
) {
  ensureProduction(data);
  if (!(row.lossWt > 0)) return;
  data.bagLossBooks.unshift({
    id: uid("bl"),
    bagId: row.bagId,
    bagNo: row.bagNo,
    departmentId: row.departmentId,
    stage: row.stage,
    lossWt: row.lossWt,
    lossFine: row.lossFine,
    inWt: row.inWt,
    outWt: row.outWt,
    at: new Date().toISOString(),
  });
  postMetal(data, "bag_loss", row.bagId, row.metal || "", row.lossWt, row.lossFine, "loss");
}

export function postMetal(
  data: StoreData,
  source: string,
  sourceId: string,
  metal: string,
  grossWt: number,
  fineWt: number,
  direction: MetalStockPost["direction"],
) {
  ensureProduction(data);
  data.metalStockPosts.unshift({
    id: uid("msp"),
    source,
    sourceId,
    metal,
    grossWt: round3(grossWt),
    fineWt: round3(fineWt),
    direction,
    at: new Date().toISOString(),
  });
}

function num(v: unknown) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function text(v: unknown) {
  return String(v ?? "").trim();
}

function nextJobNo(data: StoreData) {
  const max = data.jobCards.reduce((m, c) => Math.max(m, Number(/^JB-(\d+)$/.exec(c.jobNo || "")?.[1] || 0)), 0);
  return `JB-${String(max + 1).padStart(4, "0")}`;
}

function nextProdLotNo(data: StoreData) {
  const taken = new Set(data.prodLots.map((l) => l.lotNo.toUpperCase()));
  for (let i = data.prodLots.length + 1; ; i += 1) {
    const no = `LT-${String(i).padStart(4, "0")}`;
    if (!taken.has(no)) return no;
  }
}

function requirePositive(value: number, label: string) {
  if (!(value > 0)) throw new Error(`${label} must be more than 0`);
}

function cardOf(data: StoreData, id: string) {
  const card = data.jobCards.find((c) => c.id === id);
  if (!card) throw new Error("Job card not found");
  if (card.hisabClosed || card.status === "closed") throw new Error("Hisab is closed for this job card");
  return card;
}

function addTxn(data: StoreData, card: JobCard, kind: StoreData["jobTxns"][number]["kind"], patch: Partial<StoreData["jobTxns"][number]>) {
  data.jobTxns.unshift({
    id: uid("jt"),
    cardId: card.id,
    jobNo: card.jobNo,
    kind,
    grossWt: 0,
    netWt: 0,
    tunch: card.tunch,
    fineWt: 0,
    lossWt: 0,
    lossFine: 0,
    diaWt: 0,
    stnWt: 0,
    pcs: 0,
    dustWt: 0,
    meltWt: 0,
    meltTunch: 0,
    note: "",
    at: new Date().toISOString(),
    ...patch,
  });
}

export function issueMetalToBag(data: StoreData, p: Record<string, unknown>, user?: User | null) {
  ensureProduction(data);
  const bag = data.bags.find((b) => b.id === text(p.bagId));
  if (!bag) throw new Error("Bag not found");
  if (bag.status === "cancelled" || bag.status === "done") throw new Error("Metal cannot be issued to a closed bag");
  const lot = data.materialLots.find((l) => l.id === text(p.lotId));
  if (!lot) throw new Error("Choose the metal lot to issue");
  const grossWt = round3(num(p.grossWt));
  const lessWt = round3(Math.max(0, num(p.lessWt)));
  const netWt = round3(p.netWt === undefined || p.netWt === "" ? grossWt - lessWt : num(p.netWt));
  const tunch = num(p.tunch);
  requirePositive(grossWt, "Gross weight");
  if (netWt <= 0) throw new Error("Net weight must be more than 0");
  if (netWt - grossWt > 0.001) throw new Error("Net weight cannot be more than gross weight");
  if (tunch <= 0 || tunch > 100) throw new Error("Tunch must be between 0 and 100");
  if (lot.type !== "metal" && lot.rawMaterialId) throw new Error(`Lot ${lot.code} is not a metal lot`);
  const fineWt = fineOf(netWt, tunch);
  takeFromLot(data, lot, grossWt, 0, { confirm: p.confirmMinus === true, legacy: "block", unit: "g" });
  data.materialTxns.unshift({
    id: uid("mt"),
    lotId: lot.id,
    kind: "out",
    qty: 0,
    weight: grossWt,
    fromDeptId: lot.departmentId,
    toDeptId: bag.departmentId,
    note: `Direct metal issue to bag ${bag.bagNo}`,
    at: new Date().toISOString(),
    userId: user?.id || "",
  });
  bag.grossWt = round3((bag.grossWt || 0) + grossWt);
  bag.netWtB = round3((bag.netWtB || 0) + netWt);
  bag.pureWt = round3((bag.pureWt || 0) + fineWt);
  if (text(p.metal)) bag.goldQty = text(p.metal);
  data.metalIssues.unshift({
    id: uid("mi"),
    bagId: bag.id,
    bagNo: bag.bagNo,
    lotId: lot.id,
    metal: text(p.metal) || lot.name,
    stamp: text(p.stamp),
    grossWt,
    netWt,
    tunch,
    fineWt,
    departmentId: bag.departmentId,
    at: new Date().toISOString(),
    userName: user?.name || "User",
  });
  data.karigarMetalLedger.unshift({
    id: uid("km"),
    employeeId: bag.employeeId || "",
    employeeName: bag.employeeName || "Floor",
    bagId: bag.id,
    bagNo: bag.bagNo,
    kind: "issue",
    metal: text(p.metal) || lot.name,
    grams: grossWt,
    pureGrams: fineWt,
    at: new Date().toISOString(),
    note: `Direct issue · tunch ${tunch}`,
  });
  postMetal(data, "metal_issue", bag.id, text(p.metal) || lot.name, grossWt, fineWt, "out");
  postProductionMetal(data, {
    partyName: bag.clientName || bag.employeeName || bag.bagNo,
    kind: "metal_issue",
    metal: text(p.metal) || lot.name,
    grossWt,
    fineWt,
    bagId: bag.id,
    bagNo: bag.bagNo,
    source: "metal_issue",
    sourceId: bag.id,
    note: `Direct metal issue to bag ${bag.bagNo}`,
    affectParty: Boolean(bag.clientName),
    userName: user?.name || "User",
  });
}

export const PRODUCTION_ACTIONS = new Set([
  "issue_metal_to_bag",
  "save_stamp",
  "save_alloy",
  "save_labour",
  "save_melt_range",
  "save_job_master",
  "save_job_item",
  "save_job_transfer_rule",
  "save_job_card",
  "job_issue",
  "job_receive",
  "job_transfer",
  "close_hisab",
  "stone_issue",
  "stone_receive",
  "save_lot",
  "merge_lots",
  "consume_lot",
  "reject_lot",
  "save_wax_feed",
  "mark_wax_cast",
  "save_kachi",
  "melt_metal",
  "convert_stamp",
]);

export function applyProductionAction(data: StoreData, action: string, p: Record<string, unknown>, user?: User | null) {
  ensureProduction(data);

  if (action === "issue_metal_to_bag") {
    issueMetalToBag(data, p, user);
    return;
  }

  if (action === "save_stamp") {
    const name = text(p.name);
    const tunch = num(p.tunch);
    if (!name) throw new Error("Stamp name is required");
    if (tunch <= 0 || tunch > 100) throw new Error("Stamp tunch must be between 0 and 100");
    const id = text(p.id);
    const row: StampMaster = {
      id: id || uid("st"),
      name,
      tunch,
      metal: text(p.metal) === "silver" ? "silver" : "gold",
      active: p.active !== false,
    };
    const idx = data.stamps.findIndex((s) => s.id === row.id);
    if (idx >= 0) data.stamps[idx] = row;
    else data.stamps.push(row);
    return;
  }

  if (action === "save_alloy") {
    const tunchFrom = num(p.tunchFrom);
    const tunchTo = num(p.tunchTo);
    if (tunchTo < tunchFrom) throw new Error("Alloy tunch range is reversed");
    const row: AlloyRow = {
      id: text(p.id) || uid("al"),
      tunchFrom,
      tunchTo,
      alloyName: text(p.alloyName) || "Alloy",
      percent: num(p.percent),
      alloyName2: text(p.alloyName2),
      percent2: num(p.percent2),
    };
    if (row.percent < 0 || row.percent2 < 0) throw new Error("Alloy percent cannot be negative");
    data.alloys.unshift(row);
    return;
  }

  if (action === "save_labour") {
    const row: LabourRate = {
      id: text(p.id) || uid("lr"),
      partyName: text(p.partyName),
      itemName: text(p.itemName),
      stampId: text(p.stampId),
      jobId: text(p.jobId),
      tunch: num(p.tunch),
      labour: num(p.labour),
      wastage: num(p.wastage),
      upon: text(p.upon) === "pcs" ? "pcs" : text(p.upon) === "fixed" ? "fixed" : "weight",
      brokenRate: num(p.brokenRate),
    };
    if (row.labour < 0 || row.wastage < 0) throw new Error("Labour and wastage cannot be negative");
    data.labourRates.unshift(row);
    return;
  }

  if (action === "save_melt_range") {
    const row: MeltRange = {
      id: text(p.id) || uid("mr"),
      fromTunch: num(p.fromTunch),
      toTunch: num(p.toTunch),
      meltTunch: num(p.meltTunch),
      note: text(p.note),
    };
    if (row.toTunch < row.fromTunch) throw new Error("Melting range is reversed");
    if (row.meltTunch <= 0 || row.meltTunch > 100) throw new Error("Melt tunch must be between 0 and 100");
    data.meltRanges.unshift(row);
    return;
  }

  if (action === "save_job_master") {
    const name = text(p.name);
    if (!name) throw new Error("Job name is required");
    const id = text(p.id);
    const row: JobMaster = {
      id: id || uid("jm"),
      name,
      code: text(p.code) || name.slice(0, 6).toUpperCase(),
      departmentId: text(p.departmentId),
      allowedLossPct: Math.max(0, num(p.allowedLossPct)),
      finished: Boolean(p.finished),
      trackPieces: p.trackPieces !== false,
      active: p.active !== false,
      sequence: num(p.sequence) || data.jobMasters.length + 1,
    };
    const idx = data.jobMasters.findIndex((j) => j.id === row.id);
    if (idx >= 0) data.jobMasters[idx] = row;
    else data.jobMasters.push(row);
    return;
  }

  if (action === "save_job_item") {
    const jobId = text(p.jobId);
    if (!data.jobMasters.some((j) => j.id === jobId)) throw new Error("Choose a job");
    if (!text(p.issueItem) || !text(p.receiveItem)) throw new Error("Issue item and receive item are required");
    data.jobItemRules.unshift({
      id: uid("ji"),
      jobId,
      issueItem: text(p.issueItem),
      receiveItem: text(p.receiveItem),
      pcs: Math.max(0, Math.round(num(p.pcs))),
    });
    return;
  }

  if (action === "save_job_transfer_rule") {
    const fromJobId = text(p.fromJobId);
    const toJobId = text(p.toJobId);
    if (!fromJobId || !toJobId) throw new Error("Choose both jobs");
    if (fromJobId === toJobId) throw new Error("Transfer jobs must be different");
    data.jobTransferRules.unshift({
      id: uid("jr"),
      fromJobId,
      toJobId,
      issueItem: text(p.issueItem),
      receiveItem: text(p.receiveItem),
      pcs: Math.max(0, Math.round(num(p.pcs))),
      tunch: num(p.tunch),
      meltTunch: num(p.meltTunch),
    });
    return;
  }

  if (action === "save_job_card") {
    const job = data.jobMasters.find((j) => j.id === text(p.jobId));
    if (!job || !job.active) throw new Error("Choose an active job");
    const bag = text(p.bagId) ? data.bags.find((b) => b.id === text(p.bagId)) : undefined;
    if (text(p.bagId) && !bag) throw new Error("Bag not found");
    const grossWt = round3(num(p.grossWt));
    const lessWt = round3(Math.max(0, num(p.lessWt)));
    const netWt = round3(p.netWt ? num(p.netWt) : grossWt - lessWt);
    const tunch = num(p.tunch);
    if (grossWt < 0 || netWt < 0) throw new Error("Weight cannot be negative");
    if (netWt - grossWt > 0.001) throw new Error("Net weight cannot be more than gross weight");
    if (tunch < 0 || tunch > 100) throw new Error("Tunch must be between 0 and 100");
    const karigarName = text(p.karigarName) || data.karigars.find((k) => k.id === text(p.karigarId))?.name || "";
    if (!karigarName) throw new Error("Enter the karigar for this job card");
    const card: JobCard = {
      id: uid("jc"),
      jobNo: nextJobNo(data),
      jobId: job.id,
      bagId: bag?.id || "",
      bagNo: bag?.bagNo || text(p.bagNo),
      karigarId: text(p.karigarId),
      karigarName,
      design: text(p.design) || bag?.styleNo || "",
      tagNo: text(p.tagNo),
      stampId: text(p.stampId),
      tunch,
      grossWt,
      netWt,
      lessWt,
      diaWt: round3(Math.max(0, num(p.diaWt))),
      diaPcs: Math.max(0, Math.round(num(p.diaPcs))),
      stnWt: round3(Math.max(0, num(p.stnWt))),
      stnPcs: Math.max(0, Math.round(num(p.stnPcs))),
      issuedWt: 0,
      receivedWt: 0,
      fineWt: fineOf(netWt, tunch),
      lossWt: 0,
      lossFine: 0,
      balanceWt: 0,
      balanceFine: 0,
      diaBalance: 0,
      stnBalance: 0,
      pcs: Math.max(0, Math.round(num(p.pcs))),
      deliveryDate: text(p.deliveryDate),
      status: "open",
      hisabClosed: false,
      departmentId: text(p.departmentId) || job.departmentId || bag?.departmentId || "",
      createdAt: todayISO(),
    };
    data.jobCards.unshift(card);
    return;
  }

  if (action === "job_issue") {
    const card = cardOf(data, text(p.cardId));
    const grossWt = round3(num(p.grossWt));
    const netWt = round3(num(p.netWt) || grossWt);
    const tunch = num(p.tunch) || card.tunch;
    requirePositive(grossWt, "Issue weight");
    if (netWt - grossWt > 0.001) throw new Error("Net weight cannot be more than gross weight");
    if (tunch <= 0 || tunch > 100) throw new Error("Tunch must be between 0 and 100");
    const fineWt = fineOf(netWt, tunch);
    const lotId = text(p.lotId);
    const lot = lotId ? data.materialLots.find((l) => l.id === lotId) : undefined;
    if (lotId && !lot) throw new Error("That metal lot no longer exists. Refresh the list.");
    if (lot) {
      if (lot.type !== "metal") throw new Error(`Lot ${lot.code} is not a metal lot`);
      takeFromLot(data, lot, grossWt, 0, { confirm: p.confirmMinus === true, legacy: "block", unit: "g" });
      data.materialTxns.unshift({
        id: uid("mt"),
        lotId: lot.id,
        kind: "out",
        qty: 0,
        weight: grossWt,
        fromDeptId: lot.departmentId,
        fromSiteId: lot.siteId,
        toDeptId: card.departmentId || undefined,
        note: `Issued to ${card.karigarName || "karigar"} · job ${card.jobNo}`,
        at: new Date().toISOString(),
        userId: user?.id || "",
      });
    }
    card.issuedWt = round3(card.issuedWt + netWt);
    card.balanceWt = round3(card.balanceWt + netWt);
    card.balanceFine = round3(card.balanceFine + fineWt);
    card.fineWt = round3(card.fineWt + fineWt);
    card.status = "issued";
    addTxn(data, card, "issue", { grossWt, netWt, tunch, fineWt, pcs: Math.max(0, Math.round(num(p.pcs))), note: lot ? [`From lot ${lot.code}`, text(p.note)].filter(Boolean).join(" · ") : text(p.note), lotId: lot?.id, unit: lot ? "g" : undefined });
    postMetal(data, "job_issue", card.id, card.design || "metal", netWt, fineWt, "out");
    postProductionMetal(data, {
      partyName: card.karigarName || "Karigar",
      kind: "metal_issue",
      metal: "gold",
      grossWt,
      fineWt,
      bagId: card.bagId,
      bagNo: card.bagNo,
      jobCardId: card.id,
      jobNo: card.jobNo,
      source: "job_issue",
      sourceId: card.id,
      note: `Job issue ${card.jobNo}`,
      affectParty: true,
      userName: user?.name || "User",
    });
    if (card.bagId) {
      const bag = data.bags.find((b) => b.id === card.bagId);
      if (bag) bag.grossWt = round3((bag.grossWt || 0) + grossWt);
    }
    return;
  }

  if (action === "job_receive") {
    const card = cardOf(data, text(p.cardId));
    const netWt = round3(num(p.netWt) || num(p.grossWt));
    const grossWt = round3(num(p.grossWt) || netWt);
    const tunch = num(p.tunch) || card.tunch;
    const dustWt = round3(Math.max(0, num(p.dustWt)));
    const meltWt = round3(Math.max(0, num(p.meltWt)));
    requirePositive(netWt, "Receive weight");
    if (netWt + dustWt - card.balanceWt > 0.001) throw new Error(`Receive and dust together cannot exceed the balance ${card.balanceWt} g`);
    const job = data.jobMasters.find((j) => j.id === card.jobId);
    const lossWt = round3(Math.max(0, num(p.lossWt) || card.balanceWt - netWt - dustWt));
    if (lossWt - (card.balanceWt - netWt - dustWt) > 0.001) {
      throw new Error("Loss cannot be more than the weight still with the karigar");
    }
    const allowed = round3((card.issuedWt * (job?.allowedLossPct || 0)) / 100);
    if (lossWt - allowed > 0.001 && !p.acceptExtraLoss) {
      throw new Error(`Loss ${lossWt} g is above the allowed ${allowed} g for this job`);
    }
    const fineWt = fineOf(netWt, tunch);
    const lossFine = fineOf(lossWt, tunch);
    if (lossWt - card.balanceWt > 0.001) throw new Error("Loss is more than the balance weight");
    card.receivedWt = round3(card.receivedWt + netWt);
    card.lossWt = round3(card.lossWt + lossWt);
    card.lossFine = round3(card.lossFine + lossFine);
    const dustFine = fineOf(dustWt, tunch);
    card.balanceWt = round3(Math.max(0, card.balanceWt - netWt - lossWt - dustWt));
    card.balanceFine = round3(Math.max(0, card.balanceFine - fineWt - lossFine - dustFine));
    if (dustWt > 0) {
      const dustLot = data.materialLots.find((l) => !l.mergedInto && l.type === "dust" && l.departmentId === card.departmentId);
      const at = new Date().toISOString();
      data.dustLogs.unshift({ id: uid("du"), departmentId: card.departmentId, grams: dustWt, note: `Job ${card.jobNo} · ${card.karigarName || "karigar"}`, at, userId: user?.id || "", lotId: dustLot?.id });
      if (dustLot) {
        addToLot(data, dustLot, dustWt, 0);
        data.materialTxns.unshift({ id: uid("mt"), lotId: dustLot.id, kind: "in", qty: 0, weight: dustWt, toDeptId: dustLot.departmentId, toSiteId: dustLot.siteId, note: `Dust from job ${card.jobNo}`, at, userId: user?.id || "" });
      }
    }
    card.status = "received";
    addTxn(data, card, "receive", {
      grossWt,
      netWt,
      tunch,
      fineWt,
      lossWt,
      lossFine,
      dustWt,
      meltWt,
      meltTunch: num(p.meltTunch),
      pcs: Math.max(0, Math.round(num(p.pcs))),
      note: text(p.note),
    });
    postMetal(data, "job_receive", card.id, card.design || "metal", netWt, fineWt, "in");
    if (lossWt > 0) postMetal(data, "job_loss", card.id, card.design || "metal", lossWt, lossFine, "loss");
    postProductionMetal(data, {
      partyName: card.karigarName || "Karigar",
      kind: "metal_receive",
      metal: "gold",
      grossWt,
      fineWt,
      bagId: card.bagId,
      bagNo: card.bagNo,
      jobCardId: card.id,
      jobNo: card.jobNo,
      source: "job_receive",
      sourceId: card.id,
      note: `Job receive ${card.jobNo}`,
      affectParty: true,
      userName: user?.name || "User",
    });
    bookWageFromHisab(data, {
      karigarName: card.karigarName || "Karigar",
      jobCardId: card.id,
      jobNo: card.jobNo,
      bagNo: card.bagNo,
      allowedLossWt: allowed,
      actualLossWt: lossWt,
      lossFine,
      tunch,
    });
    if (card.bagId) {
      const bag = data.bags.find((b) => b.id === card.bagId);
      if (bag) {
        const inWt = bag.grossWt;
        bag.grossWt = round3(Math.max(0, bag.grossWt - lossWt));
        bag.pureWt = round3(Math.max(0, (bag.pureWt || 0) - lossFine));
        bookBagLoss(data, {
          bagId: bag.id,
          bagNo: bag.bagNo,
          departmentId: card.departmentId || bag.departmentId,
          stage: job?.name || "job",
          lossWt,
          lossFine,
          inWt,
          outWt: bag.grossWt,
          metal: bag.goldQty,
        });
      }
    }
    return;
  }

  if (action === "job_transfer") {
    const card = cardOf(data, text(p.cardId));
    const toJobId = text(p.toJobId);
    const toJob = data.jobMasters.find((j) => j.id === toJobId && j.active);
    if (!toJob) throw new Error("Choose the next job");
    const rule = data.jobTransferRules.find((r) => r.fromJobId === card.jobId && r.toJobId === toJobId);
    if (data.jobTransferRules.length && !rule) throw new Error("No job transfer rule allows this move");
    const moveWt = round3(num(p.netWt) || card.balanceWt || card.receivedWt || card.netWt);
    requirePositive(moveWt, "Transfer weight");
    const available = card.balanceWt > 0 ? card.balanceWt : card.receivedWt || card.netWt;
    if (moveWt - available > 0.001) throw new Error(`Only ${available} g is available to transfer`);
    const tunch = rule?.tunch || card.tunch;
    const fineWt = fineOf(moveWt, tunch);
    if (card.balanceWt > 0) {
      card.balanceWt = round3(card.balanceWt - moveWt);
      card.balanceFine = round3(Math.max(0, card.balanceFine - fineWt));
    }
    addTxn(data, card, "transfer", { netWt: moveWt, grossWt: moveWt, tunch, fineWt, note: `To ${toJob.name}` });
    const next: JobCard = {
      ...card,
      id: uid("jc"),
      jobNo: nextJobNo(data),
      jobId: toJob.id,
      issuedWt: 0,
      receivedWt: 0,
      lossWt: 0,
      lossFine: 0,
      balanceWt: 0,
      balanceFine: 0,
      diaBalance: 0,
      stnBalance: 0,
      netWt: moveWt,
      grossWt: moveWt,
      fineWt,
      tunch,
      status: "open",
      hisabClosed: false,
      departmentId: toJob.departmentId || card.departmentId,
      createdAt: todayISO(),
    };
    data.jobCards.unshift(next);
    return;
  }

  if (action === "close_hisab") {
    const card = data.jobCards.find((c) => c.id === text(p.cardId));
    if (!card) throw new Error("Job card not found");
    if (card.hisabClosed) throw new Error("Hisab is already closed");
    const heldStone = [
      card.diaBalance > 0.0005 ? `${round3(card.diaBalance)} diamond` : "",
      card.stnBalance > 0.0005 ? `${round3(card.stnBalance)} stone` : "",
    ].filter(Boolean);
    if (heldStone.length) throw new Error(`The karigar still holds ${heldStone.join(" and ")} on job ${card.jobNo}. Receive it as returned, set, or lost before closing hisab.`);
    if (card.balanceWt > 0.009 && !p.bookBalanceAsLoss) {
      throw new Error(`Balance ${card.balanceWt} g is still with the karigar`);
    }
    if (card.balanceWt > 0.009) {
      const job = data.jobMasters.find((j) => j.id === card.jobId);
      const allowed = round3((card.issuedWt * (job?.allowedLossPct || 0)) / 100);
      bookWageFromHisab(data, {
        karigarName: card.karigarName || "Karigar",
        jobCardId: card.id,
        jobNo: card.jobNo,
        bagNo: card.bagNo,
        allowedLossWt: allowed,
        actualLossWt: card.balanceWt,
        lossFine: card.balanceFine,
        tunch: card.tunch,
      });
      card.lossWt = round3(card.lossWt + card.balanceWt);
      card.lossFine = round3(card.lossFine + card.balanceFine);
      postMetal(data, "hisab_loss", card.id, card.design || "metal", card.balanceWt, card.balanceFine, "loss");
      card.balanceWt = 0;
      card.balanceFine = 0;
    }
    card.hisabClosed = true;
    card.status = "closed";
    return;
  }

  if (action === "stone_issue") {
    const card = cardOf(data, text(p.cardId));
    const { kind, lot, wt, pcs, at } = issueStone(data, card, p, user);
    addTxn(data, card, kind === "diamond" ? "dia_issue" : "stn_issue", {
      diaWt: kind === "diamond" ? wt : 0,
      stnWt: kind === "stone" ? wt : 0,
      pcs,
      lotId: lot.id,
      unit: lot.unit,
      note: `From lot ${lot.code}`,
      at,
    });
    return;
  }

  if (action === "stone_receive") {
    const card = cardOf(data, text(p.cardId));
    const { kind, mode, lot, wt, pcs, unit, at } = receiveStone(data, card, p, user);
    const what = mode === "set" ? "Set in piece" : mode === "loss" ? "Lost" : lot ? `Returned to lot ${lot.code}` : "Returned";
    addTxn(data, card, kind === "diamond" ? "dia_receive" : "stn_receive", {
      diaWt: kind === "diamond" ? wt : 0,
      stnWt: kind === "stone" ? wt : 0,
      pcs,
      lotId: lot?.id,
      unit: unit || undefined,
      stoneMode: mode,
      note: text(p.note) ? `${what} · ${text(p.note)}` : what,
      at,
    });
    return;
  }

  if (action === "save_lot") {
    const lotNo = text(p.lotNo) || nextProdLotNo(data);
    if (data.prodLots.some((l) => l.lotNo.toUpperCase() === lotNo.toUpperCase())) throw new Error(`Lot number ${lotNo} already exists`);
    const grossWt = round3(num(p.grossWt));
    requirePositive(grossWt, "Lot weight");
    const source = data.materialLots.find((l) => l.id === text(p.sourceLotId));
    if (!source) throw new Error("Choose the metal lot this production lot takes its metal from");
    const mm = normalizeMainMasters(data.mainMasters);
    const { raw, purityPct } = describeLot(mm, source);
    if (!raw || !isMetalRaw(raw)) throw new Error(`Lot ${source.code} is not a metal lot linked to a raw material`);
    const purity = purityPct ?? lotPurityPct(source.purity);
    const tunch = purity ?? num(p.tunch);
    if (tunch <= 0 || tunch > 100) throw new Error(`Set a metal quality on lot ${source.code}, or enter the tunch (0 to 100)`);
    takeFromLot(data, source, grossWt, 0, { confirm: p.confirmMinus === true, legacy: "block", unit: "g" });
    data.materialTxns.unshift({
      id: uid("mt"),
      lotId: source.id,
      kind: "out",
      qty: 0,
      weight: grossWt,
      fromDeptId: source.departmentId,
      fromSiteId: source.siteId,
      note: `Production lot ${lotNo}`,
      at: new Date().toISOString(),
      userId: user?.id || "",
    });
    const lot: ProdLot = {
      id: uid("pl"),
      lotNo,
      tunch,
      effectiveTunch: num(p.effectiveTunch) || tunch,
      consumedWt: 0,
      rejectWt: 0,
      grossWt,
      design: text(p.design),
      stampId: text(p.stampId),
      status: "open",
      mergedInto: "",
      createdAt: todayISO(),
      sourceLotId: source.id,
      sourceLotCode: source.code,
    };
    data.prodLots.unshift(lot);
    return;
  }

  if (action === "merge_lots") {
    const ids = Array.isArray(p.ids) ? p.ids.map(String) : [];
    const lots = data.prodLots.filter((l) => ids.includes(l.id) && l.status === "open");
    if (lots.length < 2) throw new Error("Select at least two open lots");
    const grossWt = round3(lots.reduce((s, l) => s + (l.grossWt - l.consumedWt - l.rejectWt), 0));
    const fine = lots.reduce((s, l) => s + fineOf(l.grossWt - l.consumedWt - l.rejectWt, l.effectiveTunch || l.tunch), 0);
    const mergedNo = text(p.lotNo) || nextProdLotNo(data);
    if (data.prodLots.some((l) => l.lotNo.toUpperCase() === mergedNo.toUpperCase())) throw new Error(`Lot number ${mergedNo} already exists`);
    if (!(grossWt > 0)) throw new Error("The selected lots have no weight left to merge");
    const merged: ProdLot = {
      id: uid("pl"),
      lotNo: mergedNo,
      tunch: grossWt > 0 ? round2((fine / grossWt) * 100) : 0,
      effectiveTunch: grossWt > 0 ? round2((fine / grossWt) * 100) : 0,
      consumedWt: 0,
      rejectWt: 0,
      grossWt,
      design: lots.map((l) => l.design).filter(Boolean).join(", "),
      stampId: lots[0].stampId,
      status: "open",
      mergedInto: "",
      createdAt: todayISO(),
    };
    for (const lot of lots) {
      lot.status = "merged";
      lot.mergedInto = merged.id;
    }
    data.prodLots.unshift(merged);
    return;
  }

  if (action === "consume_lot" || action === "reject_lot") {
    const lot = data.prodLots.find((l) => l.id === text(p.lotId));
    if (!lot || lot.status !== "open") throw new Error("Open lot not found");
    const wt = round3(num(p.weight));
    requirePositive(wt, "Weight");
    const left = round3(lot.grossWt - lot.consumedWt - lot.rejectWt);
    if (wt - left > 0.001) throw new Error(`Only ${left} g remains in this lot`);
    if (action === "consume_lot") lot.consumedWt = round3(lot.consumedWt + wt);
    else lot.rejectWt = round3(lot.rejectWt + wt);
    if (lot.grossWt - lot.consumedWt - lot.rejectWt <= 0.001) lot.status = "closed";
    return;
  }

  if (action === "save_wax_feed") {
    const pcs = Math.max(0, Math.round(num(p.pcs)));
    const waxWt = round3(num(p.waxWt));
    if (!text(p.design)) throw new Error("Design is required");
    if (!designMatches(data, text(p.design))) {
      throw new Error("Choose a design or style from the design master");
    }
    requirePositive(waxWt, "Wax weight");
    const row: WaxFeed = {
      id: uid("wf"),
      design: text(p.design),
      pcs: pcs || 1,
      waxNo: text(p.waxNo) || `WX-${data.waxFeeds.length + 1}`,
      waxDate: text(p.waxDate) || todayISO(),
      waxWt,
      stnWt: round3(Math.max(0, num(p.stnWt))),
      diaWt: round3(Math.max(0, num(p.diaWt))),
      jobId: text(p.jobId),
      labour: Math.max(0, num(p.labour)),
      casted: false,
      note: text(p.note),
    };
    data.waxFeeds.unshift(row);
    return;
  }

  if (action === "mark_wax_cast") {
    const row = data.waxFeeds.find((w) => w.id === text(p.id));
    if (!row) throw new Error("Wax entry not found");
    if (row.casted) throw new Error("This wax is already marked cast");
    row.casted = true;
    return;
  }

  if (action === "save_kachi") {
    const weight = round3(num(p.weight));
    const tunch = num(p.tunch);
    requirePositive(weight, "Kachi weight");
    if (tunch <= 0 || tunch > 100) throw new Error("Tunch must be between 0 and 100");
    const testWeight = round3(num(p.testWeight));
    const testTunch = num(p.testTunch);
    if (testWeight < 0 || testTunch < 0 || testTunch > 100) throw new Error("Test weight or tunch is invalid");
    const row: KachiEntry = {
      id: uid("kc"),
      refNo: text(p.refNo) || `KC-${data.kachiEntries.length + 1}`,
      weight,
      tunch,
      fine: fineOf(weight, tunch),
      testWeight,
      testTunch,
      testFine: fineOf(testWeight, testTunch),
      carat: num(p.carat),
      lotId: text(p.lotId),
      partyName: text(p.partyName),
      date: text(p.date) || todayISO(),
    };
    data.kachiEntries.unshift(row);
    return;
  }

  if (action === "melt_metal") {
    const weight = round3(num(p.weight));
    const tunch = num(p.tunch);
    requirePositive(weight, "Melt weight");
    if (tunch <= 0 || tunch > 100) throw new Error("Tunch must be between 0 and 100");
    const range = data.meltRanges.find((r) => tunch >= r.fromTunch && tunch <= r.toTunch);
    const meltTunch = num(p.meltTunch) || range?.meltTunch || tunch;
    if (meltTunch <= 0 || meltTunch > 100) throw new Error("Melt tunch must be between 0 and 100");
    const fine = fineOf(weight, tunch);
    const outWt = round3(fine / (meltTunch / 100));
    const lossWt = round3(Math.max(0, weight - outWt));
    postMetal(data, "melt", text(p.lotId) || "melt", text(p.metal) || "gold", outWt, fine, "in");
    if (lossWt > 0) postMetal(data, "melt_loss", text(p.lotId) || "melt", text(p.metal) || "gold", lossWt, 0, "loss");
    data.jobTxns.unshift({
      id: uid("jt"),
      cardId: "",
      jobNo: "MELT",
      kind: "melt",
      grossWt: weight,
      netWt: outWt,
      tunch,
      fineWt: fine,
      lossWt,
      lossFine: 0,
      diaWt: 0,
      stnWt: 0,
      pcs: 0,
      dustWt: 0,
      meltWt: outWt,
      meltTunch,
      note: `Melted ${weight} g at ${tunch} to ${meltTunch}`,
      at: new Date().toISOString(),
    });
    return;
  }

  if (action === "convert_stamp") {
    const weight = round3(num(p.weight));
    const fromTunch = num(p.fromTunch);
    const toTunch = num(p.toTunch);
    requirePositive(weight, "Convert weight");
    if (fromTunch <= 0 || toTunch <= 0 || fromTunch > 100 || toTunch > 100) throw new Error("Both tunch values must be between 0 and 100");
    const fine = fineOf(weight, fromTunch);
    const outWt = round3(fine / (toTunch / 100));
    data.jobTxns.unshift({
      id: uid("jt"),
      cardId: "",
      jobNo: "CONVERT",
      kind: "convert",
      grossWt: weight,
      netWt: outWt,
      tunch: toTunch,
      fineWt: fine,
      lossWt: 0,
      lossFine: 0,
      diaWt: 0,
      stnWt: 0,
      pcs: 0,
      dustWt: 0,
      meltWt: 0,
      meltTunch: 0,
      note: `${weight} g at ${fromTunch} becomes ${outWt} g at ${toTunch}`,
      at: new Date().toISOString(),
    });
    postMetal(data, "convert", "convert", text(p.metal) || "gold", outWt, fine, "in");
    return;
  }

  throw new Error(`Unknown production action: ${action}`);
}

export function alloyForTunch(data: StoreData, tunch: number) {
  ensureProduction(data);
  return data.alloys.find((a) => tunch >= a.tunchFrom && tunch <= a.tunchTo) || null;
}
