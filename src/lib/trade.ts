import { addToLot, takeFromLot } from "./material-stock";
import { todayISO, uid } from "./money";
import { ensureAccounts, ensureParty } from "./accounts";
import { designMatches, ensureStock } from "./stock";
import type { Bag, CustomerOrder, PurchaseOrder, StoreData, TradeMember, User } from "./types";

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

export const TRADE_ACTIONS = new Set([
  "save_trade_member",
  "save_customer_order",
  "order_to_po",
  "generate_order_bags",
  "set_order_status",
  "post_wholesale",
  "post_retail_sale",
  "return_retail_sale",
]);

export function ensureTrade(data: StoreData) {
  data.tradeMembers = data.tradeMembers || [];
  data.customerOrders = data.customerOrders || [];
  data.wholesaleMoves = data.wholesaleMoves || [];
  data.retailSales = data.retailSales || [];
  ensureAccounts(data);
  if (data.tradeMembers.length || data.settings?.orgBlank) return;

  const seeds: { id: string; name: string; phone: string; kind: TradeMember["kind"]; city: string }[] = [
    { id: "tm-priya", name: "Priya Sharma", phone: "9876500001", kind: "retail", city: "Mathura" },
    { id: "tm-amit", name: "Amit Verma Wholesale", phone: "9876500002", kind: "wholesaler", city: "Mathura" },
    { id: "tm-nr", name: "A- NR. JEWELLER", phone: "9811100001", kind: "customer", city: "" },
  ];
  for (const seed of seeds) {
    const party = ensureParty(data, seed.name, seed.kind === "wholesaler" ? "SUNDRY DEBTORS" : "RETAIL");
    if (seed.phone && !party.mobile) party.mobile = seed.phone;
    data.tradeMembers.push({
      id: seed.id,
      code: seed.id.replace("tm-", "MB-").toUpperCase(),
      name: seed.name,
      phone: seed.phone,
      partyId: party.id,
      partyName: party.name,
      kind: seed.kind,
      city: seed.city,
      active: true,
      createdAt: todayISO(),
    });
  }
}

function memberOf(data: StoreData, id: string) {
  const member = data.tradeMembers.find((m) => m.id === id);
  if (!member) throw new Error("Choose a member");
  if (!member.active) throw new Error("This member is inactive");
  return member;
}

function partyOf(data: StoreData, member: TradeMember) {
  ensureAccounts(data);
  const party = data.accountParties.find((p) => p.id === member.partyId) || ensureParty(data, member.name, "RETAIL");
  member.partyId = party.id;
  member.partyName = party.name;
  return party;
}

function syncBalance(data: StoreData, partyName: string, amountDue: number, fineGold: number, fineSilver: number) {
  data.partyBalances = data.partyBalances || [];
  const row = data.partyBalances.find((p) => p.name.toLowerCase() === partyName.toLowerCase());
  if (!row) return;
  row.amountDue = round2(Math.abs(amountDue));
  row.metalDue = round3(fineGold + fineSilver);
}

function designCodeFor(data: StoreData, styleNo: string) {
  ensureStock(data);
  const key = styleNo.toLowerCase();
  const design = data.stockDesigns.find(
    (d) => d.styleNo.toLowerCase() === key || d.code.toLowerCase() === key || d.name.toLowerCase() === key,
  );
  return design?.code || styleNo;
}

function makeBags(data: StoreData, po: PurchaseOrder) {
  const deptId = data.departments[0]?.id || "";
  const bagTypeId = data.bagTypes[0]?.id;
  const created: string[] = [];
  for (const line of po.lines) {
    if (line.bagId && data.bags.some((b) => b.id === line.bagId)) {
      created.push(line.bagId);
      continue;
    }
    const bag: Bag = {
      id: uid("bg"),
      bagNo: String(5700 + data.bags.length + 1),
      poId: po.id,
      poLineId: line.id,
      orderNo: po.orderNo,
      styleNo: line.styleNo,
      clientName: po.clientName,
      category: line.category,
      bagTypeId,
      departmentId: deptId,
      employeeName: "",
      stampInstruction: line.stampInstruction || "ORDER",
      bQty: line.qty,
      goldQty: line.metal,
      grossWt: line.metalWeights?.grossWt || 0,
      netWtB: line.metalWeights?.netWtB || line.metalWeights?.netWt || 0,
      pureWt: line.metalWeights?.pureWt || 0,
      diaPcs: line.diamond?.pcs || 0,
      diaWt: line.diamond?.wt || 0,
      csPcs: 0,
      csWt: 0,
      status: "active",
      repairing: false,
      unacknowledged: true,
      watchList: false,
      notes: line.notes || "",
      lastProcessDays: 0,
      pipelineStage: "cad_wax",
      metalCost: round2((line.metalWeights?.pureWt || 0) * 5430),
      stoneCost: round2((line.diamond?.wt || 0) * 48000),
      labourCost: 2800,
      estimatedCost: 0,
      createdAt: todayISO(),
    };
    bag.estimatedCost = round2((bag.metalCost || 0) + (bag.stoneCost || 0) + (bag.labourCost || 0));
    data.bags.unshift(bag);
    line.bagId = bag.id;
    created.push(bag.id);
  }
  po.status = "in_process";
  return created;
}

export function applyTradeAction(data: StoreData, action: string, p: Record<string, unknown>, user?: User | null) {
  ensureTrade(data);
  ensureStock(data);
  void user;

  if (action === "save_trade_member") {
    const name = text(p.name);
    if (!name) throw new Error("Member name is required");
    const kind = text(p.kind);
    const memberKind: TradeMember["kind"] = kind === "wholesaler" || kind === "retail" ? kind : "customer";
    const party = p.partyId
      ? data.accountParties.find((x) => x.id === text(p.partyId))
      : ensureParty(data, name, memberKind === "retail" ? "RETAIL" : "SUNDRY DEBTORS");
    if (!party) throw new Error("Account party not found");
    const phone = text(p.phone);
    if (phone) party.mobile = phone;
    const row: TradeMember = {
      id: text(p.id) || uid("tm"),
      code: text(p.code) || `MB-${String(data.tradeMembers.length + 1).padStart(3, "0")}`,
      name,
      phone,
      partyId: party.id,
      partyName: party.name,
      kind: memberKind,
      city: text(p.city),
      active: p.active !== false,
      createdAt: todayISO(),
    };
    const idx = data.tradeMembers.findIndex((m) => m.id === row.id);
    if (idx >= 0) data.tradeMembers[idx] = { ...data.tradeMembers[idx], ...row, createdAt: data.tradeMembers[idx].createdAt };
    else {
      if (data.tradeMembers.some((m) => m.name.toLowerCase() === name.toLowerCase())) throw new Error("Member name already exists");
      data.tradeMembers.unshift(row);
    }
    if (!data.customers.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      data.customers.unshift({
        id: uid("cu"),
        name,
        phone,
        loyaltyPoints: 0,
        notes: `Trade member ${row.code}`,
        branchId: data.branches[0]?.id || "",
        pricing: {},
        createdAt: todayISO(),
      });
    }
    return;
  }

  if (action === "save_customer_order") {
    const member = memberOf(data, text(p.memberId));
    const styleNo = text(p.styleNo);
    if (!styleNo) throw new Error("Style is required");
    if (!designMatches(data, styleNo)) throw new Error("Style must match a design or style master");
    const qty = Math.max(0, Math.round(num(p.qty)));
    if (qty < 1) throw new Error("Quantity must be at least 1");
    const grossWt = round3(num(p.grossWt));
    const netWt = round3(num(p.netWt) || grossWt);
    const tunch = num(p.tunch);
    if (grossWt < 0 || netWt < 0) throw new Error("Weight cannot be negative");
    if (netWt - grossWt > 0.0005) throw new Error("Net weight cannot be more than gross weight");
    if (tunch <= 0 || tunch > 100) throw new Error("Tunch must be between 0 and 100");
    const advance = round2(num(p.advance));
    const amount = round2(num(p.amount));
    if (advance < 0 || amount < 0) throw new Error("Amount cannot be negative");
    const sundryRow = text(p.sundryId) ? (data.billSundries || []).find((row) => row.id === text(p.sundryId) && row.active) : undefined;
    if (text(p.sundryId) && !sundryRow) throw new Error("Order sundry not found");
    if (sundryRow?.appliesTo && sundryRow.appliesTo !== "order") throw new Error("This sundry is not an order sundry");
    const sundryExtra = sundryRow ? round2(sundryRow.amount + (amount * sundryRow.percent) / 100) : 0;
    const charged = sundryRow?.kind === "discount" ? round2(amount - sundryExtra) : round2(amount + sundryExtra);
    if (charged < 0) throw new Error("Order amount after sundry cannot be negative");
    if (advance - charged > 0.009 && charged > 0) throw new Error("Advance cannot be more than the order amount");
    if (advance - amount > 0.009 && amount > 0 && !sundryRow) throw new Error("Advance cannot be more than the order amount");
    const party = partyOf(data, member);
    if (advance > 0) {
      party.amountDue = round2(party.amountDue - advance);
      syncBalance(data, party.name, party.amountDue, party.fineGold, party.fineSilver);
    }
    const order: CustomerOrder = {
      id: uid("co"),
      orderNo: `CO-${String(data.customerOrders.length + 1).padStart(4, "0")}`,
      memberId: member.id,
      memberName: member.name,
      partyId: party.id,
      styleNo,
      designCode: designCodeFor(data, styleNo),
      qty,
      metal: text(p.metal) || "gold",
      grossWt,
      netWt,
      tunch,
      fineWt: fineOf(netWt, tunch),
      dueDate: text(p.dueDate) || todayISO(),
      advance,
      amount: charged,
      sundry: sundryRow ? sundryExtra : 0,
      source: text(p.source) === "web" ? "web" : "shop",
      poId: "",
      poNo: "",
      bagIds: [],
      status: "open",
      note: text(p.note),
      createdAt: todayISO(),
    };
    data.customerOrders.unshift(order);
    return;
  }

  if (action === "order_to_po") {
    const order = data.customerOrders.find((o) => o.id === text(p.id));
    if (!order) throw new Error("Order not found");
    if (order.status === "cancelled") throw new Error("A cancelled order cannot become a product order");
    if (order.poId && data.purchaseOrders.some((po) => po.id === order.poId)) throw new Error("This order already has a product order");
    const po: PurchaseOrder = {
      id: uid("po"),
      orderNo: `PO${String(data.purchaseOrders.length + 7800)}/1`,
      clientName: order.memberName,
      customerId: order.memberId,
      orderDate: todayISO(),
      remarks: `Customer order ${order.orderNo}${order.note ? ` · ${order.note}` : ""}`,
      status: "pending",
      branchId: data.branches[0]?.id || "",
      lines: [
        {
          id: uid("pl"),
          styleNo: order.styleNo,
          category: "Order",
          qty: order.qty,
          metal: order.metal,
          color: "",
          priority: "normal",
          stockType: "order",
          stampInstruction: "ORDER",
          diamond: { pcs: 0, wt: 0, amount: 0 },
          clientDiamond: { pcs: 0, wt: 0, amount: 0 },
          metalWeights: {
            tagWt: 0,
            grossWt: order.grossWt,
            netWt: order.netWt,
            netWtB: order.netWt,
            netWtNb: 0,
            pureWt: order.fineWt,
            pureWtB: order.fineWt,
            lossWt: 0,
            pureLoss: 0,
          },
          notes: order.orderNo,
        },
      ],
      documents: [],
      createdAt: todayISO(),
    };
    data.purchaseOrders.unshift(po);
    order.poId = po.id;
    order.poNo = po.orderNo;
    return;
  }

  if (action === "generate_order_bags") {
    const order = data.customerOrders.find((o) => o.id === text(p.id));
    if (!order) throw new Error("Order not found");
    if (order.status === "cancelled") throw new Error("A cancelled order cannot generate bags");
    if (!order.poId) throw new Error("Create the product order first");
    const po = data.purchaseOrders.find((x) => x.id === order.poId);
    if (!po) throw new Error("Linked product order is missing");
    order.bagIds = makeBags(data, po);
    order.status = "in_production";
    return;
  }

  if (action === "set_order_status") {
    const order = data.customerOrders.find((o) => o.id === text(p.id));
    if (!order) throw new Error("Order not found");
    const status = text(p.status);
    if (!["open", "in_production", "ready", "delivered", "cancelled"].includes(status)) throw new Error("Choose an order status");
    if (order.status === "delivered" && status !== "delivered") throw new Error("A delivered order stays delivered");
    if (status === "cancelled" && order.bagIds.length) {
      const open = data.bags.filter((b) => order.bagIds.includes(b.id) && b.status !== "cancelled" && b.status !== "done");
      if (open.length) throw new Error("Cancel or finish the linked bags before cancelling this order");
    }
    order.status = status as CustomerOrder["status"];
    return;
  }

  if (action === "post_wholesale") {
    const member = memberOf(data, text(p.memberId));
    const party = partyOf(data, member);
    const side = text(p.side) === "receive" ? "receive" : "issue";
    const grossWt = round3(num(p.grossWt));
    const lessWt = round3(Math.max(0, num(p.lessWt)));
    const tunch = num(p.tunch);
    const rate = round2(num(p.rate));
    if (!(grossWt > 0)) throw new Error("Gross weight must be more than 0");
    if (lessWt - grossWt > 0.0005) throw new Error("Less weight cannot be more than gross weight");
    const netWt = round3(grossWt - lessWt);
    if (!(netWt > 0)) throw new Error("Net weight must be more than 0");
    if (tunch <= 0 || tunch > 100) throw new Error("Tunch must be between 0 and 100");
    if (rate < 0) throw new Error("Rate cannot be negative");
    const fineWt = fineOf(netWt, tunch);
    const metal = text(p.metal) || "gold";
    const silver = metal.toLowerCase().includes("silver");

    let lot = text(p.lotId) ? data.materialLots.find((l) => l.id === text(p.lotId)) : undefined;
    if (text(p.lotId) && !lot) throw new Error("Material lot not found");
    if (!lot) lot = data.materialLots.find((l) => !l.mergedInto && l.type === "metal");
    if (!lot) throw new Error("No metal lot is available");
    if (side === "issue" && !lot.rawMaterialId && lot.weight + 0.0005 < grossWt) throw new Error(`Lot has only ${lot.weight} g`);
    if (lot.rawMaterialId && lot.unit !== "g") throw new Error(`Lot ${lot.code} is kept in ${lot.unit}, not g. Choose a gram lot.`);

    const openFine = data.wholesaleMoves
      .filter((m) => m.memberId === member.id && (silver ? m.metal.toLowerCase().includes("silver") : !m.metal.toLowerCase().includes("silver")))
      .reduce((sum, m) => sum + (m.side === "issue" ? m.fineWt : -m.fineWt), 0);
    if (side === "receive" && fineWt - openFine > 0.0005) {
      throw new Error(`Only ${round3(Math.max(0, openFine))} g fine is still issued to this member`);
    }

    if (side === "issue") takeFromLot(data, lot, grossWt, 0, { confirm: p.confirmMinus === true, legacy: "negative" });
    else {
      addToLot(data, lot, grossWt, 0);
    }
    data.materialTxns.unshift({
      id: uid("mt"),
      lotId: lot.id,
      kind: side === "issue" ? "out" : "in",
      qty: 0,
      weight: grossWt,
      note: `Wholesale ${side} · ${member.name}`,
      at: new Date().toISOString(),
      userId: "",
    });

    const amount = round2(fineWt * rate);
    if (side === "issue") {
      if (silver) party.fineSilver = round3(party.fineSilver + fineWt);
      else party.fineGold = round3(party.fineGold + fineWt);
      party.amountDue = round2(party.amountDue + amount);
    } else {
      if (silver) party.fineSilver = round3(party.fineSilver - fineWt);
      else party.fineGold = round3(party.fineGold - fineWt);
      party.amountDue = round2(party.amountDue - amount);
    }
    syncBalance(data, party.name, party.amountDue, party.fineGold, party.fineSilver);

    data.wholesaleMoves.unshift({
      id: uid("wm"),
      number: `WS-${String(data.wholesaleMoves.length + 1).padStart(4, "0")}`,
      side,
      memberId: member.id,
      memberName: member.name,
      partyId: party.id,
      metal,
      grossWt,
      lessWt,
      netWt,
      tunch,
      fineWt,
      rate,
      amount,
      lotId: lot.id,
      note: text(p.note),
      at: new Date().toISOString(),
    });
    data.wholesaleEntries = data.wholesaleEntries || [];
    data.wholesaleEntries.unshift({
      id: uid("we"),
      type: side === "issue" ? "sale" : "metal_receipt",
      partyId: party.id,
      branchId: data.branches[0]?.id || "",
      metal: silver ? "silver" : "gold",
      weight: grossWt,
      tunch,
      fine: fineWt,
      rate,
      wastagePercent: 0,
      labour: 0,
      amount,
      note: `Wholesale ${side} · ${member.name}`,
      createdAt: todayISO(),
    });
    return;
  }

  if (action === "post_retail_sale") {
    const member = memberOf(data, text(p.memberId));
    const party = partyOf(data, member);
    const piece = data.jewelryPieces.find((x) => x.id === text(p.pieceId));
    if (!piece) throw new Error("Choose a finished piece");
    if (piece.status !== "stock") throw new Error("Only stock pieces can be sold");
    const amount = round2(num(p.amount) || piece.amount);
    const received = round2(num(p.received));
    if (!(amount > 0)) throw new Error("Sale amount must be more than 0");
    if (received < 0) throw new Error("Received amount cannot be negative");
    if (received - amount > 0.009) throw new Error("Received amount cannot be more than the sale amount");

    piece.status = "sold";
    piece.partyName = member.name;
    piece.amount = amount;
    const tag = data.stockTags.find((t) => t.tagNo === piece.tagNo || (piece.bagId && t.bagId === piece.bagId));
    if (tag) {
      tag.status = "sold";
      tag.partyName = member.name;
    }
    data.jewelryTxns.unshift({
      id: uid("jt"),
      kind: "sale",
      pieceId: piece.id,
      tagNo: piece.tagNo,
      partyName: member.name,
      metal: piece.metal,
      grossWt: piece.grossWt,
      amount,
      note: `Retail sale · ${member.name}`,
      at: new Date().toISOString(),
      userId: user?.id || "",
      userName: user?.name || "User",
    });
    party.amountDue = round2(party.amountDue + (amount - received));
    syncBalance(data, party.name, party.amountDue, party.fineGold, party.fineSilver);
    data.retailSales.unshift({
      id: uid("rs"),
      number: `RS-${String(data.retailSales.length + 1).padStart(4, "0")}`,
      memberId: member.id,
      memberName: member.name,
      partyId: party.id,
      pieceId: piece.id,
      tagNo: piece.tagNo,
      styleNo: piece.styleNo,
      bagNo: piece.bagNo || "",
      grossWt: piece.grossWt,
      netWt: piece.netWt,
      fineWt: piece.pureWt,
      amount,
      received,
      status: "sold",
      at: new Date().toISOString(),
    });
    return;
  }

  if (action === "return_retail_sale") {
    const sale = data.retailSales.find((s) => s.id === text(p.id));
    if (!sale) throw new Error("Sale not found");
    if (sale.status === "returned") throw new Error("This sale is already returned");
    const piece = data.jewelryPieces.find((x) => x.id === sale.pieceId);
    if (piece) {
      piece.status = "stock";
      piece.acknowledged = true;
    }
    const tag = data.stockTags.find((t) => t.tagNo === sale.tagNo);
    if (tag && tag.status === "sold") tag.status = "in_stock";
    const party = data.accountParties.find((x) => x.id === sale.partyId);
    if (party) {
      party.amountDue = round2(party.amountDue - (sale.amount - sale.received));
      syncBalance(data, party.name, party.amountDue, party.fineGold, party.fineSilver);
    }
    if (piece) {
      data.jewelryTxns.unshift({
        id: uid("jt"),
        kind: "sale_return",
        pieceId: piece.id,
        tagNo: piece.tagNo,
        partyName: sale.memberName,
        metal: piece.metal,
        grossWt: piece.grossWt,
        amount: sale.amount,
        note: `Sale return · ${sale.number}`,
        at: new Date().toISOString(),
        userId: user?.id || "",
        userName: user?.name || "User",
      });
    }
    sale.status = "returned";
    return;
  }

  throw new Error(`Unknown trade action: ${action}`);
}
