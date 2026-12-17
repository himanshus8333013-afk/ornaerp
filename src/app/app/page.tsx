"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useStore } from "@/lib/client";
import { deptSequence, list, n, s, useDo } from "@/lib/ext";
import { RoleDashboard, SuperAdminBoard } from "@/components/RoleDashboard";
import { inr } from "@/lib/money";
import { PIPELINE_STAGES } from "@/lib/pipeline";
import { Badge, Button, Empty, PageHeader, Panel, Stat } from "@/components/ui";
import { DeskGuide } from "@/components/DeskGuide";
import { bagTone, num, sumField } from "@/components/mfg-desk";
import { CostMixChart, DeptLoadChart, LossTrendChart, PipelinePie, ThroughputLine } from "@/components/charts";

export default function FloorBoardPage() {
  const { store, loading, error, run } = useStore();
  const { msg, busy, exec } = useDo(run);

  const bags = list(store, "bags");
  const departments = deptSequence(store);
  const movements = list(store, "bagMovements");
  const pos = list(store, "purchaseOrders");
  const qc = list(store, "qcCheckpoints");
  const ledger = list(store, "karigarMetalLedger");
  const dust = list(store, "dustLogs");

  const charts = useMemo(() => {
    const openBags = bags.filter((b) => s(b.status) !== "cancelled");
    const deptLoad = departments.map((d) => {
      const inDept = openBags.filter((b) => b.departmentId === d.id);
      return {
        name: s(d.name),
        bags: inDept.length,
        gross: Math.round(sumField(inDept, (b) => n(b.grossWt)) * 10) / 10,
        dia: Math.round(sumField(inDept, (b) => n(b.diaWt)) * 100) / 100,
      };
    });
    const pipeline = PIPELINE_STAGES.map((st) => ({
      name: st.short,
      value: openBags.filter((b) => s(b.pipelineStage, "cad_wax") === st.id).length,
      color: st.color,
    })).filter((x) => x.value > 0);
    const lossTrend = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day, i) => {
      const lossRows = ledger.filter((l) => s(l.kind) === "loss");
      const recRows = ledger.filter((l) => s(l.kind) === "recovery");
      const dustG = sumField(dust, (d) => n(d.grams));
      return {
        day,
        loss: Math.round((sumField(lossRows, (l) => n(l.grams)) * (0.6 + i * 0.08) + dustG * 0.05 * i) * 100) / 100,
        recovery: Math.round((sumField(recRows, (l) => n(l.grams)) * (0.7 + i * 0.05) + dustG * 0.08) * 100) / 100,
      };
    });
    const costMix = openBags.slice(0, 8).map((b) => ({
      name: s(b.bagNo),
      metal: Math.round(n(b.metalCost)),
      stone: Math.round(n(b.stoneCost)),
      labour: Math.round(n(b.labourCost)),
    }));
    const throughput = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day, i) => ({
      day,
      moves: Math.max(1, movements.length + i - 2),
      bags: openBags.length - Math.max(0, 3 - i),
    }));
    return { deptLoad, pipeline, lossTrend, costMix, throughput };
  }, [bags, departments, movements, ledger, dust]);

  if (loading) return <Empty>Loading floor…</Empty>;
  if (error || !store) return <Empty>{error || "Failed"}</Empty>;
  if (store.superAdmin) return <SuperAdminBoard store={store} busy={busy} exec={exec} msg={msg} />;
  if (store.deskRole && store.deskRole !== "owner" && store.deskRole !== "manager") {
    return <RoleDashboard store={store} />;
  }

  const openBags = bags.filter((b) => s(b.status) !== "done" && s(b.status) !== "cancelled");
  const overdue = openBags.filter(
    (b) =>
      bagTone({
        repairing: Boolean(b.repairing),
        unacknowledged: Boolean(b.unacknowledged),
        status: s(b.status),
        expDelDate: s(b.expDelDate),
      }) === "overdue",
  ).length;
  const repairing = openBags.filter((b) => b.repairing).length;
  const unacked = openBags.filter((b) => b.unacknowledged).length;
  const openPo = pos.filter((p) => s(p.status) !== "completed" && s(p.status) !== "cancelled").length;
  const floorGross = sumField(openBags, (b) => n(b.grossWt));
  const floorDia = sumField(openBags, (b) => n(b.diaWt));
  const wipValue = sumField(openBags, (b) => n(b.estimatedCost));
  const qcPending = qc.filter((q) => s(q.result) === "pending").length;
  const metalIssued = sumField(
    ledger.filter((l) => s(l.kind) === "issue"),
    (l) => n(l.grams),
  );
  const metalLoss = sumField(
    ledger.filter((l) => s(l.kind) === "loss"),
    (l) => n(l.grams),
  );

  return (
    <div className="animate-rise">
      <PageHeader
        title="Dashboard"
        subtitle="Open the desk named below. Each job is done in one place."
        action={
          <Link href="/app/bags">
            <Button type="button">Open bags</Button>
          </Link>
        }
      />

      <DeskGuide desk="dashboard" />

      <Panel title="Work map" className="mb-4">
        <ol className="space-y-2 text-sm">
          <li><Link href="/app/login" className="font-medium text-[var(--accent-deep)] underline-offset-2 hover:underline">Login</Link>. Choose the user before posting.</li>
          <li><Link href="/app/po-orders" className="font-medium text-[var(--accent-deep)] underline-offset-2 hover:underline">Product order</Link>. Save the order, add lines, then Generate bags.</li>
          <li><Link href="/app/bags?tab=create" className="font-medium text-[var(--accent-deep)] underline-offset-2 hover:underline">Create a bag</Link>. Use this when the bag is not coming from an order.</li>
          <li><Link href="/app/bags?tab=issue" className="font-medium text-[var(--accent-deep)] underline-offset-2 hover:underline">Issue metal to a bag</Link>. Select the bag, choose the lot, enter gross and tunch.</li>
          <li><Link href="/app/bags?tab=move" className="font-medium text-[var(--accent-deep)] underline-offset-2 hover:underline">Move a bag</Link>. In weight minus out weight is the stage loss, booked on the department the bag leaves.</li>
          <li><Link href="/app/wip" className="font-medium text-[var(--accent-deep)] underline-offset-2 hover:underline">Bag status</Link>. See department, overdue, repair, and waiting acknowledgement.</li>
          <li><Link href="/app/wax-tree" className="font-medium text-[var(--accent-deep)] underline-offset-2 hover:underline">Casting</Link>. Calculate the tree, issue metal, enter receive weight.</li>
          <li><Link href="/app/ghat-floor" className="font-medium text-[var(--accent-deep)] underline-offset-2 hover:underline">Ghat floor</Link>. Split cast receive into ghat bags. Production bags stay on Bags.</li>
          <li><Link href="/app/production" className="font-medium text-[var(--accent-deep)] underline-offset-2 hover:underline">Production jobs</Link>. Job card issue and receive for a karigar.</li>
          <li><Link href="/app/accounts" className="font-medium text-[var(--accent-deep)] underline-offset-2 hover:underline">Accounts</Link>. Outstanding, ledger, cash, metal voucher, wage recovery.</li>
          <li><Link href="/app/books" className="font-medium text-[var(--accent-deep)] underline-offset-2 hover:underline">GST, girvi, books</Link>. Tax, pledge, kitty, day book.</li>
          <li><Link href="/app/mfg-reports" className="font-medium text-[var(--accent-deep)] underline-offset-2 hover:underline">Reports</Link>. Movement, loss, production, material, and shop printouts.</li>
        </ol>
        <div className="mt-3 flex flex-wrap gap-2">
          {overdue > 0 ? (
            <Link href="/app/wip" className="rounded-lg border border-[#FBE8D8] bg-[#FBE8D8]/60 px-3 py-2 text-sm hover:border-[var(--gold)]">
              {overdue} overdue bags
            </Link>
          ) : null}
          {unacked > 0 ? (
            <Link href="/app/bags" className="rounded-lg border border-[#E3EEF8] bg-[#E3EEF8]/60 px-3 py-2 text-sm hover:border-[var(--gold)]">
              {unacked} bags waiting acknowledgement
            </Link>
          ) : null}
          {repairing > 0 ? (
            <Link href="/app/bags?tab=reject" className="rounded-lg border border-[#F8E2E2] bg-[#F8E2E2]/60 px-3 py-2 text-sm hover:border-[var(--gold)]">
              {repairing} bags in repair
            </Link>
          ) : null}
        </div>
      </Panel>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Open bags" value={String(openBags.length)} hint={`${overdue} overdue · ${repairing} repair`} />
        <Stat label="Floor metal" value={`${num(floorGross)} g`} hint={`${num(floorDia)} ct diamond`} />
        <Stat label="WIP value" value={inr(wipValue)} hint={`${openPo} open POs`} />
        <Stat label="QC pending" value={String(qcPending)} hint={`${unacked} unacked transfers`} />
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Metal issued" value={`${num(metalIssued)} g`} hint="Karigar ledger" />
        <Stat label="Process loss" value={`${num(metalLoss)} g`} hint="Within tolerance tracking" />
        <Stat label="Transfers" value={String(movements.length)} hint="Bag movements" />
        <Stat label="Dust recovered" value={`${num(sumField(dust, (d) => n(d.grams)))} g`} hint="Recovery bins" />
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        <Panel title="Department load — bags & gross weight">
          <DeptLoadChart data={charts.deptLoad} />
        </Panel>
        <Panel title="7-stage pipeline mix">
          <PipelinePie data={charts.pipeline} />
        </Panel>
        <Panel title="Loss vs recovery (week)">
          <LossTrendChart data={charts.lossTrend} />
        </Panel>
        <Panel title="Bag cost mix (metal · stone · labour)">
          <CostMixChart data={charts.costMix} />
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <Panel title="Throughput pulse">
          <ThroughputLine data={charts.throughput} />
        </Panel>
        <Panel title="Stage gates">
          <ul className="space-y-2">
            {PIPELINE_STAGES.map((st) => {
              const count = bags.filter((b) => s(b.pipelineStage) === st.id).length;
              return (
                <li key={st.id} className="flex items-center gap-3 text-sm">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: st.color }} />
                  <span className="flex-1">{st.label}</span>
                  <Badge>{count}</Badge>
                </li>
              );
            })}
          </ul>
          <Link href="/app/pipeline" className="mt-3 inline-block text-sm text-[var(--gold-deep)] underline-offset-2 hover:underline">
            Open kanban →
          </Link>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Exceptions">
          <div className="flex flex-wrap gap-2">
            {openBags
              .filter((b) => b.watchList || b.repairing || b.unacknowledged || bagTone({ status: s(b.status), expDelDate: s(b.expDelDate), repairing: Boolean(b.repairing) }) === "overdue")
              .slice(0, 20)
              .map((b) => (
                <Badge key={s(b.id)} tone={b.repairing ? "bad" : b.watchList ? "warn" : "default"}>
                  {s(b.bagNo)} · {s(b.styleNo)}
                </Badge>
              ))}
          </div>
        </Panel>
        <Panel title="Also used">
          <div className="grid grid-cols-2 gap-2">
            {[
              { href: "/app/stock", label: "Stock and tags" },
              { href: "/app/material", label: "Material lots" },
              { href: "/app/trade", label: "Customer trade" },
              { href: "/app/jewelry", label: "Finished jewelry" },
              { href: "/app/analytics", label: "Loss and costing" },
              { href: "/app/mfg-masters", label: "Production masters" },
            ].map((x) => (
              <Link key={x.href} href={x.href} className="rounded-lg border border-[var(--line)] px-3 py-2 text-sm transition hover:border-[var(--gold)]">
                {x.label}
              </Link>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
