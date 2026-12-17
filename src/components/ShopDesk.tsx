"use client";

import { useState } from "react";
import { list, n, s } from "@/lib/ext";
import { todayISO } from "@/lib/money";
import { exportCsv } from "@/lib/export";
import { Button, Empty, Field, Input, Panel, Select } from "@/components/ui";
import { DenseRow, DenseTable, dtd, dtx, num } from "@/components/mfg-desk";

type Exec = (action: string, payload: Record<string, unknown>, ok?: string) => unknown;

export function ShopDesk({ store, busy, exec }: { store: unknown; busy: boolean; exec: Exec }) {
  const settings = (store as { settings?: Record<string, unknown> })?.settings || {};
  const dayCloses = list(store, "dayCloses");
  const backups = list(store, "backupFiles");
  const reminders = list(store, "reminders");
  const todos = list(store, "todoItems");
  const messages = list(store, "messages");
  const audit = list(store, "auditLog");
  const vouchers = list(store, "accountVouchers");
  const docs = list(store, "gstDocs");
  const [companyName, setCompanyName] = useState("");
  const [freezeDate, setFreezeDate] = useState(s(settings.freezeDate));
  const [closeDate, setCloseDate] = useState(todayISO());
  const [backupName, setBackupName] = useState("");
  const [reminderTitle, setReminderTitle] = useState("");
  const [reminderParty, setReminderParty] = useState("");
  const [todoTitle, setTodoTitle] = useState("");
  const [smsTo, setSmsTo] = useState("");
  const [smsBody, setSmsBody] = useState("");
  const [smsChannel, setSmsChannel] = useState("whatsapp");
  const tallyRows = vouchers.map((row) => [s(row.at).slice(0, 10), s(row.number), s(row.partyName), s(row.side) === "debit" ? n(row.amount) : 0, s(row.side) === "credit" ? n(row.amount) : 0, n(row.fineGold), n(row.fineSilver)]);

  return (
    <div className="grid min-w-0 gap-4 xl:grid-cols-2">
      <Panel title="Company name">
        <Field label="Company name"><Input value={companyName || s(settings.name)} onChange={(e) => setCompanyName(e.target.value)} /></Field>
        <Button className="mt-3" disabled={busy} onClick={() => exec("save_company", { name: companyName || s(settings.name) }, "Company saved")}>Save company</Button>
      </Panel>
      <Panel title="Freeze date and day close">
        <Field label="Freeze date"><Input type="date" value={freezeDate} onChange={(e) => setFreezeDate(e.target.value)} /></Field>
        <Button className="mt-3" disabled={busy} onClick={() => exec("set_freeze_date", { freezeDate }, "Freeze date saved")}>Save freeze date</Button>
        <p className="mt-2 text-sm text-[var(--muted)]">Frozen through {s(settings.freezeDate, "none")}. Year close stays on the Year view.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Field label="Close date"><Input type="date" value={closeDate} onChange={(e) => setCloseDate(e.target.value)} /></Field>
          <div className="flex items-end"><Button disabled={busy || !closeDate} onClick={() => exec("close_day", { date: closeDate }, "Day closed")}>Close day</Button></div>
        </div>
        <div className="mt-3">
          {dayCloses.length === 0 ? <Empty>Close a day after cash is counted.</Empty> : (
            <DenseTable headers={["Date", "Cash close"]}>
              {dayCloses.map((row) => <DenseRow key={s(row.id)}><td className={dtx}>{s(row.date)}</td><td className={dtd}>{num(n(row.cashClose), 2)}</td></DenseRow>)}
            </DenseTable>
          )}
        </div>
      </Panel>
      <Panel title="Backup and restore">
        <Button disabled={busy} onClick={() => exec("make_backup", {}, "Backup saved")}>Make backup</Button>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Field label="Backup">
            <Select value={backupName} onChange={(e) => setBackupName(e.target.value)}>
              <option value="">Choose backup</option>
              {backups.map((row) => <option key={s(row.id)} value={s(row.name)}>{s(row.name)}</option>)}
            </Select>
          </Field>
          <div className="flex items-end"><Button variant="ghost" disabled={busy || !backupName} onClick={() => exec("restore_backup", { name: backupName }, "Backup restored")}>Restore backup</Button></div>
        </div>
        <div className="mt-3">
          {backups.length === 0 ? <Empty>Make a backup before comparing data.</Empty> : (
            <DenseTable headers={["File", "Created"]}>
              {backups.map((row) => <DenseRow key={s(row.id)}><td className={dtx}>{s(row.name)}</td><td className={dtx}>{s(row.createdAt).slice(0, 19).replace("T", " ")}</td></DenseRow>)}
            </DenseTable>
          )}
        </div>
      </Panel>
      <Panel title="Reminders and to-do">
        <Field label="Reminder"><Input value={reminderTitle} onChange={(e) => setReminderTitle(e.target.value)} /></Field>
        <Field label="Party"><Input value={reminderParty} onChange={(e) => setReminderParty(e.target.value)} /></Field>
        <Button className="mt-3" disabled={busy || !reminderTitle.trim()} onClick={() => exec("save_reminder", { title: reminderTitle, partyName: reminderParty, dueDate: todayISO() }, "Reminder saved")}>Save reminder</Button>
        <div className="mt-3">
          <DenseTable headers={["Reminder", "Party", "Due", "Done", ""]}>
            {reminders.map((row) => (
              <DenseRow key={s(row.id)}>
                <td className={dtx}>{s(row.title)}</td>
                <td className={dtx}>{s(row.partyName) || "none"}</td>
                <td className={dtx}>{s(row.dueDate)}</td>
                <td className={dtx}>{row.done ? "Yes" : "No"}</td>
                <td className={dtx}>{row.done ? "" : <Button variant="ghost" disabled={busy} onClick={() => exec("done_reminder", { id: s(row.id) }, "Reminder done")}>Done</Button>}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
        <div className="mt-3">
          <Field label="To-do"><Input value={todoTitle} onChange={(e) => setTodoTitle(e.target.value)} /></Field>
          <Button className="mt-3" disabled={busy || !todoTitle.trim()} onClick={() => exec("save_todo", { title: todoTitle }, "To-do saved")}>Save to-do</Button>
        </div>
        <div className="mt-3">
          <DenseTable headers={["To-do", "Done", ""]}>
            {todos.map((row) => (
              <DenseRow key={s(row.id)}>
                <td className={dtx}>{s(row.title)}</td>
                <td className={dtx}>{row.done ? "Yes" : "No"}</td>
                <td className={dtx}>{row.done ? "" : <Button variant="ghost" disabled={busy} onClick={() => exec("done_todo", { id: s(row.id) }, "To-do done")}>Done</Button>}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      </Panel>
      <Panel title="SMS and WhatsApp">
        <Button disabled={busy} onClick={() => exec("save_message_setup", { smsSender: "ORNA", smsEnabled: true, whatsappEnabled: true }, "Message setup saved")}>Save message setup</Button>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Field label="Channel">
            <Select value={smsChannel} onChange={(e) => setSmsChannel(e.target.value)}>
              <option value="whatsapp">WhatsApp</option>
              <option value="sms">SMS</option>
            </Select>
          </Field>
          <Field label="Phone"><Input value={smsTo} onChange={(e) => setSmsTo(e.target.value)} /></Field>
          <Field label="Message"><Input value={smsBody} onChange={(e) => setSmsBody(e.target.value)} /></Field>
        </div>
        <Button className="mt-3" disabled={busy || !smsTo.trim() || !smsBody.trim()} onClick={() => exec("queue_message", { channel: smsChannel, to: smsTo, body: smsBody, relatedType: "reminder" }, "Message queued")}>Queue message</Button>
        <div className="mt-3">
          {messages.length === 0 ? <Empty>Queue a message, then mark it sent.</Empty> : (
            <DenseTable headers={["Channel", "To", "Message", "Status", ""]}>
              {messages.slice(0, 20).map((row) => (
                <DenseRow key={s(row.id)}>
                  <td className={dtx}>{s(row.channel)}</td>
                  <td className={dtx}>{s(row.to)}</td>
                  <td className={dtx}>{s(row.body)}</td>
                  <td className={dtx}>{s(row.status)}</td>
                  <td className={dtx}>{s(row.status) === "queued" ? <Button variant="ghost" disabled={busy} onClick={() => exec("mark_message_sent", { id: s(row.id) }, "Message marked sent")}>Mark sent</Button> : ""}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}
        </div>
      </Panel>
      <Panel title="Audit trail">
        {audit.length === 0 ? <Empty>Posted actions appear in the audit trail.</Empty> : (
          <DenseTable headers={["When", "User", "Action", "Detail"]}>
            {audit.slice(0, 80).map((row) => (
              <DenseRow key={s(row.id)}>
                <td className={dtx}>{s(row.at).slice(0, 19).replace("T", " ")}</td>
                <td className={dtx}>{s(row.userName)}</td>
                <td className={dtx}>{s(row.action)}</td>
                <td className={dtx}>{s(row.detail, s(row.entityId))}</td>
              </DenseRow>
            ))}
          </DenseTable>
        )}
        <p className="mt-2 text-sm text-[var(--muted)]">Print the audit trail on Reports.</p>
      </Panel>
      <Panel title="Tally export and web export">
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={() => exportCsv("tally-vouchers.csv", ["Date", "Voucher", "Party", "Debit", "Credit", "Gold", "Silver"], tallyRows)}>Export Tally CSV</Button>
          <Button
            variant="ghost"
            onClick={() => {
              const blob = new Blob([JSON.stringify({ company: settings.name, vouchers: tallyRows, docs: docs.map((doc) => ({ number: doc.number, kind: doc.kind, total: doc.grandTotal })) }, null, 2)], { type: "application/json" });
              const url = URL.createObjectURL(blob);
              const link = document.createElement("a");
              link.href = url;
              link.download = "ornaerp-web-export.json";
              link.click();
              URL.revokeObjectURL(url);
            }}
          >
            Export web file
          </Button>
        </div>
      </Panel>
    </div>
  );
}
