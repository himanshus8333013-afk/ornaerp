"use client";

import { useMemo, useState } from "react";
import type { MaterialLot, StoreData } from "@/lib/types";
import { normalizeMainMasters } from "@/lib/main-masters";
import { describeLot, lotBatchRows } from "@/lib/material-stock";
import { Badge, Button, Field, Panel, Select } from "@/components/ui";
import { DenseRow, DenseTable, dtd, dtx, num } from "@/components/mfg-desk";

type Exec = (action: string, payload: Record<string, unknown>, okText?: string) => Promise<unknown>;

const mergeKey = (l: MaterialLot) =>
  [l.rawMaterialId, l.qualityId, l.shapeId, l.sizeId, l.colorId, l.unit, l.departmentId, l.siteId].map((v) => v || "").join("|");
const mergeable = (l: MaterialLot) => Boolean(l.rawMaterialId) && !l.mergedInto && l.weight >= 0 && l.qty >= 0;

export function MaterialBatchDesk({ store, busy, exec }: { store: StoreData; busy: boolean; exec: Exec }) {
  const mm = useMemo(() => normalizeMainMasters(store.mainMasters), [store.mainMasters]);
  const lots = store.materialLots || [];
  const sites = store.sites || [];
  const departments = store.departments || [];
  const siteName = (id?: string) => sites.find((x) => x.id === id)?.name || "—";
  const deptName = (id?: string) => departments.find((d) => d.id === id)?.name || "—";
  const codeOf = (id?: string) => lots.find((l) => l.id === id)?.code || "another lot";

  const [fRaw, setFRaw] = useState("");
  const [fSite, setFSite] = useState("");
  const [showMerged, setShowMerged] = useState(false);
  const [intoId, setIntoId] = useState("");
  const [picked, setPicked] = useState<string[]>([]);

  const rows = useMemo(() => lotBatchRows(store), [store]);
  const shown = rows.filter(({ lot }) => {
    if (!showMerged && lot.mergedInto) return false;
    if (fRaw && lot.rawMaterialId !== fRaw) return false;
    if (fSite && (fSite === "none" ? Boolean(lot.siteId) : lot.siteId !== fSite)) return false;
    return true;
  });

  const into = lots.find((l) => l.id === intoId);
  const keepChoices = lots.filter((l) => mergeable(l) && lots.some((o) => o.id !== l.id && mergeable(o) && mergeKey(o) === mergeKey(l) && (o.weight > 0 || o.qty > 0)));
  const partners = into ? lots.filter((l) => l.id !== into.id && mergeable(l) && mergeKey(l) === mergeKey(into) && (l.weight > 0 || l.qty > 0)) : [];
  const chosen = picked.filter((id) => partners.some((l) => l.id === id));
  const mergedWt = into ? chosen.reduce((s, id) => s + (lots.find((l) => l.id === id)?.weight || 0), into.weight) : 0;
  const mergedQty = into ? chosen.reduce((s, id) => s + (lots.find((l) => l.id === id)?.qty || 0), into.qty) : 0;

  const merge = async () => {
    if (!into || !chosen.length) return;
    const codes = chosen.map(codeOf).join(", ");
    if (!window.confirm(`Merge ${codes} into ${into.code}? The merged lots are closed and cannot be used again.`)) return;
    const done = await exec("merge_material_lots", { intoId: into.id, fromIds: chosen }, `Merged into ${into.code}`);
    if (done) setPicked([]);
  };

  const label = (l: MaterialLot) => {
    const info = describeLot(mm, l);
    const details = [info.quality?.code, info.shape?.name, info.size?.name, info.color?.name].filter(Boolean).join(" ");
    return `${l.code} · ${info.raw?.name || l.name}${details ? ` ${details}` : ""} · ${num(l.weight)} ${l.unit}`;
  };

  return (
    <div className="mt-4 space-y-4">
      <Panel title="Merge lots" subtitle="Only lots with the same raw material, quality, shape, size, colour, department, and site can be merged. Each step is written to the Stock ledger.">
        {keepChoices.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">No two open lots match yet. Lots must be identical, and in the same department and site, to merge.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <Field label="Lot to keep">
              <Select value={intoId} onChange={(e) => { setIntoId(e.target.value); setPicked([]); }}>
                <option value="">Choose lot</option>
                {keepChoices.map((l) => <option key={l.id} value={l.id}>{label(l)}</option>)}
              </Select>
            </Field>
            <div>
              <p className="mb-1.5 text-[13px] font-medium text-[var(--ink-soft)]">Lots to merge into it</p>
              {into ? (
                <div className="flex flex-wrap gap-2">
                  {partners.map((l) => (
                    <label key={l.id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--line)] px-3 py-1.5 text-sm">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-[var(--accent)]"
                        checked={chosen.includes(l.id)}
                        onChange={(e) => setPicked((p) => (e.target.checked ? [...p, l.id] : p.filter((x) => x !== l.id)))}
                      />
                      <span className="tabular-nums">{l.code} · {num(l.weight)} {l.unit}{l.qty ? ` · ${num(l.qty, 0)} pcs` : ""}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[var(--muted)]">Choose the lot to keep first.</p>
              )}
            </div>
          </div>
        )}
        {into ? (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button type="button" disabled={busy || !chosen.length} onClick={merge}>Merge {chosen.length || ""} lot{chosen.length === 1 ? "" : "s"}</Button>
            <span className="text-sm text-[var(--ink-soft)]">
              {chosen.length ? <>After merge {into.code} holds <strong className="tabular-nums">{num(mergedWt)} {into.unit}</strong>{mergedQty ? <> and <strong className="tabular-nums">{num(mergedQty, 0)} pcs</strong></> : null}. Rate becomes the weight-average.</> : "Tick at least one lot."}
            </span>
          </div>
        ) : null}
      </Panel>

      <Panel title="Lot-wise stock" subtitle="Opening, in, and out come from the Stock ledger. Count / adjust is the change made by Adjust and physical counts.">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Raw material">
            <Select value={fRaw} onChange={(e) => setFRaw(e.target.value)}>
              <option value="">All raw materials</option>
              {mm.rawMaterials.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </Select>
          </Field>
          <Field label="Site">
            <Select value={fSite} onChange={(e) => setFSite(e.target.value)}>
              <option value="">All sites</option>
              <option value="none">No site</option>
              {sites.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </Select>
          </Field>
          <label className="flex cursor-pointer items-end gap-2 pb-2 text-sm text-[var(--ink-soft)]">
            <input type="checkbox" className="h-4 w-4 accent-[var(--accent)]" checked={showMerged} onChange={(e) => setShowMerged(e.target.checked)} />
            Show merged lots
          </label>
        </div>
        <div className="mt-4">
          <DenseTable headers={["Lot", "Raw material", "Site", "Department", "Opening", "In", "Out", "Count / adjust", "Balance", "Pieces", "Status"]}>
            {shown.map(({ lot, opening, inWt, outWt, countWt }) => {
              const info = describeLot(mm, lot);
              return (
                <DenseRow key={lot.id}>
                  <td className={dtx}>{lot.code}</td>
                  <td className={dtx}>{info.raw?.name || lot.name}{info.quality ? ` · ${info.quality.code}` : ""}</td>
                  <td className={dtx}>{siteName(lot.siteId)}</td>
                  <td className={dtx}>{deptName(lot.departmentId)}</td>
                  <td className={dtd}>{num(opening)}</td>
                  <td className={dtd}>{num(inWt)}</td>
                  <td className={dtd}>{num(outWt)}</td>
                  <td className={`${dtd} ${countWt < 0 ? "text-[var(--bad)]" : ""}`}>{Math.abs(countWt) < 0.0005 ? "—" : num(countWt)}</td>
                  <td className={`${dtd} font-semibold ${lot.weight < 0 ? "text-[var(--bad)]" : ""}`}>{num(lot.weight)} {lot.unit}</td>
                  <td className={`${dtd} ${lot.qty < 0 ? "text-[var(--bad)]" : ""}`}>{num(lot.qty, 0)}</td>
                  <td className={dtx}>{lot.mergedInto ? <Badge tone="warn">Merged into {codeOf(lot.mergedInto)}</Badge> : <Badge tone="good">Open</Badge>}</td>
                </DenseRow>
              );
            })}
          </DenseTable>
        </div>
      </Panel>
    </div>
  );
}
