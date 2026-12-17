import { todayISO, uid } from "./money";
import { ensureAccounts } from "./accounts";
import { ensureBooks } from "./books";
import { ensureProduction } from "./production";
import { ensureStock } from "./stock";
import { ensureTrade } from "./trade";
import { ensureMissing } from "./missing";
import { ensureOwner } from "./owner";
import { hashPassword } from "./passwords";
import type {
  AccountParty,
  OpeningStock,
  StockTag,
  StoreData,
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

export const COMPLETE_ACTIONS = new Set([
  "save_labour_depth",
  "save_alloy_mix",
  "assign_job_bags",
  "save_account_group",
  "save_bill_sundry",
  "save_item_class",
  "save_item_detail",
  "post_opening_stock",
  "create_stock_tag",
  "create_stock_tags",
  "print_stock_tag",
  "split_stock_tag",
  "merge_stock_tags",
  "count_physical",
  "transfer_tagged_stock",
  "save_site",
  "save_branch",
  "save_repair",
  "set_repair_status",
  "save_quote_terms",
  "return_gst_sale",
  "post_account_interest",
  "save_girvi_village",
  "save_girvi_item",
  "set_girvi_place",
  "save_girvi_remark",
  "delete_girvi_remark",
  "save_girvi_config",
  "save_member_card",
  "add_member_points",
  "save_holiday",
  "make_salary_sheet",
  "save_voucher_series",
  "save_company",
  "save_user_rights",
  "set_enforce_rights",
  "set_interest_rates",
  "feed_rfid",
  "issue_hallmark",
  "post_expense",
  "update_master",
  "delete_master",
  "merge_master",
  "save_stock_master",
  "delete_stock_master",
  "merge_stock_master",
  "save_item_limits",
  "set_item_active",
  "merge_stock_items",
  "save_feature_switches",
  "save_mfg_report_setup",
  "save_order_remark",
  "delete_order_remark",
  "update_po_remarks",
]);

export function ensureCompletion(data: StoreData) {
  ensureProduction(data);
  ensureAccounts(data);
  ensureStock(data);
  ensureTrade(data);
  ensureBooks(data);
  ensureOwner(data);
  data.accountGroups = data.accountGroups || [];
  data.billSundries = data.billSundries || [];
  data.itemClasses = data.itemClasses || [];
  data.openingStocks = data.openingStocks || [];
  data.orderRemarks = data.orderRemarks || [];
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
  if (data.settings && !data.settings.fyFrom) data.settings.fyFrom = "2026-04-01";
  if (data.settings && !data.settings.fyTo) data.settings.fyTo = "2027-03-31";
  if (data.settings && !data.settings.tagPrefix) data.settings.tagPrefix = "TG";
  if (data.settings && data.settings.tagNextNo == null) data.settings.tagNextNo = 1;
  data.girviRemarks = data.girviRemarks || [];
  data.bullionNames = data.bullionNames || [];
  data.naamJamas = data.naamJamas || [];
  if (data.settings && data.settings.girviDefaultRate == null) data.settings.girviDefaultRate = 1.5;
  if (data.settings && data.settings.girviDefaultMonths == null) data.settings.girviDefaultMonths = 6;
  if (data.settings && !data.settings.girviCalendar) data.settings.girviCalendar = "english";
  if (data.settings && data.settings.mfgDefaultTunch == null) data.settings.mfgDefaultTunch = 91.6;
  if (data.settings && data.settings.mfgUseEffectiveTunch == null) data.settings.mfgUseEffectiveTunch = true;
  data.repairJobs = data.repairJobs || [];
  data.stockTransfers = data.stockTransfers || [];
  data.physicalCounts = data.physicalCounts || [];
  data.girviVillages = data.girviVillages || [];
  data.girviItems = data.girviItems || [];
  data.memberCards = data.memberCards || [];
  data.holidays = data.holidays || [];
  data.salarySheets = data.salarySheets || [];
  data.voucherSeries = data.voucherSeries || [];
  data.sites = data.sites || [];
  data.interestPosts = data.interestPosts || [];
  data.tagPrints = data.tagPrints || [];
  data.saleReturns = data.saleReturns || [];
  data.rfidFeeds = data.rfidFeeds || [];
  data.expenseVouchers = data.expenseVouchers || [];
  data.hallmarkCerts = data.hallmarkCerts || [];
  data.stockMasters = data.stockMasters || [];
  data.settings.featureSwitches = data.settings.featureSwitches || {};
  if (data.settings && !data.settings.rightsReady) {
    data.settings.enforceRights = true;
    data.settings.rightsReady = true;
  }

  if (!data.accountGroups.length) {
    data.accountGroups = [
      { id: "ag-assets", name: "Assets", parentId: "", nature: "asset" },
      { id: "ag-liab", name: "Liabilities", parentId: "", nature: "liability" },
      { id: "ag-debtors", name: "Sundry debtors", parentId: "ag-assets", nature: "asset" },
      { id: "ag-creditors", name: "Sundry creditors", parentId: "ag-liab", nature: "liability" },
      { id: "ag-job", name: "Job workers", parentId: "ag-liab", nature: "liability" },
      { id: "ag-income", name: "Income", parentId: "", nature: "income" },
      { id: "ag-expense", name: "Expenses", parentId: "", nature: "expense" },
    ];
  }
  if (!data.sites.length) {
    data.sites = (data.branches || []).map((b, i) => ({
      id: `site-${b.id}`,
      name: b.name,
      branchId: b.id,
      kind: i === 0 ? "ho" : "branch",
    }));
  }
  if (!data.voucherSeries.length) {
    data.voucherSeries = [
      { id: "vs-sale", kind: "sale", prefix: "GS", nextNo: 1 },
      { id: "vs-purchase", kind: "purchase", prefix: "GP", nextNo: 1 },
      { id: "vs-repair", kind: "repair", prefix: "RP", nextNo: 1 },
      { id: "vs-transfer", kind: "transfer", prefix: "ST", nextNo: 1 },
      { id: "vs-return", kind: "sale_return", prefix: "SR", nextNo: 1 },
      { id: "vs-jobbag", kind: "job_bag", prefix: "JB", nextNo: 1 },
    ];
  }
  const extraSeries: Array<[string, string]> = [
    ["sale_return", "SR"],
    ["purchase_return", "PR"],
    ["order", "OR"],
    ["payment", "PY"],
    ["receipt", "RC"],
    ["contra", "CN"],
    ["journal", "JV"],
    ["issue", "IS"],
    ["receive", "RV"],
    ["cash", "CS"],
    ["karigar", "KG"],
    ["quotation", "QT"],
    ["girvi", "GV"],
    ["girvi_return", "GR"],
    ["girvi_transfer", "GT"],
    ["girvi_transfer_return", "GTR"],
    ["expenses", "EX"],
    ["labour", "LB"],
    ["approval", "AP"],
    ["wax", "WX"],
    ["stock_journal", "SJ"],
  ];
  for (const [kind, prefix] of extraSeries) {
    if (!data.voucherSeries.some((row) => row.kind === kind)) {
      data.voucherSeries.push({ id: uid("vs"), kind, prefix, nextNo: 1 });
    }
  }
  if (!data.itemClasses.length) {
    data.itemClasses = [
      { id: "ic-ring", kind: "group", name: "Rings" },
      { id: "ic-neck", kind: "group", name: "Necklaces" },
      { id: "ic-cast", kind: "category", name: "Cast" },
      { id: "ic-hand", kind: "category", name: "Handmade" },
      { id: "ic-plain", kind: "quality", name: "Plain" },
      { id: "ic-stud", kind: "quality", name: "Studded" },
      { id: "ic-s", kind: "size", name: "Small" },
      { id: "ic-m", kind: "size", name: "Medium" },
      { id: "ic-a", kind: "grade", name: "A" },
      { id: "ic-b", kind: "grade", name: "B" },
    ];
  }
  assignMissingJobBags(data);
  ensureMissing(data);
}

function nextSeries(data: StoreData, kind: string, fallback: string) {
  const row = data.voucherSeries.find((s) => s.kind === kind);
  if (!row) return `${fallback}-${String((data.repairJobs?.length || 0) + 1).padStart(4, "0")}`;
  const number = `${row.prefix}-${String(row.nextNo).padStart(4, "0")}`;
  row.nextNo += 1;
  return number;
}

function assignMissingJobBags(data: StoreData) {
  for (const card of data.jobCards || []) {
    if (card.jobBagNo) continue;
    card.jobBagNo = nextSeries(data, "job_bag", "JB");
  }
}

function syncParty(data: StoreData, party: AccountParty) {
  data.partyBalances = data.partyBalances || [];
  const metalDue = round3(party.fineGold + party.fineSilver);
  const existing = data.partyBalances.find((p) => p.name.toLowerCase() === party.name.toLowerCase());
  if (existing) {
    existing.amountDue = party.amountDue;
    existing.metalDue = metalDue;
  }
}

export function lookupLabour(data: StoreData, partyName: string, itemName: string, stamp: string, weight: number) {
  const rows = data.labourRates || [];
  const hit = rows.find((r) => {
    if (partyName && r.partyName && r.partyName.toLowerCase() !== partyName.toLowerCase()) return false;
    if (itemName && r.itemName && r.itemName.toLowerCase() !== itemName.toLowerCase()) return false;
    if (stamp && r.stamp && r.stamp.toLowerCase() !== stamp.toLowerCase()) return false;
    const from = r.weightFrom ?? 0;
    const to = r.weightTo && r.weightTo > 0 ? r.weightTo : Number.POSITIVE_INFINITY;
    return weight >= from && weight <= to;
  });
  return hit || null;
}

export function areaForAction(action: string) {
  if (["save_labour_depth", "save_alloy_mix", "save_site", "save_branch", "save_holiday", "make_salary_sheet"].includes(action)) return "production";
  if (["assign_job_bags"].includes(action)) return "production";
  if (["save_repair", "set_repair_status", "save_quote_terms"].includes(action)) return "trade";
  if (["register_bank", "save_bank_statement", "enquire_bank_balance", "post_online_payment"].includes(action)) return "accounts";
  if (action.startsWith("owner_") || ["refresh_year", "change_year", "transfer_data", "import_transfer", "transfer_to_books", "renumber_vouchers", "streamline_tags", "save_tag_prefix", "find_duplicate_studded", "streamline_girvi", "streamline_bullion", "rebuild_billwise", "close_account", "apply_tag_std_wt", "streamline_issue_rates", "hisab_final", "save_report_snapshot", "verify_report_snapshot", "save_mail_requirement", "mark_mail_sent", "mobile_transfer", "repair_max_billno", "streamline_cash_sales", "compare_backup", "list_data_ids", "streamline_girvi_branch"].includes(action)) return "setup";
  if (["post_billing_voucher", "mark_gst_delivered", "post_expense"].includes(action)) return "books";
  if (["save_stamp_account", "post_interest_combined"].includes(action)) return "accounts";
  if (["set_freeze_date", "close_day", "close_year", "make_backup", "restore_backup", "save_message_setup", "set_credit_limit", "save_feature_switches", "save_mfg_report_setup"].includes(action)) return "setup";
  if (["save_order_remark", "delete_order_remark", "update_po_remarks"].includes(action)) return "trade";
  if (["save_sub_account", "post_sub_account", "save_party_rate", "save_cheque", "clear_cheque", "bounce_cheque", "reconcile_bank", "post_tax_deduction", "save_currency", "post_currency", "save_statement", "save_daily_sheet", "save_gstr"].includes(action)) return "accounts";
  if (["save_diamond_master", "save_diamond_lot", "issue_approval", "return_approval", "post_stock_journal", "save_catalogue_group", "save_catalogue_item", "save_clarity_rate", "save_rapaport_rate", "save_label_print"].includes(action)) return "stock";
  if (["return_gst_purchase", "post_cash_sale", "save_estimate", "convert_estimate", "post_old_gold", "save_reminder", "done_reminder", "save_todo", "done_todo", "queue_message", "mark_message_sent"].includes(action)) return "books";
  if (action.includes("gst") || action.includes("sale") || action.includes("purchase") || action.includes("sundry")) return "books";
  if (action.includes("girvi") || action.includes("kitty") || action.includes("member") || action.includes("hindi")) return "books";
  if (action.includes("account") || action.includes("voucher") || action.includes("interest") || action.includes("wage") || action.includes("expense") || action.includes("salary")) return "accounts";
  if (action.includes("bullion") || action.includes("naam_jama") || action.includes("mcx")) return "stock";
  if (action.includes("stock") || action.includes("tag") || action.includes("item") || action.includes("physical") || action.includes("opening") || action.includes("site")) return "stock";
  if (action.includes("repair") || action.includes("order") || action.includes("quote") || action.includes("member")) return "trade";
  if (action.includes("user") || action.includes("rights") || action.includes("company") || action.includes("series") || action.includes("holiday") || action.includes("salary") || action.includes("branch")) return "setup";
  return "production";
}

export function assertRight(data: StoreData, action: string, user?: User | null) {
  if (!data.settings?.enforceRights) return;
  if (action === "login_demo" || action === "set_current_user" || action === "logout" || action.startsWith("org_")) return;
  if (!user || !user.active) throw new Error("Sign in with an active user");
  if (user.role === "owner" || user.permissions.includes("*")) return;
  if (action === "save_user_rights" || action === "set_enforce_rights") {
    throw new Error("Only the owner can change rights");
  }
  const area = areaForAction(action);
  if (user.permissions.includes(area) || user.permissions.includes(action)) return;
  if (user.role === "manager" && area !== "setup") return;
  if (user.role === "cashier" && (area === "books" || area === "trade" || area === "stock")) return;
  throw new Error(`${user.name} does not have ${area} rights`);
}

function tagNoNext(data: StoreData) {
  return `TG-${String(1000 + data.stockTags.length + 1)}`;
}

function makeTag(
  data: StoreData,
  input: {
    tagNo?: string;
    itemId?: string;
    itemName?: string;
    designCode?: string;
    grossWt: number;
    netWt: number;
    tunch: number;
    stamp?: string;
    site?: string;
    partyName?: string;
  },
): StockTag {
  if (!(input.grossWt > 0)) throw new Error("Gross weight must be more than 0");
  if (input.netWt < 0 || input.netWt - input.grossWt > 0.0005) throw new Error("Net weight must be between 0 and gross weight");
  if (input.tunch < 0 || input.tunch > 100) throw new Error("Tunch must be between 0 and 100");
  const tagNo = text(input.tagNo) || tagNoNext(data);
  if (data.stockTags.some((t) => t.tagNo === tagNo)) throw new Error(`Tag ${tagNo} already exists`);
  const tag: StockTag = {
    id: uid("stg"),
    tagNo,
    itemId: text(input.itemId),
    designId: "",
    designCode: text(input.designCode),
    bagId: "",
    bagNo: "",
    styleNo: text(input.designCode),
    grossWt: round3(input.grossWt),
    netWt: round3(input.netWt),
    tunch: round2(input.tunch),
    fineWt: fineOf(input.netWt, input.tunch),
    status: "in_stock",
    partyName: text(input.partyName),
    createdAt: new Date().toISOString(),
    barcode: tagNo,
    rfid: "",
    hallmark: "",
    site: text(input.site) || data.sites[0]?.name || "Main Showroom",
    stamp: text(input.stamp),
    itemName: text(input.itemName),
  };
  data.stockTags.unshift(tag);
  return tag;
}

export function applyCompletionAction(data: StoreData, action: string, p: Record<string, unknown>, user?: User | null) {
  ensureCompletion(data);
  const userName = user?.name || "User";

  if (action === "save_labour_depth") {
    const id = text(p.id);
    const row = data.labourRates.find((r) => r.id === id);
    const weightFrom = num(p.weightFrom);
    const weightTo = num(p.weightTo);
    if (weightFrom < 0 || weightTo < 0) throw new Error("Weight range cannot be negative");
    if (weightTo > 0 && weightTo < weightFrom) throw new Error("Weight to must be at least weight from");
    const patch = {
      partyName: text(p.partyName),
      itemName: text(p.itemName),
      stamp: text(p.stamp),
      stampId: text(p.stampId),
      jobId: text(p.jobId),
      tunch: num(p.tunch),
      labour: round2(num(p.labour)),
      wastage: round2(num(p.wastage)),
      upon: (text(p.upon) === "pcs" || text(p.upon) === "fixed" ? text(p.upon) : "weight") as "weight" | "pcs" | "fixed",
      brokenRate: round2(num(p.brokenRate)),
      weightFrom,
      weightTo,
    };
    if (patch.labour < 0 || patch.wastage < 0) throw new Error("Labour and wastage cannot be negative");
    if (!patch.partyName && !patch.itemName) throw new Error("Enter a party or an item");
    if (row) Object.assign(row, patch);
    else data.labourRates.unshift({ id: uid("lr"), ...patch });
    return;
  }

  if (action === "save_alloy_mix") {
    const id = text(p.id);
    const row = data.alloys.find((a) => a.id === id);
    const patch = {
      tunchFrom: num(p.tunchFrom),
      tunchTo: num(p.tunchTo),
      alloyName: text(p.alloyName),
      percent: num(p.percent),
      alloyName2: text(p.alloyName2),
      percent2: num(p.percent2),
      alloyName3: text(p.alloyName3),
      percent3: num(p.percent3),
      alloyName4: text(p.alloyName4),
      percent4: num(p.percent4),
    };
    if (!patch.alloyName) throw new Error("Enter the first alloy item");
    if (patch.tunchTo < patch.tunchFrom) throw new Error("Tunch to must be at least tunch from");
    const total = patch.percent + patch.percent2 + patch.percent3 + patch.percent4;
    if (total < 0 || total > 100.0005) throw new Error("Alloy percent total must be between 0 and 100");
    if (row) Object.assign(row, patch);
    else data.alloys.unshift({ id: uid("al"), ...patch });
    return;
  }

  if (action === "assign_job_bags") {
    assignMissingJobBags(data);
    return;
  }

  if (action === "save_account_group") {
    const name = text(p.name);
    if (!name) throw new Error("Group name is required");
    const nature = text(p.nature);
    if (!["asset", "liability", "income", "expense"].includes(nature)) throw new Error("Choose asset, liability, income, or expense");
    const parentId = text(p.parentId);
    if (parentId && !data.accountGroups.some((g) => g.id === parentId)) throw new Error("Parent group not found");
    if (data.accountGroups.some((g) => g.name.toLowerCase() === name.toLowerCase())) throw new Error("Group already exists");
    data.accountGroups.push({ id: uid("ag"), name, parentId, nature: nature as "asset" | "liability" | "income" | "expense" });
    return;
  }

  if (action === "save_bill_sundry") {
    const name = text(p.name);
    if (!name) throw new Error("Sundry name is required");
    const kind = text(p.sundryKind) === "discount" || text(p.kind) === "discount" ? "discount" : "charge";
    const amount = round2(num(p.amount));
    const percent = num(p.percent);
    if (amount < 0 || percent < 0 || percent > 100) throw new Error("Sundry amount or percent is out of range");
    const applies = text(p.appliesTo);
    const appliesTo = applies === "sale" || applies === "purchase" || applies === "order" || applies === "expense" ? applies : undefined;
    data.billSundries.unshift({ id: uid("bs"), name, kind, amount, percent, active: true, appliesTo });
    return;
  }

  if (action === "save_item_class") {
    const kind = text(p.kind) as StoreData["itemClasses"][number]["kind"];
    if (!["group", "category", "quality", "size", "grade"].includes(kind)) throw new Error("Choose group, category, quality, size, or grade");
    const name = text(p.name);
    if (!name) throw new Error("Name is required");
    if (data.itemClasses.some((c) => c.kind === kind && c.name.toLowerCase() === name.toLowerCase())) throw new Error("This class already exists");
    data.itemClasses.push({ id: uid("ic"), kind, name });
    return;
  }

  if (action === "save_item_detail") {
    const item = data.stockItems.find((i) => i.id === text(p.id));
    if (!item) throw new Error("Stock item not found");
    item.groupName = text(p.groupName);
    item.category = text(p.category);
    item.quality = text(p.quality);
    item.size = text(p.size);
    item.grade = text(p.grade);
    item.site = text(p.site);
    return;
  }

  if (action === "post_opening_stock") {
    const kind = text(p.kind) as OpeningStock["kind"];
    if (!["loose", "metal", "diamond", "tagged", "approval", "account", "job"].includes(kind)) throw new Error("Choose an opening stock kind");
    const jobNo = text(p.jobNo);
    const jobId = text(p.jobId);
    const job = jobId ? data.jobMasters.find((row) => row.id === jobId) : undefined;
    const name = text(p.name) || (kind === "job" ? job?.name || jobNo : "");
    if (!name) throw new Error("Opening stock name is required");
    if (kind === "job" && !jobNo) throw new Error("Job number is required for job opening stock");
    const grossWt = round3(num(p.grossWt));
    const netWt = round3(num(p.netWt) || grossWt);
    const tunch = num(p.tunch);
    const qty = Math.max(1, Math.round(num(p.qty) || 1));
    if (grossWt < 0 || netWt < 0) throw new Error("Weight cannot be negative");
    if (netWt - grossWt > 0.0005) throw new Error("Net weight cannot be more than gross weight");
    if (tunch < 0 || tunch > 100) throw new Error("Tunch must be between 0 and 100");
    const row: OpeningStock = {
      id: uid("os"),
      kind,
      name,
      site: text(p.site) || data.sites[0]?.name || "",
      stamp: text(p.stamp),
      grossWt,
      netWt,
      tunch,
      fineWt: fineOf(netWt, tunch),
      qty,
      amount: round2(num(p.amount)),
      partyName: text(p.partyName),
      date: dateOf(p.date),
      jobNo: kind === "job" ? jobNo : undefined,
      jobId: kind === "job" ? jobId || job?.id : undefined,
      jobName: kind === "job" ? job?.name || name : undefined,
    };
    data.openingStocks.unshift(row);
    if (kind === "tagged" && netWt > 0) {
      makeTag(data, {
        itemName: name,
        grossWt,
        netWt,
        tunch,
        stamp: row.stamp,
        site: row.site,
        partyName: row.partyName,
      });
    }
    if (kind === "metal" && netWt > 0) {
      const lot = data.materialLots.find((l) => l.name === name || l.id === text(p.lotId));
      if (lot) {
        lot.weight = round3(lot.weight + netWt);
        lot.updatedAt = todayISO();
      }
    }
    if (kind === "account") {
      const party = data.accountParties.find((x) => x.name.toLowerCase() === row.partyName.toLowerCase());
      if (party) {
        party.fineGold = round3(party.fineGold + row.fineWt);
        syncParty(data, party);
      }
    }
    return;
  }

  if (action === "create_stock_tag") {
    const item = data.stockItems.find((i) => i.id === text(p.itemId));
    makeTag(data, {
      tagNo: text(p.tagNo),
      itemId: item?.id || text(p.itemId),
      itemName: item?.name || text(p.itemName),
      designCode: text(p.designCode),
      grossWt: num(p.grossWt),
      netWt: num(p.netWt) || num(p.grossWt),
      tunch: num(p.tunch) || item?.purity || 91.6,
      stamp: text(p.stamp) || item?.stamp,
      site: text(p.site) || item?.site,
      partyName: text(p.partyName),
    });
    return;
  }

  if (action === "create_stock_tags") {
    const rows = Array.isArray(p.rows) ? (p.rows as Record<string, unknown>[]) : [];
    if (!rows.length) throw new Error("Add at least one tag row");
    if (rows.length > 50) throw new Error("Create at most 50 tags at once");
    for (const row of rows) {
      const item = data.stockItems.find((i) => i.id === text(row.itemId) || i.name === text(row.itemName));
      makeTag(data, {
        tagNo: text(row.tagNo),
        itemId: item?.id || "",
        itemName: item?.name || text(row.itemName),
        designCode: text(row.designCode),
        grossWt: num(row.grossWt),
        netWt: num(row.netWt) || num(row.grossWt),
        tunch: num(row.tunch) || item?.purity || 91.6,
        stamp: text(row.stamp) || item?.stamp,
        site: text(row.site),
        partyName: text(row.partyName),
      });
    }
    return;
  }

  if (action === "print_stock_tag") {
    const tag = data.stockTags.find((t) => t.id === text(p.id) || t.tagNo === text(p.tagNo));
    if (!tag) throw new Error("Tag not found");
    tag.barcode = text(p.barcode) || tag.barcode || tag.tagNo;
    tag.rfid = text(p.rfid) || tag.rfid || "";
    tag.hallmark = text(p.hallmark) || tag.hallmark || "";
    if (tag.rfid && data.stockTags.some((t) => t.id !== tag.id && t.rfid && t.rfid === tag.rfid)) {
      throw new Error("This RFID is already on another tag");
    }
    data.tagPrints.unshift({
      id: uid("tp"),
      tagId: tag.id,
      tagNo: tag.tagNo,
      barcode: tag.barcode || tag.tagNo,
      rfid: tag.rfid || "",
      hallmark: tag.hallmark || "",
      printedAt: new Date().toISOString(),
    });
    return;
  }

  if (action === "split_stock_tag") {
    const tag = data.stockTags.find((t) => t.id === text(p.id));
    if (!tag) throw new Error("Tag not found");
    if (tag.status !== "in_stock") throw new Error("Only an in-stock tag can be split");
    const netWt = round3(num(p.netWt));
    const grossWt = round3(num(p.grossWt) || netWt);
    if (!(netWt > 0) || netWt >= tag.netWt) throw new Error("Split weight must be more than 0 and less than the tag net weight");
    if (grossWt - tag.grossWt >= -0.0005 || grossWt < netWt) throw new Error("Split gross must be less than the tag gross and at least the split net");
    const child = makeTag(data, {
      tagNo: `${tag.tagNo}-S`,
      itemId: tag.itemId,
      itemName: tag.itemName,
      designCode: tag.designCode,
      grossWt,
      netWt,
      tunch: tag.tunch,
      stamp: tag.stamp,
      site: tag.site,
      partyName: tag.partyName,
    });
    child.bagId = tag.bagId;
    child.bagNo = tag.bagNo;
    tag.grossWt = round3(tag.grossWt - grossWt);
    tag.netWt = round3(tag.netWt - netWt);
    tag.fineWt = fineOf(tag.netWt, tag.tunch);
    return;
  }

  if (action === "merge_stock_tags") {
    const target = data.stockTags.find((t) => t.id === text(p.targetId));
    const source = data.stockTags.find((t) => t.id === text(p.sourceId));
    if (!target || !source) throw new Error("Both tags are required");
    if (target.id === source.id) throw new Error("Choose two different tags");
    if (target.status !== "in_stock" || source.status !== "in_stock") throw new Error("Only in-stock tags can be merged");
    if (target.tunch !== source.tunch) throw new Error("Tags must have the same tunch to merge");
    target.grossWt = round3(target.grossWt + source.grossWt);
    target.netWt = round3(target.netWt + source.netWt);
    target.fineWt = fineOf(target.netWt, target.tunch);
    source.status = "melted";
    source.partyName = `Merged into ${target.tagNo}`;
    return;
  }

  if (action === "count_physical") {
    const tag = data.stockTags.find((t) => t.tagNo === text(p.tagNo) || t.id === text(p.id));
    const bookWt = tag ? tag.netWt : round3(num(p.bookWt));
    const countedWt = round3(num(p.countedWt));
    if (countedWt < 0) throw new Error("Counted weight cannot be negative");
    data.physicalCounts.unshift({
      id: uid("pc"),
      tagNo: tag?.tagNo || text(p.tagNo) || "lot",
      bookWt,
      countedWt,
      diffWt: round3(countedWt - bookWt),
      site: text(p.site) || tag?.site || "",
      date: dateOf(p.date),
      note: text(p.note),
    });
    return;
  }

  if (action === "save_site") {
    const name = text(p.name);
    if (!name) throw new Error("Site name is required");
    const kind = text(p.kind) === "branch" || text(p.kind) === "ho" ? (text(p.kind) as "branch" | "ho") : "site";
    data.sites.push({ id: uid("site"), name, branchId: text(p.branchId), kind });
    return;
  }

  if (action === "save_branch") {
    const name = text(p.name);
    if (!name) throw new Error("Branch name is required");
    const id = uid("br");
    data.branches.push({ id, name, city: text(p.city), phone: text(p.phone) });
    data.sites.push({ id: uid("site"), name, branchId: id, kind: text(p.kind) === "ho" ? "ho" : "branch" });
    return;
  }

  if (action === "transfer_tagged_stock") {
    const tag = data.stockTags.find((t) => t.id === text(p.tagId) || t.tagNo === text(p.tagNo));
    if (!tag) throw new Error("Tag not found");
    if (tag.status !== "in_stock") throw new Error("Only an in-stock tag can be transferred");
    const toSite = text(p.toSite);
    if (!toSite) throw new Error("Choose the destination site");
    if (!data.sites.some((s) => s.name === toSite)) throw new Error("Destination site is not in the site master");
    const fromSite = tag.site || data.sites[0]?.name || "";
    if (fromSite === toSite) throw new Error("Source and destination must differ");
    const kind = text(p.kind) === "ho" ? "ho" : text(p.kind) === "branch" ? "branch" : "site";
    data.stockTransfers.unshift({
      id: uid("st"),
      number: nextSeries(data, "transfer", "ST"),
      tagId: tag.id,
      tagNo: tag.tagNo,
      fromSite,
      toSite,
      kind,
      grossWt: tag.grossWt,
      netWt: tag.netWt,
      date: dateOf(p.date),
      note: text(p.note),
    });
    tag.site = toSite;
    return;
  }

  if (action === "save_repair") {
    const member = data.tradeMembers.find((m) => m.id === text(p.memberId));
    if (!member) throw new Error("Choose a member");
    const description = text(p.description);
    if (!description) throw new Error("Repair description is required");
    const grossWt = round3(num(p.grossWt));
    const netWt = round3(num(p.netWt) || grossWt);
    const advance = round2(num(p.advance));
    const amount = round2(num(p.amount));
    if (!(grossWt > 0)) throw new Error("Gross weight must be more than 0");
    if (netWt < 0 || netWt - grossWt > 0.0005) throw new Error("Net weight cannot be more than gross weight");
    if (advance < 0 || amount < 0) throw new Error("Advance and amount cannot be negative");
    if (advance - amount > 0.009 && amount > 0) throw new Error("Advance cannot be more than the repair amount");
    const party = data.accountParties.find((x) => x.id === member.partyId);
    data.repairJobs.unshift({
      id: uid("rj"),
      number: nextSeries(data, "repair", "RP"),
      memberId: member.id,
      memberName: member.name,
      partyId: member.partyId,
      description,
      grossWt,
      netWt,
      advance,
      amount,
      dueDate: dateOf(p.dueDate),
      status: "open",
      note: text(p.note),
      createdAt: new Date().toISOString(),
    });
    if (party && advance > 0) {
      party.amountDue = round2(party.amountDue - advance);
      syncParty(data, party);
      data.accountVouchers.unshift({
        id: uid("av"),
        number: `AV-${String(data.accountVouchers.length + 1).padStart(4, "0")}`,
        book: "cash",
        kind: "receipt",
        partyId: party.id,
        partyName: party.name,
        contraPartyId: "",
        contraPartyName: "",
        side: "credit",
        amount: advance,
        fineGold: 0,
        fineSilver: 0,
        metal: "",
        grossWt: 0,
        tunch: 0,
        bagId: "",
        bagNo: "",
        jobCardId: "",
        jobNo: "",
        source: "repair",
        sourceId: data.repairJobs[0].id,
        note: `Repair advance · ${member.name}`,
        at: new Date().toISOString(),
        userName,
      });
    }
    return;
  }

  if (action === "set_repair_status") {
    const job = data.repairJobs.find((r) => r.id === text(p.id));
    if (!job) throw new Error("Repair not found");
    const status = text(p.status) as typeof job.status;
    if (!["open", "ready", "delivered", "cancelled"].includes(status)) throw new Error("Choose a repair status");
    if (job.status === "delivered" || job.status === "cancelled") throw new Error("This repair is already closed");
    if (status === "delivered") {
      const due = round2(Math.max(0, job.amount - job.advance));
      const party = data.accountParties.find((x) => x.id === job.partyId);
      if (party && due > 0) {
        party.amountDue = round2(party.amountDue + due);
        syncParty(data, party);
      }
    }
    if (status === "cancelled" && job.advance > 0) {
      const party = data.accountParties.find((x) => x.id === job.partyId);
      if (party) {
        party.amountDue = round2(party.amountDue + job.advance);
        syncParty(data, party);
      }
    }
    job.status = status;
    return;
  }

  if (action === "save_quote_terms") {
    const quote = data.quotations.find((q) => q.id === text(p.id));
    if (!quote) throw new Error("Quotation not found");
    const wastagePercent = num(p.wastagePercent);
    const making = round2(num(p.making));
    if (wastagePercent < 0 || wastagePercent > 100) throw new Error("Wastage must be between 0 and 100");
    if (making < 0) throw new Error("Making cannot be negative");
    quote.validUntil = dateOf(p.validUntil);
    quote.wastagePercent = wastagePercent;
    quote.making = making;
    const base = quote.lines.reduce((sum, line) => sum + line.total, 0);
    quote.total = round2(base + (base * wastagePercent) / 100 + making);
    return;
  }

  if (action === "return_gst_sale") {
    const doc = data.gstDocs.find((d) => d.id === text(p.id));
    if (!doc) throw new Error("GST document not found");
    if (doc.kind !== "sale") throw new Error("Only a sale can be returned");
    if (doc.status !== "posted") throw new Error("Only a posted sale can be returned");
    const party = data.accountParties.find((x) => x.id === doc.partyId);
    if (party) {
      party.amountDue = round2(party.amountDue - doc.unpaid);
      syncParty(data, party);
    }
    if (doc.soldPiece && doc.pieceId) {
      const piece = data.jewelryPieces.find((x) => x.id === doc.pieceId);
      if (piece) piece.status = "stock";
      const tag = data.stockTags.find((t) => t.tagNo === doc.tagNo);
      if (tag && tag.status === "sold") tag.status = "in_stock";
    }
    if (doc.tagNo) {
      const tag = data.stockTags.find((t) => t.tagNo === doc.tagNo);
      if (tag && tag.status === "sold") tag.status = "in_stock";
    }
    doc.status = "returned";
    data.saleReturns.unshift({
      id: uid("sr"),
      number: nextSeries(data, "sale_return", "SR"),
      gstId: doc.id,
      gstNo: doc.number,
      partyName: doc.partyName,
      amount: doc.grandTotal,
      date: dateOf(p.date),
    });
    return;
  }

  if (action === "post_account_interest") {
    const party = data.accountParties.find((x) => x.id === text(p.partyId));
    if (!party) throw new Error("Party not found");
    const on = text(p.on) === "gold" || text(p.on) === "silver" ? (text(p.on) as "gold" | "silver") : "amount";
    const days = Math.max(1, Math.round(num(p.days) || 1));
    const rate =
      num(p.rate) ||
      (on === "gold" ? data.settings.interestRateGold || 0 : on === "silver" ? data.settings.interestRateSilver || 0 : data.settings.interestRateAmount || 0);
    if (!(rate > 0) || rate > 100) throw new Error("Interest rate must be more than 0 and at most 100");
    const base = on === "gold" ? party.fineGold : on === "silver" ? party.fineSilver : party.amountDue;
    if (!(Math.abs(base) > 0)) throw new Error("There is no balance to charge interest on");
    const interest = on === "amount" ? round2((Math.abs(base) * rate * days) / 36500) : round3((Math.abs(base) * rate * days) / 36500);
    if (on === "amount") party.amountDue = round2(party.amountDue + (base >= 0 ? interest : -interest));
    if (on === "gold") party.fineGold = round3(party.fineGold + (base >= 0 ? interest : -interest));
    if (on === "silver") party.fineSilver = round3(party.fineSilver + (base >= 0 ? interest : -interest));
    syncParty(data, party);
    data.interestPosts.unshift({
      id: uid("ip"),
      partyId: party.id,
      partyName: party.name,
      on,
      base: round3(base),
      rate,
      days,
      interest,
      date: dateOf(p.date),
    });
    return;
  }

  if (action === "save_girvi_village") {
    const name = text(p.name);
    if (!name) throw new Error("Village name is required");
    data.girviVillages.push({ id: uid("gv"), name, city: text(p.city) });
    return;
  }

  if (action === "save_girvi_item") {
    const name = text(p.name);
    if (!name) throw new Error("Item name is required");
    if (data.girviItems.some((item) => item.name.toLowerCase() === name.toLowerCase())) throw new Error("This girvi item is already saved");
    data.girviItems.push({ id: uid("gi"), name, metal: text(p.metal) || "gold", pcDetail: text(p.pcDetail) });
    return;
  }

  if (action === "save_girvi_remark") {
    const textValue = text(p.text);
    if (!textValue) throw new Error("Remark is required");
    if (data.girviRemarks.some((row) => row.active && row.text.toLowerCase() === textValue.toLowerCase())) {
      throw new Error("This girvi remark is already saved");
    }
    data.girviRemarks.unshift({ id: uid("grm"), text: textValue, active: true });
    return;
  }

  if (action === "delete_girvi_remark") {
    const row = data.girviRemarks.find((item) => item.id === text(p.id));
    if (!row) throw new Error("Remark not found");
    row.active = false;
    return;
  }

  if (action === "save_girvi_config") {
    const rate = num(p.rateMonthly);
    const months = Math.round(num(p.months));
    const calendar = text(p.calendar);
    if (rate < 0 || rate > 10) throw new Error("Monthly interest must be between 0 and 10");
    if (months < 1 || months > 60) throw new Error("Term must be between 1 and 60 months");
    if (calendar !== "english" && calendar !== "hindi" && calendar !== "both") throw new Error("Choose English, Hindi, or both");
    data.settings.girviDefaultRate = rate;
    data.settings.girviDefaultMonths = months;
    data.settings.girviCalendar = calendar;
    data.settings.hindiCalendar = calendar !== "english";
    return;
  }

  if (action === "set_girvi_place") {
    const loan = data.girviPledges.find((g) => g.id === text(p.id));
    if (!loan) throw new Error("Pledge not found");
    loan.village = text(p.village);
    loan.itemName = text(p.itemName);
    return;
  }

  if (action === "save_member_card") {
    const member = data.tradeMembers.find((m) => m.id === text(p.memberId));
    if (!member) throw new Error("Choose a member");
    if (data.memberCards.some((c) => c.memberId === member.id && c.active)) throw new Error("This member already has an active card");
    const cardNo = text(p.cardNo) || `MC-${String(data.memberCards.length + 1).padStart(4, "0")}`;
    data.memberCards.unshift({ id: uid("mc"), memberId: member.id, memberName: member.name, cardNo, points: Math.max(0, Math.round(num(p.points))), active: true });
    return;
  }

  if (action === "add_member_points") {
    const card = data.memberCards.find((c) => c.id === text(p.id));
    if (!card || !card.active) throw new Error("Active member card not found");
    const points = Math.round(num(p.points));
    if (!points) throw new Error("Points cannot be zero");
    if (card.points + points < 0) throw new Error("Points cannot go below zero");
    card.points += points;
    return;
  }

  if (action === "save_holiday") {
    const date = dateOf(p.date);
    const name = text(p.name);
    if (!name) throw new Error("Holiday name is required");
    if (data.holidays.some((h) => h.date === date)) throw new Error("A holiday is already saved for this date");
    data.holidays.push({ id: uid("hd"), date, name });
    return;
  }

  if (action === "make_salary_sheet") {
    const month = text(p.month);
    if (!/^\d{4}-\d{2}$/.test(month)) throw new Error("Month must be YYYY-MM");
    const dailyRate = round2(num(p.dailyRate));
    if (!(dailyRate > 0)) throw new Error("Daily rate must be more than 0");
    const employeeId = text(p.employeeId);
    const rows = (data.workerAttendance || []).filter((a) => a.date.startsWith(month) && (!employeeId || a.employeeId === employeeId));
    if (!rows.length) throw new Error("No attendance found for this month");
    const byEmp = new Map<string, { name: string; days: number }>();
    for (const row of rows) {
      if (!row.present) continue;
      if (data.holidays.some((h) => h.date === row.date)) continue;
      const cur = byEmp.get(row.employeeId) || { name: row.employeeName, days: 0 };
      cur.days += 1;
      byEmp.set(row.employeeId, cur);
    }
    const holidayDays = data.holidays.filter((h) => h.date.startsWith(month)).length;
    data.salarySheets = data.salarySheets.filter((s) => !(s.month === month && (!employeeId || s.employeeId === employeeId)));
    for (const [id, info] of byEmp) {
      data.salarySheets.unshift({
        id: uid("ss"),
        employeeId: id,
        employeeName: info.name,
        month,
        daysPresent: info.days,
        dailyRate,
        holidayDays,
        netPay: round2(info.days * dailyRate),
      });
    }
    if (!byEmp.size) throw new Error("No present days remain after holidays");
    return;
  }

  if (action === "save_voucher_series") {
    const kind = text(p.kind);
    const prefix = text(p.prefix).toUpperCase();
    const nextNo = Math.max(1, Math.round(num(p.nextNo) || 1));
    if (!kind || !prefix) throw new Error("Series kind and prefix are required");
    const row = data.voucherSeries.find((s) => s.kind === kind);
    if (row) {
      row.prefix = prefix;
      row.nextNo = nextNo;
    } else data.voucherSeries.push({ id: uid("vs"), kind, prefix, nextNo });
    return;
  }

  if (action === "save_company") {
    if (text(p.name)) data.settings.name = text(p.name);
    if (text(p.gstin)) data.settings.gstin = text(p.gstin);
    if (text(p.address)) data.settings.address = text(p.address);
    if (text(p.phone)) data.settings.phone = text(p.phone);
    if (text(p.hsnDefault)) data.settings.hsnDefault = text(p.hsnDefault);
    if (p.gstPercent !== undefined) {
      const gst = num(p.gstPercent);
      if (gst < 0 || gst > 28) throw new Error("GST percent must be between 0 and 28");
      data.settings.gstPercent = gst;
    }
    return;
  }

  if (action === "save_user_rights") {
    if (user && user.role !== "owner" && !user.permissions.includes("*")) throw new Error("Only the owner can change rights");
    const target = data.users.find((u) => u.id === text(p.id));
    if (!target) throw new Error("User not found");
    if (text(p.password)) target.password = hashPassword(text(p.password));
    if (Array.isArray(p.permissions)) target.permissions = (p.permissions as unknown[]).map((x) => text(x)).filter(Boolean);
    if (p.active === false || p.active === true) target.active = Boolean(p.active);
    return;
  }

  if (action === "set_enforce_rights") {
    if (user && user.role !== "owner" && !user.permissions.includes("*")) throw new Error("Only the owner can change rights enforcement");
    data.settings.enforceRights = Boolean(p.enforceRights);
    return;
  }

  if (action === "feed_rfid") {
    const rfid = text(p.rfid);
    if (!rfid) throw new Error("Scan or enter an RFID number");
    const tag = data.stockTags.find((t) => t.rfid === rfid || t.tagNo === text(p.tagNo) || t.barcode === rfid);
    if (tag) {
      if (tag.rfid && tag.rfid !== rfid && text(p.tagNo)) throw new Error("This tag already has a different RFID");
      tag.rfid = rfid;
    }
    data.rfidFeeds.unshift({
      id: uid("rf"),
      rfid,
      tagId: tag?.id || "",
      tagNo: tag?.tagNo || "",
      matched: Boolean(tag),
      at: new Date().toISOString(),
      userName: user?.name || "User",
    });
    return;
  }

  if (action === "issue_hallmark") {
    const tag = data.stockTags.find((t) => t.id === text(p.id) || t.tagNo === text(p.tagNo));
    if (!tag) throw new Error("Tag not found");
    const hallmark = text(p.hallmark) || tag.hallmark || "";
    const huid = text(p.huid);
    if (!hallmark && !huid) throw new Error("Enter a hallmark or HUID");
    if (huid && data.hallmarkCerts.some((c) => c.huid === huid && c.tagId !== tag.id)) {
      throw new Error("This HUID is already on another certificate");
    }
    tag.hallmark = hallmark || huid;
    const existing = data.hallmarkCerts.find((c) => c.tagId === tag.id);
    if (existing) {
      existing.hallmark = tag.hallmark;
      existing.huid = huid || existing.huid;
      existing.issuedAt = new Date().toISOString();
    } else {
      data.hallmarkCerts.unshift({
        id: uid("hc"),
        number: `HM-${String(data.hallmarkCerts.length + 1).padStart(4, "0")}`,
        tagId: tag.id,
        tagNo: tag.tagNo,
        hallmark: tag.hallmark,
        huid: huid || tag.hallmark,
        issuedAt: new Date().toISOString(),
      });
    }
    return;
  }

  if (action === "post_expense") {
    const head = text(p.head);
    const amount = round2(num(p.amount));
    const book = text(p.book) === "bank" ? "bank" : "cash";
    if (!head) throw new Error("Expense head is required");
    if (!(amount > 0)) throw new Error("Expense amount must be more than 0");
    const sundryRow = text(p.sundryId) ? data.billSundries.find((row) => row.id === text(p.sundryId) && row.active) : undefined;
    if (text(p.sundryId) && !sundryRow) throw new Error("Expense sundry not found");
    if (sundryRow?.appliesTo && sundryRow.appliesTo !== "expense") throw new Error("This sundry is not an expense sundry");
    const sundryExtra = sundryRow ? round2(sundryRow.amount + (amount * sundryRow.percent) / 100) : 0;
    const charged = sundryRow?.kind === "discount" ? round2(amount - sundryExtra) : round2(amount + sundryExtra);
    if (!(charged > 0)) throw new Error("Expense amount after sundry must be more than 0");
    const number = `EX-${String(data.expenseVouchers.length + 1).padStart(4, "0")}`;
    const date = dateOf(p.date);
    data.expenseVouchers.unshift({
      id: uid("ex"),
      number,
      head,
      book,
      amount: charged,
      partyName: text(p.partyName),
      note: text(p.note),
      date,
      userName: user?.name || "User",
    });
    data.accountVouchers.unshift({
      id: uid("av"),
      number: `AV-${String(data.accountVouchers.length + 1).padStart(4, "0")}`,
      book,
      kind: "payment",
      partyId: "",
      partyName: text(p.partyName) || head,
      contraPartyId: "",
      contraPartyName: "",
      side: "debit",
      amount: charged,
      fineGold: 0,
      fineSilver: 0,
      metal: "",
      grossWt: 0,
      tunch: 0,
      bagId: "",
      bagNo: "",
      jobCardId: "",
      jobNo: "",
      source: "expense",
      sourceId: data.expenseVouchers[0].id,
      note: text(p.note) || `Expense · ${head}`,
      at: `${date}T12:00:00.000Z`,
      userName: user?.name || "User",
    });
    return;
  }

  if (action === "set_interest_rates") {
    const amount = num(p.interestRateAmount);
    const gold = num(p.interestRateGold);
    const silver = num(p.interestRateSilver);
    if ([amount, gold, silver].some((r) => r < 0 || r > 100)) throw new Error("Interest rates must be between 0 and 100");
    data.settings.interestRateAmount = amount;
    data.settings.interestRateGold = gold;
    data.settings.interestRateSilver = silver;
    return;
  }

  if (action === "save_mfg_report_setup") {
    const allowed = ["Bag", "Style", "Dept", "Gold", "Gross", "Net", "Pure", "Dia pcs", "Dia wt", "CS pcs", "CS wt"];
    const columns = Array.isArray(p.columns) ? p.columns.map((item) => text(item)).filter((item) => allowed.includes(item)) : [];
    if (!columns.length) throw new Error("Choose at least one report column");
    const defaultTunch = num(p.defaultTunch);
    if (defaultTunch <= 0 || defaultTunch > 100) throw new Error("Default report tunch must be between 0 and 100");
    data.settings.mfgReportColumns = columns;
    data.settings.mfgDefaultTunch = defaultTunch;
    data.settings.mfgUseEffectiveTunch = p.useEffectiveTunch !== false;
    return;
  }

  if (action === "save_order_remark") {
    const remark = text(p.text);
    if (!remark) throw new Error("Order remark is required");
    const id = text(p.id);
    const existing = id ? data.orderRemarks.find((row) => row.id === id) : undefined;
    const duplicate = data.orderRemarks.find((row) => row.text.toLowerCase() === remark.toLowerCase() && row.id !== id);
    if (duplicate) throw new Error("That order remark already exists");
    if (existing) {
      existing.text = remark;
      existing.active = p.active !== false;
    } else {
      data.orderRemarks.unshift({ id: uid("orm"), text: remark, active: true });
    }
    return;
  }

  if (action === "delete_order_remark") {
    const id = text(p.id);
    if (!data.orderRemarks.some((row) => row.id === id)) throw new Error("Order remark not found");
    data.orderRemarks = data.orderRemarks.filter((row) => row.id !== id);
    return;
  }

  if (action === "update_po_remarks") {
    const po = data.purchaseOrders.find((row) => row.id === text(p.poId));
    if (!po) throw new Error("Product order not found");
    po.remarks = text(p.remarks);
    return;
  }

  if (action === "save_feature_switches") {
    if (user && user.role !== "owner" && !user.permissions.includes("*")) throw new Error("Only the owner can change feature switches");
    const incoming = p.switches && typeof p.switches === "object" ? (p.switches as Record<string, unknown>) : {};
    const next: Record<string, boolean> = { ...(data.settings.featureSwitches || {}) };
    for (const [key, value] of Object.entries(incoming)) next[key] = Boolean(value);
    data.settings.featureSwitches = next;
    return;
  }

  if (action === "save_stock_master") {
    const kind = text(p.kind) as StoreData["stockMasters"][number]["kind"];
    const kinds = ["groupCode", "unit", "remark", "taggingCode", "extraField", "itemRate", "stampRate"];
    if (!kinds.includes(kind)) throw new Error("Choose a stock master");
    const name = text(p.name);
    if (!name) throw new Error("Name is required");
    const rate = round2(num(p.rate));
    if ((kind === "itemRate" || kind === "stampRate") && !(rate > 0)) throw new Error("Rate must be more than 0");
    const id = text(p.id);
    const existing = id ? data.stockMasters.find((row) => row.id === id) : undefined;
    if (!existing && data.stockMasters.some((row) => row.kind === kind && row.name.toLowerCase() === name.toLowerCase())) {
      throw new Error("This master already exists");
    }
    const row = {
      id: existing?.id || uid("sm"),
      kind,
      name,
      code: text(p.code) || existing?.code || name.slice(0, 8).toUpperCase(),
      itemName: text(p.itemName),
      stamp: text(p.stamp),
      rate,
    };
    if (existing) data.stockMasters[data.stockMasters.indexOf(existing)] = row;
    else data.stockMasters.unshift(row);
    return;
  }

  if (action === "delete_stock_master") {
    const id = text(p.id);
    const before = data.stockMasters.length;
    data.stockMasters = data.stockMasters.filter((row) => row.id !== id);
    if (data.stockMasters.length === before) throw new Error("Master not found");
    return;
  }

  if (action === "merge_stock_master") {
    const from = data.stockMasters.find((row) => row.id === text(p.fromId));
    const into = data.stockMasters.find((row) => row.id === text(p.intoId));
    if (!from || !into) throw new Error("Choose the master to merge and the master to keep");
    if (from.id === into.id) throw new Error("Choose two different masters");
    if (from.kind !== into.kind) throw new Error("Merge masters of the same kind");
    for (const item of data.stockItems) {
      if (from.kind === "groupCode" && item.groupCode === from.name) item.groupCode = into.name;
      if (from.kind === "taggingCode" && item.taggingCode === from.code) item.taggingCode = into.code;
      if (from.kind === "remark" && item.remark === from.name) item.remark = into.name;
    }
    data.stockMasters = data.stockMasters.filter((row) => row.id !== from.id);
    return;
  }

  if (action === "save_item_limits") {
    const item = data.stockItems.find((row) => row.id === text(p.id));
    if (!item) throw new Error("Stock item not found");
    const reorderLevel = num(p.reorderLevel);
    const minStock = num(p.minStock);
    if (reorderLevel < 0 || minStock < 0) throw new Error("Stock levels cannot be negative");
    item.reorderLevel = reorderLevel;
    item.minStock = minStock;
    item.remark = text(p.remark);
    item.groupCode = text(p.groupCode);
    item.taggingCode = text(p.taggingCode);
    return;
  }

  if (action === "set_item_active") {
    const item = data.stockItems.find((row) => row.id === text(p.id));
    if (!item) throw new Error("Stock item not found");
    item.active = p.active !== false;
    return;
  }

  if (action === "merge_stock_items") {
    const from = data.stockItems.find((row) => row.id === text(p.fromId));
    const into = data.stockItems.find((row) => row.id === text(p.intoId));
    if (!from || !into) throw new Error("Choose the item to merge and the item to keep");
    if (from.id === into.id) throw new Error("Choose two different items");
    for (const tag of data.stockTags) {
      if (tag.itemId === from.id) tag.itemId = into.id;
    }
    from.active = false;
    from.name = `${from.name} (merged into ${into.name})`;
    return;
  }

  if (action === "update_master" || action === "delete_master" || action === "merge_master") {
    applyMasterChange(data, action, p);
    return;
  }

  throw new Error("Unknown completion action");
}

function applyMasterChange(data: StoreData, action: string, p: Record<string, unknown>) {
  const kind = text(p.kind);
  const id = text(p.id);
  if (kind === "accountGroup") {
    const row = data.accountGroups.find((item) => item.id === id);
    if (action === "delete_master") {
      if (!row) throw new Error("Group not found");
      if (data.accountGroups.some((item) => item.parentId === row.id)) throw new Error("Move or delete child groups first");
      data.accountGroups = data.accountGroups.filter((item) => item.id !== id);
      return;
    }
    if (action === "merge_master") {
      const into = data.accountGroups.find((item) => item.id === text(p.intoId));
      if (!row || !into) throw new Error("Choose the group to merge and the group to keep");
      if (row.id === into.id) throw new Error("Choose two different groups");
      for (const child of data.accountGroups) if (child.parentId === row.id) child.parentId = into.id;
      data.accountGroups = data.accountGroups.filter((item) => item.id !== row.id);
      return;
    }
    if (!row) throw new Error("Group not found");
    const name = text(p.name);
    if (!name) throw new Error("Group name is required");
    if (data.accountGroups.some((item) => item.id !== row.id && item.name.toLowerCase() === name.toLowerCase())) throw new Error("Group already exists");
    row.name = name;
    row.parentId = text(p.parentId);
    const nature = text(p.nature);
    if (!["asset", "liability", "income", "expense"].includes(nature)) throw new Error("Choose asset, liability, income, or expense");
    row.nature = nature as typeof row.nature;
    return;
  }
  if (kind === "itemClass") {
    const row = data.itemClasses.find((item) => item.id === id);
    if (!row) throw new Error("Class not found");
    if (action === "delete_master") {
      data.itemClasses = data.itemClasses.filter((item) => item.id !== id);
      return;
    }
    if (action === "merge_master") {
      const into = data.itemClasses.find((item) => item.id === text(p.intoId));
      if (!into) throw new Error("Choose the class to keep");
      if (row.id === into.id) throw new Error("Choose two different classes");
      if (row.kind !== into.kind) throw new Error("Merge classes of the same kind");
      for (const item of data.stockItems) {
        if (row.kind === "group" && item.groupName === row.name) item.groupName = into.name;
        if (row.kind === "category" && item.category === row.name) item.category = into.name;
        if (row.kind === "quality" && item.quality === row.name) item.quality = into.name;
        if (row.kind === "size" && item.size === row.name) item.size = into.name;
        if (row.kind === "grade" && item.grade === row.name) item.grade = into.name;
      }
      data.itemClasses = data.itemClasses.filter((item) => item.id !== row.id);
      return;
    }
    const name = text(p.name);
    if (!name) throw new Error("Name is required");
    if (data.itemClasses.some((item) => item.id !== row.id && item.kind === row.kind && item.name.toLowerCase() === name.toLowerCase())) {
      throw new Error("This class already exists");
    }
    const old = row.name;
    row.name = name;
    for (const item of data.stockItems) {
      if (row.kind === "group" && item.groupName === old) item.groupName = name;
      if (row.kind === "category" && item.category === old) item.category = name;
      if (row.kind === "quality" && item.quality === old) item.quality = name;
      if (row.kind === "size" && item.size === old) item.size = name;
      if (row.kind === "grade" && item.grade === old) item.grade = name;
    }
    return;
  }
  if (kind === "billSundry") {
    const row = data.billSundries.find((item) => item.id === id);
    if (!row) throw new Error("Sundry not found");
    if (action === "delete_master") {
      row.active = false;
      return;
    }
    if (action === "merge_master") {
      const into = data.billSundries.find((item) => item.id === text(p.intoId));
      if (!into) throw new Error("Choose the sundry to keep");
      if (row.id === into.id) throw new Error("Choose two different sundries");
      row.active = false;
      return;
    }
    const name = text(p.name);
    if (!name) throw new Error("Sundry name is required");
    row.name = name;
    row.kind = text(p.sundryKind) === "discount" ? "discount" : "charge";
    row.amount = round2(num(p.amount));
    row.percent = num(p.percent);
    row.active = p.active !== false;
    const applies = text(p.appliesTo);
    if (applies === "sale" || applies === "purchase" || applies === "order" || applies === "expense") row.appliesTo = applies;
    return;
  }
  if (kind === "site") {
    const row = data.sites.find((item) => item.id === id);
    if (!row) throw new Error("Site not found");
    if (action === "delete_master") {
      data.sites = data.sites.filter((item) => item.id !== id);
      return;
    }
    if (action === "merge_master") {
      const into = data.sites.find((item) => item.id === text(p.intoId));
      if (!into) throw new Error("Choose the site to keep");
      if (row.id === into.id) throw new Error("Choose two different sites");
      for (const tag of data.stockTags) if (tag.site === row.name) tag.site = into.name;
      for (const item of data.stockItems) if (item.site === row.name) item.site = into.name;
      data.sites = data.sites.filter((item) => item.id !== row.id);
      return;
    }
    const name = text(p.name);
    if (!name) throw new Error("Site name is required");
    const old = row.name;
    row.name = name;
    for (const tag of data.stockTags) if (tag.site === old) tag.site = name;
    return;
  }
  throw new Error("Unknown master");
}
