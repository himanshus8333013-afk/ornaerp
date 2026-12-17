const base = process.env.BASE_URL || "http://127.0.0.1:3015";

async function post(action, payload) {
  const res = await fetch(base + "/api/action", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, payload }),
  });
  const body = await res.json();
  return { status: res.status, error: body.error || "" };
}

const store = await (await fetch(base + "/api/store")).json();
const bag = store.bags.find((row) => row.status === "active") || store.bags[0];
const lot = (store.materialLots || []).find((row) => row.weight > 0);
const dept = store.departments.find((row) => row.id !== bag.departmentId) || store.departments[0];

const checks = [
  ["zero issue", "issue_metal_to_bag", { bagId: bag.id, lotId: lot?.id, grossWt: 0, lessWt: 0, tunch: 91.6 }, "Gross weight"],
  ["bad tunch", "issue_metal_to_bag", { bagId: bag.id, lotId: lot?.id, grossWt: 0.01, lessWt: 0, tunch: 120 }, "Tunch"],
  ["net over gross", "issue_metal_to_bag", { bagId: bag.id, lotId: lot?.id, grossWt: 1, netWt: 2, tunch: 91.6 }, "Net weight"],
  ["out over in", "move_bag", { bagId: bag.id, toDeptId: dept.id, inWt: 1, outWt: 2 }, "Out weight"],
  ["missing dept", "move_bag", { bagId: bag.id, toDeptId: "no-such-dept", inWt: 1, outWt: 1 }, "destination"],
  ["negative move", "move_bag", { bagId: bag.id, toDeptId: dept.id, inWt: -1, outWt: 0 }, "negative"],
  ["bag net over gross", "upsert_bag", { bag: { ...bag, id: "", bagNo: "AUDIT-TMP", netWtB: 20, grossWt: 10 } }, "Net weight"],
  ["duplicate bag", "upsert_bag", { bag: { ...bag, id: "", bagNo: bag.bagNo } }, "already exists"],
  ["unknown action", "not_a_real_action", {}, "Unknown action"],
  ["zero job issue", "job_issue", { cardId: "missing", grossWt: 1 }, "Job card not found"],
  ["gst missing member", "post_gst_doc", { kind: "sale", taxable: 100 }, ""],
];

let failed = 0;
for (const [name, action, payload, expect] of checks) {
  const result = await post(action, payload);
  const ok = result.status === 400 && (!expect || result.error.includes(expect));
  console.log(ok ? "OK" : "FAIL", name, result.status, result.error);
  if (!ok) failed++;
}

const report = await (await fetch(base + "/api/reports?bagNo=5714")).json();
console.log("report 5714", report.bags, report.rows[0]?.bag_no, "payload" in (report.rows[0] || {}));
const active = await (await fetch(base + "/api/reports?status=active&limit=5")).json();
console.log("report active page", active.bags, active.rows.length);
const none = await (await fetch(base + "/api/reports?bagNo=NO-SUCH-BAG")).json();
console.log("report missing", none.bags);

const watch = await fetch(base + "/api/action", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ action: "toggle_watch", payload: { bagId: bag.id } }),
});
const watched = await watch.json();
console.log(watch.status === 200 ? "OK" : "FAIL", "write after rejected action", watch.status, watched.error || "");
if (watch.status !== 200) failed++;
else {
  const restore = await fetch(base + "/api/action", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "toggle_watch", payload: { bagId: bag.id, watchList: Boolean(bag.watchList) } }),
  });
  console.log(restore.status === 200 ? "OK" : "FAIL", "restore watch flag", restore.status);
  if (restore.status !== 200) failed++;
}

const after = await (await fetch(base + "/api/store")).json();
console.log("bags after rejects", after.bags.length, "issues", (after.metalIssues || []).length);
if (after.bags.length !== store.bags.length) failed++;
if (failed) {
  console.error("Audit checks failed", failed);
  process.exit(1);
}
console.log("Audit checks passed");
