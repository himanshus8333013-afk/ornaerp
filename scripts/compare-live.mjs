const base = "http://127.0.0.1:3017";
const storeRes = await fetch(`${base}/api/store`);
const raw = await storeRes.json();
const s = raw.data || raw;

const routes = [
  "/app/complete",
  "/app/books",
  "/app/stock",
  "/app/trade",
  "/app/accounts",
  "/app/production",
  "/app/bags",
  "/app/mfg-quotations",
  "/app/login",
];
const pages = [];
for (const path of routes) {
  const res = await fetch(`${base}${path}`);
  pages.push({ path, status: res.status });
}

const keys = [
  "labourRates",
  "alloys",
  "jobCards",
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
  "memberCards",
  "holidays",
  "salarySheets",
  "voucherSeries",
  "sites",
  "interestPosts",
  "saleReturns",
  "gstDocs",
  "girviPledges",
  "kittyAccounts",
  "quotations",
];

const counts = {};
for (const key of keys) counts[key] = Array.isArray(s[key]) ? s[key].length : null;

const alloysWithFour = (s.alloys || []).filter((a) => a.alloyName3 || a.alloyName4).length;
const labourWithRange = (s.labourRates || []).filter((a) => a.weightFrom !== undefined || a.stamp).length;
const tagsPrinted = (s.stockTags || []).filter((t) => t.barcode || t.rfid || t.hallmark).length;

console.log(JSON.stringify({
  pages,
  counts,
  alloysWithFour,
  labourWithRange,
  tagsPrinted,
  enforceRights: Boolean(s.settings?.enforceRights),
  gs0001: (s.gstDocs || []).find((d) => d.number === "GS-0001") || null,
}, null, 2));
