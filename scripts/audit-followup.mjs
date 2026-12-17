const base = "http://127.0.0.1:3021";

async function store() {
  const res = await fetch(`${base}/api/store`);
  return res.json();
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

process.env.BASE_URL = base;
const pages = await fetch(`${base}/app/missing`);
const before = await store();
const owner = (before.users || []).find((u) => u.role === "owner");
const cashier = (before.users || []).find((u) => u.role === "cashier");
const manager = (before.users || []).find((u) => u.role === "manager");
await act("set_current_user", { userId: owner.id });

const party = (before.accountParties || []).find((p) => p.name === "Priya Sharma") || before.accountParties[0];
const rights = await act("save_user_rights", { id: cashier.id, permissions: cashier.permissions, password: "desk-check" });
const afterRights = await store();
const passwordHidden = (afterRights.users || []).every((u) => !("password" in u));

await act("set_current_user", { userId: cashier.id });
const wrong = await act("login_demo", { email: cashier.email, password: "nope" });
const login = await act("login_demo", { email: cashier.email, password: "desk-check" });
const cashierReset = await act("reset");
const cashierSetup = await act("set_freeze_date", { freezeDate: "2020-01-01" });
const cashierBooks = await act("save_todo", { title: "Cashier todo" });

await act("login_demo", { email: owner.email, password: "" });
const closedDay = await act("post_cash_sale", { partyId: party.id, taxable: 100, gstRate: 3, date: "2025-03-31" });
const closedYear = await act("save_estimate", { partyId: party.id, amount: 100, date: "2024-06-01", validUntil: "2024-06-30" });
const openToday = await act("save_todo", { title: "Owner todo" });

await act("set_current_user", { userId: manager.id });
const managerSetup = await act("save_company", { name: afterRights.settings?.name || "Orna" });

await act("set_current_user", { userId: owner.id });
await act("save_user_rights", { id: cashier.id, permissions: cashier.permissions, password: "" });

const fs = await import("fs");
const raw = fs.readFileSync(new URL("../data/store.json", import.meta.url), "utf8");
const pretty = raw.includes("\n  ");
const savedCashier = JSON.parse(raw).users.find((u) => u.id === cashier.id);

const gs = (await store()).gstDocs.find((d) => d.number === "GS-0001");
const report = await fetch(`${base}/api/reports?limit=5`).then((r) => r.json());

const volumeStart = Date.now();
const volume = await store();
const volumeMs = Date.now() - volumeStart;

console.log(JSON.stringify({
  missingPage: pages.status,
  rightsOk: rights.ok,
  passwordHidden,
  wrongPasswordRejected: !wrong.ok,
  loginOk: login.ok,
  cashierResetBlocked: !cashierReset.ok,
  cashierResetError: cashierReset.error,
  cashierSetupBlocked: !cashierSetup.ok,
  cashierBooksOk: cashierBooks.ok,
  cashierBooksError: cashierBooks.error,
  closedDayBlocked: !closedDay.ok,
  closedDayError: closedDay.error,
  closedYearBlocked: !closedYear.ok,
  closedYearError: closedYear.error,
  openTodayOk: openToday.ok,
  openTodayError: openToday.error,
  managerSetupBlocked: !managerSetup.ok,
  managerSetupError: managerSetup.error,
  compactStore: !pretty,
  cashierPasswordHashed: !savedCashier?.password || String(savedCashier.password).startsWith("scrypt$"),
  gs: gs && { taxable: gs.taxable, grandTotal: gs.grandTotal, unpaid: gs.unpaid, status: gs.status },
  reportRows: report.rows?.length,
  storeBytes: JSON.stringify(volume).length,
  storeMs: volumeMs,
  bags: volume.bags?.length,
}, null, 2));
