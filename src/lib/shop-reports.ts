import { metalLotStock, purityPct } from "./material-stock";
import type { StoreData } from "./types";

export type ShopReportGroup = {
  id: string;
  label: string;
  reports: { id: string; label: string; caption: string }[];
};

export type ShopReportFilters = {
  from: string;
  to: string;
  party: string;
  query: string;
};

export type ShopReportTable = {
  headers: string[];
  rows: string[][];
  note: string;
};

type Rec = Record<string, unknown>;

const n = (v: unknown) => {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
};
const s = (v: unknown, fallback = "") => (v === undefined || v === null || v === "" ? fallback : String(v));
const day = (v: unknown) => s(v).slice(0, 10);
const n2 = (v: unknown) => (Math.round((n(v) + Number.EPSILON) * 100) / 100).toFixed(2);
const n3 = (v: unknown) => (Math.round((n(v) + Number.EPSILON) * 1000) / 1000).toFixed(3);
const GROUP_ID: Record<string, string> = {
  Kitty: "kitty",
  Ledger: "ledger",
  Outstanding: "outstanding",
  "Daily books": "books",
  "Stock status": "stock",
  "Stock summary": "summary",
  "Sale registers": "sale",
  "Purchase registers": "purchase",
  Karigar: "karigar",
  Registers: "registers",
  Administrative: "admin",
  Girvi: "girvi",
  Bullion: "bullion",
  Misc: "misc",
  "Reprint bills": "reprint",
  "Daily balance": "daily",
  "Online kitty": "online",
  "Manufacturing print": "mfgprint",
};

function rowsOf(store: StoreData, key: keyof StoreData): Rec[] {
  const value = store[key];
  return Array.isArray(value) ? (value as Rec[]) : [];
}

function inRange(date: string, filters: ShopReportFilters) {
  const value = day(date);
  if (filters.from && value && value < filters.from) return false;
  if (filters.to && value && value > filters.to) return false;
  return true;
}

function matches(text: string, filters: ShopReportFilters) {
  const hay = text.toLowerCase();
  if (filters.party && !hay.includes(filters.party.trim().toLowerCase())) return false;
  if (filters.query && !hay.includes(filters.query.trim().toLowerCase())) return false;
  return true;
}

function pass(row: Rec, dateKey: string, filters: ShopReportFilters, extra = "") {
  const date = day(row[dateKey] || row.at || row.date || row.createdAt);
  if (!inRange(date, filters)) return false;
  return matches(`${s(row.partyName)} ${s(row.memberName)} ${s(row.number)} ${s(row.name)} ${extra}`, filters);
}

function groupRows(rows: string[][], keyIndex: number, amountIndexes: number[]) {
  const map = new Map<string, { key: string; count: number; sums: number[] }>();
  for (const row of rows) {
    const key = row[keyIndex] || "—";
    const current = map.get(key) || { key, count: 0, sums: amountIndexes.map(() => 0) };
    current.count += 1;
    amountIndexes.forEach((index, i) => {
      current.sums[i] += Number(String(row[index]).replace(/[₹,\s]/g, "")) || 0;
    });
    map.set(key, current);
  }
  return [...map.values()].map((row) => [row.key, String(row.count), ...row.sums.map((value) => n2(value))]);
}

function gstDocs(store: StoreData, kind: "sale" | "purchase", filters: ShopReportFilters) {
  return rowsOf(store, "gstDocs").filter((row) => s(row.kind) === kind && s(row.status) !== "cancelled" && pass(row, "date", filters, `${s(row.itemName)} ${s(row.stamp)} ${s(row.salesman)} ${s(row.tagNo)}`));
}

function saleDetail(docs: Rec[]) {
  return docs.map((row) => [
    day(row.date),
    s(row.number),
    s(row.partyName),
    s(row.itemName) || s(row.description),
    s(row.stamp) || "—",
    s(row.groupName) || "—",
    n3(row.netWt),
    n3(row.fineWt),
    n2(row.taxable),
    n2(n(row.cgst) + n(row.sgst) + n(row.igst)),
    n2(row.grandTotal),
    n2(row.paid),
    n2(row.unpaid),
  ]);
}

const SALE_HEADERS = ["Date", "No", "Party", "Item", "Stamp", "Group", "Net", "Fine", "Taxable", "Tax", "Total", "Paid", "Unpaid"];

function ageBucket(days: number) {
  if (days <= 30) return "0-30";
  if (days <= 60) return "31-60";
  if (days <= 90) return "61-90";
  return "91+";
}

/** Open material lots (merged ones hand their stock on), with the site name resolved. */
function openLots(store: StoreData) {
  const sites = rowsOf(store, "sites");
  return rowsOf(store, "materialLots")
    .filter((row) => !s(row.mergedInto))
    .map((row) => ({ row, site: s(sites.find((x) => s(x.id) === s(row.siteId))?.name, "—") }));
}

function lotFine(row: Rec) {
  const purity = s(row.type) === "metal" ? purityPct(row.purity) : undefined;
  return purity === undefined ? "—" : n3((n(row.weight) * purity) / 100);
}

function lotCodeOf(store: StoreData, id: unknown) {
  return s(rowsOf(store, "materialLots").find((row) => s(row.id) === s(id))?.code, "Deleted lot");
}

function daysBetween(from: string, to: string) {
  const a = new Date(`${from}T00:00:00`).getTime();
  const b = new Date(`${to}T00:00:00`).getTime();
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.max(0, Math.round((b - a) / 86400000));
}

const CAPTIONS = [
  "Series > Kitty",
  "Ledger > Short",
  "Ledger > Detailed",
  "Ledger > Bill Wise",
  "Ledger > Sub A/c",
  "Outstanding > Daily Balance",
  "Outstanding > Summary",
  "Outstanding > Billwise",
  "Outstanding > Sub a/c Wise",
  "Outstanding > Age Wise",
  "Daily Books > Daily Transaction",
  "Daily Books > Cash Book",
  "Daily Books > Gold Book",
  "Daily Books > Silver Book",
  "Daily Books > Pending Vouchers",
  "Daily Books > Daily Sheet",
  "Daily Books > Day Book",
  "Daily Books > Gold Bullion",
  "Daily Books > Silver Bullion",
  "Stock Status > Loose Stock",
  "Stock Status > Taged Stock",
  "Stock Status > Stamp Wise",
  "Stock Status > Group Wise",
  "Stock Status > Item+Batch Wise",
  "Stock Status > Complete Typewise",
  "Stock Status > Order",
  "Stock Status > Repair",
  "Stock Status > To Approval",
  "Stock Status > To Approval Loose",
  "Stock Status > On Approval Loose",
  "Stock Status > Diamond/Stone",
  "Stock Status > Site Wise",
  "Stock Summary > Loose",
  "Stock Summary > Taged",
  "Stock Summary > Complete",
  "Stock Summary > Item Ledger",
  "Stock Summary > Taged With App.",
  "Stock Summary > Stock List",
  "Sale Registers > Bill Wise",
  "Sale Registers > Detailed",
  "Sale Registers > Item Wise",
  "Sale Registers > Stamp Wise",
  "Sale Registers > Party Wise",
  "Sale Registers > Group Wise",
  "Sale Registers > Group Code Wise",
  "Sale Registers > Date Wise",
  "Sale Registers > Monthly",
  "Purchase Registers > Bill Wise",
  "Purchase Registers > Detailed",
  "Purchase Registers > Item Wise",
  "Purchase Registers > Stamp Wise",
  "Purchase Registers > Party Wise",
  "Purchase Registers > Group Wise",
  "Purchase Registers > Group Code Wise",
  "Purchase Registers > Date Wise",
  "Purchase Registers > Monthly",
  "Karigar > Issue",
  "Karigar > Receive",
  "Karigar > Setting Register",
  "Karigar > Job Register",
  "Registers > Order Register",
  "Registers > Repair Register",
  "Registers > To Approval Register",
  "Registers > On Approval Register",
  "Administrative > Trial Balance",
  "Administrative > Weight Trial",
  "Administrative > Trading &Profit Loss",
  "Administrative > Balance Sheet",
  "Administrative > Capital Report",
  "Administrative > G.P.Summary",
  "Administrative > Customers Wise Profit",
  "Administrative > Monthly Expenses",
  "Ledger > Group",
  "Outstanding > Dr/Cr",
  "Karigar > Job Query",
  "Stock Status > Entry Wise Jewellery",
  "Karigar > Dia/Stn Balance",
  "Reports > Kitty List",
  "Outstanding > Pending Vouchers",
  "Outstanding > Adjusted Vouchers",
  "Administrative > Audit Vouchers",
  "Sale Registers > Tax Type Wise",
  "Purchase Registers > Tax Type Wise",
  "Sale Registers > Members Card",
  "Daily Books > Issue/Arrival",
  "Outstanding > Gold Deposit",
  "Stock Summary > Stamp Wise",
  "Registers > Audit Trail/Alter Log",
  "Sale Registers > Item Group",
  "Daily Balance > Account",
  "Daily Balance > Group",
  "Purchase Registers > Item Group",
  "Registers > Stock Journal",
  "Daily Books > Broken Tags",
  "Girvi Reports > Rcpt.Register",
  "Sale Registers > Sales Man",
  "Registers > Sales Man Commision",
  "Misc Reports > Salary Sheet",
  "Misc Reports > Customer List",
  "Registers > Register",
  "Daily Books > Sale Verification",
  "Girvi Reports > Return Register",
  "Manufac. Reports > Pending Lotts",
  "Stock Status > Job Stock",
  "Manufac. Reports > Loss Report",
  "Girvi Reports > Trf. Register",
  "Girvi Reports > Trf. Return Register",
  "Stock Summary > Site Wise",
  "Bullion Reports > Sauda Pendency",
  "Bullion Reports > Badla Register",
  "Bullion Reports > Sale Register",
  "Bullion Reports > Purchase Register",
  "Manufac. Reports > Pending Hisab",
  "Manufac. Reports > Karigar Wise Pending Lotts",
  "Manufac. Reports > Karigar Wise Pending Hisab",
  "Stock Status > Pending Stock",
  "Outstanding > Credit Limit",
  "Misc Reports > Reminders",
  "Registers > Query",
  "Sale Registers > Mem.Card Query",
  "Stock Status > Complete Detailed",
  "Daily Books > Cash Book2",
  "Girvi Reports > Trial Balance",
  "Sale Registers > Supplier Wise",
  "Sale Registers > Design Wise",
  "Registers > Sale Order Register",
  "Registers > Pur.Order Register",
  "Outstanding > Weight Balance",
  "Stock Status > Dia Lott Report",
  "Manufac. Reports > Custom/Filter",
  "Manufac. Reports > Purity Wise Stone",
  "Stock Summary > Item",
  "Stock Summary > Category",
  "Stock Summary > Group",
  "Stock Summary > Site Register",
  "Daily Books > Dr/Cr Account",
  "Registers > Stock Transfer",
  "Karigar > Dia/Stn Group Bal",
  "Manufac. Reports > Consumption",
  "Registers > Rate Book Register",
  "Registers > Month Wise",
  "Outstanding > Repair Balance",
  "Karigar > Dia/Stn Issue/Rec",
  "Misc Reports > Bhav Trend",
  "Girvi Reports > Loss Girvi",
  "Bullion Reports > Outstanding",
  "Stock Status > To Repair",
  "Karigar > Outstanding",
  "Karigar > Issue/Rec",
  "Stock Summary > Taged Stampwise",
  "Girvi Reports > Summary",
  "Administrative > Funds Flow",
  "Misc Reports > DateWise Bhav",
  "Stock Summary > Diamond Summary",
  "Girvi Reports > Trf. Summary",
  "Stock Status > Undelivered",
  "Girvi Reports > Day Book",
  "Karigar > Dia Blance Site",
  "Sale Registers > Dia/Stn",
  "Purchase Registers > Dia/Stn",
  "Manufac. Reports > Sold Lott",
  "Stock Summary > Complete Detailed",
  "Registers > To Repair Register",
  "Stock Status > Loose Tagged Combined",
  "Ledger > Member",
  "Sale Registers > Graphical Analysis",
  "Sale Registers > Member Posting",
  "Purchase Registers > Graphical Analysis",
  "Misc Reports > Party Wise Rates",
  "Manufac. Reports > Date Wise Lott",
  "RePrint Bills > Sale",
  "RePrint Bills > Purchase",
  "RePrint Bills > Stk.Transfer",
  "RePrint Bills > Issue",
  "RePrint Bills > Receive",
  "Girvi Reports > A/c Ledger",
  "Sale Registers > Sale-Pur.Summary",
  "Misc Reports > To Do List",
  "Stock Status > Metal Stock",
  "Registers > Tag Modification Register",
  "Bullion Reports > Badla Trend",
  "Manufac. Reports > Pending Items",
  "Stock Status > Batch Query",
  "Registers > Quotation Register",
  "Girvi Reports > Verification",
  "Registers > Qt Detail Register",
  "Stock Status > Tools",
  "Karigar > Lott Report",
  "Stock Status > Books compare",
  "Girvi Reports > Loss Girvi Loc.Wise",
  "RePrint Bills > Voucher",
  "Girvi Reports > Girvi Summary",
  "Karigar > Set.Query",
  "Manufac. Reports > Job Wise Pending Lotts",
  "Karigar > Job Dia/Stn Ledger",
  "Administrative > Monthly Analysis",
  "Bullion Reports > Sauda Register",
  "Manufac. Reports > Job I/R Register",
  "Manufac. Reports > Pending Detailed",
  "Girvi Reports > Ledger",
  "Girvi Reports > Ledger Categorised",
  "Sale Registers > Coupon Redeem",
  "Stock Summary > Detailed Qtywise",
  "Daily Books > Customised",
  "Registers > Insurance Register",
  "Sale Registers > Member Points register",
  "Ledger > Karigar",
  "Girvi Reports > New Register",
  "Stock Status > Complete Groupwsie",
  "Online Kitty > Members",
  "Online Kitty > Group",
  "Purchase Registers > Tag Gen Batch Report",
  "Registers > Query Online",
  "Registers > Register Online",
  "Daily Books > Un Authorise Vouchers",
  "Stock Status > Design Stock",
  "Registers > Datewise Online",
  "Daily Books > Pending Stock Vouchers",
  "Purchase Registers > Rate Adjust Report",
  "Bullion Reports > Date Summary",
  "Daily Books > Tags Verification",
  "Bullion Reports > Bars Details",
  "Administrative > Wt Audit",
  "Girvi Reports > Capital Report",
  "Girvi Reports > Month Summary",
  "Stock Status > Delivered",
  "Stock Status > Tools Stock",
  "Administrative > Target Analysis",
  "Administrative > Agent Target Analysis",
  "Stock Status > Shot/Excesss Stock",
  "Sale Registers > Rate Adjust Report",
  "Stock Status > Tag Display Stock",
  "Daily Books > Currency Book",
  "RePrint Bills > Order",
  "Sale Registers > Online Payment Register",
  "Girvi Reports > Attach RFID",
] as const;

function slug(caption: string) {
  return caption
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const GROUP_LABEL: Record<string, string> = {
  Series: "Kitty",
  Reports: "Kitty",
  Ledger: "Ledger",
  Outstanding: "Outstanding",
  "Daily Books": "Daily books",
  "Stock Status": "Stock status",
  "Stock Summary": "Stock summary",
  "Sale Registers": "Sale registers",
  "Purchase Registers": "Purchase registers",
  Karigar: "Karigar",
  Registers: "Registers",
  Administrative: "Administrative",
  "Girvi Reports": "Girvi",
  "Bullion Reports": "Bullion",
  "Misc Reports": "Misc",
  "RePrint Bills": "Reprint bills",
  "Daily Balance": "Daily balance",
  "Online Kitty": "Online kitty",
  "Manufac. Reports": "Manufacturing print",
};

export const SHOP_REPORT_GROUPS: ShopReportGroup[] = (() => {
  const groups = new Map<string, ShopReportGroup>();
  const seen = new Set<string>();
  for (const caption of CAPTIONS) {
    const [parent, leaf] = caption.split(" > ").map((part) => part.trim());
    const label = GROUP_LABEL[parent] || parent;
    const id = GROUP_ID[label] || slug(label);
    const reportId = slug(caption);
    if (seen.has(reportId)) continue;
    seen.add(reportId);
    const group = groups.get(id) || { id, label, reports: [] };
    group.reports.push({ id: reportId, label: leaf || caption, caption });
    groups.set(id, group);
  }
  return [...groups.values()];
})();

export function shopReportCount() {
  return SHOP_REPORT_GROUPS.reduce((sum, group) => sum + group.reports.length, 0);
}

export function shopReportById(id: string) {
  return SHOP_REPORT_GROUPS.flatMap((group) => group.reports).find((report) => report.id === id) || null;
}

export function shopReportTable(store: StoreData, id: string, filters: ShopReportFilters): ShopReportTable {
  const report = shopReportById(id);
  const caption = report?.caption || "";
  const parties = rowsOf(store, "accountParties");
  const vouchers = rowsOf(store, "accountVouchers").filter((row) => pass(row, "at", filters));
  const tags = rowsOf(store, "stockTags");
  const items = rowsOf(store, "stockItems");
  const sales = gstDocs(store, "sale", filters);
  const purchases = gstDocs(store, "purchase", filters);
  const asOn = filters.to || new Date().toISOString().slice(0, 10);

  const itemName = (itemId: string) => s(items.find((item) => s(item.id) === itemId)?.name, "—");
  const itemGroup = (itemId: string) => s(items.find((item) => s(item.id) === itemId)?.groupCode, "—");

  if (caption.startsWith("Sale Registers >") || caption === "RePrint Bills > Sale" || caption === "Registers > Register Online" || caption === "Registers > Query Online" || caption === "Registers > Datewise Online") {
    const detail = saleDetail(sales);
    if (caption.endsWith("Detailed") || caption.endsWith("Bill Wise") || caption.endsWith("Query Online") || caption === "RePrint Bills > Sale" || caption.endsWith("Register Online")) {
      return { headers: SALE_HEADERS, rows: detail, note: "Posted sale bills. Reprint uses this list. Daily billing stays on GST." };
    }
    if (caption.endsWith("Datewise Online")) {
      const online = sales.filter((row) => s(row.payMode) === "online");
      return { headers: SALE_HEADERS, rows: saleDetail(online), note: "Online sale bills by date." };
    }
    if (caption.endsWith("Item Wise")) return { headers: ["Item", "Bills", "Net", "Total"], rows: groupRows(detail, 3, [6, 10]), note: "Sale totals by item." };
    if (caption.endsWith("Stamp Wise")) return { headers: ["Stamp", "Bills", "Net", "Total"], rows: groupRows(detail, 4, [6, 10]), note: "Sale totals by stamp." };
    if (caption.endsWith("Party Wise")) return { headers: ["Party", "Bills", "Net", "Total"], rows: groupRows(detail, 2, [6, 10]), note: "Sale totals by party." };
    if (caption.endsWith("Supplier Wise")) {
      const rows = sales.map((row) => {
        const tag = tags.find((item) => s(item.tagNo) === s(row.tagNo));
        return [s(tag?.supplierName) || s(row.partyName), "1", n3(row.netWt), n2(row.grandTotal)];
      });
      return { headers: ["Supplier", "Bills", "Net", "Total"], rows: groupRows(rows, 0, [2, 3]), note: "Sale totals by supplier on the sold tag. Party is used when the tag has no supplier." };
    }
    if (caption.endsWith("Group Wise") || caption.endsWith("Group Code Wise") || caption.endsWith("Item Group")) return { headers: ["Group", "Bills", "Net", "Total"], rows: groupRows(detail, 5, [6, 10]), note: "Sale totals by item group." };
    if (caption.endsWith("Date Wise")) return { headers: ["Date", "Bills", "Net", "Total"], rows: groupRows(detail, 0, [6, 10]), note: "Sale totals by date." };
    if (caption.endsWith("Monthly") || caption.endsWith("Graphical Analysis")) {
      const monthly = detail.map((row) => [row[0].slice(0, 7), ...row.slice(1)]);
      return { headers: ["Month", "Bills", "Net", "Total"], rows: groupRows(monthly, 0, [6, 10]), note: "Monthly sale totals. The figures are the same cut used for the sale chart." };
    }
    if (caption.endsWith("Tax Type Wise")) {
      return {
        headers: ["Tax", "Bills", "Taxable", "Tax"],
        rows: groupRows(
          sales.map((row) => [n(row.igst) > 0 ? "IGST" : "CGST+SGST", "1", n2(row.taxable), n2(n(row.cgst) + n(row.sgst) + n(row.igst))]),
          0,
          [2, 3],
        ),
        note: "Sale tax split by intra-state and inter-state.",
      };
    }
    if (caption.endsWith("Members Card") || caption.endsWith("Mem.Card Query") || caption.endsWith("Member Points register")) {
      const cards = rowsOf(store, "memberCards").filter((row) => matches(`${s(row.memberName)} ${s(row.cardNo)}`, filters));
      return { headers: ["Member", "Card", "Points", "Active"], rows: cards.map((row) => [s(row.memberName), s(row.cardNo), String(n(row.points)), row.active === false ? "No" : "Yes"]), note: "Member cards and points. Card entry stays on Customer trade." };
    }
    if (caption.endsWith("Sales Man")) {
      return { headers: ["Salesman", "Bills", "Net", "Total"], rows: groupRows(sales.map((row) => [s(row.salesman) || "—", "1", n3(row.netWt), n2(row.grandTotal)]), 0, [2, 3]), note: "Sale totals by salesman saved on the GST bill." };
    }
    if (caption.endsWith("Design Wise")) {
      return { headers: ["Design", "Bills", "Net", "Total"], rows: groupRows(sales.map((row) => [s(row.tagNo) || s(row.description), "1", n3(row.netWt), n2(row.grandTotal)]), 0, [2, 3]), note: "Sale totals by tag or description." };
    }
    if (caption.endsWith("Dia/Stn")) {
      return { headers: SALE_HEADERS, rows: detail.filter((row) => /dia|stone|diamond/i.test(row[3])), note: "Sale lines whose item name mentions diamond or stone." };
    }
    if (caption.endsWith("Member Posting")) {
      return { headers: ["Member", "Bill", "Date", "Total", "Unpaid"], rows: sales.map((row) => [s(row.memberName) || s(row.partyName), s(row.number), day(row.date), n2(row.grandTotal), n2(row.unpaid)]), note: "Sale posting by member." };
    }
    if (caption.endsWith("Coupon Redeem")) {
      return { headers: ["Bill", "Party", "Coupon", "Amount", "Date"], rows: sales.filter((row) => s(row.couponCode) || n(row.couponAmount) > 0).map((row) => [s(row.number), s(row.partyName), s(row.couponCode) || "—", n2(row.couponAmount), day(row.date)]), note: "Coupons redeemed on posted sale bills." };
    }
    if (caption.endsWith("Rate Adjust Report")) {
      return { headers: ["Bill", "Party", "Status", "Discount", "Total", "Date"], rows: sales.filter((row) => n(row.discount) > 0 || s(row.status) === "returned").map((row) => [s(row.number), s(row.partyName), s(row.status), n2(row.discount), n2(row.grandTotal), day(row.date)]), note: "Sale bills with a discount or a return." };
    }
    if (caption.endsWith("Online Payment Register")) {
      return { headers: ["Bill", "Party", "Reference", "Paid", "Date"], rows: sales.filter((row) => s(row.payMode) === "online").map((row) => [s(row.number), s(row.partyName), s(row.onlineRef) || "—", n2(row.paid), day(row.date)]), note: "Online sale payments and their reference." };
    }
    if (caption.endsWith("Sale-Pur.Summary")) {
      const saleTotal = sales.reduce((sum, row) => sum + n(row.grandTotal), 0);
      const purTotal = purchases.reduce((sum, row) => sum + n(row.grandTotal), 0);
      return { headers: ["Side", "Bills", "Total"], rows: [["Sale", String(sales.length), n2(saleTotal)], ["Purchase", String(purchases.length), n2(purTotal)], ["Difference", "", n2(saleTotal - purTotal)]], note: "Sale and purchase totals for the date range." };
    }
    return { headers: SALE_HEADERS, rows: detail, note: "Posted sale bills." };
  }

  if (caption.startsWith("Purchase Registers >") || caption === "RePrint Bills > Purchase") {
    const detail = saleDetail(purchases);
    if (caption.endsWith("Detailed") || caption.endsWith("Bill Wise") || caption === "RePrint Bills > Purchase") return { headers: SALE_HEADERS, rows: detail, note: "Posted purchase bills. Daily purchase stays on GST." };
    if (caption.endsWith("Item Wise")) return { headers: ["Item", "Bills", "Net", "Total"], rows: groupRows(detail, 3, [6, 10]), note: "Purchase totals by item." };
    if (caption.endsWith("Stamp Wise")) return { headers: ["Stamp", "Bills", "Net", "Total"], rows: groupRows(detail, 4, [6, 10]), note: "Purchase totals by stamp." };
    if (caption.endsWith("Party Wise")) return { headers: ["Party", "Bills", "Net", "Total"], rows: groupRows(detail, 2, [6, 10]), note: "Purchase totals by party." };
    if (caption.endsWith("Group Wise") || caption.endsWith("Group Code Wise") || caption.endsWith("Item Group")) return { headers: ["Group", "Bills", "Net", "Total"], rows: groupRows(detail, 5, [6, 10]), note: "Purchase totals by item group." };
    if (caption.endsWith("Date Wise")) return { headers: ["Date", "Bills", "Net", "Total"], rows: groupRows(detail, 0, [6, 10]), note: "Purchase totals by date." };
    if (caption.endsWith("Monthly") || caption.endsWith("Graphical Analysis")) {
      const monthly = detail.map((row) => [row[0].slice(0, 7), ...row.slice(1)]);
      return { headers: ["Month", "Bills", "Net", "Total"], rows: groupRows(monthly, 0, [6, 10]), note: "Monthly purchase totals." };
    }
    if (caption.endsWith("Tax Type Wise")) {
      return {
        headers: ["Tax", "Bills", "Taxable", "Tax"],
        rows: groupRows(purchases.map((row) => [n(row.igst) > 0 ? "IGST" : "CGST+SGST", "1", n2(row.taxable), n2(n(row.cgst) + n(row.sgst) + n(row.igst))]), 0, [2, 3]),
        note: "Purchase tax split by intra-state and inter-state.",
      };
    }
    if (caption.endsWith("Dia/Stn")) return { headers: SALE_HEADERS, rows: detail.filter((row) => /dia|stone|diamond/i.test(row[3])), note: "Purchase lines whose item name mentions diamond or stone." };
    if (caption.endsWith("Tag Gen Batch Report")) {
      const prints = rowsOf(store, "tagPrints").filter((row) => pass(row, "printedAt", filters, s(row.tagNo)));
      return { headers: ["Tag", "Barcode", "RFID", "Printed"], rows: prints.map((row) => [s(row.tagNo), s(row.barcode), s(row.rfid) || "—", day(row.printedAt)]), note: "Tags generated and printed." };
    }
    if (caption.endsWith("Rate Adjust Report")) {
      return { headers: ["Bill", "Party", "Status", "Discount", "Total", "Date"], rows: purchases.filter((row) => n(row.discount) > 0 || s(row.status) === "returned").map((row) => [s(row.number), s(row.partyName), s(row.status), n2(row.discount), n2(row.grandTotal), day(row.date)]), note: "Purchase bills with a discount or a return." };
    }
    return { headers: SALE_HEADERS, rows: detail, note: "Posted purchase bills." };
  }

  if (caption.startsWith("Ledger >") || caption.startsWith("Daily Balance >") || caption.startsWith("Outstanding >")) {
    if (caption.endsWith("Short") || caption.endsWith("Account") || caption === "Outstanding > Daily Balance" || caption === "Outstanding > Summary" || caption === "Outstanding > Dr/Cr") {
      const rows = parties.filter((row) => matches(s(row.name), filters)).map((row) => {
        const due = n(row.amountDue);
        return [s(row.name), s(row.category), s(row.accountGroup) || "—", due >= 0 ? n2(due) : "0.00", due < 0 ? n2(Math.abs(due)) : "0.00", n3(row.fineGold), n3(row.fineSilver)];
      });
      if (caption.endsWith("Summary")) {
        return { headers: ["Category", "Parties", "Debit", "Credit"], rows: groupRows(rows.map((row) => [row[1], "1", row[3], row[4]]), 0, [2, 3]).map((row) => [row[0], row[1], row[2], row[3]]), note: "Outstanding summary by party category." };
      }
      return { headers: ["Party", "Category", "Group", "Debit", "Credit", "Gold fine", "Silver fine"], rows, note: "Party balances. Positive due is debit. Daily collection stays on Accounts." };
    }
    if (caption.endsWith("Detailed") || caption === "Ledger > Bill Wise") {
      if (caption.endsWith("Bill Wise")) {
        return { headers: SALE_HEADERS, rows: [...saleDetail(sales), ...saleDetail(purchases)], note: "Sale and purchase bills on the party ledger." };
      }
      return { headers: ["Date", "No", "Book", "Party", "Kind", "Amount", "Gold", "Silver", "Note"], rows: vouchers.map((row) => [day(row.at), s(row.number), s(row.book), s(row.partyName), s(row.kind), n2(row.amount), n3(row.fineGold), n3(row.fineSilver), s(row.note)]), note: "Voucher ledger." };
    }
    if (caption.endsWith("Sub A/c") || caption.endsWith("Sub a/c Wise")) {
      const entries = rowsOf(store, "subAccountEntries").filter((row) => pass(row, "date", filters, s(row.name)));
      return { headers: ["Date", "Sub account", "Amount", "Note"], rows: entries.map((row) => [day(row.date), s(row.name), n2(row.amount), s(row.note)]), note: "Sub account entries." };
    }
    if (caption.endsWith("Group") || caption === "Daily Balance > Group") {
      const rows = parties.map((row) => [s(row.accountGroup) || s(row.category), "1", n(row.amountDue) >= 0 ? n2(row.amountDue) : "0", n(row.amountDue) < 0 ? n2(Math.abs(n(row.amountDue))) : "0"]);
      return { headers: ["Group", "Parties", "Debit", "Credit"], rows: groupRows(rows, 0, [2, 3]), note: "Balances grouped by account group." };
    }
    if (caption.endsWith("Billwise")) {
      return { headers: ["Bill", "Party", "Date", "Total", "Unpaid"], rows: [...sales, ...purchases].filter((row) => n(row.unpaid) > 0).map((row) => [s(row.number), s(row.partyName), day(row.date), n2(row.grandTotal), n2(row.unpaid)]), note: "Bills with unpaid amount." };
    }
    if (caption.endsWith("Age Wise")) {
      const unpaid = [...sales, ...purchases].filter((row) => n(row.unpaid) > 0);
      const rows = unpaid.map((row) => {
        const age = daysBetween(day(row.date), asOn);
        return [ageBucket(age), s(row.partyName), s(row.number), String(age), n2(row.unpaid)];
      });
      return { headers: ["Age", "Party", "Bill", "Days", "Unpaid"], rows, note: "Unpaid bills aged from bill date to the to-date." };
    }
    if (caption.endsWith("Pending Vouchers")) {
      const pending = rowsOf(store, "cheques").filter((row) => s(row.status) === "pending" && pass(row, "date", filters));
      return { headers: ["No", "Cheque", "Party", "Kind", "Amount", "Date"], rows: pending.map((row) => [s(row.number), s(row.chequeNo), s(row.partyName), s(row.kind), n2(row.amount), day(row.date)]), note: "Cheques still pending." };
    }
    if (caption.endsWith("Adjusted Vouchers")) {
      const done = rowsOf(store, "cheques").filter((row) => s(row.status) !== "pending" && pass(row, "date", filters));
      return { headers: ["No", "Cheque", "Party", "Status", "Amount", "Date"], rows: done.map((row) => [s(row.number), s(row.chequeNo), s(row.partyName), s(row.status), n2(row.amount), day(row.date)]), note: "Cleared or bounced cheques." };
    }
    if (caption.endsWith("Gold Deposit") || caption.endsWith("Weight Balance")) {
      return { headers: ["Party", "Gold fine", "Silver fine"], rows: parties.filter((row) => matches(s(row.name), filters) && (n(row.fineGold) !== 0 || n(row.fineSilver) !== 0)).map((row) => [s(row.name), n3(row.fineGold), n3(row.fineSilver)]), note: "Party metal balances." };
    }
    if (caption.endsWith("Credit Limit")) {
      return { headers: ["Party", "Limit", "Due", "Left"], rows: parties.filter((row) => n(row.creditLimit) > 0 && matches(s(row.name), filters)).map((row) => [s(row.name), n2(row.creditLimit), n2(row.amountDue), n2(n(row.creditLimit) - Math.max(0, n(row.amountDue)))]), note: "Parties with a credit limit." };
    }
    if (caption.endsWith("Repair Balance")) {
      const jobs = rowsOf(store, "repairJobs").filter((row) => pass(row, "createdAt", filters, s(row.memberName)));
      return { headers: ["No", "Member", "Status", "Advance", "Amount", "Due"], rows: jobs.map((row) => [s(row.number), s(row.memberName), s(row.status), n2(row.advance), n2(row.amount), n2(n(row.amount) - n(row.advance))]), note: "Repair jobs and remaining amount." };
    }
    return { headers: ["Party", "Due"], rows: parties.map((row) => [s(row.name), n2(row.amountDue)]), note: "Party balances." };
  }

  if (caption.startsWith("Daily Books >")) {
    if (caption.endsWith("Daily Transaction") || caption.endsWith("Dr/Cr Account") || caption.endsWith("Day Book") || caption.endsWith("Customised")) {
      const books = caption.endsWith("Day Book") ? vouchers.filter((row) => s(row.book) === "cash" || s(row.book) === "bank") : vouchers;
      return { headers: ["Date", "No", "Book", "Party", "Kind", "Side", "Amount", "Note"], rows: books.map((row) => [day(row.at), s(row.number), s(row.book), s(row.partyName), s(row.kind), s(row.side), n2(row.amount), s(row.note)]), note: caption.endsWith("Day Book") ? "Cash and bank day book. Books day book uses the same cash and bank vouchers." : "Daily account vouchers." };
    }
    if (caption.endsWith("Cash Book") || caption.endsWith("Cash Book2")) {
      const cash = vouchers.filter((row) => s(row.book) === "cash");
      let running = 0;
      const rows = cash
        .slice()
        .sort((a, b) => day(a.at).localeCompare(day(b.at)))
        .map((row) => {
          const signed = s(row.kind) === "payment" ? -n(row.amount) : n(row.amount);
          running += signed;
          return [day(row.at), s(row.number), s(row.partyName), s(row.kind), n2(row.amount), n2(running)];
        });
      return { headers: ["Date", "No", "Party", "Kind", "Amount", "Cash"], rows, note: caption.endsWith("Cash Book2") ? "Cash book with a running cash balance." : "Cash book." };
    }
    if (caption.endsWith("Gold Book") || caption.endsWith("Silver Book")) {
      const metal = caption.endsWith("Silver Book") ? "silver" : "gold";
      const rows = vouchers.filter((row) => s(row.book) === "metal" && (metal === "silver" ? n(row.fineSilver) !== 0 || /silver/i.test(s(row.metal)) : n(row.fineGold) !== 0 || !/silver/i.test(s(row.metal))));
      return { headers: ["Date", "No", "Party", "Kind", "Gross", "Tunch", "Fine", "Note"], rows: rows.map((row) => [day(row.at), s(row.number), s(row.partyName), s(row.kind), n3(row.grossWt), n2(row.tunch), metal === "silver" ? n3(row.fineSilver) : n3(row.fineGold), s(row.note)]), note: `${metal === "silver" ? "Silver" : "Gold"} metal book.` };
    }
    if (caption.endsWith("Pending Vouchers") || caption.endsWith("Un Authorise Vouchers")) {
      if (caption.endsWith("Un Authorise Vouchers")) {
        const cancelled = rowsOf(store, "billingVouchers").filter((row) => s(row.status) === "cancelled" && pass(row, "date", filters));
        return { headers: ["No", "Kind", "Party", "Amount", "Date", "Status"], rows: cancelled.map((row) => [s(row.number), s(row.kind), s(row.partyName), n2(row.amount), day(row.date), s(row.status)]), note: "Cancelled billing vouchers." };
      }
      const pending = rowsOf(store, "cheques").filter((row) => s(row.status) === "pending");
      return { headers: ["No", "Cheque", "Party", "Amount", "Date"], rows: pending.map((row) => [s(row.number), s(row.chequeNo), s(row.partyName), n2(row.amount), day(row.date)]), note: "Pending cheques." };
    }
    if (caption.endsWith("Daily Sheet")) {
      const sheets = rowsOf(store, "dailySheets").filter((row) => inRange(day(row.date), filters));
      if (sheets.length) return { headers: ["Date", "Sales", "Purchases", "Receipts", "Payments", "Expenses", "Cash close"], rows: sheets.map((row) => [day(row.date), n2(row.sales), n2(row.purchases), n2(row.receipts), n2(row.payments), n2(row.expenses), n2(row.cashClose)]), note: "Saved daily sheets." };
      const saleTotal = sales.reduce((sum, row) => sum + n(row.grandTotal), 0);
      const purTotal = purchases.reduce((sum, row) => sum + n(row.grandTotal), 0);
      const receipts = vouchers.filter((row) => s(row.kind) === "receipt").reduce((sum, row) => sum + n(row.amount), 0);
      const payments = vouchers.filter((row) => s(row.kind) === "payment").reduce((sum, row) => sum + n(row.amount), 0);
      const expenses = rowsOf(store, "expenseVouchers").filter((row) => inRange(day(row.date), filters)).reduce((sum, row) => sum + n(row.amount), 0);
      return { headers: ["Sales", "Purchases", "Receipts", "Payments", "Expenses"], rows: [[n2(saleTotal), n2(purTotal), n2(receipts), n2(payments), n2(expenses)]], note: "Daily sheet built from posted sales, purchases, cash, and expenses." };
    }
    if (caption.endsWith("Gold Bullion") || caption.endsWith("Silver Bullion")) {
      const metal = caption.endsWith("Silver Bullion") ? "silver" : "gold";
      const rows = rowsOf(store, "bullionEntries").filter((row) => s(row.metal).toLowerCase().includes(metal) && pass(row, "at", filters));
      return { headers: ["No", "Side", "Party", "Net", "Fine", "Amount", "Date"], rows: rows.map((row) => [s(row.number), s(row.side), s(row.partyName), n3(row.netWt), n3(row.fineWt), n2(row.amount), day(row.at)]), note: `${metal} bullion entries.` };
    }
    if (caption.endsWith("Issue/Arrival")) {
      const issues = rowsOf(store, "metalIssues").filter((row) => pass(row, "at", filters, s(row.bagNo)));
      const txns = rowsOf(store, "jobTxns").filter((row) => (s(row.kind) === "issue" || s(row.kind) === "receive") && inRange(day(row.at || row.createdAt), filters));
      return {
        headers: ["Kind", "Ref", "Party or bag", "Net", "Fine", "Date"],
        rows: [
          ...issues.map((row) => ["issue", s(row.bagNo), s(row.metal), n3(row.netWt), n3(row.fineWt), day(row.at)]),
          ...txns.map((row) => [s(row.kind), s(row.jobNo), s(row.cardId), n3(row.netWt), n3(row.fineWt), day(row.at || row.createdAt)]),
        ],
        note: "Metal issue and job receive. Bag issue stays on Bags and Production jobs.",
      };
    }
    if (caption.endsWith("Broken Tags")) {
      return { headers: ["Tag", "Item", "Net", "Status", "Site"], rows: tags.filter((row) => s(row.status) === "melted").map((row) => [s(row.tagNo), s(row.itemName) || itemName(s(row.itemId)), n3(row.netWt), s(row.status), s(row.site) || "—"]), note: "Melted or broken tags." };
    }
    if (caption.endsWith("Sale Verification")) {
      return { headers: ["Bill", "Party", "Total", "Paid", "Unpaid", "Delivered", "Date"], rows: sales.map((row) => [s(row.number), s(row.partyName), n2(row.grandTotal), n2(row.paid), n2(row.unpaid), row.delivered ? "Yes" : "No", day(row.date)]), note: "Sale bills checked for paid amount and delivery." };
    }
    if (caption.endsWith("Pending Stock Vouchers")) {
      const saudas = rowsOf(store, "pendingSaudas").filter((row) => s(row.status) !== "settled" && pass(row, "createdAt", filters));
      return { headers: ["No", "Party", "Side", "Pending wt", "Status"], rows: saudas.map((row) => [s(row.number), s(row.partyName), s(row.side), n3(row.pendingWt), s(row.status)]), note: "Open sauda still waiting to settle into bullion." };
    }
    if (caption.endsWith("Tags Verification")) {
      const prints = rowsOf(store, "tagPrints");
      return { headers: ["Tag", "Status", "Printed", "Barcode"], rows: tags.map((row) => [s(row.tagNo), s(row.status), prints.some((print) => s(print.tagNo) === s(row.tagNo)) ? "Yes" : "No", s(row.barcode) || "—"]), note: "Tags compared with the print register." };
    }
    if (caption.endsWith("Currency Book")) {
      const rows = rowsOf(store, "currencyBooks").filter((row) => pass(row, "date", filters, s(row.code)));
      return { headers: ["Date", "Code", "Amount", "Rate", "Rupees", "Note"], rows: rows.map((row) => [day(row.date), s(row.code), n2(row.amount), n2(row.rate), n2(row.rupees), s(row.note)]), note: "Currency book." };
    }
  }

  if (caption.startsWith("Stock Status >") || caption.startsWith("Stock Summary >")) {
    const inHand = tags.filter((row) => s(row.status) === "in_stock");
    if (caption.endsWith("Loose Stock") || caption === "Stock Summary > Loose") {
      const lots = openLots(store).filter(({ row }) => Math.abs(n(row.weight)) > 0.0005 || Math.abs(n(row.qty)) > 0.0005);
      const jewellery = rowsOf(store, "openingStocks").filter((row) => s(row.kind) === "loose");
      return {
        headers: ["Kind", "Code / name", "Site", "Weight", "Unit", "Pcs"],
        rows: [
          ...lots.map(({ row, site }) => [s(row.type), `${s(row.code)} ${s(row.name)}`, site, n3(row.weight), s(row.unit), String(n(row.qty))]),
          ...jewellery.map((row) => ["loose jewellery", s(row.name), s(row.site) || "—", n3(row.netWt), "g", String(n(row.qty))]),
        ],
        note: "Loose stock held today: every open material lot, plus loose jewellery entered as opening stock.",
      };
    }
    if (caption.endsWith("Taged Stock") || caption === "Stock Summary > Taged" || caption.endsWith("Tag Display Stock") || caption.endsWith("Complete Detailed") || caption === "Stock Summary > Complete" || caption === "Stock Summary > Stock List" || caption === "Stock Summary > Detailed Qtywise") {
      const source = caption.includes("Summary") || caption.endsWith("Complete Detailed") ? tags : inHand;
      if (caption.endsWith("Detailed Qtywise") || caption === "Stock Summary > Complete" || caption === "Stock Summary > Taged" || caption.endsWith("Taged Stampwise")) {
        return { headers: ["Item", "Tags", "Net", "Fine"], rows: groupRows(source.map((row) => [s(row.itemName) || itemName(s(row.itemId)), "1", n3(row.netWt), n3(row.fineWt)]), 0, [2, 3]), note: "Tag stock summarised by item." };
      }
      return { headers: ["Tag", "Item", "Stamp", "Site", "Net", "Fine", "Status", "Box"], rows: source.map((row) => [s(row.tagNo), s(row.itemName) || itemName(s(row.itemId)), s(row.stamp) || "—", s(row.site) || "—", n3(row.netWt), n3(row.fineWt), s(row.status), s(row.boxNo) || "—"]), note: "Tagged stock. Tag work stays on Stock and tags." };
    }
    if (caption.endsWith("Stamp Wise") || caption.endsWith("Taged Stampwise")) {
      return { headers: ["Stamp", "Tags", "Net", "Fine"], rows: groupRows(inHand.map((row) => [s(row.stamp) || "—", "1", n3(row.netWt), n3(row.fineWt)]), 0, [2, 3]), note: "In-hand tags by stamp." };
    }
    if (caption.endsWith("Group Wise") || caption.endsWith("Complete Groupwsie") || caption === "Stock Summary > Group") {
      return { headers: ["Group", "Tags", "Net", "Fine"], rows: groupRows(inHand.map((row) => [itemGroup(s(row.itemId)), "1", n3(row.netWt), n3(row.fineWt)]), 0, [2, 3]), note: "In-hand tags by item group." };
    }
    if (caption.endsWith("Item+Batch Wise") || caption === "Stock Summary > Item" || caption.endsWith("Batch Query")) {
      const lots = openLots(store).filter(({ row }) => matches(`${s(row.code)} ${s(row.name)}`, filters));
      return {
        headers: ["Item", "Tag / lot", "Net", "Fine", "Status"],
        rows: [
          ...tags.filter((row) => matches(`${s(row.tagNo)} ${s(row.itemName)}`, filters)).map((row) => [s(row.itemName) || itemName(s(row.itemId)), s(row.tagNo), n3(row.netWt), n3(row.fineWt), s(row.status)]),
          ...lots.map(({ row }) => [s(row.name), s(row.code), `${n3(row.weight)} ${s(row.unit)}`, lotFine(row), "lot"]),
        ],
        note: "Tags and material lots (batches) together.",
      };
    }
    if (caption.endsWith("Complete Typewise") || caption === "Stock Summary > Category") {
      return { headers: ["Status", "Tags", "Net", "Fine"], rows: groupRows(tags.map((row) => [s(row.status), "1", n3(row.netWt), n3(row.fineWt)]), 0, [2, 3]), note: "Tags grouped by status." };
    }
    if (caption.endsWith("Order")) {
      const orders = rowsOf(store, "customerOrders").filter((row) => pass(row, "createdAt", filters, s(row.memberName)));
      return { headers: ["Order", "Member", "Style", "Net", "Status", "Due"], rows: orders.map((row) => [s(row.orderNo), s(row.memberName), s(row.styleNo), n3(row.netWt), s(row.status), day(row.dueDate)]), note: "Customer orders. Order entry stays on Product order." };
    }
    if (caption.endsWith("Repair") || caption.endsWith("To Repair")) {
      const jobs = rowsOf(store, "repairJobs").filter((row) => (caption.endsWith("To Repair") ? s(row.status) === "open" || s(row.status) === "ready" : true) && pass(row, "createdAt", filters, s(row.memberName)));
      return { headers: ["No", "Member", "Net", "Status", "Due"], rows: jobs.map((row) => [s(row.number), s(row.memberName), n3(row.netWt), s(row.status), day(row.dueDate)]), note: "Repair stock." };
    }
    if (caption.includes("Approval")) {
      const approvals = rowsOf(store, "approvalStocks").filter((row) => {
        if (caption.includes("On Approval")) return s(row.status) === "out";
        if (caption.includes("To Approval")) return s(row.status) === "out";
        return true;
      });
      const dated = approvals.filter((row) => inRange(day(row.date), filters) && matches(`${s(row.tagNo)} ${s(row.partyName)} ${s(row.number)}`, filters));
      const loose = caption.includes("Loose") ? rowsOf(store, "openingStocks").filter((row) => s(row.kind) === "approval" && inRange(day(row.date), filters)) : [];
      const wanted = caption.includes("On Approval") ? dated.filter((row) => s(row.status) === "returned") : dated.filter((row) => s(row.status) === "out");
      return {
        headers: ["No", "Tag or name", "Party", "Net", "Status", "Date"],
        rows: [
          ...wanted.map((row) => [s(row.number), s(row.tagNo), s(row.partyName), n3(row.netWt), s(row.status), day(row.date)]),
          ...loose.map((row) => ["—", s(row.name), s(row.partyName), n3(row.netWt), "opening", day(row.date)]),
        ],
        note: caption.includes("On Approval") ? "Goods received back from approval, plus opening approval stock." : "Goods sent out on approval, plus opening approval stock.",
      };
    }
    if (caption.endsWith("Diamond/Stone") || caption.endsWith("Dia Lott Report") || caption === "Stock Summary > Diamond Summary") {
      const lots = openLots(store).filter(({ row }) => s(row.type) === "diamond");
      const older = rowsOf(store, "diamondLots");
      return {
        headers: ["Lot", "Name", "Site", "Weight", "Pcs", "Rate"],
        rows: [
          ...lots.map(({ row, site }) => [s(row.code), s(row.name), site, `${n3(row.weight)} ${s(row.unit)}`, String(n(row.qty)), row.rate === undefined ? "—" : n2(row.rate)]),
          ...older.map((row) => ["older", `${s(row.name)} ${s(row.clarity)} ${s(row.shape)}`.trim(), "—", `${n3(row.carat)} ct`, "—", n2(row.rate)]),
        ],
        note: "Diamond and stone lots from Material lots. Rows marked older were saved before stone stock moved there.",
      };
    }
    if (caption.endsWith("Site Wise") || caption === "Stock Summary > Site Register") {
      const tagRows = groupRows(inHand.map((row) => [s(row.site) || "—", "1", n3(row.netWt), n3(row.fineWt)]), 0, [2, 3]).map((row) => [row[0], "Tags", row[1], row[2], "g"]);
      const lotMap = new Map<string, { site: string; unit: string; count: number; wt: number }>();
      for (const { row, site } of openLots(store)) {
        if (Math.abs(n(row.weight)) < 0.0005 && Math.abs(n(row.qty)) < 0.0005) continue;
        const key = `${site}|${s(row.unit)}`;
        const cur = lotMap.get(key) || { site, unit: s(row.unit), count: 0, wt: 0 };
        cur.count += 1;
        cur.wt += n(row.weight);
        lotMap.set(key, cur);
      }
      const lotRows = [...lotMap.values()].map((row) => [row.site, "Material lots", String(row.count), n3(row.wt), row.unit]);
      return { headers: ["Site", "Stock", "Count", "Weight", "Unit"], rows: [...tagRows, ...lotRows].sort((a, b) => a[0].localeCompare(b[0])), note: "In-hand tags and material lots by site." };
    }
    if (caption.endsWith("Item Ledger")) {
      const txns = rowsOf(store, "materialTxns").filter((row) => inRange(day(row.at), filters) && matches(`${lotCodeOf(store, row.lotId)} ${s(row.note)}`, filters));
      const older = rowsOf(store, "dailyStockMoves").filter((row) => !s(row.lotId) && pass(row, "date", filters, s(row.itemName)));
      return {
        headers: ["Date", "Lot / item", "Kind", "Weight", "Pcs", "Note"],
        rows: [
          ...txns.map((row) => [day(row.at), lotCodeOf(store, row.lotId), s(row.kind), n3(row.weight), String(n(row.qty)), s(row.note)]),
          ...older.map((row) => [day(row.date), s(row.itemName), s(row.kind), n3(row.netWt), "—", `${s(row.number)} ${s(row.note)}`.trim()]),
        ].sort((a, b) => b[0].localeCompare(a[0])),
        note: "Every stock ledger entry. Running balances per lot are on Material lots, Register / lot ledger.",
      };
    }
    if (caption.endsWith("Taged With App.")) {
      const approvals = rowsOf(store, "approvalStocks").filter((row) => s(row.status) === "out");
      return { headers: ["Tag", "Net", "Where"], rows: [...inHand.map((row) => [s(row.tagNo), n3(row.netWt), "In hand"]), ...approvals.map((row) => [s(row.tagNo), n3(row.netWt), `Approval ${s(row.partyName)}`])], note: "In-hand tags plus tags out on approval." };
    }
    if (caption.endsWith("Entry Wise Jewellery")) {
      const pieces = rowsOf(store, "jewelryPieces");
      return { headers: ["Tag", "Style", "Status", "Net", "Pure"], rows: pieces.map((row) => [s(row.tagNo), s(row.styleNo), s(row.status), n3(row.netWt), n3(row.pureWt)]), note: "Finished jewelry pieces." };
    }
    if (caption.endsWith("Job Stock")) {
      const cards = rowsOf(store, "jobCards").filter((row) => s(row.status) !== "closed");
      const openings = rowsOf(store, "openingStocks").filter((row) => s(row.kind) === "job");
      return {
        headers: ["Source", "Job no", "Job", "Bag", "Karigar", "Net", "Fine", "Status"],
        rows: [
          ...openings.map((row) => ["Opening", s(row.jobNo) || s(row.name), s(row.jobName) || s(row.name), "—", s(row.partyName) || "—", n3(row.netWt), n3(row.fineWt), "opening"]),
          ...cards.map((row) => ["Job card", s(row.jobNo), s(row.karigarName), s(row.bagNo), s(row.karigarName), n3(row.balanceWt), n3(row.balanceFine), s(row.status)]),
        ],
        note: "Job opening stock plus open job cards. Opening entry stays on Production masters.",
      };
    }
    if (caption.endsWith("Pending Stock")) {
      const saudas = rowsOf(store, "pendingSaudas").filter((row) => s(row.status) !== "settled");
      return { headers: ["No", "Party", "Pending", "Status"], rows: saudas.map((row) => [s(row.number), s(row.partyName), n3(row.pendingWt), s(row.status)]), note: "Pending sauda stock." };
    }
    if (caption.endsWith("Undelivered") || caption.endsWith("Delivered")) {
      const want = caption.endsWith("Delivered");
      return { headers: ["Bill", "Party", "Tag", "Delivered", "Date"], rows: sales.filter((row) => Boolean(row.delivered) === want).map((row) => [s(row.number), s(row.partyName), s(row.tagNo) || "—", want ? "Yes" : "No", day(row.date)]), note: want ? "Delivered sale bills." : "Sale bills not yet marked delivered." };
    }
    if (caption.endsWith("Loose Tagged Combined")) {
      const loose = rowsOf(store, "openingStocks").filter((row) => s(row.kind) === "loose");
      const lots = openLots(store).filter(({ row }) => Math.abs(n(row.weight)) > 0.0005 || Math.abs(n(row.qty)) > 0.0005);
      return {
        headers: ["Kind", "Name", "Net", "Fine"],
        rows: [
          ...lots.map(({ row }) => ["Lot", `${s(row.code)} ${s(row.name)}`, `${n3(row.weight)} ${s(row.unit)}`, lotFine(row)]),
          ...loose.map((row) => ["Loose", s(row.name), n3(row.netWt), n3(row.fineWt)]),
          ...inHand.map((row) => ["Tag", s(row.tagNo), n3(row.netWt), n3(row.fineWt)]),
        ],
        note: "Material lots, loose opening jewellery and in-hand tags together.",
      };
    }
    if (caption.endsWith("Metal Stock")) {
      const rows = metalLotStock(store);
      return { headers: ["Metal", "Quality", "Site", "Lots", "Weight", "Fine"], rows: rows.map((row) => [row.metal, row.quality, row.site, String(row.lots), n3(row.weight), row.fine === null ? "—" : n3(row.fine)]), note: "Metal held in open lots by quality and site. Fine needs the lot's metal quality." };
    }
    if (caption.endsWith("Design Stock")) {
      const designs = rowsOf(store, "stockDesigns");
      return { headers: ["Design", "Name", "Stamp", "Tags"], rows: designs.map((row) => [s(row.code), s(row.name), s(row.stamp), String(tags.filter((tag) => s(tag.designId) === s(row.id) || s(tag.designCode) === s(row.code)).length)]), note: "Design stock with tag count." };
    }
    if (caption.endsWith("Tools") || caption.endsWith("Tools Stock")) {
      const tools = rowsOf(store, "materialLots").filter((row) => /tool/i.test(`${s(row.name)} ${s(row.type)} ${s(row.code)}`));
      return { headers: ["Code", "Name", "Qty", "Weight"], rows: tools.map((row) => [s(row.code), s(row.name), n2(row.qty), n3(row.weight)]), note: tools.length ? "Lots named as tools." : "No tool lot is saved yet." };
    }
    if (caption.endsWith("Books compare")) {
      const tagFine = inHand.reduce((sum, row) => sum + n(row.fineWt), 0);
      const close = rowsOf(store, "tagDayCloses").slice(-1)[0];
      return { headers: ["Book", "Fine"], rows: [["In-hand tags", n3(tagFine)], ["Last tag day close", close ? n3(close.fineWt) : "—"], ["Difference", close ? n3(tagFine - n(close.fineWt)) : "—"]], note: "Current tag fine compared with the last tag day close." };
    }
    if (caption.endsWith("Shot/Excesss Stock")) {
      const counts = rowsOf(store, "physicalCounts").filter((row) => pass(row, "date", filters, s(row.tagNo)));
      return { headers: ["Tag", "Book", "Counted", "Diff", "Site", "Date"], rows: counts.map((row) => [s(row.tagNo), n3(row.bookWt), n3(row.countedWt), n3(row.diffWt), s(row.site), day(row.date)]), note: "Physical count shortage and excess." };
    }
    return { headers: ["Tag", "Net", "Status"], rows: inHand.map((row) => [s(row.tagNo), n3(row.netWt), s(row.status)]), note: "Stock status." };
  }

  if (caption.startsWith("Karigar >") || caption.startsWith("Manufac. Reports >") || caption === "RePrint Bills > Issue" || caption === "RePrint Bills > Receive") {
    const cards = rowsOf(store, "jobCards");
    const txns = rowsOf(store, "jobTxns");
    const datedTxns = txns.filter((row) => inRange(day(row.at), filters) && matches(`${s(row.jobNo)} ${s(row.note)}`, filters));
    if (caption.endsWith("Issue") || caption === "RePrint Bills > Issue") return { headers: ["Job", "Kind", "Net", "Fine", "Loss", "Date"], rows: datedTxns.filter((row) => s(row.kind) === "issue").map((row) => [s(row.jobNo), s(row.kind), n3(row.netWt), n3(row.fineWt), n3(row.lossWt), day(row.at)]), note: "Karigar issue. Issue entry stays on Production jobs." };
    if (caption.endsWith("Receive") || caption === "RePrint Bills > Receive") return { headers: ["Job", "Kind", "Net", "Fine", "Loss", "Date"], rows: datedTxns.filter((row) => s(row.kind) === "receive").map((row) => [s(row.jobNo), s(row.kind), n3(row.netWt), n3(row.fineWt), n3(row.lossWt), day(row.at)]), note: "Karigar receive." };
    if (caption.endsWith("Issue/Rec") || caption.endsWith("Job I/R Register")) return { headers: ["Job", "Kind", "Net", "Fine", "Loss", "Date"], rows: datedTxns.filter((row) => s(row.kind) === "issue" || s(row.kind) === "receive").map((row) => [s(row.jobNo), s(row.kind), n3(row.netWt), n3(row.fineWt), n3(row.lossWt), day(row.at)]), note: "Issue and receive register." };
    if (caption.endsWith("Dia/Stn Issue/Rec") || caption.endsWith("Job Dia/Stn Ledger")) {
      const kinds = ["dia_issue", "dia_receive", "stn_issue", "stn_receive"];
      return { headers: ["Job", "Kind", "Dia wt", "Stone wt", "Pcs", "Date"], rows: datedTxns.filter((row) => kinds.includes(s(row.kind))).map((row) => [s(row.jobNo), s(row.kind), n3(row.diaWt), n3(row.stnWt), String(n(row.pcs)), day(row.at)]), note: "Diamond and stone issue and receive on job cards." };
    }
    if (caption.endsWith("Setting Register") || caption.endsWith("Set.Query")) return { headers: ["Job", "Karigar", "Dia pcs", "Dia wt", "Status"], rows: cards.map((row) => [s(row.jobNo), s(row.karigarName), String(n(row.diaPcs)), n3(row.diaWt), s(row.status)]), note: "Setting and diamond on job cards." };
    if (caption.endsWith("Job Register") || caption.endsWith("Job Query") || caption.endsWith("Custom/Filter") || caption.endsWith("Pending Detailed")) {
      const open = caption.endsWith("Pending Detailed") ? cards.filter((row) => s(row.status) !== "closed") : cards;
      return { headers: ["Job", "Bag", "Karigar", "Issued", "Received", "Balance", "Status"], rows: open.filter((row) => matches(`${s(row.jobNo)} ${s(row.karigarName)} ${s(row.bagNo)}`, filters)).map((row) => [s(row.jobNo), s(row.bagNo), s(row.karigarName), n3(row.issuedWt), n3(row.receivedWt), n3(row.balanceWt), s(row.status)]), note: "Job card register." };
    }
    if (caption.includes("Dia") || caption.includes("Stn") || caption.endsWith("Purity Wise Stone")) {
      if (caption.endsWith("Purity Wise Stone")) {
        return { headers: ["Tunch", "Jobs", "Stone wt"], rows: groupRows(cards.map((row) => [n2(row.tunch), "1", n3(row.stnWt)]), 0, [2]), note: "Stone weight by job tunch." };
      }
      return { headers: ["Karigar", "Dia balance", "Stone balance"], rows: Object.values(cards.reduce<Record<string, { name: string; dia: number; stn: number }>>((acc, row) => {
        const name = s(row.karigarName, "Floor");
        acc[name] = acc[name] || { name, dia: 0, stn: 0 };
        acc[name].dia += n(row.diaBalance);
        acc[name].stn += n(row.stnBalance);
        return acc;
      }, {})).map((row) => [row.name, n3(row.dia), n3(row.stn)]), note: "Diamond and stone balance by karigar." };
    }
    if (caption.endsWith("Outstanding") || caption.endsWith("Pending Hisab") || caption.endsWith("Karigar Wise Pending Hisab")) {
      return { headers: ["Karigar", "Open jobs", "Balance"], rows: Object.values(cards.filter((row) => !row.hisabClosed && s(row.status) !== "closed").reduce<Record<string, { name: string; jobs: number; balance: number }>>((acc, row) => {
        const name = s(row.karigarName, "Floor");
        acc[name] = acc[name] || { name, jobs: 0, balance: 0 };
        acc[name].jobs += 1;
        acc[name].balance += n(row.balanceWt);
        return acc;
      }, {})).map((row) => [row.name, String(row.jobs), n3(row.balance)]), note: "Karigar hisab still open." };
    }
    if (caption.includes("Pending Lot") || caption.endsWith("Lott Report") || caption.endsWith("Date Wise Lott") || caption.endsWith("Sold Lott") || caption.endsWith("Pending Items")) {
      const lots = rowsOf(store, "prodLots");
      const source = caption.endsWith("Sold Lott") ? lots.filter((row) => s(row.status) === "closed") : caption.includes("Pending") ? lots.filter((row) => s(row.status) === "open") : lots;
      const useEffective = store.settings?.mfgUseEffectiveTunch !== false;
      const fallbackTunch = n(store.settings?.mfgDefaultTunch) || 91.6;
      return {
        headers: ["Lot", "Design", "Gross", "Left", "Tunch", "Consumed", "Status", "Date"],
        rows: source.map((row) => {
          const left = n(row.grossWt) - n(row.consumedWt) - n(row.rejectWt);
          const tunch = useEffective ? n(row.effectiveTunch) || n(row.tunch) || fallbackTunch : n(row.tunch) || fallbackTunch;
          return [s(row.lotNo), s(row.design), n3(row.grossWt), n3(left), n2(tunch), n3(row.consumedWt), s(row.status), day(row.createdAt)];
        }),
        note: "Production lots. The lot ID list stays on Production jobs. Bag work stays on Bags.",
      };
    }
    if (caption.endsWith("Loss Report")) {
      const losses = rowsOf(store, "bagLossBooks");
      return { headers: ["Bag", "Loss wt", "Loss fine", "Dept", "Date"], rows: losses.map((row) => [s(row.bagNo), n3(row.lossWt || row.loss), n3(row.lossFine), s(row.departmentId), day(row.at || row.date)]), note: "Bag stage loss. Booking stays on Bags." };
    }
    if (caption.endsWith("Consumption")) {
      return { headers: ["Lot", "Consumed", "Reject"], rows: rowsOf(store, "prodLots").map((row) => [s(row.lotNo), n3(row.consumedWt), n3(row.rejectWt)]), note: "Lot consumption." };
    }
    return { headers: ["Job", "Karigar", "Status"], rows: cards.map((row) => [s(row.jobNo), s(row.karigarName), s(row.status)]), note: "Manufacturing print." };
  }

  if (caption.startsWith("Registers >") || caption === "RePrint Bills > Order" || caption === "RePrint Bills > Stk.Transfer" || caption === "RePrint Bills > Voucher") {
    if (caption.endsWith("Order Register") || caption.endsWith("Sale Order Register") || caption === "RePrint Bills > Order") {
      const orders = rowsOf(store, "customerOrders").filter((row) => pass(row, "createdAt", filters, s(row.memberName)));
      return { headers: ["Order", "Member", "Style", "Qty", "Amount", "Status"], rows: orders.map((row) => [s(row.orderNo), s(row.memberName), s(row.styleNo), String(n(row.qty)), n2(row.amount), s(row.status)]), note: "Order register." };
    }
    if (caption.endsWith("Pur.Order Register")) {
      const orders = rowsOf(store, "purchaseOrders");
      return { headers: ["Order", "Client", "Date", "Status"], rows: orders.map((row) => [s(row.orderNo), s(row.clientName), day(row.orderDate), s(row.status)]), note: "Purchase order register." };
    }
    if (caption.endsWith("Repair Register") || caption.endsWith("To Repair Register")) {
      const jobs = rowsOf(store, "repairJobs").filter((row) => pass(row, "createdAt", filters, s(row.memberName)));
      return { headers: ["No", "Member", "Status", "Amount", "Due"], rows: jobs.map((row) => [s(row.number), s(row.memberName), s(row.status), n2(row.amount), day(row.dueDate)]), note: "Repair register." };
    }
    if (caption.includes("Approval Register")) {
      const approvals = rowsOf(store, "approvalStocks");
      return { headers: ["No", "Tag", "Party", "Net", "Status", "Date"], rows: approvals.map((row) => [s(row.number), s(row.tagNo), s(row.partyName), n3(row.netWt), s(row.status), day(row.date)]), note: "Approval register." };
    }
    if (caption.endsWith("Audit Trail/Alter Log") || caption === "Administrative > Audit Vouchers") {
      const logs = rowsOf(store, "auditLog").filter((row) => inRange(day(row.at), filters) && matches(`${s(row.userName)} ${s(row.action)} ${s(row.detail)}`, filters));
      return { headers: ["When", "User", "Action", "Detail"], rows: logs.map((row) => [s(row.at).slice(0, 19).replace("T", " "), s(row.userName), s(row.action), s(row.detail)]), note: "Audit trail." };
    }
    if (caption.endsWith("Stock Journal")) {
      const rows = rowsOf(store, "stockJournals").filter((row) => inRange(day(row.date), filters) && matches(`${s(row.number)} ${s(row.fromItem)} ${s(row.toItem)} ${s(row.note)}`, filters));
      return {
        headers: ["No", "From", "To", "Taken", "Put in", "Loss", "Status", "Date"],
        rows: rows.map((row) => [
          s(row.number),
          s(row.fromItem),
          s(row.toItem),
          row.lines ? `${n3(row.fromWt)} ${s(row.unit)}` : "—",
          n3(row.netWt),
          row.lines ? n3(row.lossWt) : "—",
          !row.lines ? "Item note" : s(row.status) === "cancelled" ? "Cancelled" : "Posted",
          day(row.date),
        ]),
        note: "Stock journal register. Post and cancel on Material lots, Stock journal.",
      };
    }
    if (caption.endsWith("Register") || caption.endsWith("Query")) {
      return { headers: SALE_HEADERS, rows: saleDetail(sales), note: "Posted sale register." };
    }
    if (caption.endsWith("Sales Man Commision")) {
      const bills = rowsOf(store, "billingVouchers").filter((row) => s(row.kind) === "commission" && pass(row, "date", filters));
      const fromSales = sales.filter((row) => n(row.commission) > 0).map((row) => [s(row.salesman) || "—", s(row.number), n2(row.commission), day(row.date)]);
      return { headers: ["Salesman", "Ref", "Commission", "Date"], rows: [...fromSales, ...bills.map((row) => [s(row.partyName), s(row.number), n2(row.amount), day(row.date)])], note: "Salesman commission on bills and commission vouchers." };
    }
    if (caption.endsWith("Rate Book Register")) {
      const rates = rowsOf(store, "partyRates");
      return { headers: ["Party", "Item", "Stamp", "Rate", "Labour"], rows: rates.map((row) => [s(row.partyName) || "All", s(row.itemName) || "—", s(row.stamp) || "—", n2(row.rate), n2(row.labour)]), note: "Saved party rates." };
    }
    if (caption.endsWith("Month Wise")) {
      const rows = vouchers.map((row) => [day(row.at).slice(0, 7), "1", n2(row.amount)]);
      return { headers: ["Month", "Vouchers", "Amount"], rows: groupRows(rows, 0, [2]), note: "Account vouchers by month." };
    }
    if (caption.endsWith("Stock Transfer") || caption === "RePrint Bills > Stk.Transfer") {
      const sites = rowsOf(store, "sites");
      const depts = rowsOf(store, "departments");
      const place = (siteId: unknown, deptId: unknown) => [s(sites.find((x) => s(x.id) === s(siteId))?.name), s(depts.find((x) => s(x.id) === s(deptId))?.name)].filter(Boolean).join(" · ") || "—";
      const tagRows = rowsOf(store, "stockTransfers").filter((row) => inRange(day(row.date), filters)).map((row) => [day(row.date), s(row.number), `Tag ${s(row.tagNo)}`, s(row.fromSite), s(row.toSite), `${n3(row.netWt)} g`]);
      const lotRows = rowsOf(store, "materialTxns")
        .filter((row) => s(row.kind) === "transfer" && inRange(day(row.at), filters))
        .map((row) => {
          const lot = rowsOf(store, "materialLots").find((x) => s(x.id) === s(row.lotId));
          return [day(row.at), "—", `Lot ${s(lot?.code, "Deleted lot")}`, place(row.fromSiteId, row.fromDeptId), place(row.toSiteId, row.toDeptId), `${n3(row.weight)} ${s(lot?.unit)}`];
        });
      return { headers: ["Date", "No", "Stock", "From", "To", "Weight"], rows: [...tagRows, ...lotRows].sort((a, b) => b[0].localeCompare(a[0])), note: "Tag transfers and material lot transfers between sites and departments." };
    }
    if (caption.endsWith("Quotation Register") || caption.endsWith("Qt Detail Register")) {
      const quotes = rowsOf(store, "quotations");
      if (caption.endsWith("Qt Detail Register")) {
        return {
          headers: ["No", "Item", "Weight", "Rate", "Total", "Status"],
          rows: quotes.flatMap((row) => (Array.isArray(row.lines) ? row.lines : []).map((line) => [s(row.number), s((line as Rec).name), n3((line as Rec).weight), n2((line as Rec).rate), n2((line as Rec).total), s(row.status)])),
          note: "Quotation lines.",
        };
      }
      return { headers: ["No", "Total", "Status", "Date"], rows: quotes.map((row) => [s(row.number), n2(row.total), s(row.status), day(row.createdAt)]), note: "Quotation register." };
    }
    if (caption.endsWith("Tag Modification Register")) {
      return { headers: ["Tag", "Action", "Detail", "When"], rows: rowsOf(store, "tagHistories").filter((row) => s(row.action) === "modify").map((row) => [s(row.tagNo), s(row.action), s(row.note), s(row.at).slice(0, 19).replace("T", " ")]), note: "Tag modification history." };
    }
    if (caption.endsWith("Insurance Register")) {
      const invoices = rowsOf(store, "invoices").filter((row) => n(row.insurance) > 0);
      return { headers: ["No", "Insurance", "Total", "Date"], rows: invoices.map((row) => [s(row.number), n2(row.insurance), n2(row.grandTotal), day(row.createdAt)]), note: invoices.length ? "Invoices with insurance." : "No invoice insurance is saved yet." };
    }
    if (caption === "RePrint Bills > Voucher") {
      return { headers: ["No", "Book", "Party", "Amount", "Date"], rows: vouchers.map((row) => [s(row.number), s(row.book), s(row.partyName), n2(row.amount), day(row.at)]), note: "Vouchers available to reprint." };
    }
  }

  if (caption.startsWith("Administrative >")) {
    if (caption.endsWith("Trial Balance") || caption.endsWith("Funds Flow")) {
      const debit = parties.reduce((sum, row) => sum + Math.max(0, n(row.amountDue)), 0);
      const credit = parties.reduce((sum, row) => sum + Math.max(0, -n(row.amountDue)), 0);
      const receipts = vouchers.filter((row) => s(row.kind) === "receipt").reduce((sum, row) => sum + n(row.amount), 0);
      const payments = vouchers.filter((row) => s(row.kind) === "payment").reduce((sum, row) => sum + n(row.amount), 0);
      if (caption.endsWith("Funds Flow")) return { headers: ["Flow", "Amount"], rows: [["Receipts", n2(receipts)], ["Payments", n2(payments)], ["Net", n2(receipts - payments)]], note: "Cash and bank funds flow for the date range." };
      return { headers: ["Head", "Debit", "Credit"], rows: [...parties.map((row) => [s(row.name), n(row.amountDue) >= 0 ? n2(row.amountDue) : "0.00", n(row.amountDue) < 0 ? n2(Math.abs(n(row.amountDue))) : "0.00"]), ["Total", n2(debit), n2(credit)]], note: "Trial balance from party balances." };
    }
    if (caption.endsWith("Weight Trial") || caption.endsWith("Wt Audit")) {
      const gold = parties.reduce((sum, row) => sum + n(row.fineGold), 0);
      const tagFine = tags.filter((row) => s(row.status) === "in_stock").reduce((sum, row) => sum + n(row.fineWt), 0);
      return { headers: ["Head", "Fine"], rows: [["Party gold fine", n3(gold)], ["In-hand tag fine", n3(tagFine)]], note: "Weight trial of party fine and tag fine." };
    }
    if (caption.endsWith("Trading &Profit Loss") || caption.endsWith("G.P.Summary") || caption.endsWith("Balance Sheet") || caption.endsWith("Monthly Analysis")) {
      const saleTaxable = sales.reduce((sum, row) => sum + n(row.taxable), 0);
      const purTaxable = purchases.reduce((sum, row) => sum + n(row.taxable), 0);
      const expenses = rowsOf(store, "expenseVouchers").filter((row) => inRange(day(row.date), filters)).reduce((sum, row) => sum + n(row.amount), 0);
      const gp = saleTaxable - purTaxable;
      if (caption.endsWith("Balance Sheet")) {
        const stock = tags.filter((row) => s(row.status) === "in_stock").reduce((sum, row) => sum + n(row.fineWt) * n(store.metalRates?.gold22k), 0);
        const debtors = parties.reduce((sum, row) => sum + Math.max(0, n(row.amountDue)), 0);
        const creditors = parties.reduce((sum, row) => sum + Math.max(0, -n(row.amountDue)), 0);
        return { headers: ["Head", "Amount"], rows: [["Stock at 22K rate", n2(stock)], ["Receivable", n2(debtors)], ["Payable", n2(creditors)], ["Net", n2(stock + debtors - creditors)]], note: "Balance sheet from stock fine, receivables, and payables." };
      }
      if (caption.endsWith("Monthly Analysis")) {
        const months = [...sales, ...purchases].map((row) => [day(row.date).slice(0, 7), s(row.kind), n2(row.taxable)]);
        return { headers: ["Month", "Side", "Taxable"], rows: months, note: "Monthly sale and purchase taxable." };
      }
      return { headers: ["Head", "Amount"], rows: [["Sales taxable", n2(saleTaxable)], ["Purchase taxable", n2(purTaxable)], ["Gross profit", n2(gp)], ["Expenses", n2(expenses)], ["Net", n2(gp - expenses)]], note: "Trading and profit from posted bills and expenses." };
    }
    if (caption.endsWith("Capital Report")) {
      const capital = rowsOf(store, "billingVouchers").filter((row) => s(row.kind) === "capital_interest");
      return { headers: ["No", "Party", "Amount", "Date"], rows: capital.map((row) => [s(row.number), s(row.partyName), n2(row.amount), day(row.date)]), note: "Capital interest vouchers." };
    }
    if (caption.endsWith("Customers Wise Profit")) {
      const rows = sales.map((row) => {
        const tag = tags.find((item) => s(item.tagNo) === s(row.tagNo));
        const cost = n(tag?.costAmount);
        return [s(row.partyName), s(row.number), n2(row.taxable), n2(cost), n2(n(row.taxable) - cost)];
      });
      return { headers: ["Party", "Bill", "Taxable", "Cost", "Profit"], rows, note: "Sale profit uses tag cost when the tag has a cost amount." };
    }
    if (caption.endsWith("Monthly Expenses")) {
      const expenses = rowsOf(store, "expenseVouchers").filter((row) => inRange(day(row.date), filters));
      return { headers: ["Month", "Vouchers", "Amount"], rows: groupRows(expenses.map((row) => [day(row.date).slice(0, 7), "1", n2(row.amount)]), 0, [2]), note: "Expenses by month." };
    }
    if (caption.endsWith("Audit Vouchers")) {
      return { headers: ["When", "User", "Action", "Detail"], rows: rowsOf(store, "auditLog").map((row) => [s(row.at).slice(0, 19).replace("T", " "), s(row.userName), s(row.action), s(row.detail)]), note: "Audit vouchers." };
    }
    if (caption.endsWith("Target Analysis") || caption.endsWith("Agent Target Analysis")) {
      const rows = parties.filter((row) => n(row.monthlyTarget) > 0 || caption.endsWith("Agent Target Analysis")).map((row) => {
        const sold = sales.filter((doc) => s(doc.partyName) === s(row.name) || s(doc.salesman) === s(row.name)).reduce((sum, doc) => sum + n(doc.grandTotal), 0);
        return [s(row.name), n2(row.monthlyTarget), n2(sold), n2(sold - n(row.monthlyTarget))];
      });
      return { headers: ["Party", "Target", "Sold", "Gap"], rows, note: caption.endsWith("Agent Target Analysis") ? "Salesman or party sales against monthly target." : "Party sales against monthly target." };
    }
  }

  if (caption.startsWith("Girvi Reports >")) {
    const pledges = rowsOf(store, "girviPledges").filter((row) => pass(row, "startDate", filters, s(row.memberName)));
    const moves = rowsOf(store, "girviMovements").filter((row) => inRange(day(row.date), filters));
    const transfers = rowsOf(store, "girviTransfers");
    const losses = rowsOf(store, "girviLosses");
    if (caption.endsWith("Rcpt.Register") || caption.endsWith("New Register")) return { headers: ["No", "Member", "Net", "Principal", "Status", "Start"], rows: pledges.map((row) => [s(row.number), s(row.memberName), n3(row.netWt), n2(row.principal), s(row.status), day(row.startDate)]), note: "Girvi receipt register. Pledge entry stays on Girvi." };
    if (caption.endsWith("Return Register")) return { headers: ["No", "Member", "Principal open", "Status"], rows: pledges.filter((row) => s(row.status) === "redeemed").map((row) => [s(row.number), s(row.memberName), n2(row.principalOpen), s(row.status)]), note: "Redeemed girvi." };
    if (caption.includes("Trf.")) {
      const source = caption.includes("Return") ? transfers.filter((row) => s(row.kind) === "return") : caption.includes("Summary") ? transfers : transfers.filter((row) => s(row.kind) !== "return");
      if (caption.includes("Summary")) return { headers: ["Kind", "Count", "Amount"], rows: groupRows(source.map((row) => [s(row.kind), "1", n2(row.amount || 0)]), 0, [2]), note: "Girvi transfer summary." };
      return { headers: ["No", "Pledge", "To", "Kind", "Date"], rows: source.map((row) => [s(row.number), s(row.pledgeNo), s(row.toName), s(row.kind), day(row.date)]), note: "Girvi transfer register." };
    }
    if (caption.endsWith("Trial Balance") || caption.endsWith("Summary") || caption.endsWith("Girvi Summary") || caption.endsWith("Month Summary") || caption.endsWith("Capital Report")) {
      const open = pledges.filter((row) => s(row.status) === "pledged" || s(row.status) === "transferred");
      if (caption.endsWith("Month Summary")) {
        return { headers: ["Month", "Pledges", "Principal"], rows: groupRows(pledges.map((row) => [day(row.startDate).slice(0, 7), "1", n2(row.principal)]), 0, [2]), note: "Girvi pledges by month." };
      }
      return { headers: ["Head", "Count", "Principal open", "Fine"], rows: [["Open", String(open.length), n2(open.reduce((sum, row) => sum + n(row.principalOpen), 0)), n3(open.reduce((sum, row) => sum + n(row.fineWt), 0))], ["All", String(pledges.length), n2(pledges.reduce((sum, row) => sum + n(row.principal), 0)), n3(pledges.reduce((sum, row) => sum + n(row.fineWt), 0))]], note: "Girvi summary." };
    }
    if (caption.endsWith("Loss Girvi") || caption.endsWith("Loss Girvi Loc.Wise")) {
      return { headers: ["Pledge", "Reason", "Date"], rows: losses.map((row) => [s(row.pledgeNo), s(row.reason), day(row.date)]), note: "Lost girvi." };
    }
    if (caption.endsWith("Ledger Categorised")) {
      return { headers: ["Kind", "Moves", "Amount"], rows: groupRows(moves.map((row) => [s(row.kind), "1", n2(row.amount)]), 0, [2]), note: "Girvi ledger grouped by movement kind." };
    }
    if (caption.endsWith("Day Book") || caption.endsWith("A/c Ledger") || caption === "Girvi Reports > Ledger") {
      return { headers: ["No", "Kind", "Amount", "Interest", "Principal", "Date"], rows: moves.map((row) => [s(row.number), s(row.kind), n2(row.amount), n2(row.interestPart), n2(row.principalPart), day(row.date)]), note: "Girvi movements." };
    }
    if (caption.endsWith("Verification")) {
      return { headers: ["No", "Member", "Tag", "Status", "Net"], rows: pledges.map((row) => [s(row.number), s(row.memberName), s(row.tagNo) || "—", s(row.status), n3(row.netWt)]), note: "Girvi verification list." };
    }
    if (caption.endsWith("Attach RFID")) {
      const scans = rowsOf(store, "rfidScans");
      const feeds = rowsOf(store, "rfidFeeds");
      return { headers: ["RFID", "Tag", "Matched", "When"], rows: [...feeds.map((row) => [s(row.rfid), s(row.tagNo), row.matched ? "Yes" : "No", s(row.at).slice(0, 19).replace("T", " ")]), ...scans.map((row) => [s(row.rfid || row.code), s(row.tagNo), "Scan", s(row.at).slice(0, 19).replace("T", " ")])], note: "RFID attached to tags. RFID write stays on tag extras." };
    }
    return { headers: ["No", "Member", "Status"], rows: pledges.map((row) => [s(row.number), s(row.memberName), s(row.status)]), note: "Girvi report." };
  }

  if (caption.startsWith("Bullion Reports >")) {
    const saudas = rowsOf(store, "pendingSaudas").filter((row) => pass(row, "createdAt", filters));
    const bullion = rowsOf(store, "bullionEntries").filter((row) => pass(row, "at", filters));
    const badla = rowsOf(store, "badlaEntries").filter((row) => pass(row, "date", filters));
    if (caption.endsWith("Sauda Pendency")) return { headers: ["No", "Party", "Side", "Pending", "Status"], rows: saudas.filter((row) => s(row.status) !== "settled").map((row) => [s(row.number), s(row.partyName), s(row.side), n3(row.pendingWt), s(row.status)]), note: "Open sauda." };
    if (caption.endsWith("Sauda Register")) return { headers: ["No", "Party", "Side", "Weight", "Rate", "Status"], rows: saudas.map((row) => [s(row.number), s(row.partyName), s(row.side), n3(row.weight), n2(row.rate), s(row.status)]), note: "Sauda register." };
    if (caption.endsWith("Badla Register") || caption.endsWith("Badla Trend")) return { headers: ["No", "Party", "Metal", "Weight", "Diff", "Status", "Date"], rows: badla.map((row) => [s(row.number), s(row.partyName), s(row.metal), n3(row.weight), n2(row.difference), s(row.status), day(row.date)]), note: "Badla register." };
    if (caption.endsWith("Sale Register")) return { headers: ["No", "Party", "Metal", "Fine", "Amount", "Date"], rows: bullion.filter((row) => s(row.side) === "sale").map((row) => [s(row.number), s(row.partyName), s(row.metal), n3(row.fineWt), n2(row.amount), day(row.at)]), note: "Bullion sale." };
    if (caption.endsWith("Purchase Register")) return { headers: ["No", "Party", "Metal", "Fine", "Amount", "Date"], rows: bullion.filter((row) => s(row.side) === "purchase").map((row) => [s(row.number), s(row.partyName), s(row.metal), n3(row.fineWt), n2(row.amount), day(row.at)]), note: "Bullion purchase." };
    if (caption.endsWith("Outstanding")) return { headers: ["Party", "Gold fine", "Silver fine"], rows: parties.filter((row) => n(row.fineGold) !== 0 || n(row.fineSilver) !== 0).map((row) => [s(row.name), n3(row.fineGold), n3(row.fineSilver)]), note: "Bullion party fine outstanding." };
    if (caption.endsWith("Date Summary")) return { headers: ["Date", "Entries", "Amount"], rows: groupRows(bullion.map((row) => [day(row.at), "1", n2(row.amount)]), 0, [2]), note: "Bullion amount by date." };
    if (caption.endsWith("Bars Details")) {
      const lots = rowsOf(store, "materialLots").filter((row) => /bar|bullion|grain/i.test(s(row.name)));
      return { headers: ["Code", "Name", "Weight", "Location"], rows: lots.map((row) => [s(row.code), s(row.name), n3(row.weight), s(row.location)]), note: "Bar, bullion, and grain lots." };
    }
  }

  if (caption.startsWith("Misc Reports >")) {
    if (caption.endsWith("Salary Sheet")) return { headers: ["Employee", "Month", "Days", "Net pay"], rows: rowsOf(store, "salarySheets").map((row) => [s(row.employeeName), s(row.month), String(n(row.daysPresent)), n2(row.netPay)]), note: "Salary sheet." };
    if (caption.endsWith("Customer List")) return { headers: ["Name", "Phone", "City"], rows: rowsOf(store, "customers").map((row) => [s(row.name), s(row.phone), s(row.city)]), note: "Customer list." };
    if (caption.endsWith("Reminders")) return { headers: ["Title", "Party", "Due", "Done"], rows: rowsOf(store, "reminders").map((row) => [s(row.title), s(row.partyName), day(row.dueDate), row.done ? "Yes" : "No"]), note: "Reminders." };
    if (caption.endsWith("Bhav Trend") || caption.endsWith("DateWise Bhav")) return { headers: ["Date", "Gold", "Silver", "Gold change"], rows: rowsOf(store, "dailyBhavs").filter((row) => inRange(day(row.date), filters)).map((row) => [day(row.date), n2(row.gold), n2(row.silver), n2(row.changeGold)]), note: "Daily bhav." };
    if (caption.endsWith("Party Wise Rates")) return { headers: ["Party", "Item", "Rate", "Labour"], rows: rowsOf(store, "partyRates").map((row) => [s(row.partyName) || "All", s(row.itemName) || "—", n2(row.rate), n2(row.labour)]), note: "Party rates." };
    if (caption.endsWith("To Do List")) return { headers: ["Title", "Done"], rows: rowsOf(store, "todoItems").map((row) => [s(row.title), row.done ? "Yes" : "No"]), note: "To do list." };
  }

  if (caption.startsWith("Series > Kitty") || caption.startsWith("Reports > Kitty") || caption.startsWith("Online Kitty >")) {
    if (caption.startsWith("Online Kitty > Members")) return { headers: ["Member", "Group", "Paid", "Status"], rows: rowsOf(store, "onlineKittyMembers").map((row) => [s(row.memberName), s(row.groupName), n2(row.paidAmount), s(row.status)]), note: "Online kitty members." };
    if (caption.startsWith("Online Kitty > Group")) return { headers: ["Group", "Monthly"], rows: rowsOf(store, "onlineKittyGroups").map((row) => [s(row.name), n2(row.monthlyAmount)]), note: "Online kitty groups." };
    return { headers: ["No", "Member", "Plan", "Paid", "Status", "Next due"], rows: rowsOf(store, "kittyAccounts").map((row) => [s(row.number), s(row.memberName), s(row.planName), n2(row.paidAmount), s(row.status), day(row.nextDueDate)]), note: "Kitty list. Installment entry stays on Kitty." };
  }

  if (caption === "Ledger > Member") {
    return { headers: ["Member", "Party", "Kind", "City"], rows: rowsOf(store, "tradeMembers").map((row) => [s(row.name), s(row.partyName), s(row.kind), s(row.city)]), note: "Trade members." };
  }
  if (caption === "Ledger > Karigar") {
    return { headers: ["Party", "Due", "Gold fine"], rows: parties.filter((row) => s(row.category) === "KARIGAR" || s(row.category) === "JOBWORKER").map((row) => [s(row.name), n2(row.amountDue), n3(row.fineGold)]), note: "Karigar and jobworker accounts." };
  }

  return { headers: ["Report"], rows: [], note: "This report has no rows for the current filters." };
}
