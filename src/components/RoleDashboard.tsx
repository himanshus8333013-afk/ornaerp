"use client";

import Link from "next/link";
import { useState } from "react";
import { list, n, s } from "@/lib/ext";
import type { StoreData } from "@/lib/types";
import { Badge, Button, Empty, Field, Input, PageHeader, Panel, Stat } from "@/components/ui";
import { Notice } from "@/components/desk";
import { DenseRow, DenseTable, dtx } from "@/components/mfg-desk";

type Exec = (action: string, payload: Record<string, unknown>, okText?: string) => Promise<unknown>;

function OrgRows({
  rows,
  busy,
  decide,
}: {
  rows: NonNullable<StoreData["platformOrgs"]>["pending"];
  busy: boolean;
  decide?: (id: string, status: "approved" | "rejected") => void;
}) {
  if (!rows.length) return <Empty>None.</Empty>;
  return (
    <DenseTable headers={decide ? ["Organisation", "Owner", "Email", "Requested", "Decision"] : ["Organisation", "Owner", "Email", "Status"]}>
      {rows.map((row) => (
        <DenseRow key={row.id}>
          <td className={dtx}>{row.orgName}</td>
          <td className={dtx}>{row.ownerName}</td>
          <td className={dtx}>{row.ownerEmail}</td>
          {decide ? <td className={dtx}>{row.requestedAt.slice(0, 10)}</td> : <td className={dtx}>{row.status}</td>}
          {decide ? (
            <td className={dtx}>
              <div className="flex flex-wrap gap-2">
                <Button type="button" disabled={busy} onClick={() => decide(row.id, "approved")}>
                  Approve
                </Button>
                <Button type="button" variant="ghost" disabled={busy} onClick={() => decide(row.id, "rejected")}>
                  Reject
                </Button>
              </div>
            </td>
          ) : null}
        </DenseRow>
      ))}
    </DenseTable>
  );
}

export function SuperAdminBoard({
  store,
  busy,
  exec,
  msg,
}: {
  store: StoreData;
  busy: boolean;
  exec: Exec;
  msg: { tone: "ok" | "err"; text: string } | null;
}) {
  const orgs = store.platformOrgs || { pending: [], approved: [], rejected: [] };
  const [note, setNote] = useState("");

  const decide = (id: string, status: "approved" | "rejected") => {
    void exec(status === "approved" ? "org_approve" : "org_reject", { id, note }, status === "approved" ? "Organisation approved" : "Organisation rejected");
  };

  return (
    <div className="min-w-0">
      <PageHeader title="Dashboard" subtitle="Approve a new organisation before its owner can sign in and set up the shop." />
      <Notice msg={msg} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Waiting" value={String(orgs.pending.length)} />
        <Stat label="Approved" value={String(orgs.approved.length)} />
        <Stat label="Rejected" value={String(orgs.rejected.length)} />
      </div>
      <Panel title="Waiting for approval" className="mt-4">
        <Field label="Note for a rejection">
          <Input value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <div className="mt-3">
          <OrgRows rows={orgs.pending} busy={busy} decide={decide} />
        </div>
      </Panel>
      <Panel title="Approved organisations" className="mt-4">
        <OrgRows rows={orgs.approved} busy={busy} />
      </Panel>
      <Panel title="Rejected requests" className="mt-4">
        <OrgRows rows={orgs.rejected} busy={busy} />
      </Panel>
    </div>
  );
}

export function RoleDashboard({ store }: { store: StoreData }) {
  const role = s(store.deskRole);
  const users = list(store, "users");
  const current = users.find((user) => s(user.id) === s(store.settings?.currentUserId));
  const bags = list(store, "bags");
  const invoices = list(store, "invoices");
  const customers = list(store, "customers");
  const pieces = list(store, "jewelryPieces");

  if (role === "cashier") {
    const openInvoices = invoices.filter((row) => s(row.status) !== "cancelled").length;
    const stock = pieces.filter((row) => s(row.status, "stock") === "stock").length;
    return (
      <div className="min-w-0">
        <PageHeader title="Dashboard" subtitle="Sales, customer trade, and books for this cashier." />
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label="Bills" value={String(openInvoices)} />
          <Stat label="Customers" value={String(customers.length)} />
          <Stat label="Pieces in stock" value={String(stock)} />
        </div>
        <Panel title="Cashier desks" className="mt-4">
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              ["/app/trade", "Customer trade"],
              ["/app/stock", "Stock and tags"],
              ["/app/jewelry", "Finished jewelry"],
              ["/app/books", "GST, girvi, books"],
            ].map(([href, label]) => (
              <Link key={href} href={href} className="rounded-lg border border-[var(--line)] px-3 py-2 text-sm hover:border-[var(--gold)]">
                {label}
              </Link>
            ))}
          </div>
        </Panel>
      </div>
    );
  }

  if (role === "karigar") {
    const departmentId = s(current?.departmentId);
    const mine = bags.filter((bag) => !departmentId || s(bag.departmentId) === departmentId);
    const open = mine.filter((bag) => s(bag.status) !== "done" && s(bag.status) !== "cancelled");
    return (
      <div className="min-w-0">
        <PageHeader title="Dashboard" subtitle="Bags and jobs for this floor member." />
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label="Open bags" value={String(open.length)} />
          <Stat label="Gross weight" value={`${n(open.reduce((sum, bag) => sum + n(bag.grossWt), 0)).toFixed(3)} g`} />
          <Stat label="Department" value={departmentId ? departmentId : "All floor"} />
        </div>
        <Panel title="Bags" className="mt-4">
          {open.length ? (
            <ul className="space-y-2 text-sm">
              {open.slice(0, 12).map((bag) => (
                <li key={s(bag.id)} className="flex items-center justify-between gap-3">
                  <span>{s(bag.bagNo)}</span>
                  <Badge>{s(bag.status)}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No open bag is sitting with this member.</Empty>
          )}
        </Panel>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/app/bags"><Button type="button">Open bags</Button></Link>
          <Link href="/app/production"><Button type="button" variant="ghost">Production jobs</Button></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-w-0">
      <PageHeader title="Dashboard" subtitle="Reports for this viewer." />
      <div className="grid gap-3 sm:grid-cols-2">
        <Stat label="Bags" value={String(bags.length)} />
        <Stat label="Bills" value={String(invoices.length)} />
      </div>
      <Panel title="Reports" className="mt-4">
        <Link href="/app/mfg-reports" className="text-sm font-medium text-[var(--accent-deep)] underline-offset-2 hover:underline">
          Open reports
        </Link>
      </Panel>
    </div>
  );
}
