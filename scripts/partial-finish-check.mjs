const base = "http://127.0.0.1:3018";

async function store() {
  const res = await fetch(`${base}/api/store`);
  if (!res.ok) throw new Error(`store ${res.status}`);
  const body = await res.json();
  return body.data || body;
}

async function act(action, payload = {}) {
  const res = await fetch(`${base}/api/action`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action, payload }),
  });
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, error: body.error || body.message || "", body };
}

const health = await fetch(`${base}/api/health`).then((r) => r.json());
const boot = await store();
const bootOwner = (boot.users || []).find((u) => u.role === "owner");
if (bootOwner) await act("set_current_user", { userId: bootOwner.id });
const before = await store();
const tag = (before.stockTags || [])[0];
const gs = (before.gstDocs || []).find((d) => d.number === "GS-0001");
const owner = (before.users || []).find((u) => u.role === "owner");
const cashier = (before.users || []).find((u) => u.role === "cashier");

const results = [];
function note(name, result) {
  results.push({ name, ok: result.ok, status: result.status, error: result.error });
}

note("expense", await act("post_expense", { head: "Electricity", amount: 250, book: "cash", partyName: "Power board", date: "2026-12-13" }));
note("expense reject", await act("post_expense", { head: "", amount: 10 }));
if (tag) {
  note("rfid", await act("feed_rfid", { rfid: tag.rfid || `RF-${tag.tagNo}`, tagNo: tag.tagNo }));
  note("hallmark", await act("issue_hallmark", { id: tag.id, hallmark: tag.hallmark || "916", huid: `HUID${tag.tagNo.replace(/\W/g, "")}` }));
}
note("rfid miss", await act("feed_rfid", { rfid: "NO-MATCH-RFID" }));

if (cashier && owner) {
  note("switch cashier", await act("set_current_user", { userId: cashier.id }));
  const denied = await act("assign_job_bags");
  results.push({ name: "cashier denied production", ok: !denied.ok, status: denied.status, error: denied.error });
  note("switch owner", await act("set_current_user", { userId: owner.id }));
}

const after = await store();
const gsAfter = (after.gstDocs || []).find((d) => d.number === "GS-0001");
const page = await fetch(`${base}/app/complete`);
console.log(JSON.stringify({
  health,
  enforceRights: after.settings?.enforceRights,
  rightsReady: after.settings?.rightsReady,
  expenses: (after.expenseVouchers || []).length,
  lastExpense: (after.expenseVouchers || [])[0] || null,
  expenseVoucher: (after.accountVouchers || []).find((v) => v.source === "expense") || null,
  rfidFeeds: (after.rfidFeeds || []).slice(0, 3),
  hallmarkCerts: (after.hallmarkCerts || []).slice(0, 2),
  tagHallmark: tag ? (after.stockTags || []).find((t) => t.id === tag.id)?.hallmark : null,
  gsBefore: gs && { taxable: gs.taxable, cgst: gs.cgst, sgst: gs.sgst, total: gs.grandTotal, paid: gs.paid, unpaid: gs.unpaid },
  gsAfter: gsAfter && { taxable: gsAfter.taxable, cgst: gsAfter.cgst, sgst: gsAfter.sgst, total: gsAfter.grandTotal, paid: gsAfter.paid, unpaid: gsAfter.unpaid, status: gsAfter.status },
  currentUser: after.settings?.currentUserId,
  ownerId: owner?.id,
  page: page.status,
  results,
}, null, 2));
