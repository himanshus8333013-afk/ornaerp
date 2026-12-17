"use client";

import { useState } from "react";
import { useStore } from "@/lib/client";
import { deptSequence, list, n, s, useDo } from "@/lib/ext";
import { grams, round2, uid } from "@/lib/money";
import { Button, Empty, Field, Input, PageHeader, Panel, Select, Stat, Table } from "@/components/ui";
import { Notice, Tabs, td, tdMuted } from "@/components/desk";
import { bagTone, num } from "@/components/mfg-desk";
import { DeskGuide } from "@/components/DeskGuide";

type Tab = "designs" | "wax" | "trials" | "loss";

const TABS: { id: Tab; label: string }[] = [
  { id: "trials", label: "Weight trials" },
  { id: "loss", label: "Loss by stage" },
  { id: "wax", label: "Wax logs" },
  { id: "designs", label: "Designs / BOM" },
];

export default function ManufacturingPage() {
  const { store, loading, error, run } = useStore();
  const { msg, busy, exec } = useDo(run);
  const [tab, setTab] = useState<Tab>("trials");

  const [dCode, setDCode] = useState("");
  const [dName, setDName] = useState("");
  const [dMetal, setDMetal] = useState("gold");
  const [dWeight, setDWeight] = useState(10);
  const [bom, setBom] = useState<{ material: string; qty: number; unit: string }[]>([{ material: "Gold 14K", qty: 10, unit: "g" }]);
  const [wOrder, setWOrder] = useState("");
  const [wCreated, setWCreated] = useState(0);
  const [wConsumed, setWConsumed] = useState(0);
  const [wNote, setWNote] = useState("");
  const [tOrder, setTOrder] = useState("");
  const [tStage, setTStage] = useState("");
  const [tIn, setTIn] = useState(0);
  const [tOut, setTOut] = useState(0);

  if (loading) return <Empty>Loading…</Empty>;
  if (error || !store) return <Empty>{error || "Failed"}</Empty>;

  const departments = deptSequence(store);
  const designs = list(store, "designs");
  const orders = list(store, "mfgOrders");
  const bags = list(store, "bags");
  const waxLogs = list(store, "waxLogs");
  const trials = list(store, "weightTrials");
  const pos = list(store, "purchaseOrders");

  const openBags = bags.filter((b) => s(b.status) !== "done" && s(b.status) !== "cancelled");
  const overdue = openBags.filter((b) =>
    bagTone({ repairing: Boolean(b.repairing), unacknowledged: Boolean(b.unacknowledged), status: s(b.status), expDelDate: s(b.expDelDate) }) === "overdue",
  ).length;
  const repairing = openBags.filter((b) => b.repairing).length;

  const stageNames = Array.from(new Set([...departments.map((d) => s(d.name)), ...trials.map((t) => s(t.stage))])).filter(Boolean);
  const lossByStage = stageNames.map((stage) => {
    const rows = trials.filter((t) => s(t.stage) === stage);
    const before = rows.reduce((sum, t) => sum + n(t.inputGrams), 0);
    const loss = round2(rows.reduce((sum, t) => sum + (t.lossGrams !== undefined ? n(t.lossGrams) : Math.max(0, n(t.inputGrams) - n(t.outputGrams))), 0));
    return { stage, runs: rows.length, before, loss, pct: before > 0 ? round2((loss / before) * 100) : 0 };
  });
  const totalLoss = lossByStage.reduce((sum, r) => sum + r.loss, 0);
  const maxLoss = Math.max(0.001, ...lossByStage.map((r) => r.loss));
  const bomWeight = bom.reduce((sum, b) => sum + (b.unit === "g" ? n(b.qty) : 0), 0);

  return (
    <div>
      <PageHeader
        title="Weight trials and wax logs"
        subtitle="Stage trial, wax log, and BOM design save. Floor position is on Dashboard."
      />
      <DeskGuide desk="manufacturing" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Open bags" value={String(openBags.length)} hint={`${overdue} overdue · ${repairing} repair`} />
        <Stat label="Open POs" value={String(pos.filter((p) => s(p.status) !== "completed").length)} />
        <Stat label="Departments" value={String(departments.length)} />
        <Stat label="Metal lost" value={grams(totalLoss)} hint="from weight trials" />
      </div>

      <div className="mt-5"><Tabs tabs={TABS} value={tab} onChange={setTab} /></div>
      <Notice msg={msg} />

      {tab === "designs" ? (
        <div className="mt-4 space-y-4">
          <Panel title="New design / BOM">
            <div className="grid gap-3 md:grid-cols-4">
              <Field label="Code"><Input value={dCode} onChange={(e) => setDCode(e.target.value)} /></Field>
              <Field label="Name"><Input value={dName} onChange={(e) => setDName(e.target.value)} /></Field>
              <Field label="Metal">
                <Select value={dMetal} onChange={(e) => setDMetal(e.target.value)}>
                  <option value="gold">Gold</option>
                  <option value="silver">Silver</option>
                  <option value="platinum">Platinum</option>
                </Select>
              </Field>
              <Field label="Target wt"><Input type="number" step="0.001" value={dWeight} onChange={(e) => setDWeight(Number(e.target.value))} /></Field>
            </div>
            <div className="mt-3 space-y-2">
              {bom.map((b, i) => (
                <div key={i} className="grid grid-cols-3 gap-2">
                  <Input value={b.material} onChange={(e) => setBom((rows) => rows.map((r, j) => (j === i ? { ...r, material: e.target.value } : r)))} placeholder="Material" />
                  <Input type="number" value={b.qty} onChange={(e) => setBom((rows) => rows.map((r, j) => (j === i ? { ...r, qty: Number(e.target.value) } : r)))} />
                  <Input value={b.unit} onChange={(e) => setBom((rows) => rows.map((r, j) => (j === i ? { ...r, unit: e.target.value } : r)))} />
                </div>
              ))}
              <Button type="button" variant="ghost" onClick={() => setBom((rows) => [...rows, { material: "", qty: 0, unit: "g" }])}>Add BOM line</Button>
            </div>
            <p className="mt-2 text-xs text-[var(--muted)]">BOM metal lines (~g): {num(bomWeight)}</p>
            <Button
              type="button"
              className="mt-3"
              disabled={busy || !dName.trim()}
              onClick={() =>
                exec(
                  "upsert_design",
                  { design: { id: uid("ds"), code: dCode || `DES-${designs.length + 1}`, name: dName, metal: dMetal, targetWeight: dWeight, bom } },
                  "Design saved",
                )
              }
            >
              Save design
            </Button>
          </Panel>
          <Table headers={["Code", "Name", "Metal", "Target", "BOM lines"]}>
            {designs.map((d) => (
              <tr key={s(d.id)}>
                <td className={td}>{s(d.code)}</td>
                <td className={td}>{s(d.name)}</td>
                <td className={td}>{s(d.metal)}</td>
                <td className={td}>{num(d.targetWeight)}</td>
                <td className={tdMuted}>{Array.isArray(d.bom) ? d.bom.length : 0}</td>
              </tr>
            ))}
          </Table>
        </div>
      ) : null}

      {tab === "wax" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Record wax">
            <div className="grid gap-3 md:grid-cols-4">
              <Field label="Mfg order">
                <Select value={wOrder} onChange={(e) => setWOrder(e.target.value)}>
                  <option value="">Select</option>
                  {orders.map((o) => <option key={s(o.id)} value={s(o.id)}>{s(o.id).slice(-6)}</option>)}
                </Select>
              </Field>
              <Field label="Created g"><Input type="number" step="0.001" value={wCreated} onChange={(e) => setWCreated(Number(e.target.value))} /></Field>
              <Field label="Consumed g"><Input type="number" step="0.001" value={wConsumed} onChange={(e) => setWConsumed(Number(e.target.value))} /></Field>
              <Field label="Note"><Input value={wNote} onChange={(e) => setWNote(e.target.value)} /></Field>
            </div>
            <Button
              type="button"
              className="mt-3"
              disabled={busy || !wOrder}
              onClick={() =>
                exec(
                  "record_wax",
                  { mfgOrderId: wOrder, createdGrams: wCreated, consumedGrams: wConsumed, wastageGrams: round2(Math.max(0, wCreated - wConsumed)), note: wNote },
                  "Wax logged",
                )
              }
            >
              Save wax log
            </Button>
          </Panel>
          <Table headers={["Order", "Created", "Consumed", "Wastage", "Note"]}>
            {waxLogs.map((w) => (
              <tr key={s(w.id)}>
                <td className={td}>{s(w.mfgOrderId).slice(-6)}</td>
                <td className={td}>{num(w.createdGrams)}</td>
                <td className={td}>{num(w.consumedGrams)}</td>
                <td className={td}>{num(w.wastageGrams)}</td>
                <td className={tdMuted}>{s(w.note)}</td>
              </tr>
            ))}
          </Table>
        </div>
      ) : null}

      {tab === "trials" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Weight trial">
            <div className="grid gap-3 md:grid-cols-4">
              <Field label="Mfg order">
                <Select value={tOrder} onChange={(e) => setTOrder(e.target.value)}>
                  <option value="">Select</option>
                  {orders.map((o) => <option key={s(o.id)} value={s(o.id)}>{s(o.id).slice(-6)}</option>)}
                </Select>
              </Field>
              <Field label="Stage">
                <Select value={tStage} onChange={(e) => setTStage(e.target.value)}>
                  <option value="">Select</option>
                  {departments.map((d) => <option key={s(d.id)} value={s(d.name)}>{s(d.name)}</option>)}
                </Select>
              </Field>
              <Field label="In g"><Input type="number" step="0.001" value={tIn} onChange={(e) => setTIn(Number(e.target.value))} /></Field>
              <Field label="Out g"><Input type="number" step="0.001" value={tOut} onChange={(e) => setTOut(Number(e.target.value))} /></Field>
            </div>
            <Button
              type="button"
              className="mt-3"
              disabled={busy || !tOrder || !tStage}
              onClick={() =>
                exec("record_weight_trial", { mfgOrderId: tOrder, stage: tStage, inputGrams: tIn, outputGrams: tOut }, "Trial recorded")
              }
            >
              Save trial
            </Button>
          </Panel>
          <Table headers={["Order", "Stage", "In", "Out", "Loss"]}>
            {trials.map((t) => (
              <tr key={s(t.id)}>
                <td className={td}>{s(t.mfgOrderId).slice(-6)}</td>
                <td className={td}>{s(t.stage)}</td>
                <td className={td}>{num(t.inputGrams)}</td>
                <td className={td}>{num(t.outputGrams)}</td>
                <td className={td}>{num(t.lossGrams)}</td>
              </tr>
            ))}
          </Table>
        </div>
      ) : null}

      {tab === "loss" ? (
        <div className="mt-4">
          <Panel title="Loss by stage">
            <div className="space-y-3">
              {lossByStage.map((r) => (
                <div key={r.stage}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{r.stage}</span>
                    <span className="tabular-nums text-[var(--muted)]">{grams(r.loss)} · {r.pct}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--mist)]">
                    <div className="h-full rounded-full bg-[var(--gold)]" style={{ width: `${Math.min(100, (r.loss / maxLoss) * 100)}%` }} />
                  </div>
                </div>
              ))}
              {!lossByStage.some((r) => r.runs) ? <Empty>No weight trials yet — record trials to see loss.</Empty> : null}
            </div>
          </Panel>
        </div>
      ) : null}
    </div>
  );
}
