const base = process.env.BASE_URL || "http://127.0.0.1:3020";

const pages = [
  "/",
  "/app",
  "/app/analytics",
  "/app/trade",
  "/app/po-orders",
  "/app/mfg-quotations",
  "/app/styles",
  "/app/bags",
  "/app/production",
  "/app/pipeline",
  "/app/wax-tree",
  "/app/ghat-floor",
  "/app/wip",
  "/app/jewelry",
  "/app/stock",
  "/app/material",
  "/app/accounts",
  "/app/books",
  "/app/account",
  "/app/mfg-reports",
  "/app/mfg-masters",
  "/app/departments",
  "/app/login",
  "/app/manufacturing",
  "/app/karigars",
  "/app/complete",
  "/app/missing",
];

async function store() {
  const started = Date.now();
  const res = await fetch(`${base}/api/store`);
  const text = await res.text();
  return { ok: res.ok, ms: Date.now() - started, bytes: text.length, data: JSON.parse(text) };
}

async function act(action, payload = {}) {
  const res = await fetch(`${base}/api/action`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action, payload }),
  });
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, error: body.error || "", body };
}

const pageResults = [];
for (const path of pages) {
  const started = Date.now();
  const res = await fetch(`${base}${path}`);
  const text = await res.text();
  pageResults.push({ path, status: res.status, ms: Date.now() - started, bytes: text.length, broken: /Application error|Internal Server Error/.test(text) });
}

const healthStarted = Date.now();
const health = await fetch(`${base}/api/health`).then((r) => r.json());
const healthMs = Date.now() - healthStarted;
const loaded = await store();
const data = loaded.data;

const bootOwner = (data.users || []).find((u) => u.role === "owner");
if (bootOwner) await act("set_current_user", { userId: bootOwner.id });

const deptIds = new Set((data.departments || []).map((d) => d.id));
const partyIds = new Set((data.accountParties || []).map((p) => p.id));
const memberIds = new Set((data.tradeMembers || []).map((m) => m.id));
const bagIds = new Set((data.bags || []).map((b) => b.id));
const lotIds = new Set((data.materialLots || []).map((l) => l.id));
const tagIds = new Set((data.stockTags || []).map((t) => t.id));

const broken = {
  bagsMissingDept: (data.bags || []).filter((b) => b.departmentId && !deptIds.has(b.departmentId)).map((b) => b.bagNo),
  gstMissingParty: (data.gstDocs || []).filter((d) => d.partyId && !partyIds.has(d.partyId)).map((d) => d.number),
  gstMissingMember: (data.gstDocs || []).filter((d) => d.memberId && !memberIds.has(d.memberId)).map((d) => d.number),
  vouchersMissingParty: (data.accountVouchers || []).filter((v) => v.partyId && !partyIds.has(v.partyId)).map((v) => v.number),
  movementsMissingBag: (data.bagMovements || []).filter((m) => m.bagId && !bagIds.has(m.bagId)).map((m) => m.id),
  issuesMissingBag: (data.metalIssues || []).filter((m) => m.bagId && !bagIds.has(m.bagId)).map((m) => m.id),
  issuesMissingLot: (data.metalIssues || []).filter((m) => m.lotId && !lotIds.has(m.lotId)).map((m) => m.id),
  pledgesMissingMember: (data.girviPledges || []).filter((g) => g.memberId && !memberIds.has(g.memberId)).map((g) => g.number),
  cashSalesMissingParty: (data.cashSales || []).filter((d) => d.partyId && !partyIds.has(d.partyId)).map((d) => d.number),
  approvalsMissingTag: (data.approvalStocks || []).filter((a) => a.tagId && !tagIds.has(a.tagId)).map((a) => a.number),
  duplicateBagNos: Object.entries((data.bags || []).reduce((acc, b) => {
    acc[b.bagNo] = (acc[b.bagNo] || 0) + 1;
    return acc;
  }, {})).filter(([, n]) => n > 1),
  duplicateTagNos: Object.entries((data.stockTags || []).reduce((acc, t) => {
    acc[t.tagNo] = (acc[t.tagNo] || 0) + 1;
    return acc;
  }, {})).filter(([, n]) => n > 1),
};

const gs = (data.gstDocs || []).find((d) => d.number === "GS-0001");
const gp = (data.gstDocs || []).find((d) => d.number === "GP-0001");
const lot = (data.materialLots || []).find((l) => l.code === "AU14-LOT-01");

const validations = [];
async function expectFail(name, action, payload, fragment) {
  const result = await act(action, payload);
  const ok = !result.ok && (!fragment || result.error.toLowerCase().includes(fragment.toLowerCase()));
  validations.push({ name, ok, status: result.status, error: result.error });
}

const bag = (data.bags || []).find((b) => b.status === "active") || data.bags[0];
const metalLot = (data.materialLots || []).find((l) => l.weight > 0);
const dept = (data.departments || []).find((d) => d.id !== bag?.departmentId) || data.departments[0];
const party = (data.accountParties || []).find((p) => p.name === "Priya Sharma") || data.accountParties[0];

await expectFail("zero metal issue", "issue_metal_to_bag", { bagId: bag?.id, lotId: metalLot?.id, grossWt: 0, tunch: 91.6 }, "weight");
await expectFail("tunch over 100", "issue_metal_to_bag", { bagId: bag?.id, lotId: metalLot?.id, grossWt: 0.01, tunch: 140 }, "tunch");
await expectFail("out weight over in", "move_bag", { bagId: bag?.id, toDeptId: dept?.id, inWt: 1, outWt: 5 }, "out");
await expectFail("cash sale zero", "post_cash_sale", { partyId: party?.id, taxable: 0, gstRate: 3 }, "taxable");
await expectFail("estimate zero", "save_estimate", { partyId: party?.id, amount: 0 }, "amount");
await expectFail("old gold zero", "post_old_gold", { partyId: party?.id, netWt: 0, tunch: 91.6, rate: 6000 }, "weight");
await expectFail("cheque zero", "save_cheque", { partyId: party?.id, chequeNo: "9", amount: 0 }, "amount");
await expectFail("diamond zero carat", "save_diamond_lot", { name: "Bad", carat: 0, rate: 10 }, "carat");
await expectFail("journal same item", "post_stock_journal", { fromItem: "Gold", toItem: "Gold", netWt: 1 }, "differ");
await expectFail("badla zero", "save_badla", { weight: 0, rate: 1 }, "weight");
await expectFail("currency zero rate", "save_currency", { code: "EUR", rate: 0 }, "rate");
await expectFail("unknown action", "not_a_real_action", {}, "unknown");
await expectFail("return missing purchase", "return_gst_purchase", { id: "missing" }, "not found");
await expectFail("approval missing tag", "issue_approval", { tagId: "missing", partyName: "Priya Sharma" }, "not found");

const afterReject = await store();
const bagsUnchanged = afterReject.data.bags.length === data.bags.length;

const reportStarted = Date.now();
const report = await fetch(`${base}/api/reports?status=active&limit=5`).then((r) => r.json());
const reportMs = Date.now() - reportStarted;

const passwordsExposed = (data.users || []).some((u) => Object.prototype.hasOwnProperty.call(u, "password") && u.password);

const counts = {};
for (const [key, value] of Object.entries(data)) {
  if (Array.isArray(value)) counts[key] = value.length;
}

console.log(JSON.stringify({
  health,
  healthMs,
  storeMs: loaded.ms,
  storeBytes: loaded.bytes,
  pages: pageResults,
  failedPages: pageResults.filter((p) => p.status !== 200 || p.broken),
  broken,
  connectionIssues: Object.entries(broken).filter(([, v]) => Array.isArray(v) && v.length).map(([k, v]) => ({ k, v })),
  validations,
  failedValidations: validations.filter((v) => !v.ok),
  bagsUnchanged,
  report: { bags: report.bags, rows: report.rows?.length, payloadLeaked: report.rows?.some((r) => "payload" in r), ms: reportMs },
  passwordsExposed,
  gs: gs && { taxable: gs.taxable, cgst: gs.cgst, sgst: gs.sgst, grandTotal: gs.grandTotal, paid: gs.paid, unpaid: gs.unpaid, status: gs.status },
  gp: gp && { status: gp.status, grandTotal: gp.grandTotal, unpaid: gp.unpaid },
  lot: lot?.weight,
  counts,
  users: (data.users || []).map((u) => ({ name: u.name, role: u.role, hasPassword: Boolean(u.password) })),
  enforceRights: data.settings?.enforceRights,
  currentUserId: data.settings?.currentUserId,
}, null, 2));
