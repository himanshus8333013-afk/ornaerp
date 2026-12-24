"use client";

import { useMemo, useState } from "react";
import type { StoreData } from "@/lib/types";
import { normalizeMainMasters } from "@/lib/main-masters";
import { describeLot } from "@/lib/material-stock";
import { dayOf, lotLedger, stockRegister } from "@/lib/stock-register";
import { Badge, Field, Input, Panel, Select } from "@/components/ui";
import { DenseRow, DenseTable, dtd, dtx, num } from "@/components/mfg-desk";

const today = () => dayOf(new Date().toISOString());
const monthStart = () => `${today().slice(0, 8)}01`;

export function MaterialRegisterDesk({ store }: { store: StoreData }) {
  const mm = useMemo(() => normalizeMainMasters(store.mainMasters), [store.mainMasters]);
  const lots = store.materialLots || [];
  const sites = store.sites || [];
  const departments = store.departments || [];
  const siteName = (id?: string) => (id ? sites.find((x) => x.id === id)?.name || "Deleted site" : "—");
  const deptName = (id?: string) => (id ? departments.find((d) => d.id === id)?.name || "—" : "—");

  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(today);
  const [fRaw, setFRaw] = useState("");
  const [fSite, setFSite] = useState("");
  const [hideZero, setHideZero] = useState(true);
  const [lotId, setLotId] = useState("");

  const badRange = Boolean(from && to && from > to);
  const register = useMemo(() => (badRange ? [] : stockRegister(store, from, to)), [store, from, to, badRange]);
  const rows = register.filter((r) => {
    if (fRaw && r.lot.rawMaterialId !== fRaw) return false;
    if (fSite && (fSite === "none" ? Boolean(r.siteId) : r.siteId !== fSite)) return false;
    if (hideZero && [r.openingWt, r.inWt, r.outWt, r.closingWt, r.openingQty, r.inQty, r.outQty, r.closingQty].every((v) => Math.abs(v) < 0.0005)) return false;
    return true;
  });
  const totals = new Map<string, { o: number; i: number; x: number; c: number }>();
  for (const r of rows) {
    const t = totals.get(r.lot.unit) || { o: 0, i: 0, x: 0, c: 0 };
    t.o += r.openingWt; t.i += r.inWt; t.x += r.outWt; t.c += r.closingWt;
    totals.set(r.lot.unit, t);
  }
  const lot = lots.find((l) => l.id === lotId);
  const ledger = lot && !badRange ? lotLedger(store, lot, from, to) : undefined;
  const label = (id: string) => {
    const l = lots.find((x) => x.id === id);
    if (!l) return "—";
    const info = describeLot(mm, l);
    return `${info.raw?.name || l.name}${info.quality ? ` · ${info.quality.code}` : ""}`;
  };

  return (
    <div className="mt-4 space-y-4">
      <Panel title="Stock register" subtitle="Opening, in, out, and closing for the dates you pick. Closing on the To date is the stock as on that day. Click a lot for its ledger.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Field label="From"><Input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label="To (stock as on)"><Input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></Field>
          <Field label="Raw material">
            <Select value={fRaw} onChange={(e) => setFRaw(e.target.value)}>
              <option value="">All raw materials</option>
              {mm.rawMaterials.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </Select>
          </Field>
          <Field label="Site on the To date">
            <Select value={fSite} onChange={(e) => setFSite(e.target.value)}>
              <option value="">All sites</option>
              <option value="none">No site</option>
              {sites.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </Select>
          </Field>
          <label className="flex cursor-pointer items-end gap-2 pb-2 text-sm text-[var(--ink-soft)]">
            <input type="checkbox" className="h-4 w-4 accent-[var(--accent)]" checked={hideZero} onChange={(e) => setHideZero(e.target.checked)} />
            Hide lots with no stock or movement
          </label>
        </div>
        {badRange ? <p className="mt-3 text-sm text-[var(--bad)]">From date is after To date.</p> : null}
        <div className="mt-4">
          <DenseTable
            headers={["Lot", "Material", "Site", "Department", "Opening", "In", "Out", "Closing", "Opening pcs", "In pcs", "Out pcs", "Closing pcs"]}
            footer={totals.size ? (
              <>
                {[...totals.entries()].map(([unit, t]) => (
                  <tr key={unit}>
                    <td className={dtx} colSpan={4}>Total in {unit}</td>
                    <td className={dtd}>{num(t.o)}</td>
                    <td className={dtd}>{num(t.i)}</td>
                    <td className={dtd}>{num(t.x)}</td>
                    <td className={dtd}>{num(t.c)} {unit}</td>
                    <td className={dtd} colSpan={4} />
                  </tr>
                ))}
              </>
            ) : undefined}
          >
            {rows.map((r) => (
              <DenseRow key={r.lot.id} selected={r.lot.id === lotId} onClick={() => setLotId(r.lot.id)}>
                <td className={dtx}>{r.lot.code}{r.lot.mergedInto ? <span className="ml-1"><Badge tone="warn">merged</Badge></span> : null}</td>
                <td className={dtx}>{label(r.lot.id)}</td>
                <td className={dtx}>{siteName(r.siteId)}</td>
                <td className={dtx}>{deptName(r.deptId)}</td>
                <td className={dtd}>{num(r.openingWt)}</td>
                <td className={dtd}>{num(r.inWt)}</td>
                <td className={dtd}>{num(r.outWt)}</td>
                <td className={`${dtd} font-semibold ${r.closingWt < 0 ? "text-[var(--bad)]" : ""}`}>{num(r.closingWt)} {r.lot.unit}</td>
                <td className={dtd}>{num(r.openingQty, 0)}</td>
                <td className={dtd}>{num(r.inQty, 0)}</td>
                <td className={dtd}>{num(r.outQty, 0)}</td>
                <td className={dtd}>{num(r.closingQty, 0)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      </Panel>

      <Panel title="Lot ledger" subtitle="Every entry on one lot with a running balance. Adjust and physical count entries show the change they made.">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Lot">
            <Select value={lotId} onChange={(e) => setLotId(e.target.value)}>
              <option value="">Choose lot</option>
              {lots.map((l) => <option key={l.id} value={l.id}>{l.code} · {label(l.id)}{l.mergedInto ? " (merged)" : ""}</option>)}
            </Select>
          </Field>
        </div>
        {ledger ? (
          <div className="mt-4">
            <DenseTable
              headers={["Date", "Kind", "Note", "In", "Out", "Balance", "In pcs", "Out pcs", "Pcs balance", "Site", "Department"]}
              footer={
                <tr>
                  <td className={dtx} colSpan={5}>Closing on {to || "today"}</td>
                  <td className={`${dtd} font-semibold`}>{num(ledger.closingWt)} {ledger.lot.unit}</td>
                  <td className={dtd} colSpan={2} />
                  <td className={dtd}>{num(ledger.closingQty, 0)}</td>
                  <td className={dtd} colSpan={2} />
                </tr>
              }
            >
              <DenseRow>
                <td className={dtd}>{from || "Start"}</td>
                <td className={dtx} colSpan={4}>Balance brought forward</td>
                <td className={`${dtd} font-semibold`}>{num(ledger.openingWt)} {ledger.lot.unit}</td>
                <td className={dtd} colSpan={2} />
                <td className={dtd}>{num(ledger.openingQty, 0)}</td>
                <td className={dtd} colSpan={2} />
              </DenseRow>
              {ledger.rows.map((r) => (
                <DenseRow key={r.txn.id}>
                  <td className={dtd}>{r.day}</td>
                  <td className={dtx}>{r.txn.kind}</td>
                  <td className={dtx}>{r.txn.note || "—"}</td>
                  <td className={dtd}>{r.inWt ? num(r.inWt) : "—"}</td>
                  <td className={dtd}>{r.outWt ? num(r.outWt) : "—"}</td>
                  <td className={`${dtd} ${r.balWt < 0 ? "text-[var(--bad)]" : ""}`}>{num(r.balWt)}</td>
                  <td className={dtd}>{r.inQty ? num(r.inQty, 0) : "—"}</td>
                  <td className={dtd}>{r.outQty ? num(r.outQty, 0) : "—"}</td>
                  <td className={dtd}>{num(r.balQty, 0)}</td>
                  <td className={dtx}>{siteName(r.siteId)}</td>
                  <td className={dtx}>{deptName(r.deptId)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          </div>
        ) : (
          <p className="mt-3 text-sm text-[var(--muted)]">{badRange ? "Fix the dates first." : "Choose a lot, or click one in the register above."}</p>
        )}
      </Panel>
    </div>
  );
}
