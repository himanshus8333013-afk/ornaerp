import { todayISO, uid } from "./money";
import { ensureAccounts, ensureParty } from "./accounts";
import { qualityForStamp } from "./main-masters";
import type { BullionEntry, StockDesign, StockItem, StockTag, StoreData, TagHistory, User } from "./types";

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const round3 = (n: number) => Math.round((n + Number.EPSILON) * 1000) / 1000;

function num(v: unknown) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function text(v: unknown) {
  return String(v ?? "").trim();
}

function fineOf(netWt: number, tunch: number) {
  return round3((Math.max(0, netWt) * Math.max(0, tunch)) / 100);
}

function dateOf(v: unknown) {
  const raw = text(v);
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  return todayISO();
}

function assertOpen(data: StoreData, date: string) {
  const freeze = data.settings.freezeDate || "";
  if (freeze && date <= freeze) throw new Error(`Date ${date} is frozen`);
  if ((data.settings.closedDays || []).includes(date)) throw new Error(`Day ${date} is closed`);
  const year = date.slice(0, 4);
  if ((data.settings.closedYears || []).includes(year)) throw new Error(`Year ${year} is closed`);
}

function nextDoc(prefix: string, rows: { number: string }[]) {
  let n = rows.length + 1;
  let number = `${prefix}-${String(n).padStart(4, "0")}`;
  while (rows.some((row) => row.number === number)) {
    n += 1;
    number = `${prefix}-${String(n).padStart(4, "0")}`;
  }
  return number;
}

function pushHistory(data: StoreData, tag: StockTag, action: string, note: string) {
  const row: TagHistory = {
    id: uid("th"),
    tagId: tag.id,
    tagNo: tag.tagNo,
    action,
    note,
    at: new Date().toISOString(),
  };
  data.tagHistories.unshift(row);
}

export const STOCK_ACTIONS = new Set([
  "save_stock_item",
  "save_stock_design",
  "tag_from_bag",
  "set_tag_status",
  "save_sauda",
  "settle_sauda",
  "post_bullion",
  "save_clarity_rate",
  "save_rapaport_rate",
  "save_label_print",
  "post_daily_stock_move",
  "box_tag_in",
  "box_tag_out",
  "modify_stock_tag",
  "close_tag_day",
  "save_bullion_name",
  "post_naam_jama",
]);

export function ensureStock(data: StoreData) {
  data.stockItems = data.stockItems || [];
  data.stockTags = data.stockTags || [];
  data.stockDesigns = data.stockDesigns || [];
  data.pendingSaudas = data.pendingSaudas || [];
  data.bullionEntries = data.bullionEntries || [];
  data.bullionNames = data.bullionNames || [];
  data.naamJamas = data.naamJamas || [];
  data.boxTagMoves = data.boxTagMoves || [];
  data.clarityRates = data.clarityRates || [];
  data.rapaportRates = data.rapaportRates || [];
  data.dailyStockMoves = data.dailyStockMoves || [];
  data.tagDayCloses = data.tagDayCloses || [];
  data.tagHistories = data.tagHistories || [];
  data.diamondLots = data.diamondLots || [];
  data.materialLots = data.materialLots || [];
  if (data.settings) {
    data.settings.labelPrint = data.settings.labelPrint || {
      shopLine: data.settings.name || "",
      copies: 1,
      showBarcode: true,
      showHallmark: true,
    };
  }

  if (!data.stockDesigns.length) {
    data.stockDesigns = (data.styleMasters || []).map((style) => ({
      id: `sd-${style.id}`,
      code: style.styleNo,
      name: style.name || style.styleNo,
      styleNo: style.styleNo,
      metal: style.metal || "gold",
      stamp: style.metal || "",
      tunch: 91.6,
      targetWeight: style.defaultGrossWt || 0,
      active: style.active !== false,
    }));
    for (const design of data.designs || []) {
      if (data.stockDesigns.some((d) => d.code === design.code)) continue;
      data.stockDesigns.push({
        id: `sd-${design.id}`,
        code: design.code,
        name: design.name,
        styleNo: design.code,
        metal: String(design.metal || "gold"),
        stamp: "",
        tunch: 91.6,
        targetWeight: design.targetWeight || 0,
        active: true,
      });
    }
  }

  if (!data.stockItems.length) {
    data.stockItems = (data.stamps || []).map((stamp) => ({
      id: `si-${stamp.id}`,
      code: stamp.name,
      name: `${stamp.name} ${stamp.metal}`,
      metal: stamp.metal,
      stamp: stamp.name,
      purity: stamp.tunch,
      unit: "g",
      active: stamp.active !== false,
    }));
  }
}

function designForStyle(data: StoreData, styleNo: string) {
  const key = styleNo.trim().toLowerCase();
  return data.stockDesigns.find(
    (d) => d.styleNo.toLowerCase() === key || d.code.toLowerCase() === key || d.name.toLowerCase() === key,
  );
}

export function designMatches(data: StoreData, designText: string) {
  ensureStock(data);
  if (!data.stockDesigns.length) return true;
  const key = designText.trim().toLowerCase();
  if (!key) return false;
  if (
    data.stockDesigns.some(
      (d) => d.code.toLowerCase() === key || d.name.toLowerCase() === key || d.styleNo.toLowerCase() === key,
    )
  ) {
    return true;
  }
  return (data.styleMasters || []).some((style) => style.styleNo.toLowerCase() === key || style.name.toLowerCase() === key);
}

export function tagFromBag(data: StoreData, bagId: string, tagNo?: string) {
  ensureStock(data);
  const bag = data.bags.find((b) => b.id === bagId);
  if (!bag) throw new Error("Bag not found");
  if (data.stockTags.some((t) => t.bagId === bag.id && t.status !== "melted")) {
    throw new Error(`Bag ${bag.bagNo} already has a tag`);
  }
  const design = designForStyle(data, bag.styleNo);
  const item =
    data.stockItems.find((i) => i.metal === "gold" && bag.goldQty.toLowerCase().includes(i.stamp.toLowerCase())) ||
    data.stockItems[0];
  const netWt = round3(bag.netWtB || bag.grossWt);
  const tunch = bag.netWtB > 0 ? round2((bag.pureWt / bag.netWtB) * 100) : 91.6;
  const row: StockTag = {
    id: uid("tg"),
    tagNo: tagNo || `TG-${bag.bagNo}`,
    itemId: item?.id || "",
    designId: design?.id || "",
    designCode: design?.code || bag.styleNo,
    bagId: bag.id,
    bagNo: bag.bagNo,
    styleNo: bag.styleNo,
    grossWt: round3(bag.grossWt),
    netWt,
    tunch,
    fineWt: fineOf(netWt, tunch),
    status: "in_stock",
    partyName: bag.clientName || "",
    createdAt: todayISO(),
  };
  if (data.stockTags.some((t) => t.tagNo === row.tagNo)) throw new Error("Tag number already exists");
  data.stockTags.unshift(row);
  return row;
}

function postBullion(
  data: StoreData,
  input: {
    side: "purchase" | "sale";
    partyId: string;
    partyName: string;
    metal: string;
    lotId: string;
    grossWt: number;
    lessWt: number;
    tunch: number;
    rate: number;
    saudaId?: string;
  },
) {
  ensureStock(data);
  ensureAccounts(data);
  const grossWt = round3(input.grossWt);
  const lessWt = round3(Math.max(0, input.lessWt));
  const tunch = input.tunch;
  const rate = round2(input.rate);
  if (!(grossWt > 0)) throw new Error("Gross weight must be more than 0");
  if (lessWt - grossWt > 0.0005) throw new Error("Less weight cannot be more than gross weight");
  const netWt = round3(grossWt - lessWt);
  if (!(netWt > 0)) throw new Error("Net weight must be more than 0");
  if (tunch <= 0 || tunch > 100) throw new Error("Tunch must be between 0 and 100");
  if (rate < 0) throw new Error("Rate cannot be negative");
  const fineWt = fineOf(netWt, tunch);
  const amount = round2(fineWt * rate);
  const party = input.partyId
    ? data.accountParties.find((p) => p.id === input.partyId)
    : ensureParty(data, input.partyName || "Bullion party", "SUNDRY CREDITORS");
  if (!party) throw new Error("Choose a party");

  let lot = input.lotId ? data.materialLots.find((l) => l.id === input.lotId) : undefined;
  if (input.lotId && !lot) throw new Error("Material lot not found");
  if (!lot) {
    lot = data.materialLots.find((l) => l.type === "metal" && l.name.toLowerCase().includes(input.metal.toLowerCase().slice(0, 4)));
  }
  if (!lot && input.side === "sale") throw new Error("No metal lot is available for this sale");
  if (!lot) {
    lot = {
      id: uid("ml"),
      code: `BL-${data.materialLots.length + 1}`,
      name: `${input.metal} bullion`,
      type: "metal",
      qty: 0,
      weight: 0,
      unit: "g",
      location: "Bullion",
      updatedAt: todayISO(),
    };
    data.materialLots.unshift(lot);
  }
  if (input.side === "sale" && lot.weight + 0.0005 < grossWt) {
    throw new Error(`Lot has only ${lot.weight} g`);
  }
  lot.weight = round3(input.side === "purchase" ? lot.weight + grossWt : lot.weight - grossWt);
  lot.updatedAt = todayISO();
  data.materialTxns.unshift({
    id: uid("mt"),
    lotId: lot.id,
    kind: input.side === "purchase" ? "in" : "out",
    qty: 1,
    weight: grossWt,
    note: `Bullion ${input.side} · ${party.name}`,
    at: new Date().toISOString(),
    userId: "",
  });

  data.materialTxns[0].userId = "";
  const silver = input.metal.toLowerCase().includes("silver");
  if (input.side === "purchase") {
    party.amountDue = round2(party.amountDue - amount);
    if (silver) party.fineSilver = round3(party.fineSilver - fineWt);
    else party.fineGold = round3(party.fineGold - fineWt);
  } else {
    party.amountDue = round2(party.amountDue + amount);
    if (silver) party.fineSilver = round3(party.fineSilver + fineWt);
    else party.fineGold = round3(party.fineGold + fineWt);
  }
  data.partyBalances = data.partyBalances || [];
  const balance = data.partyBalances.find((row) => row.name.toLowerCase() === party.name.toLowerCase());
  if (balance) {
    balance.amountDue = round2(Math.abs(party.amountDue));
    balance.metalDue = round3(party.fineGold + party.fineSilver);
  } else {
    data.partyBalances.unshift({
      id: party.id,
      name: party.name,
      category: party.category === "KARIGAR" ? "JOBWORKER" : party.category,
      mobile: party.mobile,
      amountDue: round2(Math.abs(party.amountDue)),
      metalDue: round3(party.fineGold + party.fineSilver),
    });
  }

  const entry: BullionEntry = {
    id: uid("be"),
    number: `BL-${String(data.bullionEntries.length + 1).padStart(4, "0")}`,
    side: input.side,
    partyId: party.id,
    partyName: party.name,
    metal: input.metal,
    lotId: lot.id,
    grossWt,
    lessWt,
    netWt,
    tunch,
    fineWt,
    rate,
    amount,
    saudaId: input.saudaId || "",
    at: new Date().toISOString(),
  };
  data.bullionEntries.unshift(entry);
  data.bullionDeals = data.bullionDeals || [];
  data.bullionDeals.unshift({
    id: entry.id,
    type: input.side === "purchase" ? "buy" : "sell",
    metal: silver ? "silver" : "gold",
    purity: String(tunch),
    weight: grossWt,
    rate,
    amount,
    party: party.name,
    createdAt: entry.at,
  });
  return entry;
}

export function applyStockAction(data: StoreData, action: string, p: Record<string, unknown>, user?: User | null) {
  ensureStock(data);
  void user;

  if (action === "save_stock_item") {
    const name = text(p.name);
    const code = text(p.code) || name;
    if (!name) throw new Error("Item name is required");
    const quality = qualityForStamp(data.mainMasters, text(p.stamp));
    const purity = quality ? quality.clarityPct : num(p.purity);
    if (purity <= 0 || purity > 100) throw new Error("Purity must be between 0 and 100");
    const unit = text(p.unit) || "g";
    const row: StockItem = {
      id: text(p.id) || uid("si"),
      code,
      name,
      metal: text(p.metal) || "gold",
      stamp: text(p.stamp),
      purity,
      unit,
      active: p.active !== false,
    };
    const idx = data.stockItems.findIndex((x) => x.id === row.id);
    if (data.stockItems.some((x) => x.id !== row.id && x.code.toLowerCase() === code.toLowerCase())) {
      throw new Error("Item code already exists");
    }
    if (idx >= 0) {
      data.stockItems[idx] = { ...data.stockItems[idx], ...row, id: data.stockItems[idx].id };
    } else {
      data.stockItems.unshift(row);
    }
    return;
  }

  if (action === "save_stock_design") {
    const code = text(p.code);
    const name = text(p.name);
    if (!code || !name) throw new Error("Design code and name are required");
    const tunch = num(p.tunch);
    if (tunch <= 0 || tunch > 100) throw new Error("Tunch must be between 0 and 100");
    const targetWeight = round3(num(p.targetWeight));
    if (targetWeight < 0) throw new Error("Target weight cannot be negative");
    const styleNo = text(p.styleNo) || code;
    const row: StockDesign = {
      id: text(p.id) || uid("sd"),
      code,
      name,
      styleNo,
      metal: text(p.metal) || "gold",
      stamp: text(p.stamp),
      tunch,
      targetWeight,
      active: p.active !== false,
    };
    const idx = data.stockDesigns.findIndex((x) => x.id === row.id);
    if (idx >= 0) data.stockDesigns[idx] = row;
    else {
      if (data.stockDesigns.some((x) => x.code.toLowerCase() === code.toLowerCase())) throw new Error("Design code already exists");
      data.stockDesigns.unshift(row);
    }
    const style = data.styleMasters.find((s) => s.styleNo === styleNo);
    if (!style) {
      data.styleMasters.unshift({
        id: uid("sm"),
        styleNo,
        name,
        category: "Design",
        metal: row.metal,
        color: "",
        defaultGrossWt: targetWeight,
        defaultNetWt: targetWeight,
        defaultPureWt: fineOf(targetWeight, tunch),
        defaultDiaPcs: 0,
        defaultDiaWt: 0,
        sizes: [],
        active: true,
      });
    }
    if (!data.designs.some((d) => d.code === code)) {
      data.designs.unshift({
        id: uid("ds"),
        code,
        name,
        metal: row.metal === "silver" ? "silver" : "gold",
        targetWeight,
        bom: [],
      });
    }
    return;
  }

  if (action === "tag_from_bag") {
    tagFromBag(data, text(p.bagId), text(p.tagNo) || undefined);
    return;
  }

  if (action === "set_tag_status") {
    const tag = data.stockTags.find((t) => t.id === text(p.id));
    if (!tag) throw new Error("Tag not found");
    const status = text(p.status);
    if (!["in_stock", "issued", "sold", "melted"].includes(status)) throw new Error("Choose a tag status");
    if (tag.status === "sold" && status !== "sold") throw new Error("A sold tag cannot change status");
    const before = tag.status;
    tag.status = status as StockTag["status"];
    if (text(p.partyName)) tag.partyName = text(p.partyName);
    pushHistory(data, tag, "status", `${before} to ${tag.status}`);
    return;
  }

  if (action === "modify_stock_tag") {
    const tag = data.stockTags.find((t) => t.id === text(p.id) || t.tagNo === text(p.tagNo));
    if (!tag) throw new Error("Tag not found");
    if (tag.status !== "in_stock") throw new Error("Only an in-stock tag can be modified");
    const grossWt = round3(num(p.grossWt) || tag.grossWt);
    const netWt = round3(num(p.netWt) || tag.netWt);
    const tunch = num(p.tunch) || tag.tunch;
    const extraWt = round3(num(p.extraWt));
    if (!(grossWt > 0)) throw new Error("Gross weight must be more than 0");
    if (netWt < 0 || netWt - grossWt > 0.0005) throw new Error("Net weight must be between 0 and gross weight");
    if (tunch < 0 || tunch > 100) throw new Error("Tunch must be between 0 and 100");
    if (extraWt < 0 || extraWt - netWt > 0.0005) throw new Error("Extra weight cannot be more than net weight");
    tag.grossWt = grossWt;
    tag.netWt = netWt;
    tag.tunch = round2(tunch);
    tag.fineWt = fineOf(netWt, tunch);
    tag.extraWt = extraWt;
    if (text(p.stamp)) tag.stamp = text(p.stamp);
    if (text(p.partyName)) tag.partyName = text(p.partyName);
    tag.modifiedAt = new Date().toISOString();
    pushHistory(data, tag, "modify", `Gross ${grossWt.toFixed(3)} · net ${netWt.toFixed(3)} · extra ${extraWt.toFixed(3)}`);
    return;
  }

  if (action === "box_tag_in") {
    const date = dateOf(p.date);
    assertOpen(data, date);
    const tag = data.stockTags.find((t) => t.id === text(p.tagId) || t.tagNo === text(p.tagNo));
    if (!tag) throw new Error("Tag not found");
    if (tag.status !== "in_stock") throw new Error("Only an in-stock tag can go into a box");
    const boxNo = text(p.boxNo);
    if (!boxNo) throw new Error("Box number is required");
    if (tag.boxNo) throw new Error(`Tag ${tag.tagNo} is already in box ${tag.boxNo}`);
    tag.boxNo = boxNo;
    data.boxTagMoves.unshift({
      id: uid("bt"),
      number: nextDoc("BT", data.boxTagMoves),
      boxNo,
      tagId: tag.id,
      tagNo: tag.tagNo,
      side: "in",
      site: text(p.site) || tag.site || "",
      note: text(p.note),
      date,
    });
    pushHistory(data, tag, "box in", `Box ${boxNo}`);
    return;
  }

  if (action === "box_tag_out") {
    const date = dateOf(p.date);
    assertOpen(data, date);
    const tag = data.stockTags.find((t) => t.id === text(p.tagId) || t.tagNo === text(p.tagNo));
    if (!tag) throw new Error("Tag not found");
    const boxNo = text(p.boxNo) || tag.boxNo || "";
    if (!boxNo) throw new Error("Box number is required");
    if ((tag.boxNo || "") !== boxNo) throw new Error(`Tag ${tag.tagNo} is not in box ${boxNo}`);
    tag.boxNo = "";
    data.boxTagMoves.unshift({
      id: uid("bt"),
      number: nextDoc("BT", data.boxTagMoves),
      boxNo,
      tagId: tag.id,
      tagNo: tag.tagNo,
      side: "out",
      site: text(p.site) || tag.site || "",
      note: text(p.note),
      date,
    });
    pushHistory(data, tag, "box out", `Box ${boxNo}`);
    return;
  }

  if (action === "save_clarity_rate") {
    const clarity = text(p.clarity);
    const colour = text(p.colour);
    const size = text(p.size);
    const shape = text(p.shape);
    const rate = round2(num(p.rate));
    if (!clarity) throw new Error("Clarity is required");
    if (!(rate > 0)) throw new Error("Clarity rate must be more than 0");
    const existing = data.clarityRates.find(
      (row) =>
        row.clarity.toLowerCase() === clarity.toLowerCase() &&
        row.colour.toLowerCase() === colour.toLowerCase() &&
        row.size.toLowerCase() === size.toLowerCase() &&
        row.shape.toLowerCase() === shape.toLowerCase(),
    );
    if (existing) existing.rate = rate;
    else data.clarityRates.unshift({ id: uid("cr"), clarity, colour, size, shape, rate });
    return;
  }

  if (action === "save_rapaport_rate") {
    const shape = text(p.shape);
    const colour = text(p.colour);
    const clarity = text(p.clarity);
    const sizeFrom = round3(num(p.sizeFrom));
    const sizeTo = round3(num(p.sizeTo));
    const rate = round2(num(p.rate));
    if (!shape || !colour || !clarity) throw new Error("Shape, colour, and clarity are required");
    if (sizeFrom < 0 || sizeTo < sizeFrom) throw new Error("Size to must be at least size from");
    if (!(rate > 0)) throw new Error("Rapaport rate must be more than 0");
    const existing = data.rapaportRates.find(
      (row) =>
        row.shape.toLowerCase() === shape.toLowerCase() &&
        row.colour.toLowerCase() === colour.toLowerCase() &&
        row.clarity.toLowerCase() === clarity.toLowerCase() &&
        row.sizeFrom === sizeFrom &&
        row.sizeTo === sizeTo,
    );
    if (existing) existing.rate = rate;
    else data.rapaportRates.unshift({ id: uid("rr"), shape, colour, clarity, sizeFrom, sizeTo, rate });
    return;
  }

  if (action === "save_label_print") {
    const copies = Math.round(num(p.copies) || 1);
    if (copies < 1 || copies > 5) throw new Error("Label copies must be between 1 and 5");
    data.settings.labelPrint = {
      shopLine: text(p.shopLine) || data.settings.name || "",
      copies,
      showBarcode: p.showBarcode !== false && p.showBarcode !== "no",
      showHallmark: p.showHallmark !== false && p.showHallmark !== "no",
    };
    return;
  }

  if (action === "post_daily_stock_move") {
    const date = dateOf(p.date);
    assertOpen(data, date);
    const itemName = text(p.itemName);
    const kind = text(p.kind) === "out" ? "out" : "in";
    const netWt = round3(num(p.netWt));
    if (!itemName) throw new Error("Item name is required");
    if (!(netWt > 0)) throw new Error("Daily weight must be more than 0");
    const lot = data.materialLots.find(
      (row) => row.name.toLowerCase() === itemName.toLowerCase() || row.code.toLowerCase() === itemName.toLowerCase(),
    );
    const stone = data.diamondLots.find((row) => row.name.toLowerCase() === itemName.toLowerCase());
    if (lot) {
      const next = kind === "in" ? lot.weight + netWt : lot.weight - netWt;
      if (next < -0.0005) throw new Error(`${lot.name} does not have enough weight`);
      lot.weight = round3(Math.max(0, next));
      lot.updatedAt = todayISO();
    } else if (stone) {
      const next = kind === "in" ? stone.carat + netWt : stone.carat - netWt;
      if (next < -0.0005) throw new Error(`${stone.name} does not have enough carat`);
      stone.carat = round3(Math.max(0, next));
      stone.value = round2(stone.carat * stone.rate);
    }
    data.dailyStockMoves.unshift({
      id: uid("ds"),
      number: nextDoc("DI", data.dailyStockMoves),
      itemName,
      kind,
      netWt,
      note: text(p.note),
      date,
    });
    return;
  }

  if (action === "close_tag_day") {
    const date = dateOf(p.date);
    if (data.tagDayCloses.some((row) => row.date === date)) throw new Error(`Tag day ${date} is already closed`);
    const tags = data.stockTags;
    data.tagDayCloses.unshift({
      id: uid("td"),
      date,
      inStock: tags.filter((tag) => tag.status === "in_stock").length,
      issued: tags.filter((tag) => tag.status === "issued").length,
      sold: tags.filter((tag) => tag.status === "sold").length,
      melted: tags.filter((tag) => tag.status === "melted").length,
      fineWt: round3(tags.filter((tag) => tag.status === "in_stock").reduce((sum, tag) => sum + tag.fineWt, 0)),
      at: new Date().toISOString(),
    });
    return;
  }

  if (action === "save_sauda") {
    ensureAccounts(data);
    const party = data.accountParties.find((x) => x.id === text(p.partyId));
    if (!party) throw new Error("Choose a party");
    const weight = round3(num(p.weight));
    const tunch = num(p.tunch);
    const rate = round2(num(p.rate));
    if (!(weight > 0)) throw new Error("Sauda weight must be more than 0");
    if (tunch <= 0 || tunch > 100) throw new Error("Tunch must be between 0 and 100");
    if (rate < 0) throw new Error("Rate cannot be negative");
    const fineWt = fineOf(weight, tunch);
    data.pendingSaudas.unshift({
      id: uid("sa"),
      number: `SD-${String(data.pendingSaudas.length + 1).padStart(4, "0")}`,
      partyId: party.id,
      partyName: party.name,
      metal: text(p.metal) || "gold",
      weight,
      pendingWt: weight,
      tunch,
      fineWt,
      rate,
      amount: round2(fineWt * rate),
      side: text(p.side) === "sell" ? "sell" : "buy",
      status: "pending",
      createdAt: todayISO(),
    });
    return;
  }

  if (action === "settle_sauda") {
    const sauda = data.pendingSaudas.find((s) => s.id === text(p.id));
    if (!sauda) throw new Error("Sauda not found");
    if (sauda.status === "settled") throw new Error("This sauda is already settled");
    const weight = round3(num(p.weight) || sauda.pendingWt);
    if (!(weight > 0)) throw new Error("Settle weight must be more than 0");
    if (weight - sauda.pendingWt > 0.0005) throw new Error(`Only ${sauda.pendingWt} g is still pending`);
    postBullion(data, {
      side: sauda.side === "sell" ? "sale" : "purchase",
      partyId: sauda.partyId,
      partyName: sauda.partyName,
      metal: sauda.metal,
      lotId: text(p.lotId),
      grossWt: weight,
      lessWt: 0,
      tunch: sauda.tunch,
      rate: sauda.rate,
      saudaId: sauda.id,
    });
    sauda.pendingWt = round3(sauda.pendingWt - weight);
    sauda.status = sauda.pendingWt <= 0.0005 ? "settled" : "partial";
    return;
  }

  if (action === "post_bullion") {
    postBullion(data, {
      side: text(p.side) === "sale" ? "sale" : "purchase",
      partyId: text(p.partyId),
      partyName: text(p.partyName),
      metal: text(p.metal) || "gold",
      lotId: text(p.lotId),
      grossWt: num(p.grossWt),
      lessWt: num(p.lessWt),
      tunch: num(p.tunch),
      rate: num(p.rate),
    });
    return;
  }

  if (action === "save_bullion_name") {
    ensureStock(data);
    data.bullionNames = data.bullionNames || [];
    const name = text(p.name);
    const metal = text(p.metal) || "gold";
    if (!name) throw new Error("Bullion name is required");
    if (data.bullionNames.some((row) => row.active !== false && row.name.toLowerCase() === name.toLowerCase())) {
      throw new Error("This bullion name is already saved");
    }
    data.bullionNames.unshift({ id: uid("bn"), name, metal, active: true });
    return;
  }

  if (action === "post_naam_jama") {
    ensureStock(data);
    ensureAccounts(data);
    data.naamJamas = data.naamJamas || [];
    const party = data.accountParties.find((row) => row.id === text(p.partyId));
    if (!party) throw new Error("Choose a party");
    const side = text(p.side) === "jama" ? "jama" : "naam";
    const metal = text(p.metal) || "gold";
    const weight = round3(num(p.weight));
    const tunch = num(p.tunch);
    if (!(weight > 0)) throw new Error("Weight must be more than 0");
    if (tunch <= 0 || tunch > 100) throw new Error("Tunch must be between 0 and 100");
    const fineWt = fineOf(weight, tunch);
    const silver = metal.toLowerCase().includes("silver");
    if (side === "naam") {
      if (silver) party.fineSilver = round3(party.fineSilver + fineWt);
      else party.fineGold = round3(party.fineGold + fineWt);
    } else {
      if (silver) party.fineSilver = round3(party.fineSilver - fineWt);
      else party.fineGold = round3(party.fineGold - fineWt);
    }
    data.partyBalances = data.partyBalances || [];
    const balance = data.partyBalances.find((row) => row.name.toLowerCase() === party.name.toLowerCase());
    if (balance) balance.metalDue = round3(party.fineGold + party.fineSilver);
    data.naamJamas.unshift({
      id: uid("nj"),
      number: `NJ-${String(data.naamJamas.length + 1).padStart(4, "0")}`,
      partyId: party.id,
      partyName: party.name,
      metal,
      side,
      weight,
      tunch,
      fineWt,
      date: text(p.date) || todayISO(),
      note: text(p.note),
    });
    return;
  }

  throw new Error(`Unknown stock action: ${action}`);
}
