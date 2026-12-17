"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useStore } from "@/lib/client";
import { deptSequence, list, n, s, useDo } from "@/lib/ext";
import { todayISO, uid } from "@/lib/money";
import { Badge, Button, Empty, Field, Input, PageHeader, Panel, Select, Stat, Textarea } from "@/components/ui";
import { Notice, Tabs } from "@/components/desk";
import { DenseRow, DenseTable, dtd, dtx, num, sumField } from "@/components/mfg-desk";
import { DeskGuide } from "@/components/DeskGuide";

type Tab = "stock" | "ledger" | "dust" | "inout" | "req" | "recon" | "slab" | "cert";

const TABS: { id: Tab; label: string }[] = [
  { id: "stock", label: "Stock as on" },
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

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [type, setType] = useState<"metal" | "diamond" | "finding" | "dust" | "other">("metal");
  const [weight, setWeight] = useState(100);
  const [qty, setQty] = useState(1);
  const [unit, setUnit] = useState("g");
  const [deptId, setDeptId] = useState("");
  const [location, setLocation] = useState("Vault A");
  const [cert, setCert] = useState("");

  const [txnLot, setTxnLot] = useState("");
  const [txnKind, setTxnKind] = useState<"in" | "out" | "transfer" | "adjust">("out");
  const [txnWt, setTxnWt] = useState(1);
  const [txnQty, setTxnQty] = useState(0);
  const [txnTo, setTxnTo] = useState("");
  const [txnNote, setTxnNote] = useState("");

  const [dustDept, setDustDept] = useState("");
  const [dustGrams, setDustGrams] = useState(1);
  const [dustNote, setDustNote] = useState("");
  const [dustCollector, setDustCollector] = useState("");
  const [pureGrams, setPureGrams] = useState(0.5);

  const [reqDept, setReqDept] = useState("");
  const [reqBag, setReqBag] = useState("");
  const [reqLot, setReqLot] = useState("");
  const [reqName, setReqName] = useState("");
  const [reqQty, setReqQty] = useState(1);
  const [reqWt, setReqWt] = useState(1);
  const [reqNote, setReqNote] = useState("");

  const [reconLot, setReconLot] = useState("");
  const [reconPhys, setReconPhys] = useState(0);
  const [reconNote, setReconNote] = useState("");
  const [slab, setSlab] = useState("");

  if (loading) return <Empty>Loading…</Empty>;
  if (error || !store) return <Empty>{error || "Failed"}</Empty>;

  const lots = list(store, "materialLots");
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

  const metalWt = sumField(lots.filter((l) => s(l.type) === "metal"), (l) => n(l.weight));
  const dustWt = sumField(lots.filter((l) => s(l.type) === "dust"), (l) => n(l.weight));
  const dustLogged = sumField(dust, (l) => n(l.grams));

  const saveLot = async () => {
    await exec(
      "upsert_material",
      {
        lot: {
          id: uid("ml"),
          code: code || `LOT-${lots.length + 1}`,
          name,
          type,
          qty,
          weight,
          unit,
          departmentId: deptId || undefined,
          location,
          certBatchNo: cert || undefined,
          updatedAt: todayISO(),
        },
      },
      "Material lot saved",
    );
    setName("");
    setCode("");
  };

  const postTxn = async () => {
    if (!txnLot) return;
    await exec(
      "material_txn",
      {
        lotId: txnLot,
        kind: txnKind,
        weight: txnWt,
        qty: txnQty,
        toDeptId: txnTo || undefined,
        fromDeptId: lots.find((l) => l.id === txnLot)?.departmentId,
        note: txnNote,
      },
      "Transaction posted",
    );
  };

  const postDust = async () => {
    if (!dustDept) return;
    await exec("record_dust", { departmentId: dustDept, grams: dustGrams, note: dustNote }, "Dust recorded");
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
        <Stat label="Lots" value={String(lots.length)} />
        <Stat label="Metal stock (g)" value={num(metalWt)} />
        <Stat label="Dust bins (g)" value={num(dustWt)} hint={`Logged ${num(dustLogged)}`} />
        <Stat label="Ledger rows" value={String(txns.length)} />
      </div>

      <div className="mt-5"><Tabs tabs={TABS} value={tab} onChange={setTab} /></div>
      <Notice msg={msg} />

      {tab === "stock" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Add material lot">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Code"><Input value={code} onChange={(e) => setCode(e.target.value)} /></Field>
              <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
              <Field label="Type">
                <Select value={type} onChange={(e) => setType(e.target.value as typeof type)}>
                  <option value="metal">Metal</option>
                  <option value="diamond">Diamond</option>
                  <option value="finding">Finding</option>
                  <option value="dust">Dust</option>
                  <option value="other">Other</option>
                </Select>
              </Field>
              <Field label="Weight"><Input type="number" step="0.001" value={weight} onChange={(e) => setWeight(Number(e.target.value))} /></Field>
              <Field label="Qty"><Input type="number" value={qty} onChange={(e) => setQty(Number(e.target.value))} /></Field>
              <Field label="Unit"><Input value={unit} onChange={(e) => setUnit(e.target.value)} /></Field>
              <Field label="Department">
                <Select value={deptId} onChange={(e) => setDeptId(e.target.value)}>
                  <option value="">—</option>
                  {departments.map((d) => <option key={s(d.id)} value={s(d.id)}>{s(d.name)}</option>)}
                </Select>
              </Field>
              <Field label="Location"><Input value={location} onChange={(e) => setLocation(e.target.value)} /></Field>
              <Field label="Cert / batch"><Input value={cert} onChange={(e) => setCert(e.target.value)} /></Field>
              <Field label="Slab"><Input value={slab} onChange={(e) => setSlab(e.target.value)} placeholder="A1 / Vault slab" /></Field>
            </div>
            <Button
              type="button"
              className="mt-3"
              disabled={busy || !name.trim()}
              onClick={async () => {
                await exec(
                  "upsert_material",
                  {
                    lot: {
                      id: uid("ml"),
                      code: code || `LOT-${lots.length + 1}`,
                      name,
                      type,
                      qty,
                      weight,
                      unit,
                      departmentId: deptId || undefined,
                      location,
                      certBatchNo: cert || undefined,
                      slab: slab || undefined,
                      updatedAt: todayISO(),
                    },
                  },
                  "Material lot saved",
                );
                setName("");
                setCode("");
                setSlab("");
              }}
            >
              Save lot
            </Button>
          </Panel>
          <DenseTable headers={["Code", "Name", "Type", "Weight", "Qty", "Unit", "Dept", "Location", "Slab", "Cert batch", "Updated"]}>
            {lots.map((l) => (
              <DenseRow key={s(l.id)}>
                <td className={dtx}>{s(l.code)}</td>
                <td className={dtx}>{s(l.name)}</td>
                <td className={dtx}><Badge>{s(l.type)}</Badge></td>
                <td className={dtd}>{num(l.weight)}</td>
                <td className={dtd}>{num(l.qty, 2)}</td>
                <td className={dtx}>{s(l.unit)}</td>
                <td className={dtx}>{deptName(s(l.departmentId))}</td>
                <td className={dtx}>{s(l.location)}</td>
                <td className={dtx}>{s(l.slab) || "—"}</td>
                <td className={dtx}>{s(l.certBatchNo) || "—"}</td>
                <td className={dtd}>{s(l.updatedAt)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      ) : null}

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
                  <option value="">Select</option>
                  {lots.map((l) => <option key={s(l.id)} value={s(l.id)}>{s(l.code)} · {s(l.name)}</option>)}
                </Select>
              </Field>
              <Field label="Material name"><Input value={reqName} onChange={(e) => setReqName(e.target.value)} /></Field>
              <Field label="Qty"><Input type="number" value={reqQty} onChange={(e) => setReqQty(Number(e.target.value))} /></Field>
              <Field label="Weight"><Input type="number" step="0.001" value={reqWt} onChange={(e) => setReqWt(Number(e.target.value))} /></Field>
              <Field label="Note"><Input value={reqNote} onChange={(e) => setReqNote(e.target.value)} /></Field>
            </div>
            <Button
              type="button"
              className="mt-3"
              disabled={busy || !reqDept || !reqName.trim()}
              onClick={() => {
                const bag = bags.find((b) => b.id === reqBag);
                exec(
                  "upsert_requisition",
                  {
                    requisition: {
                      id: uid("rq"),
                      number: "",
                      departmentId: reqDept,
                      bagId: reqBag || undefined,
                      bagNo: bag ? s(bag.bagNo) : undefined,
                      lotId: reqLot || undefined,
                      materialName: reqName,
                      qty: reqQty,
                      weight: reqWt,
                      status: "pending",
                      requestedAt: todayISO(),
                      note: reqNote,
                    },
                  },
                  "Requisition created",
                );
              }}
            >
              Raise requisition
            </Button>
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
                <td className={dtx}><Badge tone={s(r.status) === "issued" ? "good" : "warn"}>{s(r.status)}</Badge></td>
                <td className={dtx}>
                  {s(r.status) === "pending" ? (
                    <Button type="button" className="!px-2 !py-1 text-xs" disabled={busy} onClick={() => exec("issue_requisition", { id: s(r.id) }, "Issued")}>
                      Issue
                    </Button>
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
                  {lots.map((l) => <option key={s(l.id)} value={s(l.id)}>{s(l.code)} · book {num(l.weight)}</option>)}
                </Select>
              </Field>
              <Field label="Physical weight"><Input type="number" step="0.001" value={reconPhys} onChange={(e) => setReconPhys(Number(e.target.value))} /></Field>
              <Field label="Note"><Input value={reconNote} onChange={(e) => setReconNote(e.target.value)} /></Field>
            </div>
            <Button
              type="button"
              className="mt-3"
              disabled={busy || !reconLot}
              onClick={() => exec("reconcile_stock", { lotId: reconLot, physicalWeight: reconPhys, note: reconNote }, "Reconciled")}
            >
              Post reconciliation
            </Button>
          </Panel>
          <DenseTable headers={["When", "Lot", "Book", "Physical", "Variance", "Note"]}>
            {reconciliations.map((r) => (
              <DenseRow key={s(r.id)}>
                <td className={dtd}>{new Date(s(r.at)).toLocaleString("en-IN")}</td>
                <td className={dtx}>{s(lots.find((l) => l.id === r.lotId)?.code)}</td>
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
          <Panel title="Post transaction">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Lot">
                <Select value={txnLot} onChange={(e) => setTxnLot(e.target.value)}>
                  <option value="">Select</option>
                  {lots.map((l) => <option key={s(l.id)} value={s(l.id)}>{s(l.code)} · {s(l.name)}</option>)}
                </Select>
              </Field>
              <Field label="Kind">
                <Select value={txnKind} onChange={(e) => setTxnKind(e.target.value as typeof txnKind)}>
                  <option value="in">In</option>
                  <option value="out">Out</option>
                  <option value="transfer">Transfer</option>
                  <option value="adjust">Adjust</option>
                </Select>
              </Field>
              <Field label="Weight"><Input type="number" step="0.001" value={txnWt} onChange={(e) => setTxnWt(Number(e.target.value))} /></Field>
              <Field label="Qty"><Input type="number" value={txnQty} onChange={(e) => setTxnQty(Number(e.target.value))} /></Field>
              <Field label="To dept (transfer)">
                <Select value={txnTo} onChange={(e) => setTxnTo(e.target.value)}>
                  <option value="">—</option>
                  {departments.map((d) => <option key={s(d.id)} value={s(d.id)}>{s(d.name)}</option>)}
                </Select>
              </Field>
              <Field label="Note"><Input value={txnNote} onChange={(e) => setTxnNote(e.target.value)} /></Field>
            </div>
            <Button type="button" className="mt-3" disabled={busy || !txnLot} onClick={postTxn}>Post</Button>
          </Panel>
          <DenseTable headers={["When", "Lot", "Kind", "Weight", "Qty", "From", "To", "Note"]}>
            {txns.map((t) => {
              const lot = lots.find((l) => l.id === t.lotId);
              return (
                <DenseRow key={s(t.id)}>
                  <td className={dtd}>{new Date(s(t.at)).toLocaleString("en-IN")}</td>
                  <td className={dtx}>{s(lot?.code) || s(t.lotId).slice(-6)}</td>
                  <td className={dtx}><Badge tone={s(t.kind) === "out" ? "warn" : "good"}>{s(t.kind)}</Badge></td>
                  <td className={dtd}>{num(t.weight)}</td>
                  <td className={dtd}>{num(t.qty, 2)}</td>
                  <td className={dtx}>{deptName(s(t.fromDeptId))}</td>
                  <td className={dtx}>{deptName(s(t.toDeptId))}</td>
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
              <Field label="Grams"><Input type="number" step="0.001" value={dustGrams} onChange={(e) => setDustGrams(Number(e.target.value))} /></Field>
              <Field label="Note"><Textarea rows={1} value={dustNote} onChange={(e) => setDustNote(e.target.value)} /></Field>
            </div>
            <Button type="button" className="mt-3" disabled={busy || !dustDept} onClick={postDust}>Record dust</Button>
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
              <Field label="Grams"><Input type="number" step="0.001" value={dustGrams} onChange={(e) => setDustGrams(Number(e.target.value))} /></Field>
              <Field label="Pure grams"><Input type="number" step="0.001" value={pureGrams} onChange={(e) => setPureGrams(Number(e.target.value))} /></Field>
            </div>
            <Button
              type="button"
              className="mt-3"
              disabled={busy || !dustDept}
              onClick={() =>
                exec(
                  "record_recovery",
                  { departmentId: dustDept, dustCollectorTypeId: dustCollector || undefined, grams: dustGrams, pureGrams, note: dustNote },
                  "Recovery posted",
                )
              }
            >
              Record recovery
            </Button>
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
          <DenseTable headers={["When", "Dept", "Collector", "Grams", "Pure", "Note"]}>
            {recovery.map((r) => (
              <DenseRow key={s(r.id)}>
                <td className={dtd}>{new Date(s(r.at)).toLocaleString("en-IN")}</td>
                <td className={dtx}>{deptName(s(r.departmentId))}</td>
                <td className={dtx}>{s(collectors.find((c) => c.id === r.dustCollectorTypeId)?.name) || "—"}</td>
                <td className={dtd}>{num(r.grams)}</td>
                <td className={dtd}>{num(r.pureGrams)}</td>
                <td className={dtx}>{s(r.note)}</td>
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
