import { todayISO, uid } from "./money";
import { readAppFile, saveAppFile } from "./app-files";
import { takeVoucherNumber } from "./books";
import type { AccountParty, AccountVoucher, StoreData, User } from "./types";

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const round3 = (n: number) => Math.round((n + Number.EPSILON) * 1000) / 1000;

function num(v: unknown) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function text(v: unknown) {
  return String(v ?? "").trim();
}

function dateOf(v: unknown) {
  const raw = text(v);
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  return todayISO();
}

function fineOf(netWt: number, tunch: number) {
  return round3((Math.max(0, netWt) * Math.max(0, tunch)) / 100);
}

const COLLECTIONS = [
  "purchaseReturns",
  "cashSales",
  "estimates",
  "oldGoldExchanges",
  "subAccounts",
  "subAccountEntries",
  "partyRates",
  "cheques",
  "bankReconciles",
  "diamondMasters",
  "diamondLots",
  "approvalStocks",
  "stockJournals",
  "girviTransfers",
  "hindiDates",
  "girviLosses",
  "onlineKittyGroups",
  "onlineKittyMembers",
  "onlineKittyPays",
  "badlaEntries",
  "mcxSaudas",
  "mcxClearings",
  "dailyBhavs",
  "dailySheets",
  "gstrSnapshots",
  "taxDeductions",
  "statementRuns",
  "dayCloses",
  "yearCloses",
  "backupFiles",
  "reminders",
  "todoItems",
  "catalogueGroups",
  "catalogueItems",
  "currencies",
  "currencyBooks",
] as const;

export function ensureMissing(data: StoreData) {
  const bag = data as unknown as Record<string, unknown>;
  for (const key of COLLECTIONS) {
    if (!Array.isArray(bag[key])) bag[key] = [];
  }
  if (data.settings) {
    data.settings.closedDays = data.settings.closedDays || [];
    data.settings.closedYears = data.settings.closedYears || [];
  }
}

export const MISSING_ACTIONS = new Set([
  "return_gst_purchase",
  "post_cash_sale",
  "save_estimate",
  "convert_estimate",
  "post_old_gold",
  "save_sub_account",
  "post_sub_account",
  "save_party_rate",
  "set_credit_limit",
  "save_cheque",
  "clear_cheque",
  "bounce_cheque",
  "reconcile_bank",
  "save_diamond_master",
  "save_diamond_lot",
  "issue_approval",
  "return_approval",
  "post_stock_journal",
  "transfer_girvi",
  "return_girvi_transfer",
  "import_hindi_date",
  "open_girvi",
  "lose_girvi",
  "save_online_kitty_group",
  "join_online_kitty",
  "pay_online_kitty",
  "save_badla",
  "settle_badla",
  "save_mcx_sauda",
  "clear_mcx_sauda",
  "delete_mcx_clearing",
  "save_mcx_rates",
  "save_daily_bhav",
  "save_daily_sheet",
  "save_gstr",
  "post_tax_deduction",
  "save_statement",
  "set_freeze_date",
  "close_day",
  "close_year",
  "make_backup",
  "restore_backup",
  "save_reminder",
  "done_reminder",
  "save_todo",
  "done_todo",
  "save_message_setup",
  "queue_message",
  "mark_message_sent",
  "save_catalogue_group",
  "save_catalogue_item",
  "save_currency",
  "post_currency",
]);

function syncBalance(data: StoreData, party: AccountParty) {
  data.partyBalances = data.partyBalances || [];
  const row = data.partyBalances.find((p) => p.name.toLowerCase() === party.name.toLowerCase());
  if (!row) return;
  row.amountDue = round2(Math.abs(party.amountDue));
  row.metalDue = round3(party.fineGold + party.fineSilver);
}

function partyById(data: StoreData, id: string) {
  const party = data.accountParties.find((p) => p.id === id);
  if (!party) throw new Error("Choose a party");
  if (!party.active) throw new Error("This party is inactive");
  return party;
}

function assertPeriod(data: StoreData, date: string) {
  const freeze = data.settings.freezeDate || "";
  if (freeze && date <= freeze) throw new Error(`Date ${date} is frozen`);
  if ((data.settings.closedDays || []).includes(date)) throw new Error(`Day ${date} is closed`);
  const year = date.slice(0, 4);
  if ((data.settings.closedYears || []).includes(year)) throw new Error(`Year ${year} is closed`);
}

function checkCredit(party: AccountParty, extra: number) {
  const limit = party.creditLimit || 0;
  if (limit > 0 && party.amountDue + extra - limit > 0.009) {
    throw new Error(`${party.name} is over the credit limit`);
  }
}

function pushBook(
  data: StoreData,
  input: {
    book: "cash" | "bank";
    kind: "receipt" | "payment";
    party: AccountParty;
    amount: number;
    source: string;
    sourceId: string;
    note: string;
    userName: string;
    date: string;
  },
) {
  if (!(input.amount > 0)) return;
  const voucher: AccountVoucher = {
    id: uid("av"),
    number: `AV-${String(data.accountVouchers.length + 1).padStart(4, "0")}`,
    book: input.book,
    kind: input.kind,
    partyId: input.party.id,
    partyName: input.party.name,
    contraPartyId: "",
    contraPartyName: "",
    side: input.kind === "receipt" ? "debit" : "credit",
    amount: round2(input.amount),
    fineGold: 0,
    fineSilver: 0,
    metal: "",
    grossWt: 0,
    tunch: 0,
    bagId: "",
    bagNo: "",
    jobCardId: "",
    jobNo: "",
    source: input.source,
    sourceId: input.sourceId,
    note: input.note,
    at: `${input.date}T12:00:00.000Z`,
    userName: input.userName,
  };
  data.accountVouchers.unshift(voucher);
}

function nextNo(prefix: string, count: number) {
  return `${prefix}-${String(count + 1).padStart(4, "0")}`;
}

function taxOf(taxable: number, gstRate: number, place: "intra" | "inter") {
  const tax = round2((taxable * gstRate) / 100);
  const cgst = place === "intra" ? round2(tax / 2) : 0;
  const sgst = place === "intra" ? round2(tax - cgst) : 0;
  const igst = place === "inter" ? tax : 0;
  const raw = round2(taxable + cgst + sgst + igst);
  const grandTotal = Math.round(raw);
  return { cgst, sgst, igst, grandTotal };
}

function bankBalance(data: StoreData) {
  return round2(
    (data.accountVouchers || [])
      .filter((v) => v.book === "bank")
      .reduce((sum, v) => sum + (v.kind === "receipt" || v.side === "debit" ? v.amount : -v.amount), 0),
  );
}

function cashBalance(data: StoreData) {
  return round2(
    (data.accountVouchers || [])
      .filter((v) => v.book === "cash" || v.book === "bank")
      .reduce((sum, v) => {
        const inward = v.kind === "receipt" || (v.kind === "contra" && v.side === "debit");
        return sum + (inward ? v.amount : -v.amount);
      }, 0),
  );
}

export function applyMissingAction(data: StoreData, action: string, p: Record<string, unknown>, user?: User | null) {
  ensureMissing(data);
  const userName = user?.name || "User";
  const date = dateOf(p.date);

  if (action === "return_gst_purchase") {
    assertPeriod(data, date);
    const doc = data.gstDocs.find((d) => d.id === text(p.id) || d.number === text(p.number));
    if (!doc) throw new Error("Purchase not found");
    if (doc.kind !== "purchase") throw new Error("Only a purchase can be returned here");
    if (doc.status !== "posted") throw new Error("Only a posted purchase can be returned");
    const party = partyById(data, doc.partyId);
    party.amountDue = round2(party.amountDue + doc.unpaid);
    syncBalance(data, party);
    if (doc.lotId && doc.netWt > 0) {
      const lot = data.materialLots.find((l) => l.id === doc.lotId);
      if (lot) {
        if (lot.weight + 0.0005 < doc.netWt) throw new Error("Lot weight is less than the purchase return");
        lot.weight = round3(lot.weight - doc.netWt);
        lot.updatedAt = todayISO();
      }
    }
    const row = {
      id: uid("pr"),
      number: nextNo("PR", data.purchaseReturns.length),
      gstId: doc.id,
      gstNo: doc.number,
      partyName: doc.partyName,
      amount: doc.grandTotal,
      netWt: doc.netWt,
      date,
    };
    data.purchaseReturns.unshift(row);
    pushBook(data, {
      book: "cash",
      kind: "receipt",
      party,
      amount: doc.paid,
      source: "purchase_return",
      sourceId: row.id,
      note: `Purchase return · ${doc.number}`,
      userName,
      date,
    });
    doc.status = "returned";
    return;
  }

  if (action === "post_cash_sale") {
    assertPeriod(data, date);
    const party = partyById(data, text(p.partyId));
    const description = text(p.description) || "Cash sale";
    let taxable = round2(num(p.taxable));
    const gstRate = num(p.gstRate);
    const place = text(p.place) === "inter" ? "inter" : "intra";
    if (p.usePartyRate) {
      const rate = data.partyRates.find((r) => r.partyName.toLowerCase() === party.name.toLowerCase());
      if (rate && rate.rate > 0) taxable = round2(rate.rate * Math.max(1, num(p.qty) || 1) + rate.labour);
    }
    if (!(taxable > 0)) throw new Error("Taxable amount must be more than 0");
    if (gstRate < 0 || gstRate > 28) throw new Error("GST rate must be between 0 and 28");
    const tax = taxOf(taxable, gstRate, place);
    const oldNet = round3(num(p.oldGoldNet));
    const oldTunch = num(p.oldGoldTunch);
    const oldRate = num(p.oldGoldRate);
    let oldGoldValue = 0;
    if (oldNet > 0) {
      if (oldTunch < 0 || oldTunch > 100) throw new Error("Old gold tunch must be between 0 and 100");
      if (!(oldRate > 0)) throw new Error("Old gold rate must be more than 0");
      oldGoldValue = round2(fineOf(oldNet, oldTunch) * oldRate);
      if (oldGoldValue - tax.grandTotal > 0.009) throw new Error("Old gold value cannot be more than the bill");
    }
    checkCredit(party, 0);
    if ((party.creditDays || 0) > 0) {
      const overdue = data.gstDocs.find((d) => {
        if (d.partyId !== party.id || d.kind !== "sale" || d.status !== "posted" || !(d.unpaid > 0)) return false;
        const age = Math.floor((Date.parse(todayISO()) - Date.parse(d.date)) / 86400000);
        return age > (party.creditDays || 0);
      });
      if (overdue) throw new Error(`${party.name} has a bill older than the credit days`);
    }
    const received = round2(tax.grandTotal - oldGoldValue);
    const tagNo = text(p.tagNo);
    if (tagNo) {
      const tag = data.stockTags.find((t) => t.tagNo === tagNo || t.id === tagNo);
      if (!tag) throw new Error("Tag not found");
      if (tag.status !== "in_stock") throw new Error("Only an in-stock tag can be sold");
      tag.status = "sold";
      tag.partyName = party.name;
    }
    const sale = {
      id: uid("cs"),
      number: nextNo("CS", data.cashSales.length),
      partyId: party.id,
      partyName: party.name,
      description,
      taxable,
      gstRate,
      cgst: tax.cgst,
      sgst: tax.sgst,
      igst: tax.igst,
      grandTotal: tax.grandTotal,
      oldGoldValue,
      received,
      tagNo,
      place: place as "intra" | "inter",
      date,
      status: "posted" as const,
    };
    data.cashSales.unshift(sale);
    if (oldNet > 0) {
      data.oldGoldExchanges.unshift({
        id: uid("og"),
        number: nextNo("OG", data.oldGoldExchanges.length),
        partyId: party.id,
        partyName: party.name,
        metal: text(p.oldGoldMetal) === "silver" ? "silver" : "gold",
        netWt: oldNet,
        tunch: oldTunch,
        fineWt: fineOf(oldNet, oldTunch),
        rate: oldRate,
        value: oldGoldValue,
        gstNo: sale.number,
        date,
      });
    }
    pushBook(data, {
      book: "cash",
      kind: "receipt",
      party,
      amount: received,
      source: "cash_sale",
      sourceId: sale.id,
      note: `Cash sale · ${sale.number}`,
      userName,
      date,
    });
    return;
  }

  if (action === "save_estimate") {
    const party = partyById(data, text(p.partyId));
    const amount = round2(num(p.amount));
    if (!(amount > 0)) throw new Error("Estimate amount must be more than 0");
    data.estimates.unshift({
      id: uid("es"),
      number: nextNo("ES", data.estimates.length),
      partyId: party.id,
      partyName: party.name,
      description: text(p.description) || "Estimate",
      amount,
      validUntil: dateOf(p.validUntil || date),
      status: "open",
      date,
    });
    return;
  }

  if (action === "convert_estimate") {
    const estimate = data.estimates.find((e) => e.id === text(p.id));
    if (!estimate) throw new Error("Estimate not found");
    if (estimate.status !== "open") throw new Error("Only an open estimate can be converted");
    if (estimate.validUntil < todayISO()) {
      estimate.status = "expired";
      throw new Error("This estimate has expired");
    }
    applyMissingAction(
      data,
      "post_cash_sale",
      {
        partyId: estimate.partyId,
        description: estimate.description,
        taxable: estimate.amount,
        gstRate: num(p.gstRate) || data.settings.gstPercent || 3,
        place: "intra",
        date,
      },
      user,
    );
    estimate.status = "converted";
    return;
  }

  if (action === "post_old_gold") {
    assertPeriod(data, date);
    const party = partyById(data, text(p.partyId));
    const netWt = round3(num(p.netWt));
    const tunch = num(p.tunch);
    const rate = num(p.rate);
    if (!(netWt > 0)) throw new Error("Old gold weight must be more than 0");
    if (tunch < 0 || tunch > 100) throw new Error("Tunch must be between 0 and 100");
    if (!(rate > 0)) throw new Error("Rate must be more than 0");
    const fineWt = fineOf(netWt, tunch);
    const value = round2(fineWt * rate);
    const gstNo = text(p.gstNo);
    if (gstNo) {
      const doc = data.gstDocs.find((d) => d.number === gstNo && d.kind === "sale" && d.status === "posted");
      if (!doc) throw new Error("Sale bill not found");
      const applied = Math.min(value, doc.unpaid);
      doc.unpaid = round2(doc.unpaid - applied);
      doc.paid = round2(doc.paid + applied);
      party.amountDue = round2(party.amountDue - value);
      if (value - applied > 0.009) {
        pushBook(data, {
          book: "cash",
          kind: "payment",
          party,
          amount: round2(value - applied),
          source: "old_gold",
          sourceId: gstNo,
          note: `Old gold excess · ${gstNo}`,
          userName,
          date,
        });
      }
    } else {
      party.amountDue = round2(party.amountDue - value);
      pushBook(data, {
        book: "cash",
        kind: "payment",
        party,
        amount: value,
        source: "old_gold",
        sourceId: party.id,
        note: `Old gold · ${party.name}`,
        userName,
        date,
      });
    }
    syncBalance(data, party);
    data.oldGoldExchanges.unshift({
      id: uid("og"),
      number: nextNo("OG", data.oldGoldExchanges.length),
      partyId: party.id,
      partyName: party.name,
      metal: text(p.metal) === "silver" ? "silver" : "gold",
      netWt,
      tunch,
      fineWt,
      rate,
      value,
      gstNo,
      date,
    });
    return;
  }

  if (action === "save_sub_account") {
    const party = partyById(data, text(p.partyId));
    const name = text(p.name);
    if (!name) throw new Error("Sub account name is required");
    data.subAccounts.unshift({
      id: uid("sa"),
      partyId: party.id,
      partyName: party.name,
      name,
      amountDue: round2(num(p.amountDue)),
    });
    return;
  }

  if (action === "post_sub_account") {
    const sub = data.subAccounts.find((s) => s.id === text(p.id));
    if (!sub) throw new Error("Sub account not found");
    const amount = round2(num(p.amount));
    if (!amount) throw new Error("Amount is required");
    sub.amountDue = round2(sub.amountDue + amount);
    const party = data.accountParties.find((x) => x.id === sub.partyId);
    if (party) {
      party.amountDue = round2(party.amountDue + amount);
      syncBalance(data, party);
    }
    data.subAccountEntries.unshift({
      id: uid("se"),
      subAccountId: sub.id,
      name: sub.name,
      amount,
      note: text(p.note),
      date,
    });
    return;
  }

  if (action === "save_party_rate") {
    const scope = text(p.scope) || "party";
    const partyName = text(p.partyName) || (scope === "party" ? "" : "All parties");
    const rate = num(p.rate);
    if (!partyName) throw new Error("Party is required");
    if (!(rate > 0)) throw new Error("Rate must be more than 0");
    data.partyRates.unshift({
      id: uid("prt"),
      partyName,
      itemName: text(p.itemName),
      groupName: text(p.groupName),
      stamp: text(p.stamp),
      rate,
      labour: round2(num(p.labour)),
      scope: text(p.scope) || "party",
      accountGroup: text(p.accountGroup),
      rateType: text(p.rateType),
      tagCode: text(p.tagCode),
      diamondSize: text(p.diamondSize),
      wastage: round2(num(p.wastage)),
    });
    return;
  }

  if (action === "set_credit_limit") {
    const party = partyById(data, text(p.partyId));
    const creditLimit = round2(num(p.creditLimit));
    const creditDays = Math.round(num(p.creditDays));
    if (creditLimit < 0) throw new Error("Credit limit cannot be negative");
    if (creditDays < 0 || creditDays > 365) throw new Error("Credit days must be between 0 and 365");
    party.creditLimit = creditLimit;
    party.creditDays = creditDays;
    return;
  }

  if (action === "save_cheque") {
    assertPeriod(data, date);
    const party = partyById(data, text(p.partyId));
    const amount = round2(num(p.amount));
    const chequeNo = text(p.chequeNo);
    if (!chequeNo) throw new Error("Cheque number is required");
    if (!(amount > 0)) throw new Error("Cheque amount must be more than 0");
    data.cheques.unshift({
      id: uid("ch"),
      number: nextNo("CQ", data.cheques.length),
      chequeNo,
      partyId: party.id,
      partyName: party.name,
      kind: text(p.kind) === "payment" ? "payment" : "receipt",
      amount,
      chequeDate: dateOf(p.chequeDate || date),
      pdc: Boolean(p.pdc),
      status: "pending",
      date,
    });
    return;
  }

  if (action === "clear_cheque") {
    const cheque = data.cheques.find((c) => c.id === text(p.id));
    if (!cheque) throw new Error("Cheque not found");
    if (cheque.status !== "pending") throw new Error("Only a pending cheque can be cleared");
    if (cheque.chequeDate > todayISO()) throw new Error("A post-dated cheque cannot be cleared before its date");
    assertPeriod(data, date);
    const party = partyById(data, cheque.partyId);
    if (cheque.kind === "receipt") party.amountDue = round2(party.amountDue - cheque.amount);
    else party.amountDue = round2(party.amountDue + cheque.amount);
    syncBalance(data, party);
    pushBook(data, {
      book: "bank",
      kind: cheque.kind,
      party,
      amount: cheque.amount,
      source: "cheque",
      sourceId: cheque.id,
      note: `Cheque ${cheque.chequeNo} cleared`,
      userName,
      date,
    });
    cheque.status = "cleared";
    return;
  }

  if (action === "bounce_cheque") {
    const cheque = data.cheques.find((c) => c.id === text(p.id));
    if (!cheque) throw new Error("Cheque not found");
    if (cheque.status === "bounced") throw new Error("Cheque is already bounced");
    if (cheque.status === "cleared") {
      const party = partyById(data, cheque.partyId);
      if (cheque.kind === "receipt") party.amountDue = round2(party.amountDue + cheque.amount);
      else party.amountDue = round2(party.amountDue - cheque.amount);
      syncBalance(data, party);
      pushBook(data, {
        book: "bank",
        kind: cheque.kind === "receipt" ? "payment" : "receipt",
        party,
        amount: cheque.amount,
        source: "cheque_bounce",
        sourceId: cheque.id,
        note: `Cheque ${cheque.chequeNo} bounced`,
        userName,
        date,
      });
    }
    cheque.status = "bounced";
    return;
  }

  if (action === "reconcile_bank") {
    const statementBalance = round2(num(p.statementBalance));
    const bookBalance = bankBalance(data);
    data.bankReconciles.unshift({
      id: uid("br"),
      statementBalance,
      bookBalance,
      difference: round2(statementBalance - bookBalance),
      date,
      note: text(p.note),
    });
    return;
  }

  if (action === "save_diamond_master") {
    const kind = text(p.kind);
    const name = text(p.name);
    if (!["clarity", "shape", "size", "colour", "lab"].includes(kind)) throw new Error("Choose clarity, shape, size, colour, or lab");
    if (!name) throw new Error("Name is required");
    data.diamondMasters.unshift({ id: uid("dm"), kind: kind as "clarity" | "shape" | "size" | "colour" | "lab", name });
    return;
  }

  if (action === "save_diamond_lot") {
    const name = text(p.name);
    const carat = round3(num(p.carat));
    const rate = round2(num(p.rate));
    if (!name) throw new Error("Stone name is required");
    if (!(carat > 0)) throw new Error("Carat must be more than 0");
    if (rate < 0) throw new Error("Rate cannot be negative");
    data.diamondLots.unshift({
      id: uid("dl"),
      name,
      clarity: text(p.clarity),
      shape: text(p.shape),
      size: text(p.size),
      colour: text(p.colour),
      lab: text(p.lab),
      carat,
      rate,
      value: round2(carat * rate),
    });
    return;
  }

  if (action === "issue_approval") {
    assertPeriod(data, date);
    const tag = data.stockTags.find((t) => t.id === text(p.tagId) || t.tagNo === text(p.tagNo));
    if (!tag) throw new Error("Tag not found");
    if (tag.status !== "in_stock") throw new Error("Only an in-stock tag can go on approval");
    const partyName = text(p.partyName);
    if (!partyName) throw new Error("Party is required");
    tag.status = "issued";
    tag.partyName = partyName;
    data.approvalStocks.unshift({
      id: uid("apv"),
      number: nextNo("AP", data.approvalStocks.length),
      tagId: tag.id,
      tagNo: tag.tagNo,
      partyName,
      netWt: tag.netWt,
      status: "out",
      date,
    });
    return;
  }

  if (action === "return_approval") {
    const row = data.approvalStocks.find((a) => a.id === text(p.id));
    if (!row) throw new Error("Approval not found");
    if (row.status !== "out") throw new Error("This approval is already returned");
    const tag = data.stockTags.find((t) => t.id === row.tagId);
    if (tag) {
      tag.status = "in_stock";
      tag.partyName = "";
    }
    row.status = "returned";
    return;
  }

  if (action === "post_stock_journal") {
    assertPeriod(data, date);
    const fromItem = text(p.fromItem);
    const toItem = text(p.toItem);
    const netWt = round3(num(p.netWt));
    if (!fromItem || !toItem) throw new Error("From item and to item are required");
    if (fromItem.toLowerCase() === toItem.toLowerCase()) throw new Error("From item and to item must differ");
    if (!(netWt > 0)) throw new Error("Journal weight must be more than 0");
    data.stockJournals.unshift({
      id: uid("sj"),
      number: nextNo("SJ", data.stockJournals.length),
      fromItem,
      toItem,
      netWt,
      note: text(p.note),
      date,
    });
    return;
  }

  if (action === "transfer_girvi") {
    assertPeriod(data, date);
    const pledge = data.girviPledges.find((g) => g.id === text(p.id));
    if (!pledge) throw new Error("Pledge not found");
    if (pledge.status !== "pledged") throw new Error("Only a pledged girvi can be transferred");
    const toName = text(p.toName);
    if (!toName) throw new Error("Transfer party is required");
    const opening = p.opening === true || text(p.opening) === "true" || text(p.opening) === "1";
    if (opening && !pledge.opening) throw new Error("Opening transfer needs an opening girvi");
    pledge.status = "transferred";
    pledge.transferredTo = toName;
    pledge.openingTransfer = opening || Boolean(pledge.opening);
    data.girviTransfers.unshift({
      id: uid("gt"),
      number: takeVoucherNumber(data, "girvi_transfer", "GT", data.girviTransfers.map((row) => row.number)),
      pledgeId: pledge.id,
      pledgeNo: pledge.number,
      toName,
      kind: "transfer",
      date,
    });
    return;
  }

  if (action === "return_girvi_transfer") {
    const pledge = data.girviPledges.find((g) => g.id === text(p.id));
    if (!pledge) throw new Error("Pledge not found");
    if (pledge.status !== "transferred") throw new Error("Only a transferred girvi can be returned");
    pledge.status = "pledged";
    pledge.transferredTo = "";
    pledge.openingTransfer = false;
    data.girviTransfers.unshift({
      id: uid("gt"),
      number: takeVoucherNumber(data, "girvi_transfer_return", "GTR", data.girviTransfers.map((row) => row.number)),
      pledgeId: pledge.id,
      pledgeNo: pledge.number,
      toName: "",
      kind: "return",
      date,
    });
    return;
  }

  if (action === "import_hindi_date") {
    const englishDate = dateOf(p.englishDate || date);
    const hindiDate = text(p.hindiDate);
    if (!hindiDate) throw new Error("Hindi date is required");
    const existing = data.hindiDates.find((h) => h.englishDate === englishDate);
    if (existing) existing.hindiDate = hindiDate;
    else data.hindiDates.unshift({ id: uid("hd"), englishDate, hindiDate });
    data.settings.hindiCalendar = true;
    return;
  }

  if (action === "open_girvi") {
    assertPeriod(data, date);
    const member = data.tradeMembers.find((m) => m.id === text(p.memberId));
    if (!member) throw new Error("Choose a member");
    const grossWt = round3(num(p.grossWt));
    const principal = round2(num(p.principal));
    if (!(grossWt > 0)) throw new Error("Gross weight must be more than 0");
    if (!(principal > 0)) throw new Error("Principal must be more than 0");
    const party = data.accountParties.find((x) => x.id === member.partyId) || data.accountParties.find((x) => x.name === member.name);
    data.girviPledges.unshift({
      id: uid("gv"),
      number: takeVoucherNumber(data, "girvi", "GV", data.girviPledges.map((row) => row.number)),
      memberId: member.id,
      memberName: member.name,
      partyId: party?.id || member.partyId || "",
      description: text(p.description) || "Opening girvi",
      metal: text(p.metal) === "silver" ? "silver" : "gold",
      grossWt,
      lessWt: 0,
      netWt: grossWt,
      tunch: num(p.tunch) || 91.6,
      fineWt: fineOf(grossWt, num(p.tunch) || 91.6),
      estimatedValue: round2(num(p.estimatedValue)),
      principal,
      principalOpen: principal,
      rateMonthly: num(p.rateMonthly) || data.settings.girviDefaultRate || 1.5,
      startDate: date,
      maturityDate: date,
      months: Math.round(num(p.months) || data.settings.girviDefaultMonths || 6),
      interestFrom: date,
      accruedInterest: 0,
      interestPaid: 0,
      tagId: "",
      tagNo: "",
      status: "pledged",
      note: "Opening",
      opening: true,
      village: text(p.village),
      itemName: text(p.itemName),
      pcDetail: text(p.pcDetail),
      remark: text(p.remark),
    });
    const saved = data.girviPledges[0];
    saved.maturityDate = (() => {
      const [year, month, day] = saved.startDate.split("-").map(Number);
      const next = new Date(year, month - 1 + saved.months, day);
      return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-${String(next.getDate()).padStart(2, "0")}`;
    })();
    return;
  }

  if (action === "lose_girvi") {
    const pledge = data.girviPledges.find((g) => g.id === text(p.id));
    if (!pledge) throw new Error("Pledge not found");
    if (pledge.status !== "pledged") throw new Error("Only a pledged girvi can be marked lost");
    pledge.status = "lost";
    data.girviLosses.unshift({
      id: uid("gl"),
      pledgeId: pledge.id,
      pledgeNo: pledge.number,
      reason: text(p.reason) || "Lost",
      date,
    });
    return;
  }

  if (action === "save_online_kitty_group") {
    const name = text(p.name);
    const monthlyAmount = round2(num(p.monthlyAmount));
    if (!name) throw new Error("Group name is required");
    if (!(monthlyAmount > 0)) throw new Error("Monthly amount must be more than 0");
    data.onlineKittyGroups.unshift({ id: uid("okg"), name, monthlyAmount });
    return;
  }

  if (action === "join_online_kitty") {
    const group = data.onlineKittyGroups.find((g) => g.id === text(p.groupId));
    if (!group) throw new Error("Online kitty group not found");
    const member = data.tradeMembers.find((m) => m.id === text(p.memberId));
    if (!member) throw new Error("Choose a member");
    data.onlineKittyMembers.unshift({
      id: uid("okm"),
      groupId: group.id,
      groupName: group.name,
      memberId: member.id,
      memberName: member.name,
      paidAmount: 0,
      status: "active",
    });
    return;
  }

  if (action === "pay_online_kitty") {
    assertPeriod(data, date);
    const row = data.onlineKittyMembers.find((m) => m.id === text(p.id));
    if (!row) throw new Error("Online kitty member not found");
    if (row.status !== "active") throw new Error("This online kitty is closed");
    const group = data.onlineKittyGroups.find((g) => g.id === row.groupId);
    const amount = round2(num(p.amount) || group?.monthlyAmount || 0);
    if (!(amount > 0)) throw new Error("Installment amount must be more than 0");
    if (group && Math.abs(amount - group.monthlyAmount) > 0.009) throw new Error("Installment must equal the group amount");
    row.paidAmount = round2(row.paidAmount + amount);
    const member = data.tradeMembers.find((m) => m.id === row.memberId);
    const party = data.accountParties.find((x) => x.id === member?.partyId) || data.accountParties.find((x) => x.name === row.memberName);
    if (party) {
      party.amountDue = round2(party.amountDue - amount);
      syncBalance(data, party);
      pushBook(data, {
        book: "cash",
        kind: "receipt",
        party,
        amount,
        source: "online_kitty",
        sourceId: row.id,
        note: `Online kitty · ${row.memberName}`,
        userName,
        date,
      });
    }
    data.onlineKittyPays.unshift({
      id: uid("okp"),
      onlineMemberId: row.id,
      memberName: row.memberName,
      amount,
      date,
    });
    return;
  }

  if (action === "save_badla") {
    const weight = round3(num(p.weight));
    const rate = round2(num(p.rate));
    if (!(weight > 0)) throw new Error("Badla weight must be more than 0");
    if (!(rate > 0)) throw new Error("Badla rate must be more than 0");
    data.badlaEntries.unshift({
      id: uid("bd"),
      number: nextNo("BD", data.badlaEntries.length),
      partyName: text(p.partyName) || "Market",
      metal: text(p.metal) || "gold",
      weight,
      rate,
      settleRate: 0,
      difference: 0,
      status: "open",
      date,
    });
    return;
  }

  if (action === "settle_badla") {
    const row = data.badlaEntries.find((b) => b.id === text(p.id));
    if (!row) throw new Error("Badla not found");
    if (row.status !== "open") throw new Error("This badla is already settled");
    const settleRate = round2(num(p.settleRate));
    if (!(settleRate > 0)) throw new Error("Settle rate must be more than 0");
    row.settleRate = settleRate;
    row.difference = round2((settleRate - row.rate) * row.weight);
    row.status = "settled";
    return;
  }

  if (action === "save_mcx_sauda") {
    const party = partyById(data, text(p.partyId));
    const qty = round3(num(p.qty));
    const rate = round2(num(p.rate));
    if (!(qty > 0)) throw new Error("Quantity must be more than 0");
    if (!(rate > 0)) throw new Error("Rate must be more than 0");
    data.mcxSaudas.unshift({
      id: uid("mx"),
      number: nextNo("MX", data.mcxSaudas.length),
      partyId: party.id,
      partyName: party.name,
      metal: text(p.metal) || "gold",
      qty,
      rate,
      side: text(p.side) === "sell" ? "sell" : "buy",
      status: "open",
      date,
    });
    return;
  }

  if (action === "clear_mcx_sauda") {
    assertPeriod(data, date);
    const sauda = data.mcxSaudas.find((s) => s.id === text(p.id));
    if (!sauda) throw new Error("Sauda not found");
    if (sauda.status !== "open") throw new Error("This sauda is already cleared");
    const clearRate = round2(num(p.clearRate));
    if (!(clearRate > 0)) throw new Error("Clearing rate must be more than 0");
    const difference = round2((clearRate - sauda.rate) * sauda.qty * (sauda.side === "buy" ? 1 : -1));
    const party = partyById(data, sauda.partyId);
    party.amountDue = round2(party.amountDue + difference);
    syncBalance(data, party);
    sauda.status = "cleared";
    data.mcxClearings.unshift({
      id: uid("mc"),
      saudaId: sauda.id,
      saudaNo: sauda.number,
      clearRate,
      difference,
      date,
    });
    return;
  }

  if (action === "delete_mcx_clearing") {
    const clearing = data.mcxClearings.find((row) => row.id === text(p.id));
    if (!clearing) throw new Error("Clearing not found");
    const sauda = data.mcxSaudas.find((row) => row.id === clearing.saudaId);
    if (!sauda) throw new Error("Sauda not found");
    const party = partyById(data, sauda.partyId);
    party.amountDue = round2(party.amountDue - clearing.difference);
    syncBalance(data, party);
    sauda.status = "open";
    data.mcxClearings = data.mcxClearings.filter((row) => row.id !== clearing.id);
    return;
  }

  if (action === "save_mcx_rates") {
    const gold = round2(num(p.gold));
    const silver = round2(num(p.silver));
    if (!(gold > 0) || !(silver > 0)) throw new Error("MCX gold and silver rates must be more than 0");
    data.settings.mcxGoldRate = gold;
    data.settings.mcxSilverRate = silver;
    return;
  }

  if (action === "save_daily_bhav") {
    const gold = round2(num(p.gold));
    const silver = round2(num(p.silver));
    if (!(gold > 0) || !(silver > 0)) throw new Error("Gold and silver bhav must be more than 0");
    const previous = data.dailyBhavs[0];
    const existing = data.dailyBhavs.find((b) => b.date === date);
    const changeGold = previous ? round2(gold - previous.gold) : 0;
    if (existing) {
      existing.gold = gold;
      existing.silver = silver;
      existing.changeGold = changeGold;
    } else {
      data.dailyBhavs.unshift({ id: uid("bh"), date, gold, silver, changeGold });
    }
    data.metalRates.gold24k = gold;
    data.metalRates.silver = silver;
    data.metalRates.updatedAt = new Date().toISOString();
    return;
  }

  if (action === "save_daily_sheet") {
    const sales = round2(
      data.gstDocs.filter((d) => d.date === date && d.kind === "sale" && d.status === "posted").reduce((a, d) => a + d.grandTotal, 0) +
        data.cashSales.filter((d) => d.date === date && d.status === "posted").reduce((a, d) => a + d.grandTotal, 0),
    );
    const purchases = round2(
      data.gstDocs.filter((d) => d.date === date && d.kind === "purchase" && d.status === "posted").reduce((a, d) => a + d.grandTotal, 0),
    );
    const dayVouchers = data.accountVouchers.filter((v) => v.at.slice(0, 10) === date);
    const receipts = round2(dayVouchers.filter((v) => v.kind === "receipt").reduce((a, v) => a + v.amount, 0));
    const payments = round2(dayVouchers.filter((v) => v.kind === "payment").reduce((a, v) => a + v.amount, 0));
    const expenses = round2(data.expenseVouchers.filter((e) => e.date === date).reduce((a, e) => a + e.amount, 0));
    const sheet = {
      id: uid("ds"),
      date,
      sales,
      purchases,
      receipts,
      payments,
      expenses,
      cashClose: cashBalance(data),
    };
    const existing = data.dailySheets.find((s) => s.date === date);
    if (existing) Object.assign(existing, sheet, { id: existing.id });
    else data.dailySheets.unshift(sheet);
    return;
  }

  if (action === "save_gstr") {
    const kind = text(p.kind);
    if (!["gstr1", "gstr2", "gstr3b"].includes(kind)) throw new Error("Choose GSTR-1, GSTR-2, or GSTR-3B");
    const from = dateOf(p.from || date);
    const to = dateOf(p.to || date);
    const sales = data.gstDocs.filter((d) => d.kind === "sale" && d.status === "posted" && d.date >= from && d.date <= to);
    const cash = data.cashSales.filter((d) => d.status === "posted" && d.date >= from && d.date <= to);
    const purchases = data.gstDocs.filter((d) => d.kind === "purchase" && d.status === "posted" && d.date >= from && d.date <= to);
    const saleTax = round2(sales.reduce((a, d) => a + d.cgst + d.sgst + d.igst, 0) + cash.reduce((a, d) => a + d.cgst + d.sgst + d.igst, 0));
    const purchaseTax = round2(purchases.reduce((a, d) => a + d.cgst + d.sgst + d.igst, 0));
    const taxable =
      kind === "gstr2"
        ? round2(purchases.reduce((a, d) => a + d.taxable, 0))
        : round2(sales.reduce((a, d) => a + d.taxable, 0) + cash.reduce((a, d) => a + d.taxable, 0));
    const tax = kind === "gstr2" ? purchaseTax : kind === "gstr3b" ? round2(saleTax - purchaseTax) : saleTax;
    const rows = kind === "gstr2" ? purchases.length : sales.length + cash.length;
    data.gstrSnapshots.unshift({
      id: uid("gr"),
      kind: kind as "gstr1" | "gstr2" | "gstr3b",
      from,
      to,
      taxable: kind === "gstr3b" ? round2(taxable - purchases.reduce((a, d) => a + d.taxable, 0)) : taxable,
      tax,
      rows,
      createdAt: new Date().toISOString(),
    });
    return;
  }

  if (action === "post_tax_deduction") {
    const kind = text(p.kind) === "tcs" ? "tcs" : "tds";
    const amount = round2(num(p.amount));
    const rate = num(p.rate);
    const partyName = text(p.partyName);
    if (!partyName) throw new Error("Party is required");
    if (!(amount > 0)) throw new Error("Amount must be more than 0");
    if (rate < 0 || rate > 100) throw new Error("Rate must be between 0 and 100");
    data.taxDeductions.unshift({
      id: uid("tx"),
      kind,
      partyName,
      amount,
      rate,
      tax: round2((amount * rate) / 100),
      date,
    });
    return;
  }

  if (action === "save_statement") {
    const kind = text(p.kind);
    if (!["trial", "weight", "pnl", "balance", "capital", "funds"].includes(kind)) throw new Error("Choose a statement");
    const parties = data.accountParties || [];
    let debit = 0;
    let credit = 0;
    let note = "";
    if (kind === "trial") {
      debit = round2(parties.filter((x) => x.amountDue > 0).reduce((a, x) => a + x.amountDue, 0));
      credit = round2(parties.filter((x) => x.amountDue < 0).reduce((a, x) => a + Math.abs(x.amountDue), 0));
      note = "Party debit and credit balances";
    } else if (kind === "weight") {
      debit = round3(parties.reduce((a, x) => a + Math.max(0, x.fineGold), 0));
      credit = round3(parties.reduce((a, x) => a + Math.max(0, x.fineSilver), 0));
      note = "Fine gold debit and fine silver credit";
    } else if (kind === "pnl") {
      debit = round2(data.expenseVouchers.reduce((a, e) => a + e.amount, 0) + data.gstDocs.filter((d) => d.kind === "purchase" && d.status === "posted").reduce((a, d) => a + d.taxable, 0));
      credit = round2(
        data.gstDocs.filter((d) => d.kind === "sale" && d.status === "posted").reduce((a, d) => a + d.taxable, 0) +
          data.cashSales.filter((d) => d.status === "posted").reduce((a, d) => a + d.taxable, 0),
      );
      note = `Profit ${round2(credit - debit)}`;
    } else if (kind === "balance") {
      debit = round2(cashBalance(data) + parties.filter((x) => x.amountDue > 0).reduce((a, x) => a + x.amountDue, 0));
      credit = round2(parties.filter((x) => x.amountDue < 0).reduce((a, x) => a + Math.abs(x.amountDue), 0));
      note = "Cash and receivables against payables";
    } else if (kind === "capital") {
      debit = round2(parties.filter((x) => x.amountDue > 0).reduce((a, x) => a + x.amountDue, 0));
      credit = round2(cashBalance(data));
      note = "Capital view of dues and cash";
    } else {
      debit = round2(data.accountVouchers.filter((v) => v.kind === "payment").reduce((a, v) => a + v.amount, 0));
      credit = round2(data.accountVouchers.filter((v) => v.kind === "receipt").reduce((a, v) => a + v.amount, 0));
      note = "Funds flow from payments and receipts";
    }
    data.statementRuns.unshift({
      id: uid("st"),
      kind: kind as "trial" | "weight" | "pnl" | "balance" | "capital" | "funds",
      debit,
      credit,
      note,
      date,
    });
    return;
  }

  if (action === "set_freeze_date") {
    if (user && user.role !== "owner" && !user.permissions.includes("*")) throw new Error("Only the owner can freeze dates");
    const freezeDate = text(p.freezeDate);
    if (freezeDate && !/^\d{4}-\d{2}-\d{2}$/.test(freezeDate)) throw new Error("Freeze date must be a date");
    data.settings.freezeDate = freezeDate;
    return;
  }

  if (action === "close_day") {
    if (user && user.role !== "owner" && !user.permissions.includes("*")) throw new Error("Only the owner can close the day");
    const closed = data.settings.closedDays || [];
    if (closed.includes(date)) throw new Error("This day is already closed");
    closed.push(date);
    data.settings.closedDays = closed;
    data.dayCloses.unshift({ id: uid("dc"), date, cashClose: cashBalance(data), closedAt: new Date().toISOString() });
    return;
  }

  if (action === "close_year") {
    if (user && user.role !== "owner" && !user.permissions.includes("*")) throw new Error("Only the owner can close the year");
    const year = text(p.year) || date.slice(0, 4);
    if (!/^\d{4}$/.test(year)) throw new Error("Year must be four digits");
    const closed = data.settings.closedYears || [];
    if (closed.includes(year)) throw new Error("This year is already closed");
    closed.push(year);
    data.settings.closedYears = closed;
    data.yearCloses.unshift({ id: uid("yc"), year, closedAt: new Date().toISOString() });
    return;
  }

  if (action === "make_backup") {
    if (user && user.role !== "owner" && !user.permissions.includes("*")) throw new Error("Only the owner can make a backup");
    const name = `backup-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
    saveAppFile("backup", name, data);
    data.backupFiles.unshift({ id: uid("bk"), name, createdAt: new Date().toISOString() });
    return;
  }

  if (action === "restore_backup") {
    if (user && user.role !== "owner" && !user.permissions.includes("*")) throw new Error("Only the owner can restore a backup");
    const name = text(p.name);
    if (!name || name.includes("..") || name.includes("/") || name.includes("\\")) throw new Error("Choose a backup file");
    const restored = readAppFile("backup", name) as StoreData;
    const keep = data.backupFiles;
    Object.assign(data, restored);
    data.backupFiles = keep;
    ensureMissing(data);
    return;
  }

  if (action === "save_reminder") {
    const title = text(p.title);
    if (!title) throw new Error("Reminder title is required");
    data.reminders.unshift({
      id: uid("rm"),
      title,
      partyName: text(p.partyName),
      dueDate: dateOf(p.dueDate || date),
      done: false,
    });
    return;
  }

  if (action === "done_reminder") {
    const row = data.reminders.find((r) => r.id === text(p.id));
    if (!row) throw new Error("Reminder not found");
    row.done = true;
    return;
  }

  if (action === "save_todo") {
    const title = text(p.title);
    if (!title) throw new Error("To-do title is required");
    data.todoItems.unshift({ id: uid("td"), title, done: false });
    return;
  }

  if (action === "done_todo") {
    const row = data.todoItems.find((r) => r.id === text(p.id));
    if (!row) throw new Error("To-do not found");
    row.done = true;
    return;
  }

  if (action === "save_message_setup") {
    data.settings.smsSender = text(p.smsSender) || "ORNA";
    data.settings.smsEnabled = Boolean(p.smsEnabled);
    data.settings.whatsappEnabled = Boolean(p.whatsappEnabled);
    return;
  }

  if (action === "queue_message") {
    const channel = text(p.channel) === "sms" ? "sms" : "whatsapp";
    if (channel === "sms" && data.settings.smsEnabled === false) throw new Error("SMS is turned off");
    if (channel === "whatsapp" && data.settings.whatsappEnabled === false) throw new Error("WhatsApp is turned off");
    const to = text(p.to);
    const body = text(p.body);
    if (!to || !body) throw new Error("Phone and message are required");
    data.messages.unshift({
      id: uid("msg"),
      channel,
      to,
      body,
      relatedType: text(p.relatedType) || "manual",
      relatedId: text(p.relatedId),
      status: "queued",
      createdAt: new Date().toISOString(),
    });
    return;
  }

  if (action === "mark_message_sent") {
    const row = data.messages.find((m) => m.id === text(p.id));
    if (!row) throw new Error("Message not found");
    row.status = "sent";
    return;
  }

  if (action === "save_catalogue_group") {
    const name = text(p.name);
    if (!name) throw new Error("Catalogue group name is required");
    data.catalogueGroups.unshift({ id: uid("cg"), name });
    return;
  }

  if (action === "save_catalogue_item") {
    const group = data.catalogueGroups.find((g) => g.id === text(p.groupId));
    if (!group) throw new Error("Choose a catalogue group");
    const title = text(p.title);
    if (!title) throw new Error("Catalogue title is required");
    const designCode = text(p.designCode);
    data.catalogueItems.unshift({
      id: uid("ci"),
      groupId: group.id,
      groupName: group.name,
      designCode,
      title,
      price: round2(num(p.price)),
    });
    data.catalog = data.catalog || [];
    data.catalog.unshift({
      id: uid("cat"),
      itemId: designCode,
      title,
      priceLabel: String(round2(num(p.price))),
      tags: [group.name],
      published: true,
    });
    return;
  }

  if (action === "save_currency") {
    const code = text(p.code).toUpperCase();
    const rate = num(p.rate);
    if (!code) throw new Error("Currency code is required");
    if (!(rate > 0)) throw new Error("Currency rate must be more than 0");
    const existing = data.currencies.find((c) => c.code === code);
    if (existing) {
      existing.name = text(p.name) || existing.name;
      existing.rate = rate;
    } else {
      data.currencies.unshift({ id: uid("cu"), code, name: text(p.name) || code, rate });
    }
    return;
  }

  if (action === "post_currency") {
    const currency = data.currencies.find((c) => c.code === text(p.code).toUpperCase() || c.id === text(p.id));
    if (!currency) throw new Error("Currency not found");
    const amount = round2(num(p.amount));
    if (!(amount > 0)) throw new Error("Amount must be more than 0");
    data.currencyBooks.unshift({
      id: uid("cb"),
      code: currency.code,
      amount,
      rate: currency.rate,
      rupees: round2(amount * currency.rate),
      note: text(p.note),
      date,
    });
    return;
  }

  throw new Error("Unknown missing action");
}

export function assertCreditForSale(party: AccountParty, unpaid: number) {
  checkCredit(party, unpaid);
}
