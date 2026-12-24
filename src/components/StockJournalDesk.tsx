"use client";

import { useMemo, useState } from "react";
import type { MaterialLot, StoreData } from "@/lib/types";
import { normalizeMainMasters } from "@/lib/main-masters";
import { describeLot, isMetalRaw } from "@/lib/material-stock";
import { todayISO } from "@/lib/money";
import { Badge, Button, Field, Input, Panel, Select } from "@/components/ui";
import { DenseRow, DenseTable, dtd, dtx, num } from "@/components/mfg-desk";

type Exec = (action: string, payload: Record<string, unknown>, okText?: string) => Promise<unknown>;
type Line = { key: string; lotId: string; weight: string; qty: string };

let seq = 0;
const blank = (): Line => ({ key: `l${++seq}`, lotId: "", weight: "", qty: "" });
const amt = (v: string) => (v.trim() === "" ? 0 : Number(v));

export function StockJournalDesk({ store, busy, exec }: { store: StoreData; busy: boolean; exec: Exec }) {
  const mm = useMemo(() => normalizeMainMasters(store.mainMasters), [store.mainMasters]);
  const lots = useMemo(() => (store.materialLots || []).filter((l) => l.rawMaterialId && !l.mergedInto), [store.materialLots]);
  const journals = store.stockJournals || [];
  const [from, setFrom] = useState<Line[]>(() => [blank()]);
  const [to, setTo] = useState<Line[]>(() => [blank()]);
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");

  const lotOf = (id: string) => lots.find((l) => l.id === id);
  const info = (l: MaterialLot) => describeLot(mm, l);
  const label = (l: MaterialLot) => {
    const d = info(l);
    const details = [d.quality?.code, d.shape?.name, d.size?.name, d.color?.name].filter(Boolean).join(" ");
    return `${l.code} · ${d.raw?.name || l.name}${details ? ` ${details}` : ""} · ${num(l.weight)} ${l.unit}`;
  };

  const unit = lotOf(from.find((l) => l.lotId)?.lotId || "")?.unit;
  const used = new Set([...from, ...to].map((l) => l.lotId).filter(Boolean));
  const choices = (current: string) => lots.filter((l) => (l.id === current || !used.has(l.id)) && (!unit || l.unit === unit || l.id === current));

  const totals = (rows: Line[]) => rows.reduce(
    (acc, row) => {
      const lot = lotOf(row.lotId);
      if (!lot) return acc;
      const d = info(lot);
      const wt = amt(row.weight);
      acc.wt += Number.isFinite(wt) ? wt : 0;
      acc.fine += d.raw && isMetalRaw(d.raw) && Number.isFinite(wt) ? (wt * (d.purityPct || 0)) / 100 : 0;
      acc.metal = acc.metal || Boolean(d.raw && isMetalRaw(d.raw));
      return acc;
    },
    { wt: 0, fine: 0, metal: false },
  );
  const src = totals(from);
  const dst = totals(to);
  const loss = src.wt - dst.wt;
  const metal = src.metal || dst.metal;

  const blocker = (() => {
    const filled = (rows: Line[]) => rows.filter((r) => r.lotId);
    if (!filled(from).length) return "Choose at least one source lot.";
    if (!filled(to).length) return "Choose at least one target lot.";
    for (const row of [...filled(from), ...filled(to)]) {
      const lot = lotOf(row.lotId);
      if (!lot) return "A chosen lot no longer exists. Pick it again.";
      const w = amt(row.weight);
      const q = amt(row.qty);
      if (!Number.isFinite(w) || w < 0 || !Number.isFinite(q) || q < 0) return `Check the numbers on lot ${lot.code}.`;
      if (!Number.isInteger(q)) return `Pieces on lot ${lot.code} must be a whole number.`;
      if (w <= 0 && q <= 0) return `Enter a weight or pieces for lot ${lot.code}.`;
      if (lot.unit !== unit) return `Lot ${lot.code} is in ${lot.unit}; this journal is in ${unit}.`;
      const d = info(lot);
      if (d.raw && isMetalRaw(d.raw) && d.purityPct === undefined) return `Lot ${lot.code} has no metal quality. Set it on the Stock tab first.`;
    }
    if (dst.wt > src.wt + 0.0005) return `Target ${num(dst.wt)} ${unit} is more than source ${num(src.wt)} ${unit}.`;
    if (metal && dst.fine > src.fine + 0.0005) return `Target fine ${num(dst.fine)} is more than source fine ${num(src.fine)}.`;
    return "";
  })();

  const post = async () => {
    if (blocker) return;
    const pack = (rows: Line[]) => rows.filter((r) => r.lotId).map((r) => ({ lotId: r.lotId, weight: amt(r.weight), qty: amt(r.qty) }));
    const done = await exec("post_stock_journal", { from: pack(from), to: pack(to), date, note }, "Stock journal posted");
    if (done) {
      setFrom([blank()]);
      setTo([blank()]);
      setNote("");
    }
  };

  const cancel = async (id: string, number: string) => {
    if (!window.confirm(`Cancel ${number}? The target lots give the stock back to the source lots.`)) return;
    await exec("cancel_stock_journal", { id }, `${number} cancelled`);
  };

  const editor = (title: string, rows: Line[], set: (fn: (rows: Line[]) => Line[]) => void) => (
    <div>
      <p className="mb-1.5 text-[13px] font-semibold text-[var(--ink)]">{title}</p>
      <div className="space-y-2">
        {rows.map((row) => {
          const lot = lotOf(row.lotId);
          const raw = lot ? info(lot).raw : undefined;
          const patch = (p: Partial<Line>) => set((all) => all.map((r) => (r.key === row.key ? { ...r, ...p } : r)));
          return (
            <div key={row.key} className="grid grid-cols-[minmax(0,1fr)_96px_80px_auto] items-end gap-2">
              <Field label="Lot">
                <Select value={row.lotId} onChange={(e) => patch({ lotId: e.target.value })}>
                  <option value="">Choose lot</option>
                  {choices(row.lotId).map((l) => <option key={l.id} value={l.id}>{label(l)}</option>)}
                </Select>
              </Field>
              <Field label={`Weight${lot ? ` (${lot.unit})` : ""}`}>
                <Input type="number" inputMode="decimal" step="0.001" min={0} disabled={Boolean(raw && !raw.fields.weight)} value={row.weight} onChange={(e) => patch({ weight: e.target.value })} />
              </Field>
              <Field label="Pieces">
                <Input type="number" inputMode="numeric" step="1" min={0} disabled={Boolean(raw && !raw.fields.pieces)} value={row.qty} onChange={(e) => patch({ qty: e.target.value })} />
              </Field>
              <Button type="button" variant="quiet" disabled={rows.length === 1} onClick={() => set((all) => all.filter((r) => r.key !== row.key))} aria-label="Remove line">Remove</Button>
            </div>
          );
        })}
      </div>
      <Button type="button" variant="ghost" className="mt-2" onClick={() => set((all) => [...all, blank()])}>Add lot</Button>
    </div>
  );

  return (
    <div className="mt-4 space-y-4">
      <Panel title="Stock journal" subtitle="Convert stock from one set of lots into another, for example 24K and alloy into 22K, or re-sorting a parcel. Weight can be lost, never created. Create an empty target lot on the Stock tab first if it does not exist.">
        {lots.length < 2 ? (
          <p className="text-sm text-[var(--muted)]">You need at least two lots linked to raw materials to post a journal.</p>
        ) : (
          <>
            <div className="grid gap-5 lg:grid-cols-2">
              {editor("Take from", from, setFrom)}
              {editor("Put into", to, setTo)}
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-[160px_minmax(0,1fr)]">
              <Field label="Date"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
              <Field label="Note"><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" /></Field>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg bg-[var(--mist)] px-3 py-2 text-sm tabular-nums text-[var(--ink-soft)]">
              <span>Source <strong className="text-[var(--ink)]">{num(src.wt)} {unit || ""}</strong></span>
              <span>Target <strong className="text-[var(--ink)]">{num(dst.wt)} {unit || ""}</strong></span>
              <span>Loss <strong className={loss < -0.0005 ? "text-[var(--bad)]" : "text-[var(--ink)]"}>{num(loss)} {unit || ""}</strong></span>
              {metal ? <span>Fine {num(src.fine)} → <strong className={dst.fine > src.fine + 0.0005 ? "text-[var(--bad)]" : "text-[var(--ink)]"}>{num(dst.fine)}</strong></span> : null}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Button type="button" disabled={busy || Boolean(blocker)} onClick={post}>Post journal</Button>
              {blocker ? <span className="text-sm text-[var(--muted)]">{blocker}</span> : null}
            </div>
          </>
        )}
      </Panel>

      <Panel title="Journals">
        {journals.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">No journals yet.</p>
        ) : (
          <DenseTable headers={["No", "Date", "From", "To", "Source", "Target", "Loss", "Status", ""]}>
            {journals.map((j) => (
              <DenseRow key={j.id}>
                <td className={dtx}>{j.number}</td>
                <td className={dtx}>{j.date}</td>
                <td className={dtx}>{j.lines ? j.lines.filter((l) => l.side === "from").map((l) => `${l.lotCode} ${num(l.weight)}`).join(", ") : j.fromItem}</td>
                <td className={dtx}>{j.lines ? j.lines.filter((l) => l.side === "to").map((l) => `${l.lotCode} ${num(l.weight)}`).join(", ") : j.toItem}</td>
                <td className={dtd}>{j.lines ? `${num(j.fromWt ?? j.netWt)} ${j.unit || ""}` : "—"}</td>
                <td className={dtd}>{num(j.netWt)} {j.unit || ""}</td>
                <td className={dtd}>{j.lines ? num(j.lossWt ?? 0) : "—"}</td>
                <td className={dtx}>
                  {!j.lines ? <Badge>Item note</Badge> : j.status === "cancelled" ? <Badge tone="bad">Cancelled</Badge> : <Badge tone="good">Posted</Badge>}
                </td>
                <td className={dtx}>
                  {j.lines && j.status !== "cancelled" ? <Button type="button" variant="quiet" disabled={busy} onClick={() => cancel(j.id, j.number)}>Cancel</Button> : null}
                </td>
              </DenseRow>
            ))}
          </DenseTable>
        )}
      </Panel>
    </div>
  );
}
