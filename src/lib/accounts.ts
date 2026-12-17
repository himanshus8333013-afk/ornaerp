import { todayISO, uid } from "./money";
import type {
  AccountBook,
  AccountParty,
  AccountPartyCategory,
  AccountVoucher,
  StoreData,
  User,
  WageRecovery,
} from "./types";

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

const CATEGORIES: AccountPartyCategory[] = ["SUNDRY DEBTORS", "SUNDRY CREDITORS", "JOBWORKER", "RETAIL", "KARIGAR"];

export const ACCOUNT_ACTIONS = new Set([
  "save_account_party",
  "post_account_voucher",
  "recover_wage",
  "merge_account_party",
  "save_stamp_account",
  "post_interest_combined",
]);

export function ensureAccounts(data: StoreData) {
  data.accountParties = data.accountParties || [];
  data.accountVouchers = data.accountVouchers || [];
  data.wageRecoveries = data.wageRecoveries || [];
  data.stampAccounts = data.stampAccounts || [];
  if (data.accountParties.length) return;
  if (!(data.partyBalances || []).length) {
    data.partyBalances = [
      { id: "pb-nr-jeweller", name: "A- NR. JEWELLER", category: "SUNDRY DEBTORS", mobile: "9811100001", amountDue: 158491, metalDue: 245.2 },
      { id: "pb-ratan-lal", name: "R- RATAN LAL JEWELLER", category: "SUNDRY DEBTORS", mobile: "9811100002", amountDue: 13903896, metalDue: 1820.5 },
      { id: "pb-mp-so", name: "MP SO", category: "SUNDRY DEBTORS", amountDue: 545665, metalDue: 88.4 },
      { id: "pb-akash", name: "R- AKASH JI", category: "SUNDRY CREDITORS", mobile: "9811100010", amountDue: 8183709, metalDue: -5457.3 },
      { id: "pb-rajmahal", name: "SH- RAJMAHAL", category: "SUNDRY CREDITORS", amountDue: 2204500, metalDue: -29.54 },
      { id: "pb-jobwork-a", name: "Jobwork Partner A", category: "JOBWORKER", amountDue: 0, metalDue: -412.8 },
    ];
  }
  for (const row of data.partyBalances || []) {
    const creditor = row.category === "SUNDRY CREDITORS" || row.category === "JOBWORKER";
    data.accountParties.push({
      id: row.id || `ap-${row.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      name: row.name,
      category: row.category,
      mobile: row.mobile || "",
      amountDue: creditor ? -Math.abs(row.amountDue || 0) : round2(row.amountDue || 0),
      fineGold: round3(row.metalDue || 0),
      fineSilver: 0,
      active: true,
    });
  }
}

function syncPartyBalance(data: StoreData, party: AccountParty) {
  data.partyBalances = data.partyBalances || [];
  const metalDue = round3(party.fineGold + party.fineSilver);
  const existing = data.partyBalances.find((p) => p.name.toLowerCase() === party.name.toLowerCase());
  const category = party.category === "KARIGAR" ? "JOBWORKER" : party.category;
  if (existing) {
    existing.amountDue = round2(Math.abs(party.amountDue));
    existing.metalDue = metalDue;
    existing.category = category;
    existing.mobile = party.mobile || existing.mobile;
    return;
  }
  data.partyBalances.unshift({
    id: uid("pb"),
    name: party.name,
    category,
    mobile: party.mobile,
    amountDue: round2(Math.abs(party.amountDue)),
    metalDue,
  });
}

function findParty(data: StoreData, id: string, name: string) {
  if (id) {
    const byId = data.accountParties.find((p) => p.id === id);
    if (byId) return byId;
  }
  if (!name) return undefined;
  return data.accountParties.find((p) => p.name.toLowerCase() === name.toLowerCase());
}

export function ensureParty(data: StoreData, name: string, category: AccountPartyCategory = "KARIGAR") {
  ensureAccounts(data);
  const clean = name.trim();
  if (!clean) throw new Error("Party name is required");
  const found = findParty(data, "", clean);
  if (found) return found;
  const party: AccountParty = {
    id: uid("ap"),
    name: clean,
    category,
    mobile: "",
    amountDue: 0,
    fineGold: 0,
    fineSilver: 0,
    active: true,
  };
  data.accountParties.unshift(party);
  syncPartyBalance(data, party);
  return party;
}

function nextNumber(data: StoreData) {
  return `AV-${String(data.accountVouchers.length + 1).padStart(4, "0")}`;
}

function pushVoucher(data: StoreData, row: Omit<AccountVoucher, "id" | "number" | "at"> & { at?: string }) {
  const voucher: AccountVoucher = {
    id: uid("av"),
    number: nextNumber(data),
    at: row.at || new Date().toISOString(),
    ...row,
  };
  data.accountVouchers.unshift(voucher);
  return voucher;
}

function metalSide(metal: string): "gold" | "silver" {
  const m = metal.toLowerCase();
  return m.includes("silver") || m.includes("925") || m.startsWith("s") ? "silver" : "gold";
}

export function postProductionMetal(
  data: StoreData,
  input: {
    partyName: string;
    kind: "metal_issue" | "metal_receive" | "movement";
    metal: string;
    grossWt: number;
    fineWt: number;
    bagId?: string;
    bagNo?: string;
    jobCardId?: string;
    jobNo?: string;
    source: string;
    sourceId: string;
    note: string;
    affectParty: boolean;
    userName?: string;
  },
) {
  ensureAccounts(data);
  const party = ensureParty(data, input.partyName || "Floor", "KARIGAR");
  const side = metalSide(input.metal);
  const fine = round3(Math.max(0, input.fineWt));
  if (input.affectParty && input.kind !== "movement") {
    const delta = input.kind === "metal_issue" ? fine : -fine;
    if (side === "silver") party.fineSilver = round3(party.fineSilver + delta);
    else party.fineGold = round3(party.fineGold + delta);
    syncPartyBalance(data, party);
  }
  pushVoucher(data, {
    book: "metal",
    kind: input.kind,
    partyId: party.id,
    partyName: party.name,
    contraPartyId: "",
    contraPartyName: "",
    side: input.kind === "metal_issue" ? "debit" : "credit",
    amount: 0,
    fineGold: side === "gold" ? fine : 0,
    fineSilver: side === "silver" ? fine : 0,
    metal: input.metal,
    grossWt: round3(input.grossWt),
    tunch: input.grossWt > 0 ? round2((fine / input.grossWt) * 100) : 0,
    bagId: input.bagId || "",
    bagNo: input.bagNo || "",
    jobCardId: input.jobCardId || "",
    jobNo: input.jobNo || "",
    source: input.source,
    sourceId: input.sourceId,
    note: input.note,
    userName: input.userName || "User",
  });
}

export function bookWageFromHisab(
  data: StoreData,
  input: {
    karigarName: string;
    jobCardId: string;
    jobNo: string;
    bagNo: string;
    allowedLossWt: number;
    actualLossWt: number;
    lossFine: number;
    tunch: number;
  },
) {
  ensureAccounts(data);
  const excessWt = round3(Math.max(0, input.actualLossWt - input.allowedLossWt));
  if (excessWt <= 0.0005) return;
  const excessFine = input.actualLossWt > 0 ? round3(input.lossFine * (excessWt / input.actualLossWt)) : fineOf(excessWt, input.tunch);
  const rate = round2(data.metalRates?.gold24k || 0);
  const amount = round2(excessFine * rate);
  const party = ensureParty(data, input.karigarName || "Karigar", "KARIGAR");
  party.amountDue = round2(party.amountDue + amount);
  syncPartyBalance(data, party);
  const row: WageRecovery = {
    id: uid("wr"),
    karigarName: party.name,
    partyId: party.id,
    jobCardId: input.jobCardId,
    jobNo: input.jobNo,
    bagNo: input.bagNo,
    allowedLossWt: round3(input.allowedLossWt),
    actualLossWt: round3(input.actualLossWt),
    excessWt,
    excessFine,
    rate,
    amount,
    recovered: 0,
    status: "open",
    at: new Date().toISOString(),
  };
  data.wageRecoveries.unshift(row);
  pushVoucher(data, {
    book: "journal",
    kind: "wage",
    partyId: party.id,
    partyName: party.name,
    contraPartyId: "",
    contraPartyName: "",
    side: "debit",
    amount,
    fineGold: excessFine,
    fineSilver: 0,
    metal: "gold",
    grossWt: excessWt,
    tunch: input.tunch,
    bagId: "",
    bagNo: input.bagNo,
    jobCardId: input.jobCardId,
    jobNo: input.jobNo,
    source: "hisab",
    sourceId: input.jobCardId,
    note: `Wage recovery for excess loss ${excessWt} g`,
    userName: "System",
  });
}

export function applyAccountAction(data: StoreData, action: string, p: Record<string, unknown>, user?: User | null) {
  ensureAccounts(data);

  if (action === "merge_account_party") {
    const from = data.accountParties.find((row) => row.id === text(p.fromId));
    const into = data.accountParties.find((row) => row.id === text(p.intoId));
    if (!from || !into) throw new Error("Choose the party to merge and the party to keep");
    if (from.id === into.id) throw new Error("Choose two different parties");
    into.amountDue = round2(into.amountDue + from.amountDue);
    into.fineGold = round3(into.fineGold + from.fineGold);
    into.fineSilver = round3(into.fineSilver + from.fineSilver);
    for (const voucher of data.accountVouchers) {
      if (voucher.partyId === from.id) {
        voucher.partyId = into.id;
        voucher.partyName = into.name;
      }
    }
    from.active = false;
    from.amountDue = 0;
    from.fineGold = 0;
    from.fineSilver = 0;
    syncPartyBalance(data, from);
    syncPartyBalance(data, into);
    return;
  }

  if (action === "save_account_party") {
    const name = text(p.name);
    if (!name) throw new Error("Party name is required");
    const category = CATEGORIES.includes(text(p.category) as AccountPartyCategory)
      ? (text(p.category) as AccountPartyCategory)
      : "SUNDRY DEBTORS";
    const id = text(p.id);
    const existing = id ? data.accountParties.find((x) => x.id === id) : undefined;
    if (!existing && data.accountParties.some((x) => x.name.toLowerCase() === name.toLowerCase())) {
      throw new Error("A party with this name already exists");
    }
    if (existing) {
      existing.name = name;
      existing.category = category;
      existing.mobile = text(p.mobile);
      existing.active = p.active !== false;
      if ("city" in p) existing.city = text(p.city);
      if ("location" in p) existing.location = text(p.location);
      if ("accountGroup" in p) existing.accountGroup = text(p.accountGroup);
      if ("staff" in p) existing.staff = p.staff === true || p.staff === "true";
      if ("staffCategory" in p) existing.staffCategory = text(p.staffCategory);
      if ("monthlyTarget" in p) {
        const target = round2(num(p.monthlyTarget));
        if (target < 0) throw new Error("Monthly target cannot be negative");
        existing.monthlyTarget = target;
      }
      syncPartyBalance(data, existing);
      return;
    }
    const party: AccountParty = {
      id: uid("ap"),
      name,
      category,
      mobile: text(p.mobile),
      amountDue: round2(num(p.amountDue)),
      fineGold: round3(num(p.fineGold)),
      fineSilver: round3(num(p.fineSilver)),
      active: true,
      city: text(p.city),
      location: text(p.location),
      accountGroup: text(p.accountGroup),
      staff: p.staff === true || p.staff === "true",
      staffCategory: text(p.staffCategory),
      monthlyTarget: Math.max(0, round2(num(p.monthlyTarget))),
    };
    data.accountParties.unshift(party);
    syncPartyBalance(data, party);
    return;
  }

  if (action === "post_account_voucher") {
    const book = text(p.book) as AccountBook;
    if (!["cash", "bank", "journal", "metal"].includes(book)) throw new Error("Choose cash, bank, journal, or metal");
    const kind = text(p.kind);
    const amount = round2(num(p.amount));
    const grossWt = round3(num(p.grossWt));
    const tunch = num(p.tunch);
    if (amount < 0 || grossWt < 0) throw new Error("Amount and weight cannot be negative");

    if (kind === "contra") {
      if (book !== "cash" && book !== "bank") throw new Error("Contra is only for cash and bank");
      if (!(amount > 0)) throw new Error("Contra amount must be more than 0");
      const fromBook = book;
      const toBook: AccountBook = fromBook === "cash" ? "bank" : "cash";
      pushVoucher(data, {
        book: fromBook,
        kind: "contra",
        partyId: "",
        partyName: fromBook === "cash" ? "Cash" : "Bank",
        contraPartyId: "",
        contraPartyName: toBook === "cash" ? "Cash" : "Bank",
        side: "credit",
        amount,
        fineGold: 0,
        fineSilver: 0,
        metal: "",
        grossWt: 0,
        tunch: 0,
        bagId: "",
        bagNo: "",
        jobCardId: "",
        jobNo: "",
        source: "contra",
        sourceId: "",
        note: text(p.note) || `Contra ${fromBook} to ${toBook}`,
        userName: user?.name || "User",
      });
      pushVoucher(data, {
        book: toBook,
        kind: "contra",
        partyId: "",
        partyName: toBook === "cash" ? "Cash" : "Bank",
        contraPartyId: "",
        contraPartyName: fromBook === "cash" ? "Cash" : "Bank",
        side: "debit",
        amount,
        fineGold: 0,
        fineSilver: 0,
        metal: "",
        grossWt: 0,
        tunch: 0,
        bagId: "",
        bagNo: "",
        jobCardId: "",
        jobNo: "",
        source: "contra",
        sourceId: "",
        note: text(p.note) || `Contra ${fromBook} to ${toBook}`,
        userName: user?.name || "User",
      });
      return;
    }

    const party = findParty(data, text(p.partyId), text(p.partyName));
    if (!party) throw new Error("Choose a party");
    if (!party.active) throw new Error("This party is inactive");

    if (book === "cash" || book === "bank") {
      if (kind !== "receipt" && kind !== "payment") throw new Error("Cash and bank vouchers are receipt or payment");
      if (!(amount > 0)) throw new Error("Amount must be more than 0");
      party.amountDue = round2(kind === "receipt" ? party.amountDue - amount : party.amountDue + amount);
      syncPartyBalance(data, party);
      pushVoucher(data, {
        book,
        kind,
        partyId: party.id,
        partyName: party.name,
        contraPartyId: "",
        contraPartyName: "",
        side: kind === "receipt" ? "credit" : "debit",
        amount,
        fineGold: 0,
        fineSilver: 0,
        metal: "",
        grossWt: 0,
        tunch: 0,
        bagId: text(p.bagId),
        bagNo: text(p.bagNo),
        jobCardId: text(p.jobCardId),
        jobNo: text(p.jobNo),
        source: "manual",
        sourceId: "",
        note: text(p.note),
        userName: user?.name || "User",
      });
      return;
    }

    if (book === "journal") {
      if (!(amount > 0)) throw new Error("Journal amount must be more than 0");
      const side = text(p.side) === "credit" ? "credit" : "debit";
      party.amountDue = round2(side === "debit" ? party.amountDue + amount : party.amountDue - amount);
      syncPartyBalance(data, party);
      const contra = text(p.contraPartyId) ? findParty(data, text(p.contraPartyId), "") : undefined;
      if (text(p.contraPartyId) && !contra) throw new Error("Contra party not found");
      if (contra) {
        if (contra.id === party.id) throw new Error("Journal contra party must be different");
        contra.amountDue = round2(side === "debit" ? contra.amountDue - amount : contra.amountDue + amount);
        syncPartyBalance(data, contra);
      }
      pushVoucher(data, {
        book: "journal",
        kind: "journal",
        partyId: party.id,
        partyName: party.name,
        contraPartyId: contra?.id || "",
        contraPartyName: contra?.name || "",
        side,
        amount,
        fineGold: 0,
        fineSilver: 0,
        metal: "",
        grossWt: 0,
        tunch: 0,
        bagId: text(p.bagId),
        bagNo: text(p.bagNo),
        jobCardId: text(p.jobCardId),
        jobNo: text(p.jobNo),
        source: "manual",
        sourceId: "",
        note: text(p.note),
        userName: user?.name || "User",
      });
      return;
    }

    if (kind !== "metal_issue" && kind !== "metal_receive") throw new Error("Metal voucher is issue or receive");
    if (!(grossWt > 0)) throw new Error("Gross weight must be more than 0");
    if (tunch <= 0 || tunch > 100) throw new Error("Tunch must be between 0 and 100");
    const lessWt = round3(Math.max(0, num(p.lessWt)));
    if (lessWt - grossWt > 0.0005) throw new Error("Less weight cannot be more than gross weight");
    const netWt = round3(grossWt - lessWt);
    if (!(netWt > 0)) throw new Error("Net weight must be more than 0");
    const fine = fineOf(netWt, tunch);
    const metal = text(p.metal) || "gold";
    const sideMetal = metalSide(metal);
    const delta = kind === "metal_issue" ? fine : -fine;
    if (sideMetal === "silver") party.fineSilver = round3(party.fineSilver + delta);
    else party.fineGold = round3(party.fineGold + delta);
    if (amount > 0) party.amountDue = round2(kind === "metal_issue" ? party.amountDue + amount : party.amountDue - amount);
    syncPartyBalance(data, party);
    const bag = text(p.bagId) ? data.bags.find((b) => b.id === text(p.bagId)) : undefined;
    if (text(p.bagId) && !bag) throw new Error("Bag not found");
    pushVoucher(data, {
      book: "metal",
      kind,
      partyId: party.id,
      partyName: party.name,
      contraPartyId: "",
      contraPartyName: "",
      side: kind === "metal_issue" ? "debit" : "credit",
      amount,
      fineGold: sideMetal === "gold" ? fine : 0,
      fineSilver: sideMetal === "silver" ? fine : 0,
      metal,
      grossWt,
      tunch,
      bagId: bag?.id || "",
      bagNo: bag?.bagNo || text(p.bagNo),
      jobCardId: text(p.jobCardId),
      jobNo: text(p.jobNo),
      source: "manual",
      sourceId: "",
      note: text(p.note),
      userName: user?.name || "User",
    });
    return;
  }

  if (action === "recover_wage") {
    const row = data.wageRecoveries.find((w) => w.id === text(p.id));
    if (!row) throw new Error("Wage recovery not found");
    if (row.status === "recovered") throw new Error("This wage recovery is already closed");
    const amount = round2(num(p.amount));
    if (!(amount > 0)) throw new Error("Recovery amount must be more than 0");
    const left = round2(row.amount - row.recovered);
    if (amount - left > 0.009) throw new Error(`Only ${left} is still open on this recovery`);
    row.recovered = round2(row.recovered + amount);
    row.status = row.amount - row.recovered <= 0.009 ? "recovered" : "partial";
    const party = data.accountParties.find((x) => x.id === row.partyId) || ensureParty(data, row.karigarName, "KARIGAR");
    party.amountDue = round2(party.amountDue - amount);
    syncPartyBalance(data, party);
    pushVoucher(data, {
      book: text(p.book) === "bank" ? "bank" : "cash",
      kind: "receipt",
      partyId: party.id,
      partyName: party.name,
      contraPartyId: "",
      contraPartyName: "",
      side: "credit",
      amount,
      fineGold: 0,
      fineSilver: 0,
      metal: "",
      grossWt: 0,
      tunch: 0,
      bagId: "",
      bagNo: row.bagNo,
      jobCardId: row.jobCardId,
      jobNo: row.jobNo,
      source: "wage",
      sourceId: row.id,
      note: text(p.note) || `Wage recovery ${row.jobNo}`,
      userName: user?.name || "User",
    });
    return;
  }

  if (action === "save_stamp_account") {
    const stamp = text(p.stamp);
    const party = data.accountParties.find((row) => row.id === text(p.partyId));
    if (!stamp) throw new Error("Stamp is required");
    if (!party) throw new Error("Choose the account for this stamp");
    data.stampAccounts = data.stampAccounts || [];
    const existing = data.stampAccounts.find((row) => row.stamp.toLowerCase() === stamp.toLowerCase());
    if (existing) {
      existing.partyId = party.id;
      existing.partyName = party.name;
      return;
    }
    data.stampAccounts.unshift({ id: uid("sa"), stamp, partyId: party.id, partyName: party.name });
    return;
  }

  if (action === "post_interest_combined") {
    const party = data.accountParties.find((row) => row.id === text(p.partyId));
    if (!party) throw new Error("Party not found");
    const days = Math.max(1, Math.round(num(p.days) || 1));
    const amountRate = num(p.rate) || data.settings.interestRateAmount || 0;
    const metal = text(p.metal) === "silver" ? "silver" : "gold";
    const metalRate = metal === "silver" ? data.settings.interestRateSilver || amountRate : data.settings.interestRateGold || amountRate;
    if (!(amountRate > 0) || amountRate > 100) throw new Error("Amount interest rate must be more than 0 and at most 100");
    if (!(metalRate > 0) || metalRate > 100) throw new Error("Metal interest rate must be more than 0 and at most 100");
    data.interestPosts = data.interestPosts || [];
    const date = todayISO();
    const amountBase = party.amountDue;
    const metalBase = metal === "silver" ? party.fineSilver : party.fineGold;
    if (!(Math.abs(amountBase) > 0) && !(Math.abs(metalBase) > 0)) {
      throw new Error("There is no amount or metal balance to charge");
    }
    if (Math.abs(amountBase) > 0) {
      const interest = round2((Math.abs(party.amountDue) * amountRate * days) / 36500);
      const base = amountBase;
      party.amountDue = round2(party.amountDue + (base >= 0 ? interest : -interest));
      data.interestPosts.unshift({
        id: uid("ip"),
        partyId: party.id,
        partyName: party.name,
        on: "amount",
        base: round3(base),
        rate: amountRate,
        days,
        interest,
        date,
      });
    }
    if (Math.abs(metalBase) > 0) {
      const interest = round3((Math.abs(metalBase) * metalRate * days) / 36500);
      if (metal === "silver") party.fineSilver = round3(party.fineSilver + (metalBase >= 0 ? interest : -interest));
      else party.fineGold = round3(party.fineGold + (metalBase >= 0 ? interest : -interest));
      data.interestPosts.unshift({
        id: uid("ip"),
        partyId: party.id,
        partyName: party.name,
        on: metal,
        base: round3(metalBase),
        rate: metalRate,
        days,
        interest,
        date,
      });
    }
    syncPartyBalance(data, party);
    return;
  }

  throw new Error(`Unknown account action: ${action}`);
}

export function bookBalance(data: StoreData, book: "cash" | "bank") {
  ensureAccounts(data);
  return round2(
    data.accountVouchers
      .filter((v) => v.book === book)
      .reduce((sum, v) => {
        if (v.kind === "receipt" || (v.kind === "contra" && v.side === "debit")) return sum + v.amount;
        if (v.kind === "payment" || (v.kind === "contra" && v.side === "credit")) return sum - v.amount;
        return sum;
      }, 0),
  );
}
