import { todayISO, uid } from "./money";
import { readAppFile, saveAppFile } from "./app-files";
import type { AccountParty, AccountVoucher, GstDoc, StoreData, User } from "./types";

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

function requireOwner(user?: User | null) {
  if (user && user.role !== "owner" && !user.permissions.includes("*")) {
    throw new Error("Only the owner can run this tool");
  }
}

function logRun(data: StoreData, kind: string, note: string, count: number) {
  data.ownerRuns = data.ownerRuns || [];
  data.ownerRuns.unshift({ id: uid("or"), kind, note, count, at: new Date().toISOString() });
}

function syncBalance(data: StoreData, party: AccountParty) {
  data.partyBalances = data.partyBalances || [];
  const row = data.partyBalances.find((p) => p.name.toLowerCase() === party.name.toLowerCase());
  if (!row) return;
  row.amountDue = round2(Math.abs(party.amountDue));
  row.metalDue = round3(party.fineGold + party.fineSilver);
}

function bankBalance(data: StoreData) {
  return round2(
    (data.accountVouchers || [])
      .filter((v) => v.book === "bank")
      .reduce((sum, v) => sum + (v.kind === "receipt" || (v.kind === "contra" && v.side === "debit") ? v.amount : v.kind === "payment" || (v.kind === "contra" && v.side === "credit") ? -v.amount : 0), 0),
  );
}

function suffix(number: string) {
  const match = number.match(/(\d+)(?!.*\d)/);
  return match ? Number(match[1]) : 0;
}

function pad(prefix: string, n: number) {
  return `${prefix}-${String(n).padStart(4, "0")}`;
}

function countOf(data: StoreData, key: string) {
  const value = (data as unknown as Record<string, unknown>)[key];
  return Array.isArray(value) ? value.length : 0;
}

const TRANSFER_KEYS = ["gstDocs", "accountVouchers", "stockTags", "girviPledges", "bullionEntries", "cashSales", "accountParties"] as const;

export const OWNER_ACTIONS = new Set([
  "refresh_year",
  "change_year",
  "transfer_data",
  "import_transfer",
  "transfer_to_books",
  "renumber_vouchers",
  "streamline_tags",
  "save_tag_prefix",
  "find_duplicate_studded",
  "streamline_girvi",
  "streamline_bullion",
  "rebuild_billwise",
  "close_account",
  "apply_tag_std_wt",
  "streamline_issue_rates",
  "hisab_final",
  "save_report_snapshot",
  "verify_report_snapshot",
  "save_mail_requirement",
  "mark_mail_sent",
  "mobile_transfer",
  "repair_max_billno",
  "streamline_cash_sales",
  "register_bank",
  "save_bank_statement",
  "enquire_bank_balance",
  "post_online_payment",
  "compare_backup",
  "list_data_ids",
  "streamline_girvi_branch",
]);

export function ensureOwner(data: StoreData) {
  data.ownerRuns = data.ownerRuns || [];
  data.reportSaves = data.reportSaves || [];
  data.mailRequirements = data.mailRequirements || [];
  data.mobileTransfers = data.mobileTransfers || [];
  data.bankLinks = data.bankLinks || [];
  data.bankStatements = data.bankStatements || [];
  data.onlinePayments = data.onlinePayments || [];
  data.dataCompares = data.dataCompares || [];
  data.transferFiles = data.transferFiles || [];
  data.billwiseRows = data.billwiseRows || [];
  data.duplicateStudded = data.duplicateStudded || [];
  data.dataIds = data.dataIds || [];
}

export function applyOwnerAction(data: StoreData, action: string, p: Record<string, unknown>, user?: User | null) {
  ensureOwner(data);
  const ownerTool = !["register_bank", "save_bank_statement", "enquire_bank_balance", "post_online_payment"].includes(action);
  if (ownerTool) requireOwner(user);

  if (action === "refresh_year") {
    for (const party of data.accountParties || []) syncBalance(data, party);
    logRun(data, "refresh_year", "Party balances refreshed", (data.accountParties || []).length);
    return;
  }

  if (action === "change_year") {
    const fyFrom = dateOf(p.fyFrom);
    const fyTo = dateOf(p.fyTo);
    if (fyTo < fyFrom) throw new Error("Year end must be on or after year start");
    data.settings.fyFrom = fyFrom;
    data.settings.fyTo = fyTo;
    logRun(data, "change_year", `${fyFrom} to ${fyTo}`, 1);
    return;
  }

  if (action === "transfer_data") {
    const requested = Array.isArray(p.collections) ? p.collections.map((item) => text(item)) : [...TRANSFER_KEYS];
    const collections = requested.filter((key) => (TRANSFER_KEYS as readonly string[]).includes(key));
    if (!collections.length) throw new Error("Choose at least one register to transfer");
    const payload: Record<string, unknown> = { exportedAt: new Date().toISOString(), collections: {} as Record<string, unknown> };
    const bag = payload.collections as Record<string, unknown>;
    const store = data as unknown as Record<string, unknown>;
    for (const key of collections) bag[key] = store[key] || [];
    const name = `transfer-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
    saveAppFile("transfer", name, payload);
    data.transferFiles.unshift({ id: uid("tf"), name, collections, createdAt: new Date().toISOString() });
    logRun(data, "transfer_data", name, collections.length);
    return;
  }

  if (action === "import_transfer") {
    const name = text(p.name);
    if (!name || name.includes("..") || name.includes("/") || name.includes("\\")) throw new Error("Choose a transfer file");
    const parsed = readAppFile("transfer", name) as { collections?: Record<string, unknown> };
    const incoming = parsed.collections || {};
    const store = data as unknown as Record<string, unknown>;
    let added = 0;
    for (const key of TRANSFER_KEYS) {
      const rows = incoming[key];
      if (!Array.isArray(rows)) continue;
      const current = Array.isArray(store[key]) ? (store[key] as { id?: string }[]) : [];
      const seen = new Set(current.map((row) => row.id).filter(Boolean));
      for (const row of rows as { id?: string }[]) {
        if (row.id && seen.has(row.id)) continue;
        current.push(row);
        if (row.id) seen.add(row.id);
        added += 1;
      }
      store[key] = current;
    }
    logRun(data, "import_transfer", name, added);
    return;
  }

  if (action === "transfer_to_books") {
    let posted = 0;
    for (const doc of data.gstDocs || []) {
      if (doc.status !== "posted" || !(doc.grandTotal > 0)) continue;
      const hasInvoice = (data.accountVouchers || []).some(
        (row) => row.source === "gst" && row.sourceId === doc.id && row.book === "journal" && row.note.includes(" invoice") && !row.note.startsWith("Cancel "),
      );
      if (hasInvoice) continue;
      const party = data.accountParties.find((row) => row.id === doc.partyId);
      if (!party) continue;
      pushInvoice(data, doc, party);
      posted += 1;
    }
    logRun(data, "transfer_to_books", "Missing GST invoices posted to books", posted);
    return;
  }

  if (action === "renumber_vouchers") {
    const book = text(p.book);
    const rows = (data.accountVouchers || []).filter((row) => !book || row.book === book);
    const ordered = [...rows].sort((a, b) => a.at.localeCompare(b.at) || a.number.localeCompare(b.number));
    ordered.forEach((row, index) => {
      row.number = pad("AV", index + 1);
    });
    logRun(data, "renumber_vouchers", book || "all books", ordered.length);
    return;
  }

  if (action === "save_tag_prefix") {
    const prefix = text(p.prefix).toUpperCase();
    const nextNo = Math.max(1, Math.floor(num(p.nextNo)));
    if (!/^[A-Z0-9]{1,8}$/.test(prefix)) throw new Error("Tag prefix must be 1 to 8 letters or digits");
    data.settings.tagPrefix = prefix;
    data.settings.tagNextNo = nextNo;
    logRun(data, "save_tag_prefix", `${prefix} next ${nextNo}`, 1);
    return;
  }

  if (action === "streamline_tags") {
    const prefix = (data.settings.tagPrefix || "TG").toUpperCase();
    const sold = new Set((data.stockTags || []).filter((tag) => tag.status !== "in_stock").map((tag) => tag.tagNo));
    const open = [...(data.stockTags || [])].filter((tag) => tag.status === "in_stock").sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    let next = 1;
    for (const tag of open) {
      let number = pad(prefix, next);
      while (sold.has(number)) {
        next += 1;
        number = pad(prefix, next);
      }
      tag.tagNo = number;
      next += 1;
    }
    data.settings.tagNextNo = next;
    logRun(data, "streamline_tags", `${open.length} in-stock tags`, open.length);
    return;
  }

  if (action === "find_duplicate_studded") {
    const groups = new Map<string, string[]>();
    for (const tag of data.stockTags || []) {
      const keys = [
        tag.tagNo ? `tag ${tag.tagNo}` : "",
        tag.rfid ? `rfid ${tag.rfid}` : "",
        tag.hallmark ? `hallmark ${tag.hallmark}` : "",
      ].filter(Boolean);
      for (const key of keys) {
        const list = groups.get(key) || [];
        list.push(tag.tagNo);
        groups.set(key, list);
      }
    }
    for (const lot of data.diamondLots || []) {
      const key = `diamond ${lot.name} ${lot.clarity} ${lot.carat}`;
      const list = groups.get(key) || [];
      list.push(lot.name || lot.id);
      groups.set(key, list);
    }
    data.duplicateStudded = [...groups.entries()]
      .filter(([, tags]) => tags.length > 1)
      .map(([key, tags]) => ({ id: uid("ds"), key: key.split(" ")[0], value: key, tags: tags.join(", ") }));
    logRun(data, "find_duplicate_studded", `${data.duplicateStudded.length} duplicate groups`, data.duplicateStudded.length);
    return;
  }

  if (action === "streamline_girvi") {
    const rows = [...(data.girviPledges || [])].sort((a, b) => a.startDate.localeCompare(b.startDate) || a.number.localeCompare(b.number));
    rows.forEach((row, index) => {
      row.number = pad("GV", index + 1);
    });
    const series = (data.voucherSeries || []).find((row) => row.kind === "girvi");
    if (series) series.nextNo = rows.length + 1;
    logRun(data, "streamline_girvi", "Girvi numbers resequenced", rows.length);
    return;
  }

  if (action === "streamline_bullion") {
    const rows = [...(data.bullionEntries || [])].sort((a, b) => a.at.localeCompare(b.at) || a.number.localeCompare(b.number));
    rows.forEach((row, index) => {
      row.number = pad("BL", index + 1);
    });
    logRun(data, "streamline_bullion", "Bullion numbers resequenced", rows.length);
    return;
  }

  if (action === "rebuild_billwise") {
    const signed = new Map<string, number>();
    data.billwiseRows = [];
    for (const doc of data.gstDocs || []) {
      if (doc.status !== "posted" || !(doc.unpaid > 0)) continue;
      const amount = doc.kind === "sale" ? doc.unpaid : -doc.unpaid;
      signed.set(doc.partyId, round2((signed.get(doc.partyId) || 0) + amount));
      data.billwiseRows.push({
        id: doc.id,
        number: doc.number,
        kind: doc.kind,
        partyId: doc.partyId,
        partyName: doc.partyName,
        unpaid: doc.unpaid,
        date: doc.date,
      });
    }
    for (const party of data.accountParties || []) {
      const next = signed.get(party.id) || 0;
      if (party.billwiseDue == null) party.billwiseDue = next;
      else {
        party.amountDue = round2(party.amountDue + next - party.billwiseDue);
        party.billwiseDue = next;
        syncBalance(data, party);
      }
    }
    logRun(data, "rebuild_billwise", `${data.billwiseRows.length} open bills`, data.billwiseRows.length);
    return;
  }

  if (action === "close_account") {
    const party = data.accountParties.find((row) => row.id === text(p.partyId));
    if (!party) throw new Error("Choose a party");
    if (party.closed) throw new Error("This account is already closed");
    if (Math.abs(party.amountDue) > 0.009 || Math.abs(party.fineGold) > 0.0005 || Math.abs(party.fineSilver) > 0.0005) {
      throw new Error("Close the account only when amount and fine are zero");
    }
    party.closed = true;
    party.active = false;
    logRun(data, "close_account", party.name, 1);
    return;
  }

  if (action === "apply_tag_std_wt") {
    let changed = 0;
    for (const tag of data.stockTags || []) {
      if (tag.stdWt && tag.stdWt > 0) continue;
      if (!(tag.netWt > 0)) continue;
      tag.stdWt = round3(tag.netWt);
      changed += 1;
    }
    logRun(data, "apply_tag_std_wt", "Standard weight set from net weight", changed);
    return;
  }

  if (action === "streamline_issue_rates") {
    let changed = 0;
    for (const issue of data.metalIssues || []) {
      if (issue.rate && issue.rate > 0) continue;
      const labour = (data.labourRates || []).find((row) => row.stamp && issue.stamp && row.stamp.toLowerCase() === issue.stamp.toLowerCase());
      const rate = labour?.labour || (issue.metal.toLowerCase().includes("silver") ? data.metalRates.silver : data.metalRates.gold22k);
      if (!(rate > 0)) continue;
      issue.rate = round2(rate);
      changed += 1;
    }
    logRun(data, "streamline_issue_rates", "Missing issue rates filled", changed);
    return;
  }

  if (action === "hisab_final") {
    let closed = 0;
    let held = 0;
    for (const card of data.jobCards || []) {
      if (card.hisabClosed) continue;
      if (card.balanceWt > 0.009) {
        held += 1;
        continue;
      }
      card.hisabClosed = true;
      card.status = "closed";
      closed += 1;
    }
    if (!closed && held) throw new Error(`${held} job card still has balance with the karigar`);
    logRun(data, "hisab_final", `${closed} hisab closed, ${held} still open`, closed);
    return;
  }

  if (action === "save_report_snapshot") {
    const caption = text(p.caption) || "Shop snapshot";
    const fromDate = dateOf(p.fromDate);
    const toDate = dateOf(p.toDate);
    if (toDate < fromDate) throw new Error("To date must be on or after from date");
    const sales = (data.gstDocs || []).filter((doc) => doc.kind === "sale" && doc.status === "posted" && doc.date >= fromDate && doc.date <= toDate);
    const outstanding = round2((data.accountParties || []).reduce((sum, party) => sum + Math.max(0, party.amountDue), 0));
    data.reportSaves.unshift({
      id: uid("rs"),
      caption,
      fromDate,
      toDate,
      saleCount: sales.length,
      saleTotal: round2(sales.reduce((sum, doc) => sum + doc.grandTotal, 0)),
      outstanding,
      savedAt: new Date().toISOString(),
    });
    logRun(data, "save_report_snapshot", caption, sales.length);
    return;
  }

  if (action === "verify_report_snapshot") {
    const row = data.reportSaves.find((item) => item.id === text(p.id));
    if (!row) throw new Error("Choose a saved report");
    const sales = (data.gstDocs || []).filter((doc) => doc.kind === "sale" && doc.status === "posted" && doc.date >= row.fromDate && doc.date <= row.toDate);
    const saleTotal = round2(sales.reduce((sum, doc) => sum + doc.grandTotal, 0));
    const outstanding = round2((data.accountParties || []).reduce((sum, party) => sum + Math.max(0, party.amountDue), 0));
    const ok = sales.length === row.saleCount && saleTotal === row.saleTotal && outstanding === row.outstanding;
    row.verified = ok;
    row.verifyNote = ok
      ? "Saved totals match the live books"
      : `Live sale ${sales.length} / ${saleTotal}, outstanding ${outstanding}`;
    logRun(data, "verify_report_snapshot", row.verifyNote, ok ? 1 : 0);
    return;
  }

  if (action === "save_mail_requirement") {
    const partyName = text(p.partyName);
    const document = text(p.document);
    const email = text(p.email);
    if (!partyName || !document) throw new Error("Party and document are required");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email");
    data.mailRequirements.unshift({
      id: uid("mr"),
      partyName,
      document,
      email,
      status: "open",
      date: dateOf(p.date),
    });
    return;
  }

  if (action === "mark_mail_sent") {
    const row = data.mailRequirements.find((item) => item.id === text(p.id));
    if (!row) throw new Error("Mail requirement not found");
    if (row.status === "sent") throw new Error("This mail requirement is already sent");
    row.status = "sent";
    return;
  }

  if (action === "mobile_transfer") {
    const fromDate = dateOf(p.fromDate);
    const toDate = dateOf(p.toDate);
    if (toDate < fromDate) throw new Error("To date must be on or after from date");
    const bills = (data.gstDocs || []).filter((doc) => doc.status === "posted" && doc.date >= fromDate && doc.date <= toDate);
    const fileName = `mobile-${fromDate}-${toDate}.json`;
    saveAppFile("mobile", fileName, { fromDate, toDate, bills });
    data.mobileTransfers.unshift({
      id: uid("mt"),
      number: pad("MB", data.mobileTransfers.length + 1),
      fromDate,
      toDate,
      billCount: bills.length,
      amount: round2(bills.reduce((sum, doc) => sum + doc.grandTotal, 0)),
      fileName,
      at: new Date().toISOString(),
    });
    logRun(data, "mobile_transfer", fileName, bills.length);
    return;
  }

  if (action === "repair_max_billno") {
    const kind = text(p.kind) || "sale";
    const series = (data.voucherSeries || []).find((row) => row.kind === kind);
    if (!series) throw new Error("Choose a series that exists on Login");
    const numbers =
      kind === "sale"
        ? (data.gstDocs || []).filter((doc) => doc.kind === "sale").map((doc) => doc.number)
        : kind === "purchase"
          ? (data.gstDocs || []).filter((doc) => doc.kind === "purchase").map((doc) => doc.number)
          : (data.accountVouchers || []).map((row) => row.number);
    const max = numbers.reduce((best, number) => Math.max(best, suffix(number)), 0);
    series.nextNo = max + 1;
    logRun(data, "repair_max_billno", `${series.kind} next ${series.nextNo}`, max);
    return;
  }

  if (action === "streamline_cash_sales") {
    const rows = [...(data.cashSales || [])].sort((a, b) => a.date.localeCompare(b.date) || a.number.localeCompare(b.number));
    rows.forEach((row, index) => {
      row.number = pad("CS", index + 1);
    });
    let posted = 0;
    for (const sale of rows) {
      if (sale.status !== "posted") continue;
      const exists = (data.accountVouchers || []).some((row) => row.source === "cash_sale" && row.sourceId === sale.id);
      if (exists) continue;
      const party = data.accountParties.find((row) => row.id === sale.partyId);
      if (!party || !(sale.grandTotal > 0)) continue;
      data.accountVouchers.unshift({
        id: uid("av"),
        number: pad("AV", (data.accountVouchers.length || 0) + 1),
        book: "cash",
        kind: "receipt",
        partyId: party.id,
        partyName: party.name,
        contraPartyId: "",
        contraPartyName: "",
        side: "credit",
        amount: round2(sale.received || sale.grandTotal),
        fineGold: 0,
        fineSilver: 0,
        metal: "",
        grossWt: 0,
        tunch: 0,
        bagId: "",
        bagNo: "",
        jobCardId: "",
        jobNo: "",
        source: "cash_sale",
        sourceId: sale.id,
        note: `${sale.number} cash sale · ${party.name}`,
        at: `${sale.date}T12:00:00.000Z`,
        userName: user?.name || "Owner",
      });
      posted += 1;
    }
    logRun(data, "streamline_cash_sales", `${rows.length} cash sales, ${posted} posted to books`, rows.length);
    return;
  }

  if (action === "register_bank") {
    const bankName = text(p.bankName);
    const accountNo = text(p.accountNo);
    const ifsc = text(p.ifsc).toUpperCase();
    const holder = text(p.holder);
    if (!bankName || !holder) throw new Error("Bank name and holder are required");
    if (!/^\d{6,18}$/.test(accountNo)) throw new Error("Account number must be 6 to 18 digits");
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) throw new Error("IFSC must look like HDFC0001234");
    if (data.bankLinks.some((row) => row.accountNo === accountNo)) throw new Error("This account is already registered");
    data.bankLinks.unshift({
      id: uid("bk"),
      bankName,
      accountNo,
      ifsc,
      holder,
      registeredAt: new Date().toISOString(),
    });
    return;
  }

  if (action === "save_bank_statement") {
    const bank = data.bankLinks.find((row) => row.id === text(p.bankId));
    if (!bank) throw new Error("Register the bank first");
    const debit = round2(num(p.debit));
    const credit = round2(num(p.credit));
    if (debit < 0 || credit < 0) throw new Error("Debit and credit cannot be negative");
    if (debit > 0 && credit > 0) throw new Error("Enter either debit or credit");
    if (!(debit > 0) && !(credit > 0)) throw new Error("Enter a debit or a credit");
    const previous = data.bankStatements.find((row) => row.bankId === bank.id);
    const balance = round2((previous?.balance || 0) + credit - debit);
    data.bankStatements.unshift({
      id: uid("bs"),
      bankId: bank.id,
      date: dateOf(p.date),
      narration: text(p.narration) || "Statement line",
      debit,
      credit,
      balance,
    });
    return;
  }

  if (action === "enquire_bank_balance") {
    const bank = data.bankLinks.find((row) => row.id === text(p.bankId)) || data.bankLinks[0];
    if (!bank) throw new Error("Register the bank first");
    const statement = data.bankStatements.find((row) => row.bankId === bank.id);
    const book = bankBalance(data);
    data.settings.lastBankEnquiry = statement ? statement.balance : book;
    data.bankReconciles = data.bankReconciles || [];
    data.bankReconciles.unshift({
      id: uid("br"),
      statementBalance: statement ? statement.balance : 0,
      bookBalance: book,
      difference: round2((statement ? statement.balance : 0) - book),
      date: todayISO(),
      note: `Balance enquiry · ${bank.bankName}`,
    });
    return;
  }

  if (action === "post_online_payment") {
    const bank = data.bankLinks.find((row) => row.id === text(p.bankId));
    if (!bank) throw new Error("Register the bank first");
    const amount = round2(num(p.amount));
    const utr = text(p.utr);
    if (!(amount > 0)) throw new Error("Amount must be more than 0");
    if (!utr) throw new Error("Enter the online payment reference");
    if (data.onlinePayments.some((row) => row.utr.toLowerCase() === utr.toLowerCase())) throw new Error("This payment reference is already posted");
    const party = text(p.partyId) ? data.accountParties.find((row) => row.id === text(p.partyId)) : undefined;
    if (text(p.partyId) && !party) throw new Error("Party not found");
    if (party?.closed) throw new Error("This account is closed");
    const payment = {
      id: uid("op"),
      number: pad("OP", data.onlinePayments.length + 1),
      bankId: bank.id,
      partyId: party?.id || "",
      partyName: party?.name || bank.holder,
      amount,
      utr,
      date: dateOf(p.date),
      note: text(p.note),
    };
    data.onlinePayments.unshift(payment);
    data.accountVouchers = data.accountVouchers || [];
    data.accountVouchers.unshift({
      id: uid("av"),
      number: pad("AV", data.accountVouchers.length + 1),
      book: "bank",
      kind: "receipt",
      partyId: party?.id || "",
      partyName: payment.partyName,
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
      bagNo: "",
      jobCardId: "",
      jobNo: "",
      source: "online_payment",
      sourceId: payment.id,
      note: `${payment.number} ${utr}`,
      at: `${payment.date}T12:00:00.000Z`,
      userName: user?.name || "User",
    });
    if (party) {
      party.amountDue = round2(party.amountDue - amount);
      syncBalance(data, party);
    }
    return;
  }

  if (action === "compare_backup") {
    const name = text(p.name);
    if (!name || name.includes("..") || name.includes("/") || name.includes("\\")) throw new Error("Choose a backup file");
    const backup = readAppFile("backup", name) as StoreData;
    const keys = ["accountParties", "accountVouchers", "gstDocs", "stockTags", "girviPledges", "bullionEntries", "jobCards", "bags"];
    const lines = keys.map((collection) => ({
      collection,
      current: countOf(data, collection),
      backup: countOf(backup, collection),
    }));
    const matched = lines.filter((line) => line.current === line.backup).length;
    data.dataCompares.unshift({
      id: uid("dc"),
      backupName: name,
      matched,
      differed: lines.length - matched,
      lines,
      at: new Date().toISOString(),
    });
    logRun(data, "compare_backup", name, lines.length - matched);
    return;
  }

  if (action === "list_data_ids") {
    const keys = Object.keys(data).filter((key) => Array.isArray((data as unknown as Record<string, unknown>)[key]));
    data.dataIds = keys.map((collection) => {
      const rows = (data as unknown as Record<string, { id?: string }[]>)[collection] || [];
      return {
        collection,
        count: rows.length,
        sample: rows.slice(0, 3).map((row) => row.id || "").filter(Boolean).join(", "),
      };
    });
    logRun(data, "list_data_ids", `${data.dataIds.length} collections`, data.dataIds.length);
    return;
  }

  if (action === "streamline_girvi_branch") {
    const branch = data.branches.find((row) => row.id === text(p.branchId)) || data.branches[0];
    if (!branch) throw new Error("Save a branch before assigning girvi accounts");
    let changed = 0;
    for (const pledge of data.girviPledges || []) {
      if (pledge.branchId) continue;
      pledge.branchId = branch.id;
      changed += 1;
    }
    logRun(data, "streamline_girvi_branch", branch.name, changed);
    return;
  }
}

function pushInvoice(data: StoreData, doc: GstDoc, party: AccountParty) {
  const sale = doc.kind === "sale";
  const voucher: AccountVoucher = {
    id: uid("av"),
    number: pad("AV", (data.accountVouchers.length || 0) + 1),
    book: "journal",
    kind: "journal",
    partyId: party.id,
    partyName: party.name,
    contraPartyId: "",
    contraPartyName: "",
    side: sale ? "debit" : "credit",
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
    note: `${doc.number} ${doc.kind} invoice · ${party.name}`,
    at: `${doc.date}T12:00:00.000Z`,
    userName: "Owner",
  };
  data.accountVouchers = data.accountVouchers || [];
  data.accountVouchers.unshift(voucher);
}
