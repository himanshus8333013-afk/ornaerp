const base = "http://127.0.0.1:3017";

async function store() {
  const res = await fetch(`${base}/api/store`);
  if (!res.ok) throw new Error(`store ${res.status}`);
  return res.json();
}

async function act(action, payload = {}) {
  const res = await fetch(`${base}/api/action`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action, payload }),
  });
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, body };
}

const before = await store();
const data = before.data || before;
const member = (data.tradeMembers || [])[0];
const party = (data.accountParties || [])[0];
const item = (data.stockItems || [])[0];
const gstBefore = (data.gstDocs || []).find((d) => d.number === "GS-0001");

const checks = [];

function note(name, result, extra = "") {
  checks.push({ name, ok: result.ok, status: result.status, error: result.body?.error || result.body?.message || extra });
}

note("labour", await act("save_labour_depth", { partyName: "Priya Sharma", itemName: "Ring", stamp: "22K", labour: 12, wastage: 2, weightFrom: 0, weightTo: 50, upon: "weight" }));
note("alloy", await act("save_alloy_mix", { tunchFrom: 91, tunchTo: 92, alloyName: "Copper", percent: 6, alloyName2: "Silver", percent2: 2, alloyName3: "Zinc", percent3: 0.4, alloyName4: "", percent4: 0 }));
note("job bags", await act("assign_job_bags"));
note("group", await act("save_account_group", { name: `Branch stock ${Date.now()}`, parentId: "ag-assets", nature: "asset" }));
note("sundry", await act("save_bill_sundry", { name: "Polish charge", kind: "charge", amount: 50, percent: 0 }));
note("class", await act("save_item_class", { kind: "quality", name: `Hallmark ${Date.now()}` }));
if (item) note("item detail", await act("save_item_detail", { id: item.id, groupName: "Rings", category: "Cast", quality: "Plain", size: "Medium", grade: "A" }));
note("opening", await act("post_opening_stock", { kind: "loose", name: "Loose gold", grossWt: 10, netWt: 9.8, tunch: 91.6, stamp: "22K" }));
if (item) note("tag", await act("create_stock_tag", { itemId: item.id, grossWt: 5, netWt: 4.8, tunch: 91.6, stamp: "22K" }));
if (item) note("tags", await act("create_stock_tags", { rows: [{ itemId: item.id, grossWt: 3, netWt: 2.9, tunch: 91.6, stamp: "22K" }, { itemId: item.id, grossWt: 3.2, netWt: 3, tunch: 91.6, stamp: "22K" }] }));

const mid = await store();
const midData = mid.data || mid;
const fresh = (midData.stockTags || []).filter((t) => t.status === "in_stock" && t.itemName);
const tag = fresh[0];
if (tag) note("print", await act("print_stock_tag", { id: tag.id, rfid: `RF-${Date.now()}`, hallmark: "HM-22" }));
if (tag) note("count", await act("count_physical", { tagNo: tag.tagNo, countedWt: tag.netWt }));
if (tag) {
  const share = 1 / tag.netWt;
  note("split", await act("split_stock_tag", { id: tag.id, netWt: 1, grossWt: Math.round(tag.grossWt * share * 1000) / 1000 }));
}
const afterSplit = await store();
const splitData = afterSplit.data || afterSplit;
const mergeable = (splitData.stockTags || []).filter((t) => t.status === "in_stock" && Number(t.tunch) === 91.6);
if (mergeable.length >= 2) note("merge", await act("merge_stock_tags", { targetId: mergeable[0].id, sourceId: mergeable[1].id }));

const site = (splitData.sites || [])[1] || (splitData.sites || [])[0];
const movable = (splitData.stockTags || []).find((t) => t.status === "in_stock" && (t.site || "") !== site?.name);
if (movable && site) note("transfer", await act("transfer_tagged_stock", { tagId: movable.id, toSite: site.name, kind: site.kind === "ho" ? "ho" : "branch" }));

if (member) {
  note("repair", await act("save_repair", { memberId: member.id, description: "Ring sizing", grossWt: 8, netWt: 8, advance: 500, amount: 1500, dueDate: "2026-12-20" }));
  const quote = (splitData.quotations || [])[0];
  if (quote) note("quote", await act("save_quote_terms", { id: quote.id, validUntil: "2026-12-31", wastagePercent: 5, making: 200 }));
  note("bill", await act("post_gst_doc", {
    kind: "sale",
    memberId: member.id,
    place: "intra",
    qty: 1,
    grossWt: 10,
    netWt: 9.5,
    tunch: 91.6,
    gstRate: 3,
    taxable: 1000,
    labour: 100,
    polish: 20,
    making: 30,
    wastagePercent: 0,
    discount: 0,
    paid: 0,
    stamp: "22K",
    itemName: "Ring",
    groupName: "Rings",
    description: "Ring",
  }));
}

if (party) note("interest", await act("post_account_interest", { partyId: party.id, on: "amount", days: 30, rate: 12 }));
note("village", await act("save_girvi_village", { name: `Village ${Date.now()}`, city: "Mathura" }));
note("girvi item", await act("save_girvi_item", { name: `Bangle ${Date.now()}`, metal: "gold" }));
const pledge = (splitData.girviPledges || [])[0];
if (pledge) note("girvi place", await act("set_girvi_place", { id: pledge.id, village: "Mathura", itemName: "Bangle" }));
if (member) note("card", await act("save_member_card", { memberId: member.id, points: 5 }));
const afterCard = await store();
const card = ((afterCard.data || afterCard).memberCards || [])[0];
if (card) note("points", await act("add_member_points", { id: card.id, points: 10 }));
note("holiday", await act("save_holiday", { date: "2026-12-25", name: "Christmas" }));
note("series", await act("save_voucher_series", { kind: "sale", prefix: "GS", nextNo: 1 }));
note("company", await act("save_company", { name: data.settings?.name || "Orna Jewels" }));
note("site", await act("save_site", { name: `Counter ${Date.now()}`, kind: "site" }));

const afterBill = await store();
const billData = afterBill.data || afterBill;
const posted = (billData.gstDocs || []).find((d) => d.kind === "sale" && d.status === "posted" && d.labour === 100);
if (posted) note("return", await act("return_gst_sale", { id: posted.id }));

const bad = await act("save_labour_depth", { labour: 1 });
note("labour reject", { ok: !bad.ok, status: bad.status, body: bad.body }, bad.body?.error || "");

const finalStore = await store();
const fin = finalStore.data || finalStore;
const gs = (fin.gstDocs || []).find((d) => d.number === "GS-0001");

console.log(JSON.stringify({
  checks,
  failed: checks.filter((c) => !c.ok),
  gs0001: gs ? { taxable: gs.taxable, cgst: gs.cgst, sgst: gs.sgst, total: gs.grandTotal, paid: gs.paid, unpaid: gs.unpaid, status: gs.status } : null,
  gsBefore: gstBefore ? { taxable: gstBefore.taxable, total: gstBefore.grandTotal } : null,
  counts: {
    labour: (fin.labourRates || []).length,
    groups: (fin.accountGroups || []).length,
    tags: (fin.stockTags || []).length,
    repairs: (fin.repairJobs || []).length,
    returns: (fin.saleReturns || []).length,
    interests: (fin.interestPosts || []).length,
    cards: (fin.memberCards || []).length,
    jobBags: (fin.jobCards || []).filter((c) => c.jobBagNo).length,
    alloys: (fin.alloys || []).filter((a) => a.alloyName3).length,
  },
  returnedBill: posted ? (fin.gstDocs || []).find((d) => d.id === posted.id)?.status : null,
}, null, 2));
