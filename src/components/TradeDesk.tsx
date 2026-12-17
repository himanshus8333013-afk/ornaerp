"use client";

import { useState } from "react";
import { list, n, s } from "@/lib/ext";
import { todayISO } from "@/lib/money";
import { Button, Empty, Field, Input, Panel, Select } from "@/components/ui";
import { DenseRow, DenseTable, dtd, dtx, num } from "@/components/mfg-desk";

type Exec = (action: string, payload: Record<string, unknown>, ok?: string) => unknown;

export function RepairDesk({ store, busy, exec }: { store: unknown; busy: boolean; exec: Exec }) {
  const members = list(store, "tradeMembers");
  const repairs = list(store, "repairJobs");
  const [repairMember, setRepairMember] = useState("");
  const [repairDesc, setRepairDesc] = useState("");
  const [repairGross, setRepairGross] = useState(8);
  const [repairAdvance, setRepairAdvance] = useState(500);
  const [repairAmount, setRepairAmount] = useState(1500);

  return (
    <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
      <Panel title="Repair voucher">
        <div className="space-y-3">
          <Field label="Member">
            <Select value={repairMember} onChange={(e) => setRepairMember(e.target.value)}>
              <option value="">Choose member</option>
              {members.map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.name)}</option>)}
            </Select>
          </Field>
          <Field label="Description"><Input value={repairDesc} onChange={(e) => setRepairDesc(e.target.value)} /></Field>
          <Field label="Gross"><Input type="number" step="0.001" value={repairGross} onChange={(e) => setRepairGross(Number(e.target.value))} /></Field>
          <Field label="Advance"><Input type="number" value={repairAdvance} onChange={(e) => setRepairAdvance(Number(e.target.value))} /></Field>
          <Field label="Amount"><Input type="number" value={repairAmount} onChange={(e) => setRepairAmount(Number(e.target.value))} /></Field>
          <Button disabled={busy || !repairMember} onClick={() => exec("save_repair", { memberId: repairMember, description: repairDesc, grossWt: repairGross, netWt: repairGross, advance: repairAdvance, amount: repairAmount, dueDate: todayISO() }, "Repair saved")}>Save repair</Button>
        </div>
      </Panel>
      <Panel title="Repair register">
        {repairs.length === 0 ? <Empty>Save a repair for a member. The open amount stays due until the repair is delivered.</Empty> : (
          <DenseTable headers={["No", "Member", "Gross", "Advance", "Amount", "Due", "Status"]}>
            {repairs.map((row) => (
              <DenseRow key={s(row.id)}>
                <td className={dtd}>{s(row.number)}</td>
                <td className={dtx}>{s(row.memberName)}</td>
                <td className={dtd}>{num(n(row.grossWt), 3)}</td>
                <td className={dtd}>{num(n(row.advance), 2)}</td>
                <td className={dtd}>{num(n(row.amount), 2)}</td>
                <td className={dtx}>{s(row.dueDate)}</td>
                <td className={dtx}>
                  <Select disabled={busy} value={s(row.status)} onChange={(e) => exec("set_repair_status", { id: s(row.id), status: e.target.value }, "Repair status saved")}>
                    <option value="open">Open</option>
                    <option value="ready">Ready</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </Select>
                </td>
              </DenseRow>
            ))}
          </DenseTable>
        )}
      </Panel>
    </div>
  );
}

export function QuoteTermsDesk({ store, busy, exec, quoteId }: { store: unknown; busy: boolean; exec: Exec; quoteId: string }) {
  const quotes = list(store, "quotations");
  const selected = quotes.find((row) => s(row.id) === quoteId);
  const [quoteUntil, setQuoteUntil] = useState(s(selected?.validUntil, todayISO()));
  const [quoteWastage, setQuoteWastage] = useState(n(selected?.wastagePercent) || 5);
  const [quoteMaking, setQuoteMaking] = useState(n(selected?.making) || 200);

  return (
    <Panel title="Quotation terms">
      <p className="mb-3 text-sm text-[var(--muted)]">{selected ? `${s(selected.number)} valid until, wastage, and making.` : "Select a quotation first."}</p>
      <div className="grid gap-2 sm:grid-cols-3">
        <Field label="Valid until"><Input type="date" value={quoteUntil} onChange={(e) => setQuoteUntil(e.target.value)} /></Field>
        <Field label="Wastage %"><Input type="number" step="0.01" value={quoteWastage} onChange={(e) => setQuoteWastage(Number(e.target.value))} /></Field>
        <Field label="Making"><Input type="number" step="0.01" value={quoteMaking} onChange={(e) => setQuoteMaking(Number(e.target.value))} /></Field>
      </div>
      <Button className="mt-3" disabled={busy || !quoteId} onClick={() => exec("save_quote_terms", { id: quoteId, validUntil: quoteUntil, wastagePercent: quoteWastage, making: quoteMaking }, "Quotation terms saved")}>Save quotation terms</Button>
    </Panel>
  );
}
