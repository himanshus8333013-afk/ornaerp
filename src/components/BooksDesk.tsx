"use client";

import { useState } from "react";
import { list, n, s } from "@/lib/ext";
import { inr, todayISO } from "@/lib/money";
import { Button, Empty, Field, Input, Panel, Select } from "@/components/ui";
import { DenseRow, DenseTable, dtd, dtx, num } from "@/components/mfg-desk";

type Exec = (action: string, payload: Record<string, unknown>, ok?: string) => unknown;

function PartySelect({ parties, value, onChange }: { parties: ReturnType<typeof list>; value: string; onChange: (id: string) => void }) {
  return (
    <Field label="Party">
      <Select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Choose party</option>
        {parties.map((party) => <option key={s(party.id)} value={s(party.id)}>{s(party.name)}</option>)}
      </Select>
    </Field>
  );
}

export function BooksBillDesk({ store, busy, exec }: { store: unknown; busy: boolean; exec: Exec }) {
  const parties = list(store, "accountParties");
  const docs = list(store, "gstDocs");
  const sundries = list(store, "billSundries");
  const cashSales = list(store, "cashSales");
  const estimates = list(store, "estimates");
  const purchaseReturns = list(store, "purchaseReturns");
  const saleReturns = list(store, "saleReturns");
  const oldGold = list(store, "oldGoldExchanges");
  const today = todayISO();
  const [partyId, setPartyId] = useState("");
  const [purchaseId, setPurchaseId] = useState("");
  const [saleId, setSaleId] = useState("");
  const [taxable, setTaxable] = useState(1000);
  const [oldNet, setOldNet] = useState(0);
  const [oldRate, setOldRate] = useState(6000);
  const [estimateAmount, setEstimateAmount] = useState(5000);
  const [estimateId, setEstimateId] = useState("");
  const [sundryName, setSundryName] = useState("");
  const [sundryKind, setSundryKind] = useState("charge");
  const [sundryAmount, setSundryAmount] = useState(0);
  const [sundryPercent, setSundryPercent] = useState(0);
  const [sundryApplies, setSundryApplies] = useState("sale");
  const [editSundryId, setEditSundryId] = useState("");
  const [mergeSundryId, setMergeSundryId] = useState("");
  const purchases = docs.filter((doc) => s(doc.kind) === "purchase" && s(doc.status) === "posted");
  const sales = docs.filter((doc) => s(doc.kind) === "sale" && s(doc.status) === "posted");

  return (
    <div className="mt-4 grid min-w-0 gap-4 xl:grid-cols-2">
      <Panel title="Sale return">
        <Field label="Posted sale">
          <Select value={saleId} onChange={(e) => setSaleId(e.target.value)}>
            <option value="">Choose sale</option>
            {sales.map((doc) => <option key={s(doc.id)} value={s(doc.id)}>{s(doc.number)} {s(doc.partyName)} {inr(n(doc.grandTotal))}</option>)}
          </Select>
        </Field>
        <Button className="mt-3" disabled={busy || !saleId} onClick={() => exec("return_gst_sale", { id: saleId }, "Sale returned")}>Return sale</Button>
        <div className="mt-3">
          {saleReturns.length === 0 ? <Empty>Return a posted sale. The return stays on this desk.</Empty> : (
            <DenseTable headers={["Return", "Sale", "Party", "Amount", "Date"]}>
              {saleReturns.map((row) => (
                <DenseRow key={s(row.id)}>
                  <td className={dtd}>{s(row.number)}</td>
                  <td className={dtx}>{s(row.gstNo)}</td>
                  <td className={dtx}>{s(row.partyName)}</td>
                  <td className={dtd}>{num(n(row.amount), 2)}</td>
                  <td className={dtx}>{s(row.date)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}
        </div>
      </Panel>
      <Panel title="Purchase return">
        <Field label="Posted purchase">
          <Select value={purchaseId} onChange={(e) => setPurchaseId(e.target.value)}>
            <option value="">Choose purchase</option>
            {purchases.map((doc) => <option key={s(doc.id)} value={s(doc.id)}>{s(doc.number)} {s(doc.partyName)} {inr(n(doc.grandTotal))}</option>)}
          </Select>
        </Field>
        <Button className="mt-3" disabled={busy || !purchaseId} onClick={() => exec("return_gst_purchase", { id: purchaseId, date: today }, "Purchase returned")}>Return purchase</Button>
        <div className="mt-3">
          {purchaseReturns.length === 0 ? <Empty>Return a posted purchase.</Empty> : (
            <DenseTable headers={["No", "Purchase", "Party", "Amount", "Net"]}>
              {purchaseReturns.map((row) => (
                <DenseRow key={s(row.id)}>
                  <td className={dtd}>{s(row.number)}</td>
                  <td className={dtx}>{s(row.gstNo)}</td>
                  <td className={dtx}>{s(row.partyName)}</td>
                  <td className={dtd}>{num(n(row.amount), 2)}</td>
                  <td className={dtd}>{num(n(row.netWt), 3)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}
        </div>
      </Panel>
      <Panel title="Cash sale">
        <div className="grid gap-2 sm:grid-cols-2">
          <PartySelect parties={parties} value={partyId} onChange={setPartyId} />
          <Field label="Taxable"><Input type="number" step="0.01" value={taxable} onChange={(e) => setTaxable(Number(e.target.value))} /></Field>
          <Field label="Old gold net"><Input type="number" step="0.001" value={oldNet} onChange={(e) => setOldNet(Number(e.target.value))} /></Field>
          <Field label="Old gold rate"><Input type="number" step="0.01" value={oldRate} onChange={(e) => setOldRate(Number(e.target.value))} /></Field>
        </div>
        <Button className="mt-3" disabled={busy || !partyId} onClick={() => exec("post_cash_sale", { partyId, taxable, gstRate: 3, place: "intra", oldGoldNet: oldNet, oldGoldTunch: 91.6, oldGoldRate: oldRate, date: today }, "Cash sale posted")}>Post cash sale</Button>
        <div className="mt-3">
          <DenseTable headers={["No", "Party", "Total", "Old gold", "Received"]}>
            {cashSales.map((row) => (
              <DenseRow key={s(row.id)}>
                <td className={dtd}>{s(row.number)}</td>
                <td className={dtx}>{s(row.partyName)}</td>
                <td className={dtd}>{num(n(row.grandTotal), 2)}</td>
                <td className={dtd}>{num(n(row.oldGoldValue), 2)}</td>
                <td className={dtd}>{num(n(row.received), 2)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      </Panel>
      <Panel title="Estimate">
        <div className="grid gap-2 sm:grid-cols-2">
          <PartySelect parties={parties} value={partyId} onChange={setPartyId} />
          <Field label="Amount"><Input type="number" step="0.01" value={estimateAmount} onChange={(e) => setEstimateAmount(Number(e.target.value))} /></Field>
        </div>
        <Button className="mt-3" disabled={busy || !partyId} onClick={() => exec("save_estimate", { partyId, amount: estimateAmount, description: "Estimate", validUntil: today, date: today }, "Estimate saved")}>Save estimate</Button>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Field label="Open estimate">
            <Select value={estimateId} onChange={(e) => setEstimateId(e.target.value)}>
              <option value="">Choose estimate</option>
              {estimates.filter((row) => s(row.status) === "open").map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.number)} {s(row.partyName)}</option>)}
            </Select>
          </Field>
          <div className="flex items-end"><Button disabled={busy || !estimateId} onClick={() => exec("convert_estimate", { id: estimateId, date: today }, "Estimate converted")}>Convert to cash sale</Button></div>
        </div>
        <div className="mt-3">
          <DenseTable headers={["No", "Party", "Amount", "Valid until", "Status"]}>
            {estimates.map((row) => (
              <DenseRow key={s(row.id)}>
                <td className={dtd}>{s(row.number)}</td>
                <td className={dtx}>{s(row.partyName)}</td>
                <td className={dtd}>{num(n(row.amount), 2)}</td>
                <td className={dtx}>{s(row.validUntil)}</td>
                <td className={dtx}>{s(row.status)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      </Panel>
      <Panel title="Old gold exchange">
        <div className="grid gap-2 sm:grid-cols-2">
          <PartySelect parties={parties} value={partyId} onChange={setPartyId} />
          <Field label="Net weight"><Input type="number" step="0.001" value={oldNet} onChange={(e) => setOldNet(Number(e.target.value))} /></Field>
          <Field label="Rate"><Input type="number" step="0.01" value={oldRate} onChange={(e) => setOldRate(Number(e.target.value))} /></Field>
        </div>
        <Button className="mt-3" disabled={busy || !partyId} onClick={() => exec("post_old_gold", { partyId, netWt: oldNet || 1, tunch: 91.6, rate: oldRate, metal: "gold", date: today }, "Old gold posted")}>Post old gold</Button>
        <div className="mt-3">
          <DenseTable headers={["No", "Party", "Metal", "Fine", "Value", "Bill"]}>
            {oldGold.map((row) => (
              <DenseRow key={s(row.id)}>
                <td className={dtd}>{s(row.number)}</td>
                <td className={dtx}>{s(row.partyName)}</td>
                <td className={dtx}>{s(row.metal)}</td>
                <td className={dtd}>{num(n(row.fineWt), 3)}</td>
                <td className={dtd}>{num(n(row.value), 2)}</td>
                <td className={dtx}>{s(row.gstNo) || "none"}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      </Panel>
      <Panel title="Bill sundries">
        <div className="mb-3 grid gap-2 sm:grid-cols-2">
          <Field label="Name"><Input value={sundryName} onChange={(e) => setSundryName(e.target.value)} /></Field>
          <Field label="Kind">
            <Select value={sundryKind} onChange={(e) => setSundryKind(e.target.value)}>
              <option value="charge">Charge</option>
              <option value="discount">Discount</option>
            </Select>
          </Field>
          <Field label="Amount"><Input type="number" value={sundryAmount} onChange={(e) => setSundryAmount(Number(e.target.value))} /></Field>
          <Field label="Percent"><Input type="number" value={sundryPercent} onChange={(e) => setSundryPercent(Number(e.target.value))} /></Field>
          <Field label="Use on">
            <Select value={sundryApplies} onChange={(e) => setSundryApplies(e.target.value)}>
              <option value="sale">Sale</option>
              <option value="purchase">Purchase</option>
              <option value="order">Order</option>
              <option value="expense">Expense</option>
            </Select>
          </Field>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy || !sundryName.trim()} onClick={() => exec(editSundryId ? "update_master" : "save_bill_sundry", { kind: "billSundry", id: editSundryId, name: sundryName, sundryKind, amount: sundryAmount, percent: sundryPercent, appliesTo: sundryApplies }, editSundryId ? "Sundry updated" : "Sundry saved")}>{editSundryId ? "Update sundry" : "Save sundry"}</Button>
          <Button type="button" variant="ghost" disabled={busy || !editSundryId} onClick={() => exec("delete_master", { kind: "billSundry", id: editSundryId }, "Sundry closed")}>Close sundry</Button>
          <Select value={mergeSundryId} onChange={(e) => setMergeSundryId(e.target.value)}>
            <option value="">Merge into</option>
            {sundries.map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.name)}</option>)}
          </Select>
          <Button type="button" variant="ghost" disabled={busy || !editSundryId || !mergeSundryId} onClick={() => exec("merge_master", { kind: "billSundry", id: editSundryId, intoId: mergeSundryId }, "Sundries merged")}>Merge sundry</Button>
        </div>
        <div className="mt-3">
          <DenseTable headers={["Name", "Kind", "Use on", "Amount", "Percent"]}>
            {sundries.map((row) => (
              <DenseRow key={s(row.id)} selected={s(row.id) === editSundryId} onClick={() => { setEditSundryId(s(row.id)); setSundryName(s(row.name)); setSundryKind(s(row.kind, "charge")); setSundryAmount(n(row.amount)); setSundryPercent(n(row.percent)); setSundryApplies(s(row.appliesTo, "sale")); }}>
                <td className={dtx}>{s(row.name)}</td>
                <td className={dtx}>{s(row.kind)}</td>
                <td className={dtx}>{s(row.appliesTo) || "Any"}</td>
                <td className={dtd}>{num(n(row.amount), 2)}</td>
                <td className={dtd}>{num(n(row.percent), 2)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      </Panel>
    </div>
  );
}

export function BooksCloseDesk({ store, busy, exec }: { store: unknown; busy: boolean; exec: Exec }) {
  const sheets = list(store, "dailySheets");
  const gstrs = list(store, "gstrSnapshots");
  const taxes = list(store, "taxDeductions");
  const statements = list(store, "statementRuns");
  const docs = list(store, "gstDocs");
  const cashSales = list(store, "cashSales");
  const vouchers = list(store, "accountVouchers");
  const cheques = list(store, "cheques");
  const approvals = list(store, "approvalStocks");
  const today = todayISO();
  const [gstrKind, setGstrKind] = useState("gstr1");
  const [taxKind, setTaxKind] = useState("tds");
  const [taxParty, setTaxParty] = useState("");
  const [taxAmount, setTaxAmount] = useState(10000);
  const [taxRate, setTaxRate] = useState(1);
  const [statementKind, setStatementKind] = useState("trial");
  const dayTxns = [
    ...docs.filter((doc) => s(doc.date) === today).map((doc) => ({ ref: s(doc.number), kind: s(doc.kind), amount: n(doc.grandTotal), party: s(doc.partyName) })),
    ...cashSales.filter((row) => s(row.date) === today).map((row) => ({ ref: s(row.number), kind: "cash sale", amount: n(row.grandTotal), party: s(row.partyName) })),
    ...vouchers.filter((row) => s(row.at).slice(0, 10) === today).map((row) => ({ ref: s(row.number), kind: s(row.kind), amount: n(row.amount), party: s(row.partyName) })),
  ];
  const pending = [
    ...cheques.filter((row) => s(row.status) === "pending").map((row) => ({ ref: s(row.number), kind: "cheque", detail: s(row.partyName) })),
    ...docs.filter((doc) => s(doc.status) === "posted" && n(doc.unpaid) > 0).map((doc) => ({ ref: s(doc.number), kind: "unpaid bill", detail: s(doc.partyName) })),
    ...approvals.filter((row) => s(row.status) === "out").map((row) => ({ ref: s(row.number), kind: "approval", detail: s(row.tagNo) })),
  ];

  return (
    <div className="mt-4 grid min-w-0 gap-4 xl:grid-cols-2">
      <Panel title="Daily sheet">
        <Button disabled={busy} onClick={() => exec("save_daily_sheet", { date: today }, "Daily sheet saved")}>Save daily sheet</Button>
        <div className="mt-3">
          {sheets.length === 0 ? <Empty>Save today&apos;s sheet after the day&apos;s bills and cash are posted.</Empty> : (
            <DenseTable headers={["Date", "Sales", "Purchases", "Receipts", "Payments", "Expenses", "Cash"]}>
              {sheets.map((row) => (
                <DenseRow key={s(row.id)}>
                  <td className={dtx}>{s(row.date)}</td>
                  <td className={dtd}>{num(n(row.sales), 2)}</td>
                  <td className={dtd}>{num(n(row.purchases), 2)}</td>
                  <td className={dtd}>{num(n(row.receipts), 2)}</td>
                  <td className={dtd}>{num(n(row.payments), 2)}</td>
                  <td className={dtd}>{num(n(row.expenses), 2)}</td>
                  <td className={dtd}>{num(n(row.cashClose), 2)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}
        </div>
        <div className="mt-3">
          <DenseTable headers={["Ref", "Kind", "Party", "Amount"]}>
            {dayTxns.slice(0, 40).map((row, index) => (
              <DenseRow key={`${row.ref}-${index}`}>
                <td className={dtd}>{row.ref}</td>
                <td className={dtx}>{row.kind}</td>
                <td className={dtx}>{row.party}</td>
                <td className={dtd}>{num(row.amount, 2)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
        <div className="mt-3">
          {pending.length === 0 ? <Empty>No pending cheque, unpaid bill, or approval.</Empty> : (
            <DenseTable headers={["Ref", "Pending", "Detail"]}>
              {pending.map((row, index) => <DenseRow key={`${row.ref}-${index}`}><td className={dtd}>{row.ref}</td><td className={dtx}>{row.kind}</td><td className={dtx}>{row.detail}</td></DenseRow>)}
            </DenseTable>
          )}
        </div>
      </Panel>
      <Panel title="GSTR-1, GSTR-2, and GSTR-3B">
        <Field label="Return">
          <Select value={gstrKind} onChange={(e) => setGstrKind(e.target.value)}>
            <option value="gstr1">GSTR-1</option>
            <option value="gstr2">GSTR-2</option>
            <option value="gstr3b">GSTR-3B</option>
          </Select>
        </Field>
        <Button className="mt-3" disabled={busy} onClick={() => exec("save_gstr", { kind: gstrKind, from: "2026-04-01", to: today }, "GST return saved")}>Prepare return</Button>
        <div className="mt-3">
          {gstrs.length === 0 ? <Empty>Prepare a return from the posted GST bills.</Empty> : (
            <DenseTable headers={["Return", "From", "To", "Taxable", "Tax", "Rows"]}>
              {gstrs.map((row) => (
                <DenseRow key={s(row.id)}>
                  <td className={dtx}>{s(row.kind)}</td>
                  <td className={dtx}>{s(row.from)}</td>
                  <td className={dtx}>{s(row.to)}</td>
                  <td className={dtd}>{num(n(row.taxable), 2)}</td>
                  <td className={dtd}>{num(n(row.tax), 2)}</td>
                  <td className={dtd}>{n(row.rows)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}
        </div>
      </Panel>
      <Panel title="TDS and TCS">
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="Kind">
            <Select value={taxKind} onChange={(e) => setTaxKind(e.target.value)}>
              <option value="tds">TDS</option>
              <option value="tcs">TCS</option>
            </Select>
          </Field>
          <Field label="Party"><Input value={taxParty} onChange={(e) => setTaxParty(e.target.value)} /></Field>
          <Field label="Amount"><Input type="number" value={taxAmount} onChange={(e) => setTaxAmount(Number(e.target.value))} /></Field>
          <Field label="Rate"><Input type="number" value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value))} /></Field>
        </div>
        <Button className="mt-3" disabled={busy || !taxParty.trim()} onClick={() => exec("post_tax_deduction", { kind: taxKind, partyName: taxParty, amount: taxAmount, rate: taxRate, date: today }, "Tax deduction posted")}>Post deduction</Button>
        <div className="mt-3">
          <DenseTable headers={["Kind", "Party", "Amount", "Rate", "Tax"]}>
            {taxes.map((row) => (
              <DenseRow key={s(row.id)}>
                <td className={dtx}>{s(row.kind)}</td>
                <td className={dtx}>{s(row.partyName)}</td>
                <td className={dtd}>{num(n(row.amount), 2)}</td>
                <td className={dtd}>{num(n(row.rate), 2)}</td>
                <td className={dtd}>{num(n(row.tax), 2)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      </Panel>
      <Panel title="Statements">
        <Field label="Statement">
          <Select value={statementKind} onChange={(e) => setStatementKind(e.target.value)}>
            <option value="trial">Trial balance</option>
            <option value="weight">Weight trial</option>
            <option value="pnl">Profit and loss</option>
            <option value="balance">Balance sheet</option>
            <option value="capital">Capital</option>
            <option value="funds">Funds flow</option>
          </Select>
        </Field>
        <Button className="mt-3" disabled={busy} onClick={() => exec("save_statement", { kind: statementKind, date: today }, "Statement saved")}>Prepare statement</Button>
        <p className="mt-2 text-sm text-[var(--muted)]">Print the same figures on Reports.</p>
        <div className="mt-3">
          {statements.length === 0 ? <Empty>Prepare a trial balance, weight trial, profit and loss, or balance sheet.</Empty> : (
            <DenseTable headers={["Statement", "Debit", "Credit", "Note", "Date"]}>
              {statements.map((row) => (
                <DenseRow key={s(row.id)}>
                  <td className={dtx}>{s(row.kind)}</td>
                  <td className={dtd}>{num(n(row.debit), 2)}</td>
                  <td className={dtd}>{num(n(row.credit), 2)}</td>
                  <td className={dtx}>{s(row.note)}</td>
                  <td className={dtx}>{s(row.date)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}
        </div>
      </Panel>
    </div>
  );
}

export function BooksGirviDesk({ store, busy, exec, view }: { store: unknown; busy: boolean; exec: Exec; view: "place" | "loss" | "hindi" }) {
  const pledges = list(store, "girviPledges");
  const villages = list(store, "girviVillages");
  const girviItems = list(store, "girviItems");
  const losses = list(store, "girviLosses");
  const members = list(store, "tradeMembers");
  const [pledgeId, setPledgeId] = useState("");
  const [pledgeVillage, setPledgeVillage] = useState("");
  const [pledgeItem, setPledgeItem] = useState("");
  const [memberId, setMemberId] = useState("");
  const [openPrincipal, setOpenPrincipal] = useState(10000);
  const [hindiDate, setHindiDate] = useState("");

  if (view === "place") {
    return (
      <Panel title="Pledge village and item">
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="Pledge">
            <Select value={pledgeId} onChange={(e) => setPledgeId(e.target.value)}>
              <option value="">Choose pledge</option>
              {pledges.map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.number)} {s(row.memberName)}</option>)}
            </Select>
          </Field>
          <Field label="Village">
            <Select value={pledgeVillage} onChange={(e) => setPledgeVillage(e.target.value)}>
              <option value="">Village</option>
              {villages.map((row) => <option key={s(row.id)} value={s(row.name)}>{s(row.name)}</option>)}
            </Select>
          </Field>
          <Field label="Item">
            <Select value={pledgeItem} onChange={(e) => setPledgeItem(e.target.value)}>
              <option value="">Item</option>
              {girviItems.map((row) => <option key={s(row.id)} value={s(row.name)}>{s(row.name)}</option>)}
            </Select>
          </Field>
        </div>
        <Button className="mt-3" disabled={busy || !pledgeId} onClick={() => exec("set_girvi_place", { id: pledgeId, village: pledgeVillage, itemName: pledgeItem }, "Pledge place saved")}>Save pledge place</Button>
      </Panel>
    );
  }

  if (view === "hindi") {
    return (
      <Panel title="One Hindi date">
        <Field label="Hindi date"><Input value={hindiDate} onChange={(e) => setHindiDate(e.target.value)} /></Field>
        <Button className="mt-3" disabled={busy || !hindiDate.trim()} onClick={() => exec("import_hindi_date", { englishDate: todayISO(), hindiDate }, "Hindi date imported")}>Import Hindi date</Button>
      </Panel>
    );
  }

  return (
    <div className="grid min-w-0 gap-4 xl:grid-cols-2">
      <Panel title="Opening girvi and loss">
        <Field label="Member">
          <Select value={memberId} onChange={(e) => setMemberId(e.target.value)}>
            <option value="">Choose member</option>
            {members.map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.name)}</option>)}
          </Select>
        </Field>
        <div className="mt-3"><Field label="Principal"><Input type="number" value={openPrincipal} onChange={(e) => setOpenPrincipal(Number(e.target.value))} /></Field></div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button disabled={busy || !memberId} onClick={() => exec("open_girvi", { memberId, grossWt: 10, principal: openPrincipal, tunch: 91.6, date: todayISO() }, "Opening girvi saved")}>Save opening girvi</Button>
          <Field label="Pledge to mark lost">
            <Select value={pledgeId} onChange={(e) => setPledgeId(e.target.value)}>
              <option value="">Choose pledge</option>
              {pledges.filter((row) => s(row.status) === "pledged").map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.number)} {s(row.memberName)}</option>)}
            </Select>
          </Field>
          <Button variant="ghost" disabled={busy || !pledgeId} onClick={() => exec("lose_girvi", { id: pledgeId, reason: "Lost packet", date: todayISO() }, "Girvi marked lost")}>Mark pledge lost</Button>
        </div>
        <p className="mt-2 text-sm text-[var(--muted)]">The opening form on the Opening view is the full opening entry. This shortcut saves a standard opening packet.</p>
      </Panel>
      <Panel title="Loss register">
        {losses.length === 0 ? <Empty>A lost pledge is listed here after it is marked lost.</Empty> : (
          <DenseTable headers={["Pledge", "Reason", "Date"]}>
            {losses.map((row) => <DenseRow key={s(row.id)}><td className={dtx}>{s(row.pledgeNo)}</td><td className={dtx}>{s(row.reason)}</td><td className={dtx}>{s(row.date)}</td></DenseRow>)}
          </DenseTable>
        )}
      </Panel>
    </div>
  );
}

export function BooksKittyDesk({ store, busy, exec }: { store: unknown; busy: boolean; exec: Exec }) {
  const groups = list(store, "onlineKittyGroups");
  const members = list(store, "tradeMembers");
  const onlineMembers = list(store, "onlineKittyMembers");
  const onlinePays = list(store, "onlineKittyPays");
  const [groupName, setGroupName] = useState("");
  const [groupAmount, setGroupAmount] = useState(2000);
  const [groupId, setGroupId] = useState("");
  const [memberId, setMemberId] = useState("");
  const [onlineId, setOnlineId] = useState("");

  return (
    <Panel title="Online kitty">
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="Group"><Input value={groupName} onChange={(e) => setGroupName(e.target.value)} /></Field>
        <Field label="Monthly amount"><Input type="number" value={groupAmount} onChange={(e) => setGroupAmount(Number(e.target.value))} /></Field>
      </div>
      <Button className="mt-3" disabled={busy || !groupName.trim()} onClick={() => exec("save_online_kitty_group", { name: groupName, monthlyAmount: groupAmount }, "Online kitty group saved")}>Save group</Button>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Field label="Group">
          <Select value={groupId} onChange={(e) => setGroupId(e.target.value)}>
            <option value="">Choose group</option>
            {groups.map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.name)}</option>)}
          </Select>
        </Field>
        <Field label="Member">
          <Select value={memberId} onChange={(e) => setMemberId(e.target.value)}>
            <option value="">Choose member</option>
            {members.map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.name)}</option>)}
          </Select>
        </Field>
      </div>
      <Button className="mt-3" disabled={busy || !groupId || !memberId} onClick={() => exec("join_online_kitty", { groupId, memberId }, "Member joined online kitty")}>Join group</Button>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Field label="Online member">
          <Select value={onlineId} onChange={(e) => setOnlineId(e.target.value)}>
            <option value="">Choose</option>
            {onlineMembers.map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.memberName)} {s(row.groupName)}</option>)}
          </Select>
        </Field>
        <div className="flex items-end"><Button disabled={busy || !onlineId} onClick={() => exec("pay_online_kitty", { id: onlineId, date: todayISO() }, "Online kitty paid")}>Pay installment</Button></div>
      </div>
      <div className="mt-3">
        {onlineMembers.length === 0 ? <Empty>Save an online kitty group, then join a member.</Empty> : (
          <DenseTable headers={["Member", "Group", "Paid", "Status"]}>
            {onlineMembers.map((row) => (
              <DenseRow key={s(row.id)}>
                <td className={dtx}>{s(row.memberName)}</td>
                <td className={dtx}>{s(row.groupName)}</td>
                <td className={dtd}>{num(n(row.paidAmount), 2)}</td>
                <td className={dtx}>{s(row.status)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        )}
      </div>
      <div className="mt-3">
        <DenseTable headers={["Member", "Amount", "Date"]}>
          {onlinePays.map((row) => <DenseRow key={s(row.id)}><td className={dtx}>{s(row.memberName)}</td><td className={dtd}>{num(n(row.amount), 2)}</td><td className={dtx}>{s(row.date)}</td></DenseRow>)}
        </DenseTable>
      </div>
    </Panel>
  );
}
