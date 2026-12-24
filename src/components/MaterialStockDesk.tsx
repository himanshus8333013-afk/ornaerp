"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { MaterialLot, StoreData } from "@/lib/types";
import { normalizeMainMasters, type RawMaterialType } from "@/lib/main-masters";
import { describeLot, hasMovements, isMetalRaw, lotOptions, stockableRaw, unitFor } from "@/lib/material-stock";
import { inr } from "@/lib/money";
import { Badge, Button, Empty, Field, Input, Panel, Select } from "@/components/ui";
import { DenseRow, DenseTable, dtd, dtx, num } from "@/components/mfg-desk";

type Exec = (action: string, payload: Record<string, unknown>, okText?: string) => Promise<unknown>;

const RAW_TYPE_ORDER: RawMaterialType[] = ["Metal", "Diamond", "Client Diamond", "Stone(Color Stone)", "Cubic Zirconia(Cz)", "Other Material"];

const BLANK = {
  id: "",
  rawMaterialId: "",
  qualityId: "",
  shapeId: "",
  colorId: "",
  sizeId: "",
  code: "",
  name: "",
  weight: "",
  qty: "",
  rate: "",
  departmentId: "",
  siteId: "",
  location: "Vault A",
  certBatchNo: "",
  slab: "",
  description: "",
};
type Draft = typeof BLANK;

const round3 = (v: number) => Math.round(v * 1000) / 1000;
const toNum = (v: string) => (v.trim() === "" ? 0 : Number(v));

export function MaterialStockDesk({ store, busy, exec }: { store: StoreData; busy: boolean; exec: Exec }) {
  const mm = useMemo(() => normalizeMainMasters(store.mainMasters), [store.mainMasters]);
  const lots = useMemo(() => (store.materialLots || []).filter((l) => !l.mergedInto), [store.materialLots]);
  const sites = store.sites || [];
  const siteName = (id?: string) => sites.find((x) => x.id === id)?.name || "—";
  const departments = useMemo(() => [...(store.departments || [])].sort((a, b) => (a.sequence || 0) - (b.sequence || 0)), [store.departments]);
  const deptName = (id?: string) => departments.find((d) => d.id === id)?.name || "—";

  const [draft, setDraft] = useState<Draft>(BLANK);
  const [fType, setFType] = useState("");
  const [fRaw, setFRaw] = useState("");
  const [fQuality, setFQuality] = useState("");
  const [fDept, setFDept] = useState("");
  const [fSite, setFSite] = useState("");
  const [onlyMinus, setOnlyMinus] = useState(false);

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const editing = draft.id ? lots.find((l) => l.id === draft.id) : undefined;
  const locked = Boolean(editing?.rawMaterialId && hasMovements(store, editing.id));
  const lockHint = locked ? "Locked after the first stock movement. Open a new lot to change it." : undefined;
  const moved = Boolean(editing && hasMovements(store, editing.id));
  const placeHint = moved ? "Use Transfer on the Stock ledger tab to move it." : undefined;
  const raw = mm.rawMaterials.find((r) => r.id === draft.rawMaterialId);
  const opts = raw ? lotOptions(mm, raw) : null;
  const quality = opts?.qualities.find((q) => q.id === draft.qualityId);
  const shapeChoices = opts ? (quality?.shapeIds.length ? opts.shapes.filter((x) => quality.shapeIds.includes(x.id)) : opts.shapes) : [];
  const unit = raw ? unitFor(raw) : editing?.unit || "g";
  const stockRaws = mm.rawMaterials.filter((r) => stockableRaw(r) || r.id === editing?.rawMaterialId);
  const rawGroups = RAW_TYPE_ORDER.map((t) => ({ type: t, rows: stockRaws.filter((r) => r.rawType === t) })).filter((g) => g.rows.length);

  const pickRaw = (id: string) => set({ rawMaterialId: id, qualityId: "", shapeId: "", colorId: "", sizeId: "" });
  const pickQuality = (id: string) => {
    const q = opts?.qualities.find((x) => x.id === id);
    set({ qualityId: id, shapeId: q?.shapeIds.length && !q.shapeIds.includes(draft.shapeId) ? "" : draft.shapeId });
  };

  const load = (lot: MaterialLot) =>
    setDraft({
      ...BLANK,
      id: lot.id,
      rawMaterialId: lot.rawMaterialId || "",
      qualityId: lot.qualityId || "",
      shapeId: lot.shapeId || "",
      colorId: lot.colorId || "",
      sizeId: lot.sizeId || "",
      code: lot.code,
      name: lot.name,
      rate: lot.rate ? String(lot.rate) : "",
      departmentId: lot.departmentId || "",
      siteId: lot.siteId || "",
      location: lot.location || "",
      certBatchNo: lot.certBatchNo || "",
      slab: lot.slab || "",
      description: lot.description || "",
    });

  const weightNum = toNum(draft.weight);
  const qtyNum = toNum(draft.qty);
  const rateNum = toNum(draft.rate);
  const previewWt = editing ? editing.weight : weightNum;
  const fine = raw && isMetalRaw(raw) && quality?.clarityPct !== undefined ? round3((previewWt * quality.clarityPct) / 100) : undefined;
  const value = raw?.fields.rate && rateNum > 0 ? Math.round(previewWt * rateNum * 100) / 100 : undefined;

  const blocker = (() => {
    if (!raw && !(editing && !editing.rawMaterialId)) return "Choose a raw material.";
    if (raw && isMetalRaw(raw) && raw.fields.quality && !quality) return "Choose the metal quality so the purity is known.";
    if (!editing && raw) {
      if (!Number.isFinite(weightNum) || weightNum < 0) return "Weight must be 0 or more.";
      if (!Number.isFinite(qtyNum) || qtyNum < 0 || !Number.isInteger(qtyNum)) return "Pieces must be a whole number, 0 or more.";
    }
    if (!Number.isFinite(rateNum) || rateNum < 0) return "Rate must be 0 or more.";
    return "";
  })();

  const save = async () => {
    if (blocker) return;
    const done = await exec(
      "upsert_material",
      {
        lot: {
          id: draft.id || undefined,
          rawMaterialId: draft.rawMaterialId,
          qualityId: draft.qualityId,
          shapeId: draft.shapeId,
          colorId: draft.colorId,
          sizeId: draft.sizeId,
          code: draft.code,
          name: draft.name,
          weight: editing ? undefined : weightNum,
          qty: editing ? undefined : qtyNum,
          rate: rateNum,
          departmentId: draft.departmentId,
          siteId: draft.siteId,
          location: draft.location,
          certBatchNo: draft.certBatchNo,
          slab: draft.slab,
          description: draft.description,
        },
      },
      editing ? `Lot ${editing.code} saved` : "Lot opened",
    );
    if (done) setDraft({ ...BLANK, location: draft.location, departmentId: draft.departmentId, siteId: draft.siteId });
  };

  const remove = async () => {
    if (!editing || !window.confirm(`Delete lot ${editing.code}? This cannot be undone.`)) return;
    const done = await exec("delete_material", { id: editing.id }, `Lot ${editing.code} deleted`);
    if (done) setDraft(BLANK);
  };

  const rows = lots.map((lot) => ({ lot, info: describeLot(mm, lot) }));
  const filtered = rows.filter(({ lot, info }) => {
    if (fType === "legacy" ? Boolean(info.raw) : fType && info.raw?.rawType !== fType) return false;
    if (fRaw && lot.rawMaterialId !== fRaw) return false;
    if (fQuality && lot.qualityId !== fQuality) return false;
    if (fDept && lot.departmentId !== fDept) return false;
    if (fSite && (fSite === "none" ? Boolean(lot.siteId) : lot.siteId !== fSite)) return false;
    if (onlyMinus && !(lot.weight < 0 || lot.qty < 0)) return false;
    return true;
  });
  const qualityFilterChoices = (() => {
    const pickedRaw = mm.rawMaterials.find((r) => r.id === fRaw);
    if (pickedRaw) return lotOptions(mm, pickedRaw).qualities;
    const ids = new Set(lots.map((l) => l.qualityId).filter(Boolean));
    return [...mm.metalQualities, ...mm.stoneQualities].filter((q) => ids.has(q.id));
  })();

  type Group = { key: string; raw: string; type: string; quality: string; shape: string; size: string; color: string; unit: string; lots: number; qty: number; weight: number; fine: number; value: number; metal: boolean };
  const groups = new Map<string, Group>();
  for (const { lot, info } of filtered) {
    const key = info.raw
      ? [lot.rawMaterialId, lot.qualityId, lot.shapeId, lot.sizeId, lot.colorId].join("|")
      : `legacy|${lot.type}|${lot.unit}`;
    const g = groups.get(key) || {
      key,
      raw: info.raw?.name || `Not linked (${lot.type})`,
      type: info.raw?.rawType || "Not linked",
      quality: info.quality?.code || "",
      shape: info.shape?.name || "",
      size: info.size?.name || "",
      color: info.color?.name || "",
      unit: lot.unit,
      lots: 0,
      qty: 0,
      weight: 0,
      fine: 0,
      value: 0,
      metal: info.raw ? isMetalRaw(info.raw) : false,
    };
    g.lots += 1;
    g.qty += lot.qty || 0;
    g.weight += lot.weight || 0;
    if (info.purityPct !== undefined) g.fine += (lot.weight * info.purityPct) / 100;
    g.value += (lot.rate || 0) * (lot.weight || 0);
    groups.set(key, g);
  }
  const groupRows = [...groups.values()].sort((a, b) => a.type.localeCompare(b.type) || a.raw.localeCompare(b.raw) || a.quality.localeCompare(b.quality));
  const byUnit = new Map<string, number>();
  for (const g of groupRows) byUnit.set(g.unit, round3((byUnit.get(g.unit) || 0) + g.weight));
  const totalFine = round3(groupRows.reduce((s, g) => s + g.fine, 0));
  const totalValue = Math.round(groupRows.reduce((s, g) => s + g.value, 0) * 100) / 100;
  const totalPcs = groupRows.reduce((s, g) => s + g.qty, 0);
  const totalLots = groupRows.reduce((s, g) => s + g.lots, 0);
  const weightTotals = [...byUnit.entries()].map(([u, w]) => `${num(w)} ${u}`);

  const unlinked = lots.filter((l) => !l.rawMaterialId).length;

  return (
    <div className="mt-4 space-y-4">
      <Panel
        title={editing ? `Edit lot ${editing.code}` : "Open a stock lot"}
        subtitle={editing ? "Weight and pieces change only through the Stock ledger tab, so every movement is recorded." : "Pick the raw material first. The columns it asks for come from the Raw material master."}
      >
        {stockRaws.length === 0 ? (
          <Empty hint={<>Add one in <Link className="text-[var(--accent)] underline" href="/app/mfg-masters">Production masters → Main master → Raw material</Link> and keep &quot;Keep stock&quot; on.</>}>
            No raw material keeps stock yet.
          </Empty>
        ) : (
          <>
            {editing && !editing.rawMaterialId ? (
              <p className="mb-3 rounded-lg bg-[var(--warn-bg)] px-3 py-2 text-[13px] text-[var(--warn)]">
                This lot is not linked to a raw material yet. Pick one to link it, so it counts in the stock summary and follows its minus-stock rule.
              </p>
            ) : null}
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Raw material" hint={lockHint}>
                <Select value={draft.rawMaterialId} disabled={locked} onChange={(e) => pickRaw(e.target.value)}>
                  <option value="">Choose raw material</option>
                  {rawGroups.map((g) => (
                    <optgroup key={g.type} label={g.type}>
                      {g.rows.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.code}) · {unitFor(r)}</option>)}
                    </optgroup>
                  ))}
                </Select>
              </Field>
              {raw && opts && raw.fields.quality ? (
                <Field label={isMetalRaw(raw) ? "Metal quality (purity)" : "Stone quality"} hint={lockHint}>
                  <Select value={draft.qualityId} disabled={locked} onChange={(e) => pickQuality(e.target.value)}>
                    <option value="">{opts.qualities.length ? (isMetalRaw(raw) ? "Choose quality" : "Not set") : "No quality for this material"}</option>
                    {opts.qualities.map((q) => <option key={q.id} value={q.id}>{q.code}{q.clarityPct !== undefined ? ` · ${q.clarityPct}%` : q.name !== q.code ? ` · ${q.name}` : ""}</option>)}
                  </Select>
                </Field>
              ) : null}
              {raw && opts && raw.fields.shape ? (
                <Field label="Shape">
                  <Select value={draft.shapeId} onChange={(e) => set({ shapeId: e.target.value })}>
                    <option value="">Not set</option>
                    {shapeChoices.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.code})</option>)}
                  </Select>
                </Field>
              ) : null}
              {raw && opts && raw.fields.size ? (
                <Field label="Size">
                  <Select value={draft.sizeId} onChange={(e) => set({ sizeId: e.target.value })}>
                    <option value="">Not set</option>
                    {opts.sizes.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                  </Select>
                </Field>
              ) : null}
              {raw && opts && raw.fields.color ? (
                <Field label="Colour">
                  <Select value={draft.colorId} onChange={(e) => set({ colorId: e.target.value })}>
                    <option value="">Not set</option>
                    {opts.colors.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                  </Select>
                </Field>
              ) : null}
              {(raw ? raw.fields.weight : true) ? (
                <Field label={`${editing ? "Current weight" : "Opening weight"} (${unit})`} hint={raw ? `${raw.decimals} decimals` : undefined}>
                  <Input
                    type="number"
                    inputMode="decimal"
                    step={raw ? String(1 / 10 ** raw.decimals) : "0.001"}
                    min={0}
                    value={editing ? String(editing.weight) : draft.weight}
                    readOnly={Boolean(editing)}
                    placeholder="0"
                    onChange={(e) => set({ weight: e.target.value })}
                  />
                </Field>
              ) : null}
              {(raw ? raw.fields.pieces : true) ? (
                <Field label={editing ? "Current pieces" : "Opening pieces"}>
                  <Input type="number" inputMode="numeric" step="1" min={0} value={editing ? String(editing.qty) : draft.qty} readOnly={Boolean(editing)} placeholder="0" onChange={(e) => set({ qty: e.target.value })} />
                </Field>
              ) : null}
              {raw?.fields.rate ? (
                <Field label={`Rate per ${unit} (₹)`}>
                  <Input type="number" inputMode="decimal" min={0} step="0.01" value={draft.rate} placeholder="0" onChange={(e) => set({ rate: e.target.value })} />
                </Field>
              ) : null}
              <Field label="Lot code" hint={editing ? undefined : "Left blank, the next free code is used."}>
                <Input value={draft.code} placeholder={raw ? `${raw.code.toUpperCase()}-001` : "LOT-001"} onChange={(e) => set({ code: e.target.value })} />
              </Field>
              <Field label="Lot name" hint={editing ? undefined : "Left blank, it is built from the choices above."}>
                <Input value={draft.name} onChange={(e) => set({ name: e.target.value })} />
              </Field>
              <Field label="Department" hint={placeHint}>
                <Select value={draft.departmentId} disabled={moved} onChange={(e) => set({ departmentId: e.target.value })}>
                  <option value="">Not in a department</option>
                  {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </Select>
              </Field>
              <Field label="Site / branch" hint={placeHint || (sites.length ? undefined : "Add sites in Production masters → Sites to keep stock branch-wise.")}>
                <Select value={draft.siteId} disabled={moved || !sites.length} onChange={(e) => set({ siteId: e.target.value })}>
                  <option value="">No site</option>
                  {sites.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </Select>
              </Field>
              <Field label="Location"><Input value={draft.location} onChange={(e) => set({ location: e.target.value })} /></Field>
              <Field label="Slab"><Input value={draft.slab} placeholder="A1" onChange={(e) => set({ slab: e.target.value })} /></Field>
              <Field label="Certificate or batch"><Input value={draft.certBatchNo} onChange={(e) => set({ certBatchNo: e.target.value })} /></Field>
              {raw?.fields.description ? (
                <Field label="Description"><Input value={draft.description} onChange={(e) => set({ description: e.target.value })} /></Field>
              ) : null}
            </div>
            {fine !== undefined || value !== undefined ? (
              <p className="mt-3 text-[13px] text-[var(--ink-soft)]">
                {fine !== undefined ? <>Fine metal <strong className="tabular-nums">{num(fine)} g</strong> at {quality?.clarityPct}%</> : null}
                {fine !== undefined && value !== undefined ? <span className="mx-2 text-[var(--muted)]">|</span> : null}
                {value !== undefined ? <>Stock value <strong className="tabular-nums">{inr(value)}</strong></> : null}
              </p>
            ) : null}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button type="button" disabled={busy || Boolean(blocker)} onClick={save}>{editing ? "Save changes" : "Open lot"}</Button>
              {editing ? <Button type="button" variant="ghost" onClick={() => setDraft(BLANK)}>New lot</Button> : null}
              {editing ? <Button type="button" variant="ghost" className="text-[var(--bad)]" disabled={busy} onClick={remove}>Delete lot</Button> : null}
              {blocker ? <span className="text-xs text-[var(--muted)]">{blocker}</span> : null}
            </div>
          </>
        )}
      </Panel>

      <Panel
        title="Stock by raw material"
        subtitle="Grams and carats are totalled separately. Click a lot below to edit it."
        action={unlinked ? <Badge tone="warn">{unlinked} lot{unlinked === 1 ? "" : "s"} not linked</Badge> : undefined}
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <Field label="Material type">
            <Select value={fType} onChange={(e) => { setFType(e.target.value); setFRaw(""); setFQuality(""); }}>
              <option value="">All types</option>
              {RAW_TYPE_ORDER.map((t) => <option key={t} value={t}>{t}</option>)}
              <option value="legacy">Not linked yet</option>
            </Select>
          </Field>
          <Field label="Raw material">
            <Select value={fRaw} onChange={(e) => { setFRaw(e.target.value); setFQuality(""); }}>
              <option value="">All raw materials</option>
              {mm.rawMaterials.filter((r) => !fType || r.rawType === fType).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </Select>
          </Field>
          <Field label="Quality">
            <Select value={fQuality} onChange={(e) => setFQuality(e.target.value)}>
              <option value="">All qualities</option>
              {qualityFilterChoices.map((q) => <option key={q.id} value={q.id}>{q.code}</option>)}
            </Select>
          </Field>
          <Field label="Department">
            <Select value={fDept} onChange={(e) => setFDept(e.target.value)}>
              <option value="">All departments</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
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
            <input type="checkbox" className="h-4 w-4 accent-[var(--accent)]" checked={onlyMinus} onChange={(e) => setOnlyMinus(e.target.checked)} />
            Only stock below zero
          </label>
        </div>
        <div className="mt-4">
          <DenseTable
            headers={["Type", "Raw material", "Quality", "Shape", "Size", "Colour", "Lots", "Pieces", "Weight", "Fine (g)", "Value"]}
            footer={groupRows.length ? (
              <tr>
                <td className={dtx} colSpan={6}>Total (grams and carats are never added together)</td>
                <td className={dtd}>{totalLots}</td>
                <td className={dtd}>{num(totalPcs, 0)}</td>
                <td className={dtd}>{weightTotals.map((w) => <div key={w}>{w}</div>)}</td>
                <td className={dtd}>{totalFine ? num(totalFine) : "—"}</td>
                <td className={dtd}>{totalValue ? inr(totalValue) : "—"}</td>
              </tr>
            ) : undefined}
          >
            {groupRows.map((g) => (
              <DenseRow key={g.key}>
                <td className={dtx}>{g.type === "Not linked" ? <Badge tone="warn">Not linked</Badge> : g.type}</td>
                <td className={dtx}>{g.raw}</td>
                <td className={dtx}>{g.quality || "—"}</td>
                <td className={dtx}>{g.shape || "—"}</td>
                <td className={dtx}>{g.size || "—"}</td>
                <td className={dtx}>{g.color || "—"}</td>
                <td className={dtd}>{g.lots}</td>
                <td className={`${dtd} ${g.qty < 0 ? "text-[var(--bad)]" : ""}`}>{num(g.qty, 0)}</td>
                <td className={`${dtd} ${g.weight < 0 ? "font-semibold text-[var(--bad)]" : ""}`}>{num(round3(g.weight))} {g.unit}</td>
                <td className={dtd}>{g.metal ? num(round3(g.fine)) : "—"}</td>
                <td className={dtd}>{g.value ? inr(Math.round(g.value * 100) / 100) : "—"}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      </Panel>

      <DenseTable headers={["Code", "Raw material", "Details", "Weight", "Pieces", "Rate", "Value", "Department", "Site", "Location", "Slab", "Cert / batch", "Updated"]}>
        {filtered.map(({ lot, info }) => {
          const details = [info.quality?.code, info.shape?.name, info.size?.name, info.color?.name].filter(Boolean).join(", ");
          return (
            <DenseRow key={lot.id} selected={lot.id === draft.id} onClick={() => load(lot)}>
              <td className={dtx}>{lot.code}</td>
              <td className={dtx}>{info.raw ? info.raw.name : <Badge tone="warn">Not linked</Badge>}</td>
              <td className={dtx}>{details || lot.name}</td>
              <td className={`${dtd} ${lot.weight < 0 ? "font-semibold text-[var(--bad)]" : ""}`}>{num(lot.weight)} {lot.unit}</td>
              <td className={`${dtd} ${lot.qty < 0 ? "text-[var(--bad)]" : ""}`}>{num(lot.qty, 0)}</td>
              <td className={dtd}>{lot.rate ? inr(lot.rate) : "—"}</td>
              <td className={dtd}>{lot.rate ? inr(Math.round(lot.rate * lot.weight * 100) / 100) : "—"}</td>
              <td className={dtx}>{deptName(lot.departmentId)}</td>
              <td className={dtx}>{siteName(lot.siteId)}</td>
              <td className={dtx}>{lot.location || "—"}</td>
              <td className={dtx}>{lot.slab || "—"}</td>
              <td className={dtx}>{lot.certBatchNo || "—"}</td>
              <td className={dtd}>{lot.updatedAt?.slice(0, 10)}</td>
            </DenseRow>
          );
        })}
      </DenseTable>
    </div>
  );
}
