"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useStore } from "@/lib/client";
import { deptSequence, list, n, s, useDo, type Rec } from "@/lib/ext";
import { normalizeMainMasters } from "@/lib/main-masters";
import { lotRaw, lowStockRaws } from "@/lib/material-stock";
import { Badge, Button, Empty, Field, Input, PageHeader, Panel, Select, Stat, Textarea } from "@/components/ui";
import { Notice, Tabs } from "@/components/desk";
import { DenseRow, DenseTable, dtd, dtx, num, sumField } from "@/components/mfg-desk";
import { DeskGuide } from "@/components/DeskGuide";
import { MaterialStockDesk } from "@/components/MaterialStockDesk";
import { MaterialBatchDesk } from "@/components/MaterialBatchDesk";
import { MaterialRegisterDesk } from "@/components/MaterialRegisterDesk";
import { StockJournalDesk } from "@/components/StockJournalDesk";

type Tab = "stock" | "batch" | "register" | "journal" | "ledger" | "dust" | "inout" | "req" | "recon" | "slab" | "cert";

const TABS: { id: Tab; label: string }[] = [
  { id: "stock", label: "Stock as on" },
  { id: "batch", label: "Lot-wise / merge" },
  { id: "register", label: "Register / lot ledger" },
  { id: "journal", label: "Stock journal" },
  { id: "slab", label: "Slabwise" },
  { id: "cert", label: "Cert history" },
  { id: "ledger", label: "Stock ledger" },
  { id: "req", label: "Requisition" },
  { id: "dust", label: "Dust / recovery" },
  { id: "recon", label: "Reconciliation" },
  { id: "inout", label: "Dept in-out weight" },
];

function MaterialInner() {
  const params = useSearchParams();
  const initial = (params.get("tab") as Tab) || "stock";
  const { store, loading, error, run } = useStore();
  const { msg, busy, exec } = useDo(run);
  const [tab, setTab] = useState<Tab>(TABS.some((t) => t.id === initial) ? initial : "stock");

  useEffect(() => {
    const t = params.get("tab") as Tab | null;
    if (t && TABS.some((x) => x.id === t)) setTab(t);
  }, [params]);

  const [txnLot, setTxnLot] = useState("");
  const [txnKind, setTxnKind] = useState<"in" | "out" | "transfer" | "adjust">("out");
  const [txnWt, setTxnWt] = useState("");
  const [txnQty, setTxnQty] = useState("");
  const [txnTo, setTxnTo] = useState("");
  const [txnSite, setTxnSite] = useState("");
  const [txnNote, setTxnNote] = useState("");

  const [dustDept, setDustDept] = useState("");
  const [dustGrams, setDustGrams] = useState("");
  const [dustNote, setDustNote] = useState("");
  const [dustCollector, setDustCollector] = useState("");
  const [pureGrams, setPureGrams] = useState("");
  const [recLot, setRecLot] = useState("");

  const [reqDept, setReqDept] = useState("");
  const [reqBag, setReqBag] = useState("");
  const [reqLot, setReqLot] = useState("");
  const [reqName, setReqName] = useState("");
  const [reqQty, setReqQty] = useState("");
  const [reqWt, setReqWt] = useState("");
  const [reqNote, setReqNote] = useState("");

  const [reconLot, setReconLot] = useState("");
  const [reconPhys, setReconPhys] = useState(0);
  const [reconNote, setReconNote] = useState("");

  if (loading) return <Empty>Loading…</Empty>;
  if (error || !store) return <Empty>{error || "Failed"}</Empty>;

  const allLots = list(store, "materialLots");
  const lots = allLots.filter((l) => !s(l.mergedInto));
  const sites = list(store, "sites");
  const siteName = (id: string) => s(sites.find((x) => x.id === id)?.name, id ? "Deleted site" : "—");
  const txns = list(store, "materialTxns");
  const dust = list(store, "dustLogs");
  const movements = list(store, "bagMovements");
  const departments = deptSequence(store);
  const bags = list(store, "bags");
  const requisitions = list(store, "materialRequisitions");
  const recovery = list(store, "recoveryTxns");
  const reconciliations = list(store, "stockReconciliations");
  const collectors = list(store, "dustCollectorTypes");
  const deptName = (id: string) => s(departments.find((d) => d.id === id)?.name, id || "—");

  const mm = normalizeMainMasters(store.mainMasters);
  const metalWt = sumField(lots.filter((l) => s(l.type) === "metal" && s(l.unit) === "g"), (l) => n(l.weight));
  const stoneCt = sumField(lots.filter((l) => s(l.unit) === "ct"), (l) => n(l.weight));
  const dustWt = sumField(lots.filter((l) => s(l.type) === "dust"), (l) => n(l.weight));
  const dustLogged = sumField(dust, (l) => n(l.grams));
  const minusLots = lots.filter((l) => n(l.weight) < 0 || n(l.qty) < 0).length;
  const lowStock = lowStockRaws(store);

  const txnLotRow = (store.materialLots || []).find((l) => l.id === txnLot && !l.mergedInto);
  const txnRaw = txnLotRow ? lotRaw(mm, txnLotRow) : undefined;
  const txnUnit = txnLotRow?.unit || "g";
  const txnUsesWeight = txnRaw ? txnRaw.fields.weight : true;
  const txnUsesPcs = txnRaw ? txnRaw.fields.pieces : true;
  const lotLabel = (l: Rec) => `${s(l.code)} · ${s(lotRaw(mm, { rawMaterialId: s(l.rawMaterialId) || undefined })?.name, s(l.name))} · ${num(l.weight)} ${s(l.unit)}`;
  const txnBlocker = (() => {
    if (!txnLotRow) return "Choose a lot.";
    const w = txnWt.trim() === "" ? 0 : Number(txnWt);
    const q = txnQty.trim() === "" ? 0 : Number(txnQty);
    if (!Number.isFinite(w) || w < 0) return "Weight must be 0 or more.";
    if (!Number.isFinite(q) || q < 0) return "Pieces must be 0 or more.";
    if (txnKind === "transfer") {
      if (!txnTo && !txnSite) return "Choose the department or site to move it to.";
      const deptMoves = Boolean(txnTo) && txnTo !== txnLotRow.departmentId;
      const siteMoves = Boolean(txnSite) && txnSite !== txnLotRow.siteId;
      return deptMoves || siteMoves ? "" : "The lot is already in that department and site.";
    }
    if (txnKind === "adjust") return txnWt.trim() === "" && txnQty.trim() === "" ? "Enter the correct weight or pieces." : "";
    return w <= 0 && q <= 0 ? "Enter a weight or pieces." : "";
  })();

  const postTxn = async () => {
    if (txnBlocker) return;
    const done = await exec(
      "material_txn",
      {
        lotId: txnLot,
        kind: txnKind,
        weight: txnUsesWeight && txnKind !== "transfer" && txnWt.trim() !== "" ? Number(txnWt) : undefined,
        qty: txnUsesPcs && txnKind !== "transfer" && txnQty.trim() !== "" ? Number(txnQty) : undefined,
        toDeptId: txnKind === "transfer" || txnKind === "out" ? txnTo || undefined : undefined,
        toSiteId: txnKind === "transfer" ? txnSite || undefined : undefined,
        note: txnNote,
      },
      "Movement posted",
    );
    if (done) {
      setTxnWt("");
      setTxnQty("");
      setTxnNote("");
      setTxnTo("");
      setTxnSite("");
    }
  };

  const dustNum = dustGrams.trim() === "" ? NaN : Number(dustGrams);
  const pureNum = pureGrams.trim() === "" ? NaN : Number(pureGrams);
  const dustBlocker = !dustDept ? "Choose the department." : !(dustNum > 0) ? "Enter the dust grams." : "";
  const recoveryBlocker = dustBlocker || (!(pureNum >= 0) ? "Enter the pure grams recovered." : pureNum > dustNum ? "Pure grams cannot be more than the dust grams." : "");
  const metalLots = lots.filter((l) => s(l.type) === "metal" && s(l.unit) === "g");
  const postDust = async () => {
    if (dustBlocker) return;
    const done = await exec("record_dust", { departmentId: dustDept, grams: dustNum, note: dustNote }, "Dust recorded");
    if (done) { setDustGrams(""); setDustNote(""); }
  };
  const postRecovery = async () => {
    if (recoveryBlocker) return;
    const done = await exec("record_recovery", { departmentId: dustDept, dustCollectorTypeId: dustCollector || undefined, grams: dustNum, pureGrams: pureNum, toLotId: recLot || undefined, note: dustNote }, "Recovery posted");
    if (done) { setDustGrams(""); setPureGrams(""); setDustNote(""); }
  };
  const reqLotRow = lots.find((l) => l.id === reqLot);
  const reqQtyNum = reqQty.trim() === "" ? 0 : Number(reqQty);
  const reqWtNum = reqWt.trim() === "" ? 0 : Number(reqWt);
  const reqBlocker = !reqDept ? "Choose the department." : !reqName.trim() && !reqLotRow ? "Enter the material or choose a lot." : !Number.isFinite(reqWtNum) || reqWtNum < 0 ? "Weight cannot be below 0." : !Number.isInteger(reqQtyNum) || reqQtyNum < 0 ? "Qty must be a whole number." : reqWtNum <= 0 && reqQtyNum <= 0 ? "Enter the weight or qty needed." : "";
  const raiseRequisition = async () => {
    if (reqBlocker) return;
    const done = await exec("upsert_requisition", { requisition: { departmentId: reqDept, bagId: reqBag || undefined, lotId: reqLot || undefined, materialName: reqName, qty: reqQtyNum, weight: reqWtNum, note: reqNote } }, "Requisition raised");
    if (done) { setReqQty(""); setReqWt(""); setReqNote(""); }
  };

  const inoutByDept = departments.map((d) => {
    const rows = movements.filter((m) => m.toDeptId === d.id || m.fromDeptId === d.id);
    const inn = sumField(
      movements.filter((m) => m.toDeptId === d.id),
      (m) => n(m.inWt),
    );
    const out = sumField(
      movements.filter((m) => m.fromDeptId === d.id),
      (m) => n(m.outWt),
    );
    const loss = sumField(
      movements.filter((m) => m.fromDeptId === d.id || m.toDeptId === d.id),
      (m) => n(m.lossWt),
    );
    return { id: s(d.id), name: s(d.name), moves: rows.length, inn, out, loss };
  });

  return (
    <div>
      <PageHeader
        title="Material lots"
        subtitle="Lot stock, requisition, dust, and reconciliation. Bag metal is issued on Bags."
      />
      <DeskGuide desk="material" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Lots" value={String(lots.length)} hint={[minusLots ? `${minusLots} below zero` : "", lowStock.length ? `${lowStock.length} below minimum` : ""].filter(Boolean).join(" · ") || undefined} />
        <Stat label="Metal stock (g)" value={num(metalWt)} />
        <Stat label="Stones (ct)" value={num(stoneCt)} />
        <Stat label="Dust bins (g)" value={num(dustWt)} hint={`Logged ${num(dustLogged)}`} />
      </div>

      <div className="mt-5"><Tabs tabs={TABS} value={tab} onChange={setTab} /></div>
      <Notice msg={msg} />
      {lowStock.length && (tab === "stock" || tab === "batch") ? (
        <div className="mt-4 rounded-xl border border-[var(--warn)]/30 bg-[var(--warn-bg)] px-4 py-3">
          <p className="text-sm font-semibold text-[var(--warn)]">Below minimum stock</p>
          <ul className="mt-1.5 space-y-0.5 text-[13px] text-[var(--ink-soft)]">
            {lowStock.map((row) => (
              <li key={row.raw.id} className="tabular-nums">
                <strong className="text-[var(--ink)]">{row.raw.name}</strong>
                {row.shortWeight > 0 ? <> · holds {num(row.weight)} {row.unit}, minimum {num(row.minWeight)} {row.unit}, short <strong>{num(row.shortWeight)} {row.unit}</strong></> : null}
                {row.shortPcs > 0 ? <> · holds {num(row.qty, 0)} pcs, minimum {num(row.minPcs, 0)} pcs, short <strong>{num(row.shortPcs, 0)} pcs</strong></> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {tab === "stock" ? <MaterialStockDesk store={store} busy={busy} exec={exec} /> : null}
      {tab === "batch" ? <MaterialBatchDesk store={store} busy={busy} exec={exec} /> : null}
      {tab === "register" ? <MaterialRegisterDesk store={store} /> : null}
      {tab === "journal" ? <StockJournalDesk store={store} busy={busy} exec={exec} /> : null}

      {tab === "slab" ? (
        <div className="mt-4">
          <Panel title="Slabwise stock">
            <DenseTable headers={["Slab", "Lots", "Metal wt", "Diamond wt", "Locations"]}>
              {(() => {
                const map = new Map<string, typeof lots>();
                for (const l of lots) {
                  const key = s(l.slab, "Unslotted");
                  if (!map.has(key)) map.set(key, []);
                  map.get(key)!.push(l);
                }
                return Array.from(map.entries()).map(([slabKey, rows]) => (
                  <DenseRow key={slabKey}>
                    <td className={dtx}>{slabKey}</td>
                    <td className={dtd}>{rows.length}</td>
                    <td className={dtd}>{num(sumField(rows.filter((r) => s(r.type) === "metal"), (r) => n(r.weight)))}</td>
                    <td className={dtd}>{num(sumField(rows.filter((r) => s(r.type) === "diamond"), (r) => n(r.weight)))}</td>
                    <td className={dtx}>{Array.from(new Set(rows.map((r) => s(r.location)))).join(", ")}</td>
                  </DenseRow>
                ));
              })()}
            </DenseTable>
          </Panel>
        </div>
      ) : null}

      {tab === "cert" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Cert / batch history">
            <DenseTable headers={["Cert batch", "Lot", "Name", "Type", "Weight", "Updated", "Ledger hits"]}>
              {lots
                .filter((l) => s(l.certBatchNo))
                .map((l) => (
                  <DenseRow key={s(l.id)}>
                    <td className={dtx}>{s(l.certBatchNo)}</td>
                    <td className={dtx}>{s(l.code)}</td>
                    <td className={dtx}>{s(l.name)}</td>
                    <td className={dtx}>{s(l.type)}</td>
                    <td className={dtd}>{num(l.weight)}</td>
                    <td className={dtd}>{s(l.updatedAt)}</td>
                    <td className={dtd}>{txns.filter((t) => t.lotId === l.id).length}</td>
                  </DenseRow>
                ))}
            </DenseTable>
          </Panel>
          <DenseTable headers={["When", "Lot", "Kind", "Weight", "Note"]}>
            {txns
              .filter((t) => lots.some((l) => l.id === t.lotId && s(l.certBatchNo)))
              .map((t) => (
                <DenseRow key={s(t.id)}>
                  <td className={dtd}>{new Date(s(t.at)).toLocaleString("en-IN")}</td>
                  <td className={dtx}>{s(lots.find((l) => l.id === t.lotId)?.certBatchNo)}</td>
                  <td className={dtx}>{s(t.kind)}</td>
                  <td className={dtd}>{num(t.weight)}</td>
                  <td className={dtx}>{s(t.note)}</td>
                </DenseRow>
              ))}
          </DenseTable>
        </div>
      ) : null}

      {tab === "req" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Material requisition">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Department">
                <Select value={reqDept} onChange={(e) => setReqDept(e.target.value)}>
                  <option value="">Select</option>
                  {departments.map((d) => <option key={s(d.id)} value={s(d.id)}>{s(d.name)}</option>)}
                </Select>
              </Field>
              <Field label="Bag (optional)">
                <Select value={reqBag} onChange={(e) => setReqBag(e.target.value)}>
                  <option value="">—</option>
                  {bags.slice(0, 40).map((b) => <option key={s(b.id)} value={s(b.id)}>{s(b.bagNo)} · {s(b.styleNo)}</option>)}
                </Select>
              </Field>
              <Field label="Lot">
                <Select value={reqLot} onChange={(e) => {
                  setReqLot(e.target.value);
                  const lot = lots.find((l) => l.id === e.target.value);
                  if (lot) setReqName(s(lot.name));
                }}>
                  <option value="">No lot</option>
                  {lots.map((l) => <option key={s(l.id)} value={s(l.id)}>{lotLabel(l)}</option>)}
                </Select>
              </Field>
              <Field label="Material name"><Input value={reqName} onChange={(e) => setReqName(e.target.value)} /></Field>
              <Field label="Qty"><Input type="number" min={0} step="1" inputMode="numeric" value={reqQty} onChange={(e) => setReqQty(e.target.value)} /></Field>
              <Field label={`Weight (${s(reqLotRow?.unit, "g")})`}><Input type="number" min={0} step="0.001" inputMode="decimal" value={reqWt} onChange={(e) => setReqWt(e.target.value)} /></Field>
              <Field label="Note"><Input value={reqNote} onChange={(e) => setReqNote(e.target.value)} /></Field>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Button type="button" disabled={busy || Boolean(reqBlocker)} onClick={raiseRequisition}>Raise requisition</Button>
              {reqBlocker ? <span className="text-sm text-[var(--muted)]">{reqBlocker}</span> : null}
            </div>
          </Panel>
          <DenseTable headers={["No", "Dept", "Bag", "Material", "Qty", "Wt", "Status", ""]}>
            {requisitions.map((r) => (
              <DenseRow key={s(r.id)}>
                <td className={dtx}>{s(r.number)}</td>
                <td className={dtx}>{deptName(s(r.departmentId))}</td>
                <td className={dtx}>{s(r.bagNo) || "—"}</td>
                <td className={dtx}>{s(r.materialName)}</td>
                <td className={dtd}>{num(r.qty, 2)}</td>
                <td className={dtd}>{num(r.weight)}</td>
                <td className={dtx}><Badge tone={s(r.status) === "issued" ? "good" : s(r.status) === "cancelled" ? "default" : "warn"}>{s(r.status)}</Badge></td>
                <td className={dtx}>
                  {s(r.status) === "pending" ? (
                    <div className="flex gap-1">
                      <Button type="button" className="!px-2 !py-1 text-xs" disabled={busy} onClick={() => exec("issue_requisition", { id: s(r.id) }, `${s(r.number)} issued`)}>Issue</Button>
                      <Button type="button" variant="ghost" className="!px-2 !py-1 text-xs" disabled={busy} onClick={() => window.confirm(`Cancel ${s(r.number)}?`) && exec("cancel_requisition", { id: s(r.id) }, `${s(r.number)} cancelled`)}>Cancel</Button>
                    </div>
                  ) : null}
                </td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      ) : null}

      {tab === "recon" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Stock reconciliation">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Lot">
                <Select value={reconLot} onChange={(e) => {
                  setReconLot(e.target.value);
                  const lot = lots.find((l) => l.id === e.target.value);
                  if (lot) setReconPhys(n(lot.weight));
                }}>
                  <option value="">Select</option>
                  {lots.map((l) => <option key={s(l.id)} value={s(l.id)}>{lotLabel(l)}</option>)}
                </Select>
              </Field>
              <Field label={`Physical weight (${s(lots.find((l) => l.id === reconLot)?.unit, "g")})`}><Input type="number" min={0} step="0.001" value={reconPhys} onChange={(e) => setReconPhys(Number(e.target.value))} /></Field>
              <Field label="Note"><Input value={reconNote} onChange={(e) => setReconNote(e.target.value)} /></Field>
            </div>
            <Button
              type="button"
              className="mt-3"
              disabled={busy || !reconLot || !Number.isFinite(reconPhys) || reconPhys < 0}
              onClick={() => exec("reconcile_stock", { lotId: reconLot, physicalWeight: reconPhys, note: reconNote }, "Reconciled")}
            >
              Post reconciliation
            </Button>
          </Panel>
          <DenseTable headers={["When", "Lot", "Book", "Physical", "Variance", "Note"]}>
            {reconciliations.map((r) => (
              <DenseRow key={s(r.id)}>
                <td className={dtd}>{new Date(s(r.at)).toLocaleString("en-IN")}</td>
                <td className={dtx}>{s(allLots.find((l) => l.id === r.lotId)?.code)}</td>
                <td className={dtd}>{num(r.bookWeight)}</td>
                <td className={dtd}>{num(r.physicalWeight)}</td>
                <td className={dtd}>{num(r.variance)}</td>
                <td className={dtx}>{s(r.note)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      ) : null}

      {tab === "ledger" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Post stock movement">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Lot" hint={txnLotRow ? `Balance ${num(txnLotRow.weight)} ${txnUnit}${txnLotRow.qty ? ` · ${num(txnLotRow.qty, 0)} pcs` : ""} · ${deptName(s(txnLotRow.departmentId))}${txnLotRow.siteId ? ` · ${siteName(txnLotRow.siteId)}` : ""}` : undefined}>
                <Select value={txnLot} onChange={(e) => setTxnLot(e.target.value)}>
                  <option value="">Select</option>
                  {lots.map((l) => <option key={s(l.id)} value={s(l.id)}>{lotLabel(l)}</option>)}
                </Select>
              </Field>
              <Field label="Kind" hint={txnKind === "adjust" ? "Enter the correct balance, not the difference." : txnKind === "transfer" ? "Moves the whole lot to another department or site." : undefined}>
                <Select value={txnKind} onChange={(e) => setTxnKind(e.target.value as typeof txnKind)}>
                  <option value="in">In (add)</option>
                  <option value="out">Out (take)</option>
                  <option value="transfer">Transfer</option>
                  <option value="adjust">Adjust (set balance)</option>
                </Select>
              </Field>
              {txnKind === "transfer" ? (
                <>
                  <Field label="To department">
                    <Select value={txnTo} onChange={(e) => setTxnTo(e.target.value)}>
                      <option value="">Keep same department</option>
                      {departments.filter((d) => d.id !== txnLotRow?.departmentId).map((d) => <option key={s(d.id)} value={s(d.id)}>{s(d.name)}</option>)}
                    </Select>
                  </Field>
                  <Field label="To site / branch" hint={sites.length ? undefined : "No sites in Production masters yet."}>
                    <Select value={txnSite} disabled={!sites.length} onChange={(e) => setTxnSite(e.target.value)}>
                      <option value="">Keep same site</option>
                      {sites.filter((x) => x.id !== txnLotRow?.siteId).map((x) => <option key={s(x.id)} value={s(x.id)}>{s(x.name)}</option>)}
                    </Select>
                  </Field>
                </>
              ) : (
                <>
                  <Field label={`${txnKind === "adjust" ? "Correct weight" : "Weight"} (${txnUnit})`} hint={txnUsesWeight ? undefined : "This raw material does not track weight."}>
                    <Input type="number" min={0} step="0.001" inputMode="decimal" value={txnWt} disabled={!txnUsesWeight} onChange={(e) => setTxnWt(e.target.value)} />
                  </Field>
                  <Field label={txnKind === "adjust" ? "Correct pieces" : "Pieces"} hint={txnUsesPcs ? undefined : "This raw material does not track pieces."}>
                    <Input type="number" min={0} step="1" inputMode="numeric" value={txnQty} disabled={!txnUsesPcs} onChange={(e) => setTxnQty(e.target.value)} />
                  </Field>
                </>
              )}
              <Field label="Note"><Input value={txnNote} onChange={(e) => setTxnNote(e.target.value)} /></Field>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Button type="button" disabled={busy || Boolean(txnBlocker)} onClick={postTxn}>Post movement</Button>
              {txnBlocker && txnLot ? <span className="text-sm text-slate-500">{txnBlocker}</span> : null}
            </div>
          </Panel>
          <DenseTable headers={["When", "Lot", "Kind", "Weight", "Pcs", "From", "To", "Note"]}>
            {txns.map((t) => {
              const lot = allLots.find((l) => l.id === t.lotId);
              const place = (dept: string, site: string) => [dept ? deptName(dept) : "", site ? siteName(site) : ""].filter(Boolean).join(" · ") || "—";
              return (
                <DenseRow key={s(t.id)}>
                  <td className={dtd}>{new Date(s(t.at)).toLocaleString("en-IN")}</td>
                  <td className={dtx}>{s(lot?.code) || s(t.lotId).slice(-6)}</td>
                  <td className={dtx}><Badge tone={s(t.kind) === "out" ? "warn" : "good"}>{s(t.kind)}</Badge></td>
                  <td className={dtd}>{num(t.weight)} {s(lot?.unit)}</td>
                  <td className={dtd}>{num(t.qty, 0)}</td>
                  <td className={dtx}>{place(s(t.fromDeptId), s(t.fromSiteId))}</td>
                  <td className={dtx}>{place(s(t.toDeptId), s(t.toSiteId))}</td>
                  <td className={dtx}>{s(t.note) || "—"}</td>
                </DenseRow>
              );
            })}
          </DenseTable>
        </div>
      ) : null}

      {tab === "dust" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Record dust collection">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Department">
                <Select value={dustDept} onChange={(e) => setDustDept(e.target.value)}>
                  <option value="">Select</option>
                  {departments.map((d) => <option key={s(d.id)} value={s(d.id)}>{s(d.name)}</option>)}
                </Select>
              </Field>
              <Field label="Grams"><Input type="number" min={0} step="0.001" inputMode="decimal" value={dustGrams} onChange={(e) => setDustGrams(e.target.value)} /></Field>
              <Field label="Note"><Textarea rows={1} value={dustNote} onChange={(e) => setDustNote(e.target.value)} /></Field>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Button type="button" disabled={busy || Boolean(dustBlocker)} onClick={postDust}>Record dust</Button>
              {dustBlocker ? <span className="text-sm text-[var(--muted)]">{dustBlocker}</span> : null}
            </div>
          </Panel>
          <Panel title="Fine recovery (collector)">
            <div className="grid gap-3 md:grid-cols-4">
              <Field label="Department">
                <Select value={dustDept} onChange={(e) => setDustDept(e.target.value)}>
                  <option value="">Select</option>
                  {departments.map((d) => <option key={s(d.id)} value={s(d.id)}>{s(d.name)}</option>)}
                </Select>
              </Field>
              <Field label="Collector type">
                <Select value={dustCollector} onChange={(e) => setDustCollector(e.target.value)}>
                  <option value="">—</option>
                  {collectors.map((c) => <option key={s(c.id)} value={s(c.id)}>{s(c.name)}</option>)}
                </Select>
              </Field>
              <Field label="Dust grams"><Input type="number" min={0} step="0.001" inputMode="decimal" value={dustGrams} onChange={(e) => setDustGrams(e.target.value)} /></Field>
              <Field label="Pure grams recovered"><Input type="number" min={0} step="0.001" inputMode="decimal" value={pureGrams} onChange={(e) => setPureGrams(e.target.value)} /></Field>
              <Field label="Put pure metal into lot" hint="Optional. Leave blank to only record it.">
                <Select value={recLot} onChange={(e) => setRecLot(e.target.value)}>
                  <option value="">Do not add to a lot</option>
                  {metalLots.map((l) => <option key={s(l.id)} value={s(l.id)}>{lotLabel(l)}</option>)}
                </Select>
              </Field>
            </div>
            <p className="mt-2 text-[13px] text-[var(--ink-soft)]">The dust grams leave this department&apos;s dust lot.</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Button type="button" disabled={busy || Boolean(recoveryBlocker)} onClick={postRecovery}>Record recovery</Button>
              {recoveryBlocker ? <span className="text-sm text-[var(--muted)]">{recoveryBlocker}</span> : null}
            </div>
          </Panel>
          <DenseTable headers={["When", "Department", "Grams", "Note"]}>
            {dust.map((d) => (
              <DenseRow key={s(d.id)}>
                <td className={dtd}>{new Date(s(d.at)).toLocaleString("en-IN")}</td>
                <td className={dtx}>{deptName(s(d.departmentId))}</td>
                <td className={dtd}>{num(d.grams)}</td>
                <td className={dtx}>{s(d.note) || "—"}</td>
              </DenseRow>
            ))}
          </DenseTable>
          <DenseTable headers={["When", "Dept", "Collector", "Grams", "Pure", "Into lot", "Note"]}>
            {recovery.map((r) => (
              <DenseRow key={s(r.id)}>
                <td className={dtd}>{new Date(s(r.at)).toLocaleString("en-IN")}</td>
                <td className={dtx}>{deptName(s(r.departmentId))}</td>
                <td className={dtx}>{s(collectors.find((c) => c.id === r.dustCollectorTypeId)?.name) || "—"}</td>
                <td className={dtd}>{num(r.grams)}</td>
                <td className={dtd}>{num(r.pureGrams)}</td>
                <td className={dtx}>{s(allLots.find((l) => l.id === r.toLotId)?.code, "—")}</td>
                <td className={dtx}>{s(r.note) || "—"}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      ) : null}

      {tab === "inout" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Daily dept-wise movement summary (from bag transfers)">
            <DenseTable headers={["Department", "Moves", "In wt", "Out wt", "Loss wt"]}>
              {inoutByDept.map((r) => (
                <DenseRow key={r.id}>
                  <td className={dtx}>{r.name}</td>
                  <td className={dtd}>{r.moves}</td>
                  <td className={dtd}>{num(r.inn)}</td>
                  <td className={dtd}>{num(r.out)}</td>
                  <td className={dtd}>{num(r.loss)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          </Panel>
          <Panel title="Bag movement detail">
            <DenseTable headers={["When", "Bag", "From", "To", "In", "Out", "Loss", "Note"]} compact>
              {movements.map((m) => (
                <DenseRow key={s(m.id)}>
                  <td className={dtd}>{new Date(s(m.at)).toLocaleString("en-IN")}</td>
                  <td className={dtx}>{s(m.bagNo)}</td>
                  <td className={dtx}>{deptName(s(m.fromDeptId))}</td>
                  <td className={dtx}>{deptName(s(m.toDeptId))}</td>
                  <td className={dtd}>{num(m.inWt)}</td>
                  <td className={dtd}>{num(m.outWt)}</td>
                  <td className={dtd}>{num(m.lossWt)}</td>
                  <td className={dtx}>{s(m.note) || "—"}</td>
                </DenseRow>
              ))}
            </DenseTable>
          </Panel>
        </div>
      ) : null}
    </div>
  );
}

export default function MaterialPage() {
  return (
    <Suspense fallback={<Empty>Loading material…</Empty>}>
      <MaterialInner />
    </Suspense>
  );
}
