"use client";

import { useState } from "react";
import { list, n, s } from "@/lib/ext";
import { inr, todayISO } from "@/lib/money";
import { Button, Empty, Field, Input, Panel, Select } from "@/components/ui";
import { Tabs } from "@/components/desk";
import { DenseRow, DenseTable, dtd, dtx } from "@/components/mfg-desk";

type View = "register" | "statement" | "balance" | "payment";

const VIEWS: { id: View; label: string }[] = [
  { id: "register", label: "Registration" },
  { id: "statement", label: "Statement" },
  { id: "balance", label: "Balance" },
  { id: "payment", label: "Online payment" },
];

function bankBook(vouchers: ReturnType<typeof list>) {
  return vouchers
    .filter((row) => s(row.book) === "bank")
    .reduce((sum, row) => {
      const kind = s(row.kind);
      const side = s(row.side);
      if (kind === "receipt" || (kind === "contra" && side === "debit")) return sum + n(row.amount);
      if (kind === "payment" || (kind === "contra" && side === "credit")) return sum - n(row.amount);
      return sum;
    }, 0);
}

export function BankDesk({
  store,
  busy,
  exec,
}: {
  store: unknown;
  busy: boolean;
  exec: (action: string, payload: Record<string, unknown>, ok: string) => void;
}) {
  const [view, setView] = useState<View>("register");
  const banks = list(store, "bankLinks");
  const statements = list(store, "bankStatements");
  const payments = list(store, "onlinePayments");
  const parties = list(store, "accountParties").filter((party) => party.active !== false && party.closed !== true);
  const vouchers = list(store, "accountVouchers");
  const settings = (store as { settings?: Record<string, unknown> })?.settings || {};
  const [bankName, setBankName] = useState("");
  const [accountNo, setAccountNo] = useState("");
  const [ifsc, setIfsc] = useState("");
  const [holder, setHolder] = useState("");
  const [bankId, setBankId] = useState("");
  const [narration, setNarration] = useState("");
  const [debit, setDebit] = useState(0);
  const [credit, setCredit] = useState(0);
  const [partyId, setPartyId] = useState("");
  const [amount, setAmount] = useState(0);
  const [utr, setUtr] = useState("");
  const selected = bankId || s(banks[0]?.id);
  const lastStatement = statements.find((row) => s(row.bankId) === selected);
  const book = bankBook(vouchers);

  return (
    <div className="mt-4 min-w-0 space-y-4">
      <Panel title="Bank connection">
        <p className="mb-3 text-sm text-[var(--muted)]">Register the bank, save statement lines, enquire the balance, and post an online payment. Cash and bank vouchers stay on Cash / bank. Sale online reference stays on the GST bill.</p>
        <Tabs tabs={VIEWS} value={view} onChange={setView} />
      </Panel>

      {view === "register" && (
        <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <Panel title="Registered banks">
            {banks.length === 0 ? <Empty>No bank is registered yet.</Empty> : (
              <DenseTable headers={["Bank", "Account", "IFSC", "Holder"]}>
                {banks.map((row) => (
                  <DenseRow key={s(row.id)} onClick={() => setBankId(s(row.id))}>
                    <td className={dtx}>{s(row.bankName)}</td>
                    <td className={dtx}>{s(row.accountNo)}</td>
                    <td className={dtx}>{s(row.ifsc)}</td>
                    <td className={dtx}>{s(row.holder)}</td>
                  </DenseRow>
                ))}
              </DenseTable>
            )}
          </Panel>
          <Panel title="Register bank">
            <div className="space-y-3">
              <Field label="Bank name"><Input value={bankName} onChange={(e) => setBankName(e.target.value)} /></Field>
              <Field label="Account number"><Input value={accountNo} onChange={(e) => setAccountNo(e.target.value)} /></Field>
              <Field label="IFSC"><Input value={ifsc} onChange={(e) => setIfsc(e.target.value)} /></Field>
              <Field label="Account holder"><Input value={holder} onChange={(e) => setHolder(e.target.value)} /></Field>
              <Button disabled={busy} onClick={() => exec("register_bank", { bankName, accountNo, ifsc, holder }, "Bank registered")}>Register bank</Button>
            </div>
          </Panel>
        </div>
      )}

      {view === "statement" && (
        <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <Panel title="Statement of account">
            {statements.length === 0 ? <Empty>No statement line yet. Save the bank statement as it arrives.</Empty> : (
              <DenseTable headers={["Date", "Narration", "Debit", "Credit", "Balance"]}>
                {statements.map((row) => (
                  <DenseRow key={s(row.id)}>
                    <td className={dtx}>{s(row.date)}</td>
                    <td className={dtx}>{s(row.narration)}</td>
                    <td className={dtd}>{n(row.debit).toFixed(2)}</td>
                    <td className={dtd}>{n(row.credit).toFixed(2)}</td>
                    <td className={dtd}>{n(row.balance).toFixed(2)}</td>
                  </DenseRow>
                ))}
              </DenseTable>
            )}
          </Panel>
          <Panel title="Save statement line">
            <div className="space-y-3">
              <Field label="Bank">
                <Select value={selected} onChange={(e) => setBankId(e.target.value)}>
                  <option value="">Choose bank</option>
                  {banks.map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.bankName)} · {s(row.accountNo)}</option>)}
                </Select>
              </Field>
              <Field label="Narration"><Input value={narration} onChange={(e) => setNarration(e.target.value)} /></Field>
              <Field label="Debit"><Input type="number" step="0.01" value={debit} onChange={(e) => setDebit(Number(e.target.value))} /></Field>
              <Field label="Credit"><Input type="number" step="0.01" value={credit} onChange={(e) => setCredit(Number(e.target.value))} /></Field>
              <Button disabled={busy || !selected} onClick={() => exec("save_bank_statement", { bankId: selected, narration, debit, credit, date: todayISO() }, "Statement line saved")}>Save statement line</Button>
            </div>
          </Panel>
        </div>
      )}

      {view === "balance" && (
        <Panel title="Balance enquiry">
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Bank">
              <Select value={selected} onChange={(e) => setBankId(e.target.value)}>
                <option value="">Choose bank</option>
                {banks.map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.bankName)}</option>)}
              </Select>
            </Field>
            <p className="self-end text-sm">Statement {lastStatement ? inr(n(lastStatement.balance)) : "none"} · Book {inr(book)}</p>
            <div className="flex items-end">
              <Button disabled={busy || !selected} onClick={() => exec("enquire_bank_balance", { bankId: selected }, "Balance enquiry saved")}>Enquire balance</Button>
            </div>
          </div>
          <p className="mt-3 text-sm text-[var(--muted)]">Last enquiry {settings.lastBankEnquiry == null ? "none" : inr(n(settings.lastBankEnquiry))}.</p>
        </Panel>
      )}

      {view === "payment" && (
        <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <Panel title="Online payments">
            {payments.length === 0 ? <Empty>No bank online payment yet.</Empty> : (
              <DenseTable headers={["No", "Party", "Amount", "Reference", "Date"]}>
                {payments.map((row) => (
                  <DenseRow key={s(row.id)}>
                    <td className={dtx}>{s(row.number)}</td>
                    <td className={dtx}>{s(row.partyName)}</td>
                    <td className={dtd}>{inr(n(row.amount))}</td>
                    <td className={dtx}>{s(row.utr)}</td>
                    <td className={dtx}>{s(row.date)}</td>
                  </DenseRow>
                ))}
              </DenseTable>
            )}
          </Panel>
          <Panel title="Post online payment">
            <div className="space-y-3">
              <Field label="Bank">
                <Select value={selected} onChange={(e) => setBankId(e.target.value)}>
                  <option value="">Choose bank</option>
                  {banks.map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.bankName)}</option>)}
                </Select>
              </Field>
              <Field label="Party">
                <Select value={partyId} onChange={(e) => setPartyId(e.target.value)}>
                  <option value="">No party</option>
                  {parties.map((party) => <option key={s(party.id)} value={s(party.id)}>{s(party.name)}</option>)}
                </Select>
              </Field>
              <Field label="Amount"><Input type="number" step="0.01" value={amount} onChange={(e) => setAmount(Number(e.target.value))} /></Field>
              <Field label="Payment reference"><Input value={utr} onChange={(e) => setUtr(e.target.value)} /></Field>
              <Button disabled={busy || !selected} onClick={() => exec("post_online_payment", { bankId: selected, partyId, amount, utr, date: todayISO() }, "Online payment posted")}>Post online payment</Button>
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
}
