import type { AccountParty, OpeningStock, StockTag, StoreData, User } from "./types";
import { normalizeMainMasters } from "./main-masters";
import { addToLot, assertLotOpen, describeLot, isMetalRaw, liveLot, takeFromLot } from "./material-stock";
import { assertPeriod } from "./missing";
import { todayISO, uid } from "./money";

const KINDS: OpeningStock["kind"][] = ["loose", "metal", "diamond", "tagged", "approval", "account", "job"];
const EPS = 0.0005;
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const round3 = (n: number) => Math.round((n + Number.EPSILON) * 1000) / 1000;
const text = (v: unknown) => String(v ?? "").trim();
const fmt = (v: number) => String(round3(v));

function amount(v: unknown, label: string) {
  if (v === undefined || v === null || v === "") return 0;
  const n = Number(v);
  if (!Number.isFinite(n)) throw new Error(`${label} must be a number`);
  if (n < 0) throw new Error(`${label} cannot be below 0`);
  return n;
}

type Deps = {
  makeTag: (data: StoreData, input: { itemName?: string; grossWt: number; netWt: number; tunch: number; stamp?: string; site?: string; partyName?: string }) => StockTag;
  syncParty: (data: StoreData, party: AccountParty) => void;
};

function findParty(data: StoreData, id: string, name: string) {
  const parties = data.accountParties || [];
  return (id && parties.find((x) => x.id === id)) || (name ? parties.find((x) => x.name.toLowerCase() === name.toLowerCase()) : undefined);
}

/**
 * Opening stock: what the business already held on the day it started on OrnaERP.
 * Metal and diamond go into a Material lot through the ledger, tagged pieces get a tag,
 * account openings move a party's fine balance. Every row records where it put the stock.
 */
export function postOpeningStock(data: StoreData, p: Record<string, unknown>, user: User | null | undefined, deps: Deps) {
  data.openingStocks = data.openingStocks || [];
  const kind = text(p.kind) as OpeningStock["kind"];
  if (!KINDS.includes(kind)) throw new Error("Choose an opening stock kind");
  const date = /^\d{4}-\d{2}-\d{2}$/.test(text(p.date)) ? text(p.date) : todayISO();
  if (date > todayISO()) throw new Error("Opening stock cannot be dated in the future");
  assertPeriod(data, date);

  const grossIn = round3(amount(p.grossWt, "Gross weight"));
  const netWt = round3(p.netWt === undefined || p.netWt === null || p.netWt === "" ? grossIn : amount(p.netWt, "Net weight"));
  const grossWt = grossIn || netWt;
  if (netWt - grossWt > EPS) throw new Error("Net weight cannot be more than gross weight");
  let tunch = amount(p.tunch, "Tunch");
  if (tunch > 100) throw new Error("Tunch must be between 0 and 100");
  const qtyIn = amount(p.qty, "Pieces");
  if (!Number.isInteger(qtyIn)) throw new Error("Pieces must be a whole number");
  const amountVal = round2(amount(p.amount, "Amount"));
  const site = text(p.site);
  if (site && !(data.sites || []).some((x) => x.name === site)) throw new Error(`Site ${site} is not in the Site master`);

  const row: OpeningStock = {
    id: uid("os"),
    kind,
    name: text(p.name),
    site: site || data.sites?.[0]?.name || "",
    stamp: text(p.stamp),
    grossWt,
    netWt,
    tunch,
    fineWt: 0,
    qty: qtyIn,
    amount: amountVal,
    partyName: text(p.partyName),
    date,
  };

  if (kind === "metal" || kind === "diamond") {
    const lot = (data.materialLots || []).find((l) => l.id === text(p.lotId));
    if (!lot) throw new Error(`Choose the ${kind === "metal" ? "metal" : "diamond / stone"} lot this opening goes into`);
    assertLotOpen(data, lot);
    const { raw, purityPct } = describeLot(normalizeMainMasters(data.mainMasters), lot);
    if (!raw) throw new Error(`Link lot ${lot.code} to a raw material first`);
    if (kind === "metal" && !isMetalRaw(raw)) throw new Error(`Lot ${lot.code} is ${raw.name}, not a metal. Use kind Diamond for stones.`);
    if (kind === "diamond" && isMetalRaw(raw)) throw new Error(`Lot ${lot.code} is a metal lot. Use kind Metal.`);
    const qty = raw.fields.pieces ? qtyIn : 0;
    const weight = raw.fields.weight ? netWt : 0;
    if (weight <= 0 && qty <= 0) throw new Error(`Enter the ${lot.unit} or pieces held in lot ${lot.code}`);
    if (kind === "metal") {
      if (!tunch && purityPct !== undefined) tunch = purityPct;
      if (!tunch) throw new Error(`Enter the tunch, or set a metal quality on lot ${lot.code}`);
    }
    addToLot(data, lot, weight, qty);
    data.materialTxns = data.materialTxns || [];
    data.materialTxns.unshift({
      id: uid("mt"), lotId: lot.id, kind: "in", weight, qty, toDeptId: lot.departmentId, toSiteId: lot.siteId,
      note: `Opening entry · ${row.name || lot.code}`, at: new Date().toISOString(), userId: user?.id || "",
    });
    Object.assign(row, { name: row.name || lot.code, netWt: weight, grossWt: Math.max(grossWt, weight), qty, tunch, lotId: lot.id, site: row.site });
  } else if (kind === "tagged") {
    if (!row.name) throw new Error("Enter the item name for the tag");
    if (!(netWt > 0)) throw new Error("Tagged opening needs a net weight");
    const tag = deps.makeTag(data, { itemName: row.name, grossWt, netWt, tunch, stamp: row.stamp, site: row.site, partyName: row.partyName });
    row.tagId = tag.id;
    row.qty = 1;
  } else if (kind === "account") {
    const party = findParty(data, text(p.partyId), row.partyName);
    if (!party) throw new Error(row.partyName ? `${row.partyName} is not in Account parties. Add the party first.` : "Choose the account party");
    if (!(netWt > 0)) throw new Error("Enter the metal weight the party holds");
    if (!(tunch > 0)) throw new Error("Enter the tunch, so the fine weight can be worked out");
    const metal = text(p.metal) === "silver" ? "silver" : "gold";
    const fine = round3((netWt * tunch) / 100);
    if (metal === "silver") party.fineSilver = round3(party.fineSilver + fine);
    else party.fineGold = round3(party.fineGold + fine);
    deps.syncParty(data, party);
    Object.assign(row, { name: row.name || party.name, partyName: party.name, partyId: party.id, metal });
  } else if (kind === "approval") {
    if (!row.partyName) throw new Error("Approval opening needs the party holding the goods");
    if (!row.name) throw new Error("Enter what is out on approval");
    if (!(netWt > 0) && !(qtyIn > 0)) throw new Error("Enter the weight or pieces out on approval");
    const party = findParty(data, text(p.partyId), row.partyName);
    if (party) Object.assign(row, { partyName: party.name, partyId: party.id });
  } else if (kind === "job") {
    const jobNo = text(p.jobNo);
    if (!jobNo) throw new Error("Job number is required for job opening stock");
    const jobId = text(p.jobId);
    const job = jobId ? (data.jobMasters || []).find((j) => j.id === jobId) : undefined;
    if (jobId && !job) throw new Error("That job no longer exists. Pick it again.");
    if (!(netWt > 0)) throw new Error("Enter the weight held on this job");
    Object.assign(row, { name: row.name || job?.name || jobNo, jobNo, jobId: job?.id, jobName: job?.name || row.name || jobNo });
  } else {
    if (!row.name) throw new Error("Enter the item name");
    if (!(netWt > 0) && !(qtyIn > 0)) throw new Error("Enter the weight or pieces in stock");
  }

  row.fineWt = round3((Math.max(0, row.netWt) * Math.max(0, row.tunch)) / 100);
  data.openingStocks.unshift(row);
  return row;
}

/** Remove an opening row and take back exactly what it added. Refused when that stock has already been used. */
export function deleteOpeningStock(data: StoreData, id: string, user: User | null | undefined, deps: Pick<Deps, "syncParty">) {
  const rows = data.openingStocks || [];
  const row = rows.find((r) => r.id === id);
  if (!row) throw new Error("That opening entry no longer exists. Refresh the list.");
  assertPeriod(data, row.date);

  if ((row.kind === "metal" || row.kind === "diamond") && row.lotId) {
    const lot = liveLot(data, row.lotId);
    if (!lot) throw new Error("The lot this opening went into has been deleted, so the entry cannot be undone");
    if (row.netWt > 0 && lot.weight < row.netWt - EPS) throw new Error(`Lot ${lot.code} now holds ${fmt(lot.weight)} ${lot.unit}, less than the ${fmt(row.netWt)} ${lot.unit} this opening added. Some of it has been used.`);
    if (row.qty > 0 && lot.qty < row.qty - EPS) throw new Error(`Lot ${lot.code} now holds ${fmt(lot.qty)} pcs, less than the ${fmt(row.qty)} pcs this opening added.`);
    takeFromLot(data, lot, row.netWt, row.qty, { legacy: "block", confirm: true });
    data.materialTxns.unshift({
      id: uid("mt"), lotId: lot.id, kind: "out", weight: row.netWt, qty: row.qty, fromDeptId: lot.departmentId, fromSiteId: lot.siteId,
      note: `Opening entry removed · ${row.name}`, at: new Date().toISOString(), userId: user?.id || "",
    });
  } else if (row.kind === "tagged" && row.tagId) {
    const tag = (data.stockTags || []).find((t) => t.id === row.tagId);
    if (tag && tag.status !== "in_stock") throw new Error(`Tag ${tag.tagNo} is no longer in stock (${tag.status}), so this opening cannot be removed`);
    if (tag) data.stockTags = data.stockTags.filter((t) => t.id !== tag.id);
  } else if (row.kind === "account" && row.partyId) {
    const party = (data.accountParties || []).find((x) => x.id === row.partyId);
    if (party) {
      if (row.metal === "silver") party.fineSilver = round3(party.fineSilver - row.fineWt);
      else party.fineGold = round3(party.fineGold - row.fineWt);
      deps.syncParty(data, party);
    }
  } else if (row.kind === "metal" || row.kind === "diamond" || row.kind === "tagged" || row.kind === "account") {
    throw new Error("This entry was saved before OrnaERP tracked where opening stock went. Correct the stock with an Adjust instead.");
  }
  data.openingStocks = rows.filter((r) => r.id !== id);
  return row;
}
