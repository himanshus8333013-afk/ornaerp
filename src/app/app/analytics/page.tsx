"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/client";
import { deptSequence, list, n, s, useDo } from "@/lib/ext";
import { inr, round2, uid } from "@/lib/money";
import { Badge, Button, Empty, Field, Input, PageHeader, Panel, Select, Stat } from "@/components/ui";
import { Notice, Tabs } from "@/components/desk";
import { DenseRow, DenseTable, dtd, dtx, num, sumField } from "@/components/mfg-desk";
import { CostMixChart } from "@/components/charts";
import { DeskGuide } from "@/components/DeskGuide";

type Tab = "loss" | "costing" | "ledger";

const TABS: { id: Tab; label: string }[] = [
  { id: "loss", label: "Loss and recovery" },
  { id: "costing", label: "Bag costing" },
  { id: "ledger", label: "Karigar metal" },
];

export default function AnalyticsPage() {
  const { store, loading, error, run } = useStore(true);
  const { msg, busy, exec } = useDo(run);
  const [tab, setTab] = useState<Tab>("loss");
  const [empId, setEmpId] = useState("");
  const [kind, setKind] = useState<"issue" | "return" | "loss" | "recovery">("issue");
  const [grams, setGrams] = useState(1);
  const [note, setNote] = useState("");

  const bags = list(store, "bags");
  const departments = deptSequence(store);
  const ledger = list(store, "karigarMetalLedger");
  const employees = list(store, "mfgEmployees");
  const movements = list(store, "bagMovements");
  const dust = list(store, "dustLogs");

  const costMix = useMemo(() => {
    return bags
      .filter((b) => s(b.status) !== "cancelled")
      .slice()
      .sort((a, b) => n(b.estimatedCost) - n(a.estimatedCost))
      .slice(0, 10)
      .map((b) => ({
        name: s(b.bagNo),
        metal: Math.round(n(b.metalCost)),
        stone: Math.round(n(b.stoneCost)),
        labour: Math.round(n(b.labourCost)),
      }));
  }, [bags]);

  if (loading) return <Empty>Loading analytics…</Empty>;
  if (error || !store) return <Empty>{error || "Failed"}</Empty>;

  const totalWip = sumField(bags, (b) => n(b.estimatedCost));
  const totalLoss = sumField(movements, (m) => n(m.lossWt)) + sumField(ledger.filter((l) => s(l.kind) === "loss"), (l) => n(l.grams));
  const totalRec = sumField(ledger.filter((l) => s(l.kind) === "recovery"), (l) => n(l.grams)) + sumField(dust, (d) => n(d.grams));

  const postLedger = async () => {
    const emp = employees.find((e) => e.id === empId);
    if (!emp) return;
    await exec(
      "karigar_metal",
      {
        entry: {
          id: uid("km"),
          employeeId: empId,
          employeeName: s(emp.name),
          kind,
          metal: "G14K",
          grams,
          pureGrams: round2(grams * 0.585),
          note,
          at: new Date().toISOString(),
        },
      },
      "Ledger entry saved",
    );
    setNote("");
  };

  return (

    <div>
      <PageHeader title="Loss, costing, and karigar metal" subtitle="Transfer loss, bag cost, and a manual karigar metal entry. Floor charts are on Dashboard." />
      <DeskGuide desk="analytics" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="WIP inventory value" value={inr(totalWip)} />
        <Stat label="Process loss" value={`${num(totalLoss)} g`} />
        <Stat label="Recovered" value={`${num(totalRec)} g`} />
        <Stat label="Loss %" value={`${totalRec + totalLoss > 0 ? num((totalLoss / (totalLoss + totalRec)) * 100, 1) : 0}%`} />
      </div>
      <div className="mt-5"><Tabs tabs={TABS} value={tab} onChange={setTab} /></div>
      <Notice msg={msg} />

      {tab === "loss" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Movement loss by transfer">
            <DenseTable headers={["When", "Bag", "From→To", "In", "Out", "Loss"]}>
              {movements.map((m) => (
                <DenseRow key={s(m.id)}>
                  <td className={dtd}>{new Date(s(m.at)).toLocaleString("en-IN")}</td>
                  <td className={dtx}>{s(m.bagNo)}</td>
                  <td className={dtx}>{s(m.fromDeptId).slice(-4)} → {s(m.toDeptId).slice(-4)}</td>
                  <td className={dtd}>{num(m.inWt)}</td>
                  <td className={dtd}>{num(m.outWt)}</td>
                  <td className={dtd}>{num(m.lossWt)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          </Panel>
          <Panel title="Dust collection">
            <DenseTable headers={["When", "Dept", "Grams", "Note"]}>
              {dust.map((d) => (
                <DenseRow key={s(d.id)}>
                  <td className={dtd}>{new Date(s(d.at)).toLocaleString("en-IN")}</td>
                  <td className={dtx}>{s(departments.find((x) => x.id === d.departmentId)?.name)}</td>
                  <td className={dtd}>{num(d.grams)}</td>
                  <td className={dtx}>{s(d.note)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          </Panel>
        </div>
      ) : null}

      {tab === "costing" ? (
        <div className="mt-4 space-y-4">
          <CostMixChart data={costMix} />
          <DenseTable headers={["Bag", "Style", "Stage", "Metal ₹", "Stone ₹", "Labour ₹", "Total ₹", "Gross g", "Dia ct"]}>
            {bags
              .slice()
              .sort((a, b) => n(b.estimatedCost) - n(a.estimatedCost))
              .map((b) => (
                <DenseRow key={s(b.id)}>
                  <td className={dtx}>{s(b.bagNo)}</td>
                  <td className={dtx}>{s(b.styleNo)}</td>
                  <td className={dtx}><Badge>{s(b.pipelineStage)}</Badge></td>
                  <td className={dtd}>{inr(n(b.metalCost))}</td>
                  <td className={dtd}>{inr(n(b.stoneCost))}</td>
                  <td className={dtd}>{inr(n(b.labourCost))}</td>
                  <td className={dtd}>{inr(n(b.estimatedCost))}</td>
                  <td className={dtd}>{num(b.grossWt)}</td>
                  <td className={dtd}>{num(b.diaWt)}</td>
                </DenseRow>
              ))}
          </DenseTable>
        </div>
      ) : null}

      {tab === "ledger" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Post karigar metal entry">
            <div className="grid gap-3 md:grid-cols-4">
              <Field label="Employee">
                <Select value={empId} onChange={(e) => setEmpId(e.target.value)}>
                  <option value="">Select</option>
                  {employees.map((e) => <option key={s(e.id)} value={s(e.id)}>{s(e.name)}</option>)}
                </Select>
              </Field>
              <Field label="Kind">
                <Select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
                  <option value="issue">Issue</option>
                  <option value="return">Return</option>
                  <option value="loss">Loss</option>
                  <option value="recovery">Recovery</option>
                </Select>
              </Field>
              <Field label="Grams"><Input type="number" step="0.001" value={grams} onChange={(e) => setGrams(Number(e.target.value))} /></Field>
              <Field label="Note"><Input value={note} onChange={(e) => setNote(e.target.value)} /></Field>
            </div>
            <Button type="button" className="mt-3" disabled={busy || !empId} onClick={postLedger}>Post</Button>
          </Panel>
          <DenseTable headers={["When", "Employee", "Kind", "Metal", "Grams", "Pure", "Bag", "Note"]}>
            {ledger.map((l) => (
              <DenseRow key={s(l.id)}>
                <td className={dtd}>{new Date(s(l.at)).toLocaleString("en-IN")}</td>
                <td className={dtx}>{s(l.employeeName)}</td>
                <td className={dtx}><Badge tone={s(l.kind) === "loss" ? "bad" : s(l.kind) === "recovery" ? "good" : "default"}>{s(l.kind)}</Badge></td>
                <td className={dtx}>{s(l.metal)}</td>
                <td className={dtd}>{num(l.grams)}</td>
                <td className={dtd}>{num(l.pureGrams)}</td>
                <td className={dtx}>{s(l.bagNo) || "—"}</td>
                <td className={dtx}>{s(l.note)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      ) : null}
    </div>
  );
}
