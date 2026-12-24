import { addToLot, liveLot, takeFromLot } from "./material-stock";
import { todayISO, uid } from "./money";
import { ensureAccounts, ensureParty } from "./accounts";
import { ensureTrade } from "./trade";
import type {
  AccountParty,
  AccountVoucher,
  BillingVoucher,
  BillingVoucherKind,
  GirviPledge,
  GstDoc,
  KittyAccount,
  StoreData,
  TradeMember,
  User,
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

function dateOf(v: unknown) {
  const raw = text(v);
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  return todayISO();
}

function addMonths(iso: string, months: number) {
  const [year, month, day] = iso.split("-").map(Number);
  const d = new Date(year, month - 1 + months, day);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function monthsStarted(from: string, asOf: string) {
  const start = new Date(from + "T00:00:00");
  const end = new Date(asOf + "T00:00:00");
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
  const days = Math.floor((end.getTime() - start.getTime()) / 86400000);
  if (days < 0) return 0;
  return Math.max(1, Math.ceil((days + 1) / 30));
}

export function girviInterestNow(loan: GirviPledge, asOf = todayISO()) {
  if (loan.status !== "pledged" && loan.status !== "transferred") return 0;
  if (loan.status === "transferred" && !loan.openingTransfer) return 0;
  const settledToday = asOf === loan.interestFrom && (loan.interestPaid > 0 || loan.accruedInterest > 0);
  if (settledToday) return round2(Math.max(0, loan.accruedInterest));
  const months = monthsStarted(loan.interestFrom, asOf);
  const fresh = round2((loan.principalOpen * loan.rateMonthly * months) / 100);
  return round2(Math.max(0, loan.accruedInterest + fresh));
}

function hindiMonthKey(label: string) {
  const parts = label.trim().split(/\s+/);
  return parts[0] || label.trim();
}

export function girviInterestConfigured(data: StoreData, loan: GirviPledge, asOf = todayISO()) {
  const english = girviInterestNow(loan, asOf);
  const mode = data.settings?.girviCalendar || "english";
  if (mode === "english") return english;
  const rows = (data.hindiDates || []).filter((row) => row.englishDate >= loan.interestFrom && row.englishDate <= asOf);
  if (!rows.length) return english;
  const months = new Set(rows.map((row) => hindiMonthKey(row.hindiDate))).size;
  const fresh = round2((loan.principalOpen * loan.rateMonthly * Math.max(1, months)) / 100);
  const hindi = round2(Math.max(0, loan.accruedInterest + (asOf === loan.interestFrom && (loan.interestPaid > 0 || loan.accruedInterest > 0) ? 0 : fresh)));
  if (mode === "hindi") return hindi;
  return Math.max(english, hindi);
}

export function takeVoucherNumber(data: StoreData, kind: string, prefix: string, used: string[]) {
  data.voucherSeries = data.voucherSeries || [];
  let row = data.voucherSeries.find((item) => item.kind === kind);
  if (!row) {
    row = { id: uid("vs"), kind, prefix, nextNo: 1 };
    data.voucherSeries.push(row);
  }
  const taken = new Set(used);
  let next = Math.max(1, row.nextNo || 1);
  let number = `${row.prefix}-${String(next).padStart(4, "0")}`;
  while (taken.has(number)) {
    next += 1;
    number = `${row.prefix}-${String(next).padStart(4, "0")}`;
  }
  row.nextNo = next + 1;
  return number;
}

export function kittyBonus(monthly: number, months: number, bonusMonths: number, bonusPercent: number) {
  return round2(monthly * bonusMonths + (monthly * months * bonusPercent) / 100);
}

export const BOOKS_ACTIONS = new Set([
  "post_gst_doc",
  "cancel_gst_doc",
  "pledge_girvi",
  "pay_girvi",
  "redeem_girvi",
  "auction_girvi",
  "opening_girvi_amount",
  "pay_girvi_multiple",
  "opening_girvi_transfer_receipt",
  "import_opening_girvi",
  "import_hindi_calendar",
  "save_kitty_plan",
  "open_kitty",
  "pay_kitty",
  "close_kitty",
  "default_kitty",
  "post_billing_voucher",
  "mark_gst_delivered",
]);

export function ensureBooks(data: StoreData) {
  data.gstDocs = data.gstDocs || [];
  data.girviPledges = data.girviPledges || [];
  data.girviMovements = data.girviMovements || [];
  data.kittyPlans = data.kittyPlans || [];
  data.kittyAccounts = data.kittyAccounts || [];
  data.kittyInstallments = data.kittyInstallments || [];
  data.billingVouchers = data.billingVouchers || [];
  data.accountVouchers = data.accountVouchers || [];
  for (const doc of data.gstDocs) {
    if (doc.status !== "posted" || !(doc.grandTotal > 0)) continue;
    const party = data.accountParties.find((row) => row.id === doc.partyId);
    if (!party) continue;
    const hasInvoice = data.accountVouchers.some(
      (row) => row.source === "gst" && row.sourceId === doc.id && row.book === "journal" && row.note.includes(" invoice"),
    );
    if (!hasInvoice) pushGstInvoice(data, doc, party, false);
  }
  if (data.kittyPlans.length) return;
  data.kittyPlans.push(
    { id: "kp-akshaya", name: "Akshaya gold kitty", months: 11, monthlyAmount: 5000, bonusMonths: 1, bonusPercent: 0, active: true },
    { id: "kp-silver", name: "Silver savings kitty", months: 6, monthlyAmount: 2000, bonusMonths: 0, bonusPercent: 3, active: true },
  );
}

function syncBalance(data: StoreData, party: AccountParty) {
  data.partyBalances = data.partyBalances || [];
  const row = data.partyBalances.find((p) => p.name.toLowerCase() === party.name.toLowerCase());
  if (!row) {
    data.partyBalances.unshift({
      id: uid("pb"),
      name: party.name,
      category: party.category === "KARIGAR" ? "JOBWORKER" : party.category,
      mobile: party.mobile,
      amountDue: round2(Math.abs(party.amountDue)),
      metalDue: round3(party.fineGold + party.fineSilver),
    });
    return;
  }
  row.amountDue = round2(Math.abs(party.amountDue));
  row.metalDue = round3(party.fineGold + party.fineSilver);
}

const BILLING_KINDS: BillingVoucherKind[] = [
  "commission",
  "naam",
  "naam_sauda",
  "jama",
  "jama_sauda",
  "depreciation",
  "society",
  "capital_interest",
];

function matchPartyRate(
  data: StoreData,
  party: AccountParty,
  input: { itemName: string; groupName: string; stamp: string },
) {
  const partyName = party.name.toLowerCase();
  const accountGroup = (party.accountGroup || "").toLowerCase();
  let best: { score: number; rate: number; labour: number; wastage: number } | null = null;
  for (const row of data.partyRates || []) {
    const scope = row.scope || "party";
    const named = row.partyName.toLowerCase();
    if (scope === "party" && named !== partyName && named !== "all parties") continue;
    if (named && named !== "all parties" && named !== partyName) continue;
    if (row.groupName && input.groupName && row.groupName.toLowerCase() !== input.groupName.toLowerCase()) continue;
    if (row.itemName && input.itemName && row.itemName.toLowerCase() !== input.itemName.toLowerCase()) continue;
    if (row.stamp && input.stamp && row.stamp.toLowerCase() !== input.stamp.toLowerCase()) continue;
    if (row.accountGroup && accountGroup && row.accountGroup.toLowerCase() !== accountGroup) continue;
    if (scope === "group" && row.groupName && input.groupName && row.groupName.toLowerCase() !== input.groupName.toLowerCase()) continue;
    if (scope === "item" && row.itemName && input.itemName && row.itemName.toLowerCase() !== input.itemName.toLowerCase()) continue;
    if (scope === "stamp" && row.stamp && input.stamp && row.stamp.toLowerCase() !== input.stamp.toLowerCase()) continue;
    let score = 1;
    if (named === partyName) score += 8;
    if (row.itemName) score += 4;
    if (row.stamp) score += 2;
    if (row.groupName) score += 1;
    if (!best || score > best.score) {
      best = { score, rate: row.rate, labour: row.labour, wastage: row.wastage || 0 };
    }
  }
  return best;
}

function postBillingVoucher(
  data: StoreData,
  input: {
    kind: BillingVoucherKind;
    party: AccountParty;
    amount: number;
    saudaId: string;
    sundryId: string;
    narration: string;
    date: string;
    userName: string;
  },
) {
  const amount = round2(input.amount);
  if (!(amount > 0)) throw new Error("Voucher amount must be more than 0");
  let saudaNo = "";
  if (input.kind === "naam_sauda" || input.kind === "jama_sauda") {
    const sauda = (data.pendingSaudas || []).find((row) => row.id === input.saudaId);
    if (!sauda) throw new Error("Choose the sauda this voucher settles");
    if (sauda.partyId && sauda.partyId !== input.party.id && sauda.partyName.toLowerCase() !== input.party.name.toLowerCase()) {
      throw new Error("This sauda belongs to another party");
    }
    saudaNo = sauda.number;
  }
  const increasesDue = input.kind === "naam" || input.kind === "naam_sauda" || input.kind === "society";
  input.party.amountDue = round2(input.party.amountDue + (increasesDue ? amount : -amount));
  syncBalance(data, input.party);
  const voucher: BillingVoucher = {
    id: uid("bv"),
    number: `BV-${String((data.billingVouchers || []).length + 1).padStart(4, "0")}`,
    kind: input.kind,
    partyId: input.party.id,
    partyName: input.party.name,
    amount,
    saudaId: input.saudaId,
    saudaNo,
    sundryId: input.sundryId,
    narration: input.narration,
    date: input.date,
    status: "posted",
  };
  data.billingVouchers = data.billingVouchers || [];
  data.billingVouchers.unshift(voucher);
  data.accountVouchers = data.accountVouchers || [];
  data.accountVouchers.unshift({
    id: uid("av"),
    number: `AV-${String(data.accountVouchers.length + 1).padStart(4, "0")}`,
    book: "journal",
    kind: "journal",
    partyId: input.party.id,
    partyName: input.party.name,
    contraPartyId: "",
    contraPartyName: "",
    side: increasesDue ? "debit" : "credit",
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
    source: "billing",
    sourceId: voucher.id,
    note: `${voucher.number} ${input.kind.replace(/_/g, " ")} · ${input.party.name}${input.narration ? ` · ${input.narration}` : ""}`,
    at: `${input.date}T12:00:00.000Z`,
    userName: input.userName,
  });
  return voucher;
}

function partyFrom(data: StoreData, memberId: string, partyId: string) {
  ensureAccounts(data);
  ensureTrade(data);
  let member: TradeMember | undefined;
  if (memberId) {
    member = data.tradeMembers.find((m) => m.id === memberId);
    if (!member) throw new Error("Choose a member");
    if (!member.active) throw new Error("This member is inactive");
    const party =
      data.accountParties.find((p) => p.id === member!.partyId) || ensureParty(data, member.name, "RETAIL");
    member.partyId = party.id;
    member.partyName = party.name;
    return { member, party };
  }
  const party = data.accountParties.find((p) => p.id === partyId);
  if (!party) throw new Error("Choose a member or a party");
  if (!party.active) throw new Error("This party is inactive");
  return { member: undefined, party };
}

function pushGstInvoice(data: StoreData, doc: GstDoc, party: AccountParty, reverse: boolean) {
  if (!(doc.grandTotal > 0)) return;
  const sale = doc.kind === "sale";
  const debit = reverse ? !sale : sale;
  data.accountVouchers = data.accountVouchers || [];
  data.accountVouchers.unshift({
    id: uid("av"),
    number: `AV-${String(data.accountVouchers.length + 1).padStart(4, "0")}`,
    book: "journal",
    kind: "journal",
    partyId: party.id,
    partyName: party.name,
    contraPartyId: "",
    contraPartyName: "",
    side: debit ? "debit" : "credit",
    amount: round2(doc.grandTotal),
    fineGold: 0,
    fineSilver: 0,
    metal: "",
    grossWt: 0,
    tunch: 0,
    bagId: "",
    bagNo: "",
    jobCardId: "",
    jobNo: "",
    source: "gst",
    sourceId: doc.id,
    note: reverse ? `Cancel ${doc.number} invoice · ${party.name}` : `${doc.number} ${doc.kind} invoice · ${party.name}`,
    at: `${reverse ? todayISO() : doc.date}T12:00:00.000Z`,
    userName: "User",
  });
}

function pushCash(
  data: StoreData,
  input: {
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
  data.accountVouchers = data.accountVouchers || [];
  const voucher: AccountVoucher = {
    id: uid("av"),
    number: `AV-${String(data.accountVouchers.length + 1).padStart(4, "0")}`,
    book: "cash",
    kind: input.kind,
    partyId: input.party.id,
    partyName: input.party.name,
    contraPartyId: "",
    contraPartyName: "",
    side: input.kind === "receipt" ? "credit" : "debit",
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

function pushGirviMove(
  data: StoreData,
  pledge: GirviPledge,
  kind: "pledge" | "interest" | "part_payment" | "redeem" | "auction",
  amount: number,
  interestPart: number,
  principalPart: number,
  date: string,
  note: string,
) {
  data.girviMovements.unshift({
    id: uid("gm"),
    pledgeId: pledge.id,
    number: pledge.number,
    kind,
    amount: round2(amount),
    interestPart: round2(interestPart),
    principalPart: round2(principalPart),
    date,
    note,
  });
}

function crystallize(data: StoreData, loan: GirviPledge, asOf: string) {
  const due = girviInterestConfigured(data, loan, asOf);
  loan.accruedInterest = due;
  loan.interestFrom = asOf;
  return due;
}

export function applyBooksAction(data: StoreData, action: string, p: Record<string, unknown>, user?: User | null) {
  ensureBooks(data);
  ensureAccounts(data);
  const userName = user?.name || "User";

  if (action === "post_gst_doc") {
    const kind = text(p.kind) === "purchase" ? "purchase" : "sale";
    const { member, party } = partyFrom(data, text(p.memberId), text(p.partyId));
    const place = text(p.place) === "inter" ? "inter" : "intra";
    const qty = Math.max(1, Math.round(num(p.qty) || 1));
    const grossWt = round3(num(p.grossWt));
    const netWt = round3(num(p.netWt));
    const tunch = num(p.tunch);
    const gstRate = num(p.gstRate);
    const paid = round2(num(p.paid));
    if (grossWt < 0 || netWt < 0) throw new Error("Weight cannot be negative");
    if (grossWt > 0 && netWt - grossWt > 0.0005) throw new Error("Net weight cannot be more than gross weight");
    if (tunch < 0 || tunch > 100) throw new Error("Tunch must be between 0 and 100");
    if (gstRate < 0 || gstRate > 28) throw new Error("GST rate must be between 0 and 28");
    if (paid < 0) throw new Error("Paid amount cannot be negative");

    const pieceId = text(p.pieceId);
    const retailSaleId = text(p.retailSaleId);
    const piece = pieceId ? data.jewelryPieces.find((x) => x.id === pieceId) : undefined;
    if (pieceId && !piece) throw new Error("Finished piece not found");
    const sale = retailSaleId ? data.retailSales.find((x) => x.id === retailSaleId) : undefined;
    if (retailSaleId && !sale) throw new Error("Retail sale not found");
    if (sale && sale.status !== "sold") throw new Error("Only a sold retail sale can be invoiced");
    if (sale && data.gstDocs.some((d) => d.retailSaleId === sale.id && d.status === "posted")) {
      throw new Error("This retail sale already has a GST document");
    }

    let taxable = round2(num(p.taxable));
    if (!(taxable > 0) && sale) taxable = round2(sale.amount);
    if (!(taxable > 0) && piece) taxable = round2(piece.amount);
    if (!(taxable > 0)) taxable = round2(netWt * num(p.rate));
    const matchedRate = data.settings?.featureSwitches?.partyRates
      ? matchPartyRate(data, party, { itemName: text(p.itemName), groupName: text(p.groupName), stamp: text(p.stamp) })
      : null;
    if (!(taxable > 0) && matchedRate && matchedRate.rate > 0) taxable = round2(matchedRate.rate * netWt);
    if (!(taxable > 0)) throw new Error("Taxable amount must be more than 0");

    let labour = round2(num(p.labour));
    const polish = round2(num(p.polish));
    const making = round2(num(p.making));
    let wastagePercent = num(p.wastagePercent);
    if (matchedRate) {
      if (!(labour > 0) && matchedRate.labour > 0) labour = round2(matchedRate.labour);
      if (!(wastagePercent > 0) && matchedRate.wastage > 0) wastagePercent = matchedRate.wastage;
    }
    let discount = round2(num(p.discount));
    let sundry = round2(num(p.sundry));
    if (p.useLabourRate) {
      const rate = (data.labourRates || []).find((r) => {
        const partyName = member?.name || party.name;
        if (r.partyName && r.partyName.toLowerCase() !== partyName.toLowerCase() && r.partyName.toLowerCase() !== party.name.toLowerCase()) return false;
        if (text(p.itemName) && r.itemName && r.itemName.toLowerCase() !== text(p.itemName).toLowerCase()) return false;
        if (text(p.stamp) && r.stamp && r.stamp.toLowerCase() !== text(p.stamp).toLowerCase()) return false;
        const from = r.weightFrom ?? 0;
        const to = r.weightTo && r.weightTo > 0 ? r.weightTo : Number.POSITIVE_INFINITY;
        return netWt >= from && netWt <= to;
      });
      if (rate) {
        labour = round2(rate.upon === "fixed" ? rate.labour : rate.upon === "pcs" ? rate.labour * qty : rate.labour * netWt);
        if (!(wastagePercent > 0) && rate.wastage > 0) {
          /* wastage from the rate is applied below when the caller left wastage at 0 */
        }
      }
    }
    const sundryRow = text(p.sundryId) ? (data.billSundries || []).find((s) => s.id === text(p.sundryId) && s.active) : undefined;
    if (text(p.sundryId) && !sundryRow) throw new Error("Bill sundry not found");
    if (sundryRow?.appliesTo && sundryRow.appliesTo !== kind) {
      throw new Error(`This sundry is for ${sundryRow.appliesTo}, not ${kind}`);
    }
    if (sundryRow) {
      const extra = round2(sundryRow.amount + (taxable * sundryRow.percent) / 100);
      if (sundryRow.kind === "discount") discount = round2(discount + extra);
      else sundry = round2(sundry + extra);
    }
    const couponAmount = round2(num(p.couponAmount));
    if (couponAmount < 0) throw new Error("Coupon amount cannot be negative");
    const commission = round2(num(p.commission));
    if (commission < 0) throw new Error("Commission cannot be negative");
    const payMode = text(p.payMode) === "online" ? "online" : "cash";
    const onlineRef = text(p.onlineRef);
    if (payMode === "online" && paid > 0 && !onlineRef) throw new Error("Enter the online payment reference");
    if (data.settings?.featureSwitches?.agentCommission && commission > 0 && text(p.salesman)) {
      const agent = data.accountParties.find((row) => row.name.toLowerCase() === text(p.salesman).toLowerCase());
      if (!agent) throw new Error("Agent commission needs a party with the salesman name");
    }
    const appliedWastage = wastagePercent > 0 ? wastagePercent : p.useLabourRate ? (data.labourRates || []).find((r) => r.wastage > 0)?.wastage || 0 : 0;
    const wastageAmount = round2((taxable * appliedWastage) / 100);
    if ([labour, polish, making, discount, sundry, wastagePercent].some((v) => v < 0) || wastagePercent > 100) {
      throw new Error("Labour, wastage, polish, making, discount, and sundry must be valid");
    }
    taxable = round2(taxable + labour + polish + making + wastageAmount + sundry - discount - couponAmount);
    if (!(taxable > 0)) throw new Error("Taxable amount after charges must be more than 0");

    const tax = round2((taxable * gstRate) / 100);
    const cgst = place === "intra" ? round2(tax / 2) : 0;
    const sgst = place === "intra" ? round2(tax - cgst) : 0;
    const igst = place === "inter" ? tax : 0;
    const raw = round2(taxable + cgst + sgst + igst);
    const grandTotal = Math.round(raw);
    const roundOff = round2(grandTotal - raw);
    if (paid - grandTotal > 0.009) throw new Error("Paid amount cannot be more than the invoice total");
    const unpaid = round2(grandTotal - paid);

    let soldPiece = false;
    let tagNo = sale?.tagNo || piece?.tagNo || "";
    if (kind === "sale" && piece) {
      if (piece.status === "stock") {
        piece.status = "sold";
        piece.partyName = member?.name || party.name;
        const tag = data.stockTags.find((t) => t.tagNo === piece.tagNo || (piece.bagId && t.bagId === piece.bagId));
        if (tag) {
          tag.status = "sold";
          tag.partyName = member?.name || party.name;
        }
        tagNo = piece.tagNo;
        soldPiece = true;
        data.jewelryTxns.unshift({
          id: uid("jt"),
          kind: "sale",
          pieceId: piece.id,
          tagNo: piece.tagNo,
          partyName: member?.name || party.name,
          metal: piece.metal,
          grossWt: piece.grossWt,
          amount: grandTotal,
          note: `GST sale · ${member?.name || party.name}`,
          at: new Date().toISOString(),
          userId: user?.id || "",
          userName,
        });
      } else if (piece.status !== "sold") {
        throw new Error("Only stock or already sold pieces can be invoiced");
      }
    }

    const lotId = text(p.lotId);
    if (kind === "purchase" && lotId) {
      const lot = data.materialLots.find((l) => l.id === lotId);
      if (!lot) throw new Error("Material lot not found");
      if (!(netWt > 0)) throw new Error("Purchase into a lot needs net weight");
      addToLot(data, lot, netWt, 0);
      data.materialTxns.unshift({
        id: uid("mt"),
        lotId: lot.id,
        kind: "in",
        qty: 0,
        weight: netWt,
        note: `GST purchase · ${party.name}`,
        at: new Date().toISOString(),
        userId: user?.id || "",
      });
    }

    const switches = data.settings?.featureSwitches || {};
    if (kind === "sale" && switches.creditNeedsPhone && unpaid > 0.009 && !text(party.mobile)) {
      throw new Error(`${party.name} needs a phone number before credit is allowed`);
    }
    if (kind === "sale" && switches.warnBlankCharges && !(labour > 0) && !(making > 0) && !(appliedWastage > 0)) {
      throw new Error("Enter labour, making, or wastage before posting this bill");
    }
    if (kind === "sale" && (party.creditLimit || 0) > 0 && party.amountDue + unpaid - (party.creditLimit || 0) > 0.009) {
      throw new Error(`${party.name} is over the credit limit`);
    }
    if (kind === "sale" && (party.creditDays || 0) > 0) {
      const overdue = data.gstDocs.find((d) => {
        if (d.partyId !== party.id || d.kind !== "sale" || d.status !== "posted" || !(d.unpaid > 0)) return false;
        const age = Math.floor((Date.parse(todayISO()) - Date.parse(d.date)) / 86400000);
        return age > (party.creditDays || 0);
      });
      if (overdue) throw new Error(`${party.name} has a bill older than the credit days`);
    }
    if (kind === "sale") party.amountDue = round2(party.amountDue + unpaid);
    else party.amountDue = round2(party.amountDue - unpaid);
    syncBalance(data, party);

    const prefix = kind === "sale" ? "GS" : "GP";
    const series = (data.voucherSeries || []).find((row) => row.kind === kind);
    const usedPrefix = series?.prefix || prefix;
    const highest = data.gstDocs.reduce((max, row) => {
      if (row.kind !== kind) return max;
      const plain = row.number.match(new RegExp(`^${usedPrefix}-(\\d+)$`));
      return plain ? Math.max(max, Number(plain[1])) : max;
    }, 0);
    let seq = Math.max(highest + 1, series?.nextNo || 0, 1);
    let number = `${usedPrefix}-${String(seq).padStart(4, "0")}`;
    if (kind === "sale" && data.settings?.featureSwitches?.dailyBillFromOne) {
      const today = todayISO();
      const day = today.replace(/-/g, "");
      if (data.settings.billDay !== today) {
        data.settings.billDay = today;
        if (series) series.nextNo = 1;
      }
      const dayHighest = data.gstDocs.reduce((max, row) => {
        const match = row.number.match(new RegExp(`^${usedPrefix}-${day}-(\\d+)$`));
        return match ? Math.max(max, Number(match[1])) : max;
      }, 0);
      seq = Math.max(dayHighest + 1, series?.nextNo || 1);
      number = `${usedPrefix}-${day}-${String(seq).padStart(4, "0")}`;
    }
    if (series) series.nextNo = seq + 1;
    const doc: GstDoc = {
      id: uid("gst"),
      number,
      kind,
      partyId: party.id,
      partyName: party.name,
      memberId: member?.id || "",
      memberName: member?.name || "",
      place,
      hsn: text(p.hsn) || data.settings?.hsnDefault || "7113",
      description: text(p.description) || (kind === "sale" ? "Jewellery sale" : "Jewellery purchase"),
      qty,
      grossWt,
      netWt,
      tunch,
      fineWt: fineOf(netWt, tunch),
      taxable,
      gstRate,
      cgst,
      sgst,
      igst,
      roundOff,
      grandTotal,
      paid,
      unpaid,
      pieceId: piece?.id || "",
      tagNo,
      retailSaleId: sale?.id || "",
      lotId: kind === "purchase" ? lotId : "",
      soldPiece,
      status: "posted",
      date: dateOf(p.date),
      at: new Date().toISOString(),
      labour,
      polish,
      making,
      wastageAmount,
      wastagePercent: appliedWastage,
      discount,
      sundry,
      stamp: text(p.stamp),
      itemName: text(p.itemName),
      groupName: text(p.groupName),
      salesman: text(p.salesman),
      couponCode: text(p.couponCode),
      couponAmount,
      payMode,
      onlineRef,
      narration: text(p.narration),
      delivered: false,
      sundryId: sundryRow?.id || "",
      commission,
    };
    data.gstDocs.unshift(doc);
    pushGstInvoice(data, doc, party, false);
    if (data.settings?.featureSwitches?.agentCommission && commission > 0 && text(p.salesman)) {
      const agent = data.accountParties.find((row) => row.name.toLowerCase() === text(p.salesman).toLowerCase());
      if (!agent) throw new Error("Agent commission needs a party with the salesman name");
      postBillingVoucher(data, {
        kind: "commission",
        party: agent,
        amount: commission,
        saudaId: "",
        sundryId: "",
        narration: `${doc.number} commission`,
        date: doc.date,
        userName,
      });
    }
    pushCash(data, {
      kind: kind === "sale" ? "receipt" : "payment",
      party,
      amount: paid,
      source: "gst",
      sourceId: doc.id,
      note: `${doc.number} ${kind} · ${party.name}`,
      userName,
      date: doc.date,
    });
    return;
  }

  if (action === "cancel_gst_doc") {
    const doc = data.gstDocs.find((d) => d.id === text(p.id));
    if (!doc) throw new Error("GST document not found");
    if (doc.status === "cancelled") throw new Error("This GST document is already cancelled");
    if (doc.status === "returned") throw new Error("A returned sale cannot be cancelled");
    const party = data.accountParties.find((x) => x.id === doc.partyId);
    if (party) {
      if (doc.kind === "sale") party.amountDue = round2(party.amountDue - doc.unpaid);
      else party.amountDue = round2(party.amountDue + doc.unpaid);
      syncBalance(data, party);
    }
    if (doc.soldPiece && doc.pieceId) {
      const piece = data.jewelryPieces.find((x) => x.id === doc.pieceId);
      if (piece) {
        piece.status = "stock";
        data.jewelryTxns.unshift({
          id: uid("jt"),
          kind: "sale_return",
          pieceId: piece.id,
          tagNo: piece.tagNo,
          partyName: doc.partyName,
          metal: piece.metal,
          grossWt: piece.grossWt,
          amount: doc.grandTotal,
          note: `GST cancel · ${doc.number}`,
          at: new Date().toISOString(),
          userId: user?.id || "",
          userName,
        });
      }
      const tag = data.stockTags.find((t) => t.tagNo === doc.tagNo);
      if (tag && tag.status === "sold") tag.status = "in_stock";
    }
    if (doc.kind === "purchase" && doc.lotId && doc.netWt > 0) {
      const lot = liveLot(data, doc.lotId);
      if (lot) {
        if (!lot.rawMaterialId && lot.weight + 0.0005 < doc.netWt) throw new Error("Lot weight is already used, so this purchase cannot be cancelled");
        takeFromLot(data, lot, doc.netWt, 0, { confirm: p.confirmMinus === true, legacy: "negative" });
        data.materialTxns.unshift({
          id: uid("mt"),
          lotId: lot.id,
          kind: "out",
          qty: 0,
          weight: doc.netWt,
          note: `GST purchase cancel · ${doc.number}`,
          at: new Date().toISOString(),
          userId: user?.id || "",
        });
      }
    }
    if (party) {
      const hasInvoice = (data.accountVouchers || []).some(
        (row) => row.source === "gst" && row.sourceId === doc.id && row.book === "journal" && row.note.includes(" invoice") && !row.note.startsWith("Cancel "),
      );
      if (hasInvoice) pushGstInvoice(data, doc, party, true);
    }
    if (party && doc.paid > 0) {
      pushCash(data, {
        kind: doc.kind === "sale" ? "payment" : "receipt",
        party,
        amount: doc.paid,
        source: "gst",
        sourceId: doc.id,
        note: `Cancel ${doc.number}`,
        userName,
        date: todayISO(),
      });
    }
    doc.status = "cancelled";
    return;
  }

  if (action === "pledge_girvi") {
    const { member, party } = partyFrom(data, text(p.memberId), "");
    if (!member) throw new Error("Choose a member");
    const description = text(p.description);
    if (!description) throw new Error("Describe the pledged item");
    const metal = text(p.metal) === "silver" ? "silver" : "gold";
    const grossWt = round3(num(p.grossWt));
    const lessWt = round3(num(p.lessWt));
    const tunch = num(p.tunch);
    const principal = round2(num(p.principal));
    const rateMonthly = num(p.rateMonthly);
    const months = Math.round(num(p.months) || 6);
    const estimatedValue = round2(num(p.estimatedValue));
    if (!(grossWt > 0)) throw new Error("Gross weight must be more than 0");
    if (lessWt < 0) throw new Error("Less weight cannot be negative");
    if (lessWt - grossWt > 0.0005) throw new Error("Less weight cannot be more than gross weight");
    const netWt = round3(grossWt - lessWt);
    if (!(netWt > 0)) throw new Error("Net weight must be more than 0");
    if (tunch <= 0 || tunch > 100) throw new Error("Tunch must be between 0 and 100");
    if (!(principal > 0)) throw new Error("Principal must be more than 0");
    if (rateMonthly < 0 || rateMonthly > 10) throw new Error("Monthly interest must be between 0 and 10");
    if (months < 1 || months > 60) throw new Error("Term must be between 1 and 60 months");
    if (estimatedValue < 0) throw new Error("Estimated value cannot be negative");
    if (estimatedValue > 0 && principal - estimatedValue > 0.009) {
      throw new Error("Principal cannot be more than the estimated value");
    }

    const tagId = text(p.tagId);
    const tag = tagId ? data.stockTags.find((t) => t.id === tagId) : undefined;
    if (tagId && !tag) throw new Error("Tag not found");
    if (tag && tag.status !== "in_stock") throw new Error("Only an in-stock tag can be pledged");
    if (tag) {
      tag.status = "issued";
      tag.partyName = member.name;
    }

    const startDate = dateOf(p.startDate);
    const pledge: GirviPledge = {
      id: uid("gv"),
      number: takeVoucherNumber(data, "girvi", "GV", data.girviPledges.map((row) => row.number)),
      memberId: member.id,
      memberName: member.name,
      partyId: party.id,
      description,
      metal,
      grossWt,
      lessWt,
      netWt,
      tunch,
      fineWt: fineOf(netWt, tunch),
      estimatedValue,
      principal,
      principalOpen: principal,
      rateMonthly,
      startDate,
      maturityDate: addMonths(startDate, months),
      months,
      interestFrom: startDate,
      accruedInterest: 0,
      interestPaid: 0,
      tagId: tag?.id || "",
      tagNo: tag?.tagNo || "",
      status: "pledged",
      note: text(p.note),
      pcDetail: text(p.pcDetail),
      remark: text(p.remark),
      itemName: text(p.itemName) || description,
      village: text(p.village),
    };
    data.girviPledges.unshift(pledge);
    party.amountDue = round2(party.amountDue + principal);
    syncBalance(data, party);
    pushGirviMove(data, pledge, "pledge", principal, 0, principal, startDate, `Pledge · ${description}`);
    pushCash(data, {
      kind: "payment",
      party,
      amount: principal,
      source: "girvi",
      sourceId: pledge.id,
      note: `${pledge.number} principal · ${member.name}`,
      userName,
      date: startDate,
    });
    return;
  }

  if (action === "pay_girvi" || action === "redeem_girvi") {
    const loan = data.girviPledges.find((g) => g.id === text(p.id));
    if (!loan) throw new Error("Pledge not found");
    if (loan.status !== "pledged") throw new Error("Only an open pledge can take payment");
    const party = data.accountParties.find((x) => x.id === loan.partyId);
    if (!party) throw new Error("Pledge party not found");
    const asOf = dateOf(p.date);
    const interestDue = crystallize(data, loan, asOf);
    const outstanding = round2(loan.principalOpen + interestDue);
    let amount = round2(num(p.amount));
    if (action === "redeem_girvi" && !(amount > 0)) amount = outstanding;
    if (!(amount > 0)) throw new Error("Payment must be more than 0");
    if (amount - outstanding > 0.009) throw new Error(`Outstanding is ${outstanding}`);
    if (action === "redeem_girvi" && outstanding - amount > 0.009) {
      throw new Error(`Redeem needs the full outstanding of ${outstanding}`);
    }
    const interestPart = round2(Math.min(amount, interestDue));
    const principalPart = round2(amount - interestPart);
    loan.interestPaid = round2(loan.interestPaid + interestPart);
    loan.accruedInterest = round2(interestDue - interestPart);
    loan.principalOpen = round2(loan.principalOpen - principalPart);
    party.amountDue = round2(party.amountDue - principalPart);
    syncBalance(data, party);
    const redeeming = action === "redeem_girvi" || loan.principalOpen <= 0.009;
    const returnNo = redeeming ? takeVoucherNumber(data, "girvi_return", "GR", data.girviMovements.filter((row) => row.kind === "redeem").map((row) => row.note)) : "";
    if (redeeming) {
      loan.status = "redeemed";
      loan.principalOpen = 0;
      loan.accruedInterest = 0;
      if (loan.tagId) {
        const tag = data.stockTags.find((t) => t.id === loan.tagId);
        if (tag && tag.status === "issued") tag.status = "in_stock";
      }
    }
    pushGirviMove(
      data,
      loan,
      redeeming ? "redeem" : interestPart === amount ? "interest" : "part_payment",
      amount,
      interestPart,
      principalPart,
      asOf,
      redeeming ? `Redeem ${returnNo}` : "Payment",
    );
    pushCash(data, {
      kind: "receipt",
      party,
      amount,
      source: "girvi",
      sourceId: loan.id,
      note: `${loan.number} ${redeeming ? "redeem" : "payment"} · ${loan.memberName}`,
      userName,
      date: asOf,
    });
    return;
  }

  if (action === "auction_girvi") {
    const loan = data.girviPledges.find((g) => g.id === text(p.id));
    if (!loan) throw new Error("Pledge not found");
    if (loan.status !== "pledged") throw new Error("Only an open pledge can be auctioned");
    const asOf = dateOf(p.date);
    if (asOf < loan.maturityDate) throw new Error("Auction is allowed after the maturity date");
    const proceeds = round2(num(p.amount));
    if (proceeds < 0) throw new Error("Auction proceeds cannot be negative");
    const party = data.accountParties.find((x) => x.id === loan.partyId);
    if (!party) throw new Error("Pledge party not found");
    const interestDue = crystallize(data, loan, asOf);
    const outstanding = round2(loan.principalOpen + interestDue);
    const applied = round2(Math.min(proceeds, outstanding));
    const surplus = round2(Math.max(0, proceeds - outstanding));
    const interestPart = round2(Math.min(applied, interestDue));
    const principalPart = round2(applied - interestPart);
    party.amountDue = round2(party.amountDue - principalPart - surplus);
    syncBalance(data, party);
    loan.interestPaid = round2(loan.interestPaid + interestPart);
    loan.principalOpen = round2(Math.max(0, loan.principalOpen - principalPart));
    loan.accruedInterest = round2(Math.max(0, interestDue - interestPart));
    loan.status = "auctioned";
    if (loan.tagId) {
      const tag = data.stockTags.find((t) => t.id === loan.tagId);
      if (tag) tag.status = "sold";
    }
    pushGirviMove(data, loan, "auction", proceeds, interestPart, principalPart, asOf, `Auction · outstanding left ${round2(Math.max(0, outstanding - applied))}`);
    pushCash(data, {
      kind: "receipt",
      party,
      amount: proceeds,
      source: "girvi",
      sourceId: loan.id,
      note: `${loan.number} auction · ${loan.memberName}`,
      userName,
      date: asOf,
    });
    return;
  }

  if (action === "save_kitty_plan") {
    const name = text(p.name);
    if (!name) throw new Error("Plan name is required");
    const months = Math.round(num(p.months));
    const monthlyAmount = round2(num(p.monthlyAmount));
    const bonusMonths = num(p.bonusMonths);
    const bonusPercent = num(p.bonusPercent);
    if (months < 1 || months > 60) throw new Error("Plan months must be between 1 and 60");
    if (!(monthlyAmount > 0)) throw new Error("Monthly amount must be more than 0");
    if (bonusMonths < 0 || bonusPercent < 0) throw new Error("Bonus cannot be negative");
    const id = text(p.id);
    const existing = id ? data.kittyPlans.find((x) => x.id === id) : undefined;
    if (existing) {
      existing.name = name;
      existing.months = months;
      existing.monthlyAmount = monthlyAmount;
      existing.bonusMonths = bonusMonths;
      existing.bonusPercent = bonusPercent;
      existing.active = p.active !== false;
      return;
    }
    data.kittyPlans.unshift({
      id: uid("kp"),
      name,
      months,
      monthlyAmount,
      bonusMonths,
      bonusPercent,
      active: true,
    });
    return;
  }

  if (action === "open_kitty") {
    const { member, party } = partyFrom(data, text(p.memberId), "");
    if (!member) throw new Error("Choose a member");
    const plan = data.kittyPlans.find((x) => x.id === text(p.planId));
    if (!plan) throw new Error("Choose a kitty plan");
    if (!plan.active) throw new Error("This kitty plan is inactive");
    if (data.kittyAccounts.some((a) => a.memberId === member.id && a.planId === plan.id && (a.status === "active" || a.status === "matured"))) {
      throw new Error("This member already has an open account on this plan");
    }
    const startDate = dateOf(p.startDate);
    const account: KittyAccount = {
      id: uid("ka"),
      number: `KT-${String(data.kittyAccounts.length + 1).padStart(4, "0")}`,
      planId: plan.id,
      planName: plan.name,
      memberId: member.id,
      memberName: member.name,
      partyId: party.id,
      startDate,
      paidInstallments: 0,
      paidAmount: 0,
      bonusAmount: 0,
      status: "active",
      nextDueDate: startDate,
    };
    data.kittyAccounts.unshift(account);
    return;
  }

  if (action === "pay_kitty") {
    const account = data.kittyAccounts.find((a) => a.id === text(p.id));
    if (!account) throw new Error("Kitty account not found");
    if (account.status !== "active") throw new Error("Only an active kitty can take an installment");
    const plan = data.kittyPlans.find((x) => x.id === account.planId);
    if (!plan) throw new Error("Kitty plan not found");
    const amount = round2(num(p.amount) || plan.monthlyAmount);
    if (Math.abs(amount - plan.monthlyAmount) > 0.009) {
      throw new Error(`Installment must be ${plan.monthlyAmount}`);
    }
    if (account.paidInstallments >= plan.months) throw new Error("All installments are already paid");
    const party = data.accountParties.find((x) => x.id === account.partyId);
    if (!party) throw new Error("Kitty party not found");
    const date = dateOf(p.date);
    account.paidInstallments += 1;
    account.paidAmount = round2(account.paidAmount + amount);
    account.nextDueDate = addMonths(account.startDate, account.paidInstallments);
    party.amountDue = round2(party.amountDue - amount);
    syncBalance(data, party);
    data.kittyInstallments.unshift({
      id: uid("ki"),
      accountId: account.id,
      number: account.number,
      amount,
      kind: "installment",
      date,
      note: `Installment ${account.paidInstallments} of ${plan.months}`,
    });
    pushCash(data, {
      kind: "receipt",
      party,
      amount,
      source: "kitty",
      sourceId: account.id,
      note: `${account.number} installment · ${account.memberName}`,
      userName,
      date,
    });
    if (account.paidInstallments >= plan.months) {
      const bonus = kittyBonus(plan.monthlyAmount, plan.months, plan.bonusMonths, plan.bonusPercent);
      account.bonusAmount = bonus;
      account.status = "matured";
      if (bonus > 0) {
        party.amountDue = round2(party.amountDue - bonus);
        syncBalance(data, party);
        data.kittyInstallments.unshift({
          id: uid("ki"),
          accountId: account.id,
          number: account.number,
          amount: bonus,
          kind: "bonus",
          date,
          note: "Maturity bonus credited to the member",
        });
      }
    }
    return;
  }

  if (action === "close_kitty") {
    const account = data.kittyAccounts.find((a) => a.id === text(p.id));
    if (!account) throw new Error("Kitty account not found");
    if (account.status === "closed") throw new Error("This kitty is already closed");
    if (account.status === "defaulted") throw new Error("A defaulted kitty stays defaulted");
    const party = data.accountParties.find((x) => x.id === account.partyId);
    if (!party) throw new Error("Kitty party not found");
    const date = dateOf(p.date);
    if (account.status === "active") {
      const refund = round2(account.paidAmount);
      if (refund > 0) {
        party.amountDue = round2(party.amountDue + refund);
        syncBalance(data, party);
        data.kittyInstallments.unshift({
          id: uid("ki"),
          accountId: account.id,
          number: account.number,
          amount: refund,
          kind: "refund",
          date,
          note: "Early close refund without bonus",
        });
        pushCash(data, {
          kind: "payment",
          party,
          amount: refund,
          source: "kitty",
          sourceId: account.id,
          note: `${account.number} refund · ${account.memberName}`,
          userName,
          date,
        });
      }
    }
    account.status = "closed";
    return;
  }

  if (action === "default_kitty") {
    const account = data.kittyAccounts.find((a) => a.id === text(p.id));
    if (!account) throw new Error("Kitty account not found");
    if (account.status !== "active") throw new Error("Only an active kitty can be marked defaulted");
    const asOf = dateOf(p.date);
    if (asOf <= account.nextDueDate) throw new Error("This kitty is not overdue yet");
    account.status = "defaulted";
    return;
  }

  if (action === "mark_gst_delivered") {
    const doc = data.gstDocs.find((row) => row.id === text(p.id));
    if (!doc) throw new Error("GST document not found");
    if (doc.status !== "posted") throw new Error("Only a posted bill can be delivered");
    if (doc.kind !== "sale") throw new Error("Delivery is marked on a sale");
    if (doc.delivered) throw new Error("This sale is already delivered");
    doc.delivered = true;
    return;
  }

  if (action === "post_billing_voucher") {
    const kind = text(p.kind) as BillingVoucherKind;
    if (!BILLING_KINDS.includes(kind)) throw new Error("Choose commission, naam, jama, depreciation, society, or capital interest");
    const party = data.accountParties.find((row) => row.id === text(p.partyId));
    if (!party) throw new Error("Choose a party");
    if (!party.active) throw new Error("This party is inactive");
    postBillingVoucher(data, {
      kind,
      party,
      amount: num(p.amount),
      saudaId: text(p.saudaId),
      sundryId: text(p.sundryId),
      narration: text(p.narration),
      date: dateOf(p.date),
      userName,
    });
    return;
  }

  if (action === "opening_girvi_amount") {
    const loan = data.girviPledges.find((g) => g.id === text(p.id));
    if (!loan) throw new Error("Pledge not found");
    if (!loan.opening) throw new Error("Opening amount receipt is only for an opening girvi");
    if (loan.status !== "pledged") throw new Error("Only an open opening girvi can take an opening amount receipt");
    const party = data.accountParties.find((x) => x.id === loan.partyId);
    if (!party) throw new Error("Pledge party not found");
    const asOf = dateOf(p.date);
    const interestDue = crystallize(data, loan, asOf);
    const outstanding = round2(loan.principalOpen + interestDue);
    const amount = round2(num(p.amount));
    if (!(amount > 0)) throw new Error("Opening amount must be more than 0");
    if (amount - outstanding > 0.009) throw new Error(`Outstanding is ${outstanding}`);
    const interestPart = round2(Math.min(amount, interestDue));
    const principalPart = round2(amount - interestPart);
    loan.interestPaid = round2(loan.interestPaid + interestPart);
    loan.accruedInterest = round2(interestDue - interestPart);
    loan.principalOpen = round2(loan.principalOpen - principalPart);
    party.amountDue = round2(party.amountDue - principalPart);
    syncBalance(data, party);
    if (loan.principalOpen <= 0.009 && loan.accruedInterest <= 0.009) {
      loan.status = "redeemed";
      loan.principalOpen = 0;
      loan.accruedInterest = 0;
    }
    pushGirviMove(data, loan, principalPart > 0 ? "part_payment" : "interest", amount, interestPart, principalPart, asOf, "Opening amount receipt");
    return;
  }

  if (action === "pay_girvi_multiple") {
    const ids = Array.isArray(p.ids) ? p.ids.map((id) => text(id)).filter(Boolean) : text(p.ids).split(",").map((id) => id.trim()).filter(Boolean);
    const loans = ids.map((id) => data.girviPledges.find((g) => g.id === id)).filter((loan): loan is GirviPledge => Boolean(loan));
    if (loans.length < 2) throw new Error("Choose at least two open pledges");
    const memberId = loans[0].memberId;
    if (loans.some((loan) => loan.memberId !== memberId || loan.status !== "pledged")) {
      throw new Error("Multiple receipt needs open pledges of one member");
    }
    const asOf = dateOf(p.date);
    const dues = loans.map((loan) => {
      const interestDue = crystallize(data, loan, asOf);
      return { loan, interestDue, outstanding: round2(loan.principalOpen + interestDue) };
    });
    const total = round2(dues.reduce((sum, row) => sum + row.outstanding, 0));
    let left = round2(num(p.amount));
    if (!(left > 0)) throw new Error("Multiple receipt amount must be more than 0");
    if (left - total > 0.009) throw new Error(`Outstanding across the selected pledges is ${total}`);
    const party = data.accountParties.find((x) => x.id === dues[0].loan.partyId);
    if (!party) throw new Error("Pledge party not found");
    for (const row of dues) {
      if (left <= 0.009) break;
      const amount = round2(Math.min(left, row.outstanding));
      const interestPart = round2(Math.min(amount, row.interestDue));
      const principalPart = round2(amount - interestPart);
      row.loan.interestPaid = round2(row.loan.interestPaid + interestPart);
      row.loan.accruedInterest = round2(row.interestDue - interestPart);
      row.loan.principalOpen = round2(row.loan.principalOpen - principalPart);
      party.amountDue = round2(party.amountDue - principalPart);
      const redeeming = row.loan.principalOpen <= 0.009;
      if (redeeming) {
        row.loan.status = "redeemed";
        row.loan.principalOpen = 0;
        row.loan.accruedInterest = 0;
        if (row.loan.tagId) {
          const tag = data.stockTags.find((t) => t.id === row.loan.tagId);
          if (tag && tag.status === "issued") tag.status = "in_stock";
        }
      }
      pushGirviMove(data, row.loan, redeeming ? "redeem" : "part_payment", amount, interestPart, principalPart, asOf, "Multiple receipt");
      left = round2(left - amount);
    }
    syncBalance(data, party);
    pushCash(data, {
      kind: "receipt",
      party,
      amount: round2(num(p.amount)),
      source: "girvi",
      sourceId: dues[0].loan.id,
      note: `Multiple receipt · ${dues[0].loan.memberName}`,
      userName,
      date: asOf,
    });
    return;
  }

  if (action === "opening_girvi_transfer_receipt") {
    const loan = data.girviPledges.find((g) => g.id === text(p.id));
    if (!loan) throw new Error("Pledge not found");
    if (loan.status !== "transferred" || !loan.openingTransfer) throw new Error("Opening transfer receipt needs an opening transferred girvi");
    const party = data.accountParties.find((x) => x.id === loan.partyId);
    if (!party) throw new Error("Pledge party not found");
    const asOf = dateOf(p.date);
    const interestDue = crystallize(data, loan, asOf);
    const outstanding = round2(loan.principalOpen + interestDue);
    const amount = round2(num(p.amount));
    if (!(amount > 0)) throw new Error("Transfer receipt must be more than 0");
    if (amount - outstanding > 0.009) throw new Error(`Outstanding is ${outstanding}`);
    const interestPart = round2(Math.min(amount, interestDue));
    const principalPart = round2(amount - interestPart);
    loan.interestPaid = round2(loan.interestPaid + interestPart);
    loan.accruedInterest = round2(interestDue - interestPart);
    loan.principalOpen = round2(loan.principalOpen - principalPart);
    party.amountDue = round2(party.amountDue - principalPart);
    syncBalance(data, party);
    pushGirviMove(data, loan, principalPart > 0 ? "part_payment" : "interest", amount, interestPart, principalPart, asOf, "Opening transfer receipt");
    pushCash(data, {
      kind: "receipt",
      party,
      amount,
      source: "girvi",
      sourceId: loan.id,
      note: `${loan.number} opening transfer receipt`,
      userName,
      date: asOf,
    });
    return;
  }

  if (action === "import_opening_girvi") {
    const lines = text(p.lines).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (!lines.length) throw new Error("Paste at least one opening girvi row");
    let saved = 0;
    for (const line of lines) {
      const cells = line.split(",").map((cell) => cell.trim());
      if (cells[0]?.toLowerCase() === "member") continue;
      const member = data.tradeMembers.find((row) => row.name.toLowerCase() === (cells[0] || "").toLowerCase());
      if (!member) throw new Error(`Member ${cells[0] || ""} was not found`);
      const party = data.accountParties.find((row) => row.id === member.partyId) || data.accountParties.find((row) => row.name === member.name);
      const grossWt = round3(num(cells[3]));
      const lessWt = round3(num(cells[4]));
      const tunch = num(cells[5]) || 91.6;
      const principal = round2(num(cells[6]));
      const rateMonthly = num(cells[7]) || data.settings.girviDefaultRate || 1.5;
      const months = Math.round(num(cells[8]) || data.settings.girviDefaultMonths || 6);
      const startDate = dateOf(cells[9]);
      if (!(grossWt > 0) || lessWt < 0 || lessWt - grossWt > 0.0005) throw new Error(`Weight is not valid on ${member.name}`);
      const netWt = round3(grossWt - lessWt);
      if (!(netWt > 0) || tunch <= 0 || tunch > 100 || !(principal > 0)) throw new Error(`Opening row for ${member.name} is not valid`);
      data.girviPledges.unshift({
        id: uid("gv"),
        number: takeVoucherNumber(data, "girvi", "GV", data.girviPledges.map((row) => row.number)),
        memberId: member.id,
        memberName: member.name,
        partyId: party?.id || member.partyId || "",
        description: cells[1] || "Opening girvi",
        metal: cells[2] === "silver" ? "silver" : "gold",
        grossWt,
        lessWt,
        netWt,
        tunch,
        fineWt: fineOf(netWt, tunch),
        estimatedValue: principal,
        principal,
        principalOpen: principal,
        rateMonthly,
        startDate,
        maturityDate: addMonths(startDate, months),
        months,
        interestFrom: startDate,
        accruedInterest: 0,
        interestPaid: 0,
        tagId: "",
        tagNo: "",
        status: "pledged",
        opening: true,
        note: "Opening import",
        pcDetail: cells[10] || "",
        remark: cells[11] || "",
      });
      saved += 1;
    }
    if (!saved) throw new Error("No opening girvi row was imported");
    return;
  }

  if (action === "import_hindi_calendar") {
    const lines = text(p.lines).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (!lines.length) throw new Error("Paste at least one Hindi date row");
    data.hindiDates = data.hindiDates || [];
    let saved = 0;
    for (const line of lines) {
      const cells = line.split(",").map((cell) => cell.trim());
      if (cells[0]?.toLowerCase() === "english" || cells[0]?.toLowerCase() === "date") continue;
      const englishDate = dateOf(cells[0]);
      const hindiDate = cells[1] || "";
      if (!/^\d{4}-\d{2}-\d{2}$/.test(cells[0] || "")) throw new Error(`English date must be YYYY-MM-DD on ${line}`);
      if (!hindiDate) throw new Error(`Hindi date is required on ${englishDate}`);
      const existing = data.hindiDates.find((row) => row.englishDate === englishDate);
      if (existing) existing.hindiDate = hindiDate;
      else data.hindiDates.unshift({ id: uid("hd"), englishDate, hindiDate });
      saved += 1;
    }
    if (!saved) throw new Error("No Hindi date was imported");
    data.settings.hindiCalendar = true;
    return;
  }

  throw new Error(`Unknown books action: ${action}`);
}
