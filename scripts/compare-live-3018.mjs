const base = "http://127.0.0.1:3018";
const storeRes = await fetch(`${base}/api/store`);
const raw = await storeRes.json();
const s = raw.data || raw;

const routes = [
  "/app",
  "/app/complete",
  "/app/books",
  "/app/stock",
  "/app/trade",
  "/app/accounts",
  "/app/production",
  "/app/bags",
  "/app/mfg-quotations",
  "/app/login",
  "/app/po-orders",
  "/app/wax-tree",
  "/app/ghat-floor",
  "/app/departments",
  "/app/mfg-reports",
  "/app/jewelry",
  "/app/material",
  "/app/account",
  "/app/analytics",
];
const pages = [];
for (const path of routes) {
  const res = await fetch(`${base}${path}`);
  pages.push({ path, status: res.status });
}

const completeHtml = await (await fetch(`${base}/app/complete`)).text();
const completeScripts = [...completeHtml.matchAll(/\/_next\/static\/[^"']+\.js/g)].map((m) => m[0]);
let bundle = completeHtml;
for (const src of completeScripts.slice(0, 12)) {
  const res = await fetch(`${base}${src}`);
  if (res.ok) bundle += await res.text();
}

const markers = [
  "Setting register",
  "Job register",
  "Feed RFID",
  "Issue hallmark certificate",
  "Receipt register",
  "Return register",
  "Rights are enforced",
  "Post expense",
  "Make salary sheet",
];

const keys = [
  "labourRates",
  "alloys",
  "jobCards",
  "jobTxns",
  "jobMasters",
  "accountGroups",
  "billSundries",
  "itemClasses",
  "openingStocks",
  "repairJobs",
  "stockTags",
  "stockTransfers",
  "physicalCounts",
  "girviVillages",
  "girviItems",
  "girviPledges",
  "girviMovements",
  "memberCards",
  "holidays",
  "salarySheets",
  "voucherSeries",
  "sites",
  "interestPosts",
  "saleReturns",
  "tagPrints",
  "rfidFeeds",
  "hallmarkCerts",
  "expenseVouchers",
  "gstDocs",
  "kittyAccounts",
  "quotations",
  "accountVouchers",
  "users",
  "bags",
  "departments",
  "purchaseOrders",
];

const counts = {};
for (const key of keys) counts[key] = Array.isArray(s[key]) ? s[key].length : null;

const gs = (s.gstDocs || []).find((d) => d.number === "GS-0001");
const settingJobs = (s.jobMasters || []).filter((j) => String(j.name || "").toUpperCase().includes("SETTING")).length;

console.log(JSON.stringify({
  health: await (await fetch(`${base}/api/health`)).json(),
  pages,
  counts,
  markers: Object.fromEntries(markers.map((name) => [name, bundle.includes(name)])),
  bundleHasPurchaseReturn: /purchase return/i.test(bundle),
  alloysWithFour: (s.alloys || []).filter((a) => a.alloyName3 || a.alloyName4).length,
  labourWithRange: (s.labourRates || []).filter((a) => a.weightFrom !== undefined || a.stamp).length,
  tagsWithIdentity: (s.stockTags || []).filter((t) => t.barcode || t.rfid || t.hallmark).length,
  rfidMatched: (s.rfidFeeds || []).filter((r) => r.matched).length,
  rfidUnmatched: (s.rfidFeeds || []).filter((r) => !r.matched).length,
  hallmarkCerts: (s.hallmarkCerts || []).map((c) => ({ number: c.number, tagNo: c.tagNo, hallmark: c.hallmark, huid: c.huid })),
  expenses: (s.expenseVouchers || []).map((e) => ({ number: e.number, head: e.head, book: e.book, amount: e.amount })),
  expenseVouchersInCash: (s.accountVouchers || []).filter((v) => v.source === "expense").length,
  enforceRights: Boolean(s.settings?.enforceRights),
  rightsReady: Boolean(s.settings?.rightsReady),
  settingJobs,
  jobCards: (s.jobCards || []).length,
  girviKinds: [...new Set((s.girviMovements || []).map((m) => m.kind))],
  girviStatus: [...new Set((s.girviPledges || []).map((g) => g.status))],
  users: (s.users || []).map((u) => ({ name: u.name, role: u.role, rights: (u.permissions || []).length, active: u.active, hasPassword: Boolean(u.password) })),
  gs0001: gs && { taxable: gs.taxable, cgst: gs.cgst, sgst: gs.sgst, grandTotal: gs.grandTotal, paid: gs.paid, unpaid: gs.unpaid, status: gs.status },
}, null, 2));
