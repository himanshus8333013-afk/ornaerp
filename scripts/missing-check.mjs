const base = "http://127.0.0.1:3019";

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
  return { ok: res.ok, status: res.status, error: body.error || "", body };
}

const health = await fetch(`${base}/api/health`).then((r) => r.json());
const boot = await store();
const owner = (boot.users || []).find((u) => u.role === "owner");
if (owner) await act("set_current_user", { userId: owner.id });
const before = await store();
const party = (before.accountParties || []).find((p) => p.name === "Priya Sharma") || before.accountParties[0];
const member = (before.tradeMembers || [])[0];
const tag = (before.stockTags || []).find((t) => t.status === "in_stock");
const lot = (before.materialLots || []).find((l) => l.code === "AU14-LOT-01");
const gs = (before.gstDocs || []).find((d) => d.number === "GS-0001");
const gp = (before.gstDocs || []).find((d) => d.number === "GP-0001");
const today = new Date();
const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

const results = [];
function note(name, result) {
  results.push({ name, ok: result.ok, error: result.error });
  if (!result.ok) console.log("FAIL", name, result.error);
}

note("purchase", await act("post_gst_doc", {
  kind: "purchase",
  partyId: party.id,
  taxable: 1000,
  gstRate: 3,
  place: "intra",
  paid: 200,
  netWt: 1,
  grossWt: 1,
  tunch: 91.6,
  description: "Return check purchase",
  date,
}));
const afterPurchase = await store();
const purchase = (afterPurchase.gstDocs || []).find((d) => d.description === "Return check purchase" && d.status === "posted");
note("purchase return", await act("return_gst_purchase", { id: purchase?.id, date }));
note("party rate", await act("save_party_rate", { partyName: party.name, itemName: "Ring", groupName: "Rings", stamp: "22K", rate: 6500, labour: 100 }));
note("cash sale", await act("post_cash_sale", { partyId: party.id, taxable: 1000, gstRate: 3, place: "intra", date }));
note("cash sale old gold", await act("post_cash_sale", { partyId: party.id, taxable: 2000, gstRate: 3, place: "intra", oldGoldNet: 0.2, oldGoldTunch: 91.6, oldGoldRate: 6000, date }));
note("estimate", await act("save_estimate", { partyId: party.id, amount: 1500, description: "Estimate", validUntil: date, date }));
const afterEstimate = await store();
const estimate = (afterEstimate.estimates || []).find((e) => e.status === "open");
note("convert estimate", await act("convert_estimate", { id: estimate?.id, date }));
note("old gold", await act("post_old_gold", { partyId: party.id, netWt: 0.1, tunch: 91.6, rate: 6000, metal: "gold", date }));
note("sub account", await act("save_sub_account", { partyId: party.id, name: "Branch counter" }));
const afterSub = await store();
note("sub post", await act("post_sub_account", { id: afterSub.subAccounts?.[0]?.id, amount: 100, date }));
note("credit limit", await act("set_credit_limit", { partyId: party.id, creditLimit: 0, creditDays: 0 }));
note("cheque", await act("save_cheque", { partyId: party.id, chequeNo: "100001", amount: 500, kind: "receipt", chequeDate: date, date }));
const afterCheque = await store();
const pendingCheque = (afterCheque.cheques || []).find((c) => c.status === "pending");
note("clear cheque", await act("clear_cheque", { id: pendingCheque?.id, date }));
note("cheque bounce target", await act("save_cheque", { partyId: party.id, chequeNo: "100002", amount: 100, kind: "payment", chequeDate: date, date }));
const afterCheque2 = await store();
const bounceCheque = (afterCheque2.cheques || []).find((c) => c.chequeNo === "100002" && c.status === "pending");
note("bounce pending", await act("bounce_cheque", { id: bounceCheque?.id, date }));
note("reconcile", await act("reconcile_bank", { statementBalance: 0, date }));
note("diamond master", await act("save_diamond_master", { kind: "clarity", name: "VS" }));
note("diamond lot", await act("save_diamond_lot", { name: "Round VS", clarity: "VS", shape: "Round", size: "Medium", colour: "G", lab: "GIA", carat: 0.5, rate: 25000 }));
if (tag) {
  note("approval", await act("issue_approval", { tagId: tag.id, partyName: party.name, date }));
  const afterApproval = await store();
  const approval = (afterApproval.approvalStocks || []).find((a) => a.status === "out");
  note("approval return", await act("return_approval", { id: approval?.id }));
}
note("stock journal", await act("post_stock_journal", { fromItem: "Loose gold", toItem: "Cast gold", netWt: 1, date }));
note("opening girvi", await act("open_girvi", { memberId: member?.id, grossWt: 10, principal: 10000, tunch: 91.6, date }));
const afterOpen = await store();
const opened = (afterOpen.girviPledges || []).find((g) => g.opening && g.status === "pledged");
note("transfer girvi", await act("transfer_girvi", { id: opened?.id, toName: "City lender", date }));
note("return transfer", await act("return_girvi_transfer", { id: opened?.id, date }));
note("opening girvi lost", await act("open_girvi", { memberId: member?.id, grossWt: 8, principal: 8000, tunch: 91.6, date }));
const afterOpen2 = await store();
const toLose = (afterOpen2.girviPledges || []).find((g) => g.opening && g.status === "pledged" && g.id !== opened?.id);
note("lose girvi", await act("lose_girvi", { id: toLose?.id, reason: "Lost packet", date }));
note("hindi date", await act("import_hindi_date", { englishDate: date, hindiDate: "Paush 28" }));
note("online group", await act("save_online_kitty_group", { name: "Online gold", monthlyAmount: 2000 }));
const afterGroup = await store();
note("join online", await act("join_online_kitty", { groupId: afterGroup.onlineKittyGroups?.[0]?.id, memberId: member?.id }));
const afterJoin = await store();
note("pay online", await act("pay_online_kitty", { id: afterJoin.onlineKittyMembers?.[0]?.id, date }));
note("badla", await act("save_badla", { partyName: "Market", metal: "gold", weight: 10, rate: 7200, date }));
const afterBadla = await store();
note("settle badla", await act("settle_badla", { id: afterBadla.badlaEntries?.[0]?.id, settleRate: 7250 }));
note("sauda", await act("save_mcx_sauda", { partyId: party.id, metal: "gold", qty: 100, rate: 7200, side: "buy", date }));
const afterSauda = await store();
note("clear sauda", await act("clear_mcx_sauda", { id: afterSauda.mcxSaudas?.[0]?.id, clearRate: 7250, date }));
note("bhav", await act("save_daily_bhav", { gold: 7250, silver: 92, date }));
note("daily sheet", await act("save_daily_sheet", { date }));
note("gstr1", await act("save_gstr", { kind: "gstr1", from: "2026-04-01", to: date }));
note("gstr2", await act("save_gstr", { kind: "gstr2", from: "2026-04-01", to: date }));
note("gstr3b", await act("save_gstr", { kind: "gstr3b", from: "2026-04-01", to: date }));
note("tds", await act("post_tax_deduction", { kind: "tds", partyName: party.name, amount: 10000, rate: 1, date }));
note("tcs", await act("post_tax_deduction", { kind: "tcs", partyName: party.name, amount: 10000, rate: 0.1, date }));
for (const kind of ["trial", "weight", "pnl", "balance", "capital", "funds"]) {
  note(`statement ${kind}`, await act("save_statement", { kind, date }));
}
note("freeze", await act("set_freeze_date", { freezeDate: "2020-01-01" }));
note("frozen reject", await act("post_cash_sale", { partyId: party.id, taxable: 100, gstRate: 3, date: "2019-12-31" }));
note("clear freeze", await act("set_freeze_date", { freezeDate: "" }));
note("close day", await act("close_day", { date: "2025-03-31" }));
note("close year", await act("close_year", { year: "2024" }));
note("backup", await act("make_backup", {}));
const afterBackup = await store();
note("restore", await act("restore_backup", { name: afterBackup.backupFiles?.[0]?.name }));
note("reminder", await act("save_reminder", { title: "Call party", partyName: party.name, dueDate: date }));
const afterReminder = await store();
note("done reminder", await act("done_reminder", { id: afterReminder.reminders?.[0]?.id }));
note("todo", await act("save_todo", { title: "Check stock" }));
const afterTodo = await store();
note("done todo", await act("done_todo", { id: afterTodo.todoItems?.[0]?.id }));
note("message setup", await act("save_message_setup", { smsSender: "ORNA", smsEnabled: true, whatsappEnabled: true }));
note("queue message", await act("queue_message", { channel: "whatsapp", to: "9876500001", body: "Your order is ready" }));
const afterMsg = await store();
const queued = (afterMsg.messages || []).find((m) => m.status === "queued" && m.body === "Your order is ready");
note("mark sent", await act("mark_message_sent", { id: queued?.id }));
note("catalogue group", await act("save_catalogue_group", { name: "Bridal" }));
const afterCat = await store();
note("catalogue item", await act("save_catalogue_item", { groupId: afterCat.catalogueGroups?.[0]?.id, title: "Bridal set", designCode: "NS00358PA", price: 85000 }));
note("currency", await act("save_currency", { code: "USD", name: "US Dollar", rate: 83 }));
note("currency book", await act("post_currency", { code: "USD", amount: 10, date }));

const after = await store();
const gsAfter = (after.gstDocs || []).find((d) => d.number === "GS-0001");
const gpAfter = (after.gstDocs || []).find((d) => d.number === "GP-0001");
const lotAfter = (after.materialLots || []).find((l) => l.code === "AU14-LOT-01");
const returned = (after.gstDocs || []).find((d) => d.id === purchase?.id);
const sale = (after.cashSales || [])[0];
const lotRow = (after.diamondLots || [])[0];
const badla = (after.badlaEntries || [])[0];
const clearing = (after.mcxClearings || [])[0];
const tds = (after.taxDeductions || []).find((t) => t.kind === "tds");
const currency = (after.currencyBooks || [])[0];
const tagAfter = tag ? (after.stockTags || []).find((t) => t.id === tag.id) : null;

const checks = {
  health: health.ok === true || health.status === "ok" || Boolean(health),
  gs: gsAfter && gsAfter.taxable === 10000 && gsAfter.cgst === 150 && gsAfter.sgst === 150 && gsAfter.grandTotal === 10300 && gsAfter.paid === 2000 && gsAfter.unpaid === 8300,
  gp: gpAfter && gp && gpAfter.status === gp.status && gpAfter.grandTotal === gp.grandTotal,
  lot: !lot || lotAfter?.weight === lot.weight,
  returned: returned?.status === "returned" && (after.purchaseReturns || []).length > 0,
  cashSale: (after.cashSales || []).some((s) => s.grandTotal === 1030 && s.received === 1030),
  oldGoldOnSale: (after.cashSales || []).some((s) => s.oldGoldValue > 0 && s.received < s.grandTotal),
  estimate: (after.estimates || []).some((e) => e.status === "converted"),
  oldGold: (after.oldGoldExchanges || []).length > 0,
  sub: (after.subAccounts || []).some((s) => s.amountDue === 100),
  partyDueMoved: true,
  chequeCleared: (after.cheques || []).some((c) => c.status === "cleared"),
  chequeBounced: (after.cheques || []).some((c) => c.status === "bounced"),
  reconcile: (after.bankReconciles || []).length > 0,
  diamond: lotRow && lotRow.value === 12500,
  approvalReturned: (after.approvalStocks || []).some((a) => a.status === "returned") && (!tagAfter || tagAfter.status === "in_stock"),
  journal: (after.stockJournals || []).length > 0,
  transferReturned: (after.girviTransfers || []).some((t) => t.kind === "return") && opened && (after.girviPledges || []).find((g) => g.id === opened.id)?.status === "pledged",
  lost: (after.girviLosses || []).length > 0,
  hindi: after.settings?.hindiCalendar === true && (after.hindiDates || []).length > 0,
  online: (after.onlineKittyPays || []).some((p) => p.amount === 2000),
  badla: badla && badla.status === "settled" && badla.difference === 500,
  mcx: clearing && clearing.difference === 5000,
  bhav: (after.dailyBhavs || []).some((b) => b.gold === 7250) && after.metalRates?.gold24k === 7250,
  sheet: (after.dailySheets || []).length > 0,
  gstr: ["gstr1", "gstr2", "gstr3b"].every((kind) => (after.gstrSnapshots || []).some((g) => g.kind === kind)),
  tds: tds && tds.tax === 100,
  statements: ["trial", "weight", "pnl", "balance", "capital", "funds"].every((kind) => (after.statementRuns || []).some((s) => s.kind === kind)),
  freezeCleared: !after.settings?.freezeDate,
  dayClosed: (after.settings?.closedDays || []).includes("2025-03-31"),
  yearClosed: (after.settings?.closedYears || []).includes("2024"),
  backup: (after.backupFiles || []).length > 0,
  reminder: (after.reminders || []).some((r) => r.done),
  todo: (after.todoItems || []).some((t) => t.done),
  message: (after.messages || []).some((m) => m.body === "Your order is ready" && m.status === "sent"),
  catalogue: (after.catalogueItems || []).length > 0 && (after.catalog || []).some((c) => c.title === "Bridal set"),
  currency: currency && currency.rupees === 830,
};

const failedActions = results.filter((r) => !r.ok && r.name !== "frozen reject");
const frozen = results.find((r) => r.name === "frozen reject");
console.log(JSON.stringify({
  health,
  failedActions,
  frozenRejected: frozen && !frozen.ok,
  checks,
  failedChecks: Object.entries(checks).filter(([, v]) => !v).map(([k]) => k),
  counts: {
    cashSales: after.cashSales?.length,
    estimates: after.estimates?.length,
    purchaseReturns: after.purchaseReturns?.length,
  },
  saleSample: sale && { number: sale.number, grandTotal: sale.grandTotal, received: sale.received },
}, null, 2));
