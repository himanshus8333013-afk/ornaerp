"use client";

import { useState } from "react";
import { list, n, s } from "@/lib/ext";
import { inr, todayISO } from "@/lib/money";
import { Button, Empty, Field, Input, Panel, Select } from "@/components/ui";
import { DenseRow, DenseTable, dtd, dtx, num } from "@/components/mfg-desk";

type Exec = (action: string, payload: Record<string, unknown>, ok?: string) => unknown;

function ageDays(date: string) {
  const start = new Date((date || todayISO()).slice(0, 10) + "T00:00:00");
  const end = new Date(todayISO() + "T00:00:00");
  return Math.max(0, Math.floor((end.getTime() - start.getTime()) / 86400000));
}

function bucket(days: number) {
  if (days <= 30) return "0-30";
  if (days <= 60) return "31-60";
  if (days <= 90) return "61-90";
  return "90+";
}

export function AccountOutstandingDesk({ store }: { store: unknown }) {
  const docs = list(store, "gstDocs");
  const repairs = list(store, "repairJobs");
  const parties = list(store, "accountParties");
  const billWise = [
    ...docs.filter((doc) => s(doc.status) === "posted" && n(doc.unpaid) > 0).map((doc) => ({ bill: s(doc.number), party: s(doc.partyName), date: s(doc.date), due: n(doc.unpaid), age: ageDays(s(doc.date)) })),
    ...repairs.filter((row) => s(row.status) !== "cancelled" && s(row.status) !== "delivered").map((row) => ({ bill: s(row.number), party: s(row.memberName), date: s(row.createdAt).slice(0, 10), due: Math.max(0, n(row.amount) - n(row.advance)), age: ageDays(s(row.createdAt)) })),
  ];

  return (
    <div className="grid min-w-0 gap-4 xl:grid-cols-2">
      <Panel title="Bill-wise outstanding">
        {billWise.length === 0 ? <Empty>Unpaid GST bills and open repairs appear here.</Empty> : (
          <DenseTable headers={["Bill", "Party", "Date", "Due", "Age"]}>
            {billWise.map((row) => (
              <DenseRow key={row.bill}>
                <td className={dtd}>{row.bill}</td>
                <td className={dtx}>{row.party}</td>
                <td className={dtx}>{row.date}</td>
                <td className={dtd}>{num(row.due, 2)}</td>
                <td className={dtx}>{row.age} days {bucket(row.age)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        )}
      </Panel>
      <Panel title="Age-wise outstanding">
        <DenseTable headers={["Bucket", "Bills", "Due"]}>
          {["0-30", "31-60", "61-90", "90+"].map((name) => {
            const rows = billWise.filter((row) => bucket(row.age) === name);
            return (
              <DenseRow key={name}>
                <td className={dtx}>{name}</td>
                <td className={dtd}>{rows.length}</td>
                <td className={dtd}>{num(rows.reduce((sum, row) => sum + row.due, 0), 2)}</td>
              </DenseRow>
            );
          })}
        </DenseTable>
      </Panel>
      <Panel title="Party balances">
        <DenseTable headers={["Party", "Amount", "Gold", "Silver"]}>
          {parties.map((party) => (
            <DenseRow key={s(party.id)}>
              <td className={dtx}>{s(party.name)}</td>
              <td className={dtd}>{num(n(party.amountDue), 2)}</td>
              <td className={dtd}>{num(n(party.fineGold), 3)}</td>
              <td className={dtd}>{num(n(party.fineSilver), 3)}</td>
            </DenseRow>
          ))}
        </DenseTable>
      </Panel>
    </div>
  );
}

export function AccountSetupDesk({ store, busy, exec }: { store: unknown; busy: boolean; exec: Exec }) {
  const groups = list(store, "accountGroups");
  const parties = list(store, "accountParties");
  const subs = list(store, "subAccounts");
  const subEntries = list(store, "subAccountEntries");
  const currencies = list(store, "currencies");
  const currencyBooks = list(store, "currencyBooks");
  const [groupName, setGroupName] = useState("");
  const [groupParent, setGroupParent] = useState("");
  const [groupNature, setGroupNature] = useState("asset");
  const [editGroupId, setEditGroupId] = useState("");
  const [mergeGroupId, setMergeGroupId] = useState("");
  const [partyId, setPartyId] = useState("");
  const [subName, setSubName] = useState("");
  const [subId, setSubId] = useState("");
  const [subAmount, setSubAmount] = useState(100);
  const [currencyCode, setCurrencyCode] = useState("USD");
  const [currencyRate, setCurrencyRate] = useState(83);
  const [currencyAmount, setCurrencyAmount] = useState(10);

  return (
    <div className="grid min-w-0 gap-4 xl:grid-cols-2">
      <Panel title="Save account group">
        <div className="mb-3 grid gap-2 sm:grid-cols-2">
          <Field label="Name"><Input value={groupName} onChange={(e) => setGroupName(e.target.value)} /></Field>
          <Field label="Parent">
            <Select value={groupParent} onChange={(e) => setGroupParent(e.target.value)}>
              <option value="">Top level</option>
              {groups.map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.name)}</option>)}
            </Select>
          </Field>
          <Field label="Nature">
            <Select value={groupNature} onChange={(e) => setGroupNature(e.target.value)}>
              <option value="asset">Asset</option>
              <option value="liability">Liability</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </Select>
          </Field>
          <div className="flex items-end">
            <Button disabled={busy || !groupName.trim()} onClick={() => exec(editGroupId ? "update_master" : "save_account_group", { kind: "accountGroup", id: editGroupId, name: groupName, parentId: groupParent, nature: groupNature }, editGroupId ? "Group updated" : "Group saved")}>{editGroupId ? "Update group" : "Save group"}</Button>
          </div>
        </div>
        <div className="mb-3 flex flex-wrap gap-2">
          <Button type="button" variant="ghost" disabled={busy || !editGroupId} onClick={() => exec("delete_master", { kind: "accountGroup", id: editGroupId }, "Group deleted")}>Delete group</Button>
          <Select value={mergeGroupId} onChange={(e) => setMergeGroupId(e.target.value)}>
            <option value="">Merge into</option>
            {groups.map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.name)}</option>)}
          </Select>
          <Button type="button" variant="ghost" disabled={busy || !editGroupId || !mergeGroupId} onClick={() => exec("merge_master", { kind: "accountGroup", id: editGroupId, intoId: mergeGroupId }, "Groups merged")}>Merge group</Button>
        </div>
        {groups.length === 0 ? <Empty>Save an account group, then put that group on a party.</Empty> : (
          <DenseTable headers={["Group", "Parent", "Nature"]}>
            {groups.map((row) => (
              <DenseRow key={s(row.id)} selected={s(row.id) === editGroupId} onClick={() => { setEditGroupId(s(row.id)); setGroupName(s(row.name)); setGroupParent(s(row.parentId)); setGroupNature(s(row.nature, "asset")); }}>
                <td className={dtx}>{s(row.name)}</td>
                <td className={dtx}>{s(groups.find((parent) => parent.id === row.parentId)?.name, "Top")}</td>
                <td className={dtx}>{s(row.nature)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        )}
      </Panel>
      <Panel title="Sub accounts">
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="Party">
            <Select value={partyId} onChange={(e) => setPartyId(e.target.value)}>
              <option value="">Choose party</option>
              {parties.map((party) => <option key={s(party.id)} value={s(party.id)}>{s(party.name)}</option>)}
            </Select>
          </Field>
          <Field label="Name"><Input value={subName} onChange={(e) => setSubName(e.target.value)} /></Field>
        </div>
        <Button className="mt-3" disabled={busy || !partyId || !subName.trim()} onClick={() => exec("save_sub_account", { partyId, name: subName }, "Sub account saved")}>Save sub account</Button>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Field label="Sub account">
            <Select value={subId} onChange={(e) => setSubId(e.target.value)}>
              <option value="">Choose</option>
              {subs.map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.name)} {s(row.partyName)}</option>)}
            </Select>
          </Field>
          <Field label="Amount"><Input type="number" value={subAmount} onChange={(e) => setSubAmount(Number(e.target.value))} /></Field>
        </div>
        <Button className="mt-3" disabled={busy || !subId} onClick={() => exec("post_sub_account", { id: subId, amount: subAmount, date: todayISO() }, "Sub account posted")}>Post amount</Button>
        <div className="mt-3">
          <DenseTable headers={["Sub account", "Party", "Balance"]}>
            {subs.map((row) => (
              <DenseRow key={s(row.id)}>
                <td className={dtx}>{s(row.name)}</td>
                <td className={dtx}>{s(row.partyName)}</td>
                <td className={dtd}>{num(n(row.balance), 2)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
        <div className="mt-3">
          <DenseTable headers={["Sub account", "Amount", "Date"]}>
            {subEntries.map((row) => (
              <DenseRow key={s(row.id)}>
                <td className={dtx}>{s(row.name, s(row.subName))}</td>
                <td className={dtd}>{num(n(row.amount), 2)}</td>
                <td className={dtx}>{s(row.date)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      </Panel>
      <Panel title="Currency">
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="Code"><Input value={currencyCode} onChange={(e) => setCurrencyCode(e.target.value)} /></Field>
          <Field label="Rate"><Input type="number" step="0.0001" value={currencyRate} onChange={(e) => setCurrencyRate(Number(e.target.value))} /></Field>
          <Field label="Amount"><Input type="number" value={currencyAmount} onChange={(e) => setCurrencyAmount(Number(e.target.value))} /></Field>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button disabled={busy || !currencyCode.trim()} onClick={() => exec("save_currency", { code: currencyCode, name: currencyCode, rate: currencyRate }, "Currency saved")}>Save currency</Button>
          <Button variant="ghost" disabled={busy || !currencyCode.trim()} onClick={() => exec("post_currency", { code: currencyCode, amount: currencyAmount, date: todayISO() }, "Currency entry posted")}>Post currency</Button>
        </div>
        <div className="mt-3">
          <DenseTable headers={["Code", "Name", "Rate"]}>
            {currencies.map((row) => <DenseRow key={s(row.id)}><td className={dtx}>{s(row.code)}</td><td className={dtx}>{s(row.name)}</td><td className={dtd}>{num(n(row.rate), 4)}</td></DenseRow>)}
          </DenseTable>
        </div>
        <div className="mt-3">
          <DenseTable headers={["Code", "Amount", "Rate", "Rupees", "Date"]}>
            {currencyBooks.map((row) => (
              <DenseRow key={s(row.id)}>
                <td className={dtx}>{s(row.code)}</td>
                <td className={dtd}>{num(n(row.amount), 2)}</td>
                <td className={dtd}>{num(n(row.rate), 4)}</td>
                <td className={dtd}>{inr(n(row.rupees))}</td>
                <td className={dtx}>{s(row.date)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      </Panel>
    </div>
  );
}

export function BankReconcileDesk({ store, busy, exec }: { store: unknown; busy: boolean; exec: Exec }) {
  const reconciles = list(store, "bankReconciles");
  const [statementBalance, setStatementBalance] = useState(0);
  return (
    <Panel title="Bank reconciliation">
      <Field label="Statement balance"><Input type="number" step="0.01" value={statementBalance} onChange={(e) => setStatementBalance(Number(e.target.value))} /></Field>
      <Button className="mt-3" disabled={busy} onClick={() => exec("reconcile_bank", { statementBalance, date: todayISO() }, "Bank reconciled")}>Reconcile bank</Button>
      <div className="mt-3">
        {reconciles.length === 0 ? <Empty>Enter the statement balance to compare it with the bank book.</Empty> : (
          <DenseTable headers={["Date", "Statement", "Book", "Difference"]}>
            {reconciles.map((row) => (
              <DenseRow key={s(row.id)}>
                <td className={dtx}>{s(row.date)}</td>
                <td className={dtd}>{num(n(row.statementBalance), 2)}</td>
                <td className={dtd}>{num(n(row.bookBalance), 2)}</td>
                <td className={dtd}>{num(n(row.difference), 2)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        )}
      </div>
    </Panel>
  );
}
