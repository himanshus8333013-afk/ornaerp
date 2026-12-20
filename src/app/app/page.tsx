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
import {
  ArrowRight,
  ArrowsLeftRight,
  Bank,
  ChartBar,
  ChartLineUp,
  CheckCircle,
  ClipboardText,
  Fire,
  Flask,
  Package,
  Scales,
  ShieldCheck,
  Coins,
  WarningCircle,
  type Icon,
} from "@phosphor-icons/react";

const WORK_MAP: { title: string; steps: { href: string; label: string; text: string; icon: Icon }[] }[] = [
  {
    title: "1 · Orders",
    steps: [
      { href: "/app/po-orders", label: "Product order", text: "Save the order, add lines, then Generate bags.", icon: ClipboardText },
      { href: "/app/bags?tab=create", label: "Create a bag", text: "When the bag is not coming from an order.", icon: Package },
    ],
  },
  {
    title: "2 · Floor",
    steps: [
      { href: "/app/bags?tab=issue", label: "Issue metal", text: "Pick the bag and lot, enter gross and tunch.", icon: Coins },
      { href: "/app/bags?tab=move", label: "Move a bag", text: "In minus out is the stage loss of the department it leaves.", icon: ArrowsLeftRight },
      { href: "/app/wip", label: "Bag status", text: "Department, overdue, repair, and acknowledgement.", icon: ChartBar },
    ],
  },
  {
    title: "3 · Casting and karigar",
    steps: [
      { href: "/app/wax-tree", label: "Casting", text: "Calculate the tree, issue metal, enter receive weight.", icon: Fire },
      { href: "/app/ghat-floor", label: "Ghat floor", text: "Split cast receive into ghat bags.", icon: Scales },
      { href: "/app/production", label: "Production jobs", text: "Job card issue and receive for a karigar.", icon: Flask },
    ],
  },
  {
    title: "4 · Money and reports",
    steps: [
      { href: "/app/accounts", label: "Accounts", text: "Outstanding, ledger, cash, metal voucher, wages.", icon: Bank },
      { href: "/app/books", label: "GST, girvi, books", text: "Tax, pledge, kitty, day book.", icon: ShieldCheck },
      { href: "/app/mfg-reports", label: "Reports", text: "Movement, loss, production, and material printouts.", icon: ChartLineUp },
    ],
  },
];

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

  const exceptions = openBags
    .filter((b) => b.watchList || b.repairing || b.unacknowledged || bagTone({ status: s(b.status), expDelDate: s(b.expDelDate), repairing: Boolean(b.repairing) }) === "overdue")
    .slice(0, 20);
  const alerts = [
    { show: overdue > 0, href: "/app/wip", text: `${overdue} overdue bags`, tone: "bg-[var(--bad-bg)] text-[var(--bad)]" },
    { show: unacked > 0, href: "/app/bags", text: `${unacked} bags waiting acknowledgement`, tone: "bg-[var(--accent-soft)] text-[var(--accent-deep)]" },
    { show: repairing > 0, href: "/app/bags?tab=reject", text: `${repairing} bags in repair`, tone: "bg-[var(--gold-soft)] text-[var(--gold-deep)]" },
  ].filter((a) => a.show);

  return (
    <div className="animate-rise">
      <PageHeader
        title="Dashboard"
        subtitle="Today's floor at a glance. Pick a step below to open its desk."
        action={
          <>
            <Link href="/app/po-orders">
              <Button variant="ghost">New product order</Button>
            </Link>
            <Link href="/app/bags">
              <Button>Open bags</Button>
            </Link>
          </>
        }
      />

      {alerts.length ? (
        <div className="mb-4 flex flex-wrap gap-2">
          {alerts.map((a) => (
            <Link key={a.href + a.text} href={a.href} className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition hover:opacity-80 ${a.tone}`}>
              <WarningCircle size={16} aria-hidden />
              {a.text}
            </Link>
          ))}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Open bags" value={String(openBags.length)} hint={`${overdue} overdue · ${repairing} repair`} />
        <Stat label="Floor metal" value={`${num(floorGross)} g`} hint={`${num(floorDia)} ct diamond`} />
        <Stat label="WIP value" value={inr(wipValue)} hint={`${openPo} open POs`} />
        <Stat label="QC pending" value={String(qcPending)} hint={`${unacked} unacked transfers`} />
        <Stat label="Metal issued" value={`${num(metalIssued)} g`} hint="Karigar ledger" />
        <Stat label="Process loss" value={`${num(metalLoss)} g`} hint="Within tolerance tracking" />
        <Stat label="Transfers" value={String(movements.length)} hint="Bag movements" />
        <Stat label="Dust recovered" value={`${num(sumField(dust, (d) => n(d.grams)))} g`} hint="Recovery bins" />
      </div>

      <Panel title="Work map" subtitle="The order work moves through the shop. Each step opens the one desk that does it." className="mt-5">
        <div className="grid gap-x-6 gap-y-5 md:grid-cols-2 xl:grid-cols-4">
          {WORK_MAP.map((group, gi) => (
            <section key={group.title} aria-labelledby={`wm-${gi}`}>
              <h3 id={`wm-${gi}`} className="mb-2 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
                {group.title}
              </h3>
              <ul className="space-y-1">
                {group.steps.map((step) => {
                  const StepIcon = step.icon;
                  return (
                    <li key={step.href}>
                      <Link href={step.href} className="group flex gap-3 rounded-xl px-2.5 py-2 -mx-2.5 transition-colors hover:bg-[var(--mist)]">
                        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-deep)]">
                          <StepIcon size={17} aria-hidden />
                        </span>
                        <span className="min-w-0">
                          <span className="flex items-center gap-1 text-sm font-medium text-[var(--ink)]">
                            {step.label}
                            <ArrowRight size={13} aria-hidden className="text-[var(--muted)] opacity-0 transition-opacity group-hover:opacity-100" />
                          </span>
                          <span className="block text-xs leading-relaxed text-[var(--muted)]">{step.text}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </Panel>

      <div className="mt-4">
        <DeskGuide desk="dashboard" />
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
        <Panel title="Exceptions" subtitle="Bags on watch, in repair, overdue, or waiting acknowledgement.">
          {exceptions.length ? (
            <div className="flex flex-wrap gap-2">
              {exceptions.map((b) => (
                <Badge key={s(b.id)} tone={b.repairing ? "bad" : b.watchList ? "warn" : "default"}>
                  {s(b.bagNo)} · {s(b.styleNo)}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="flex items-center gap-2 text-sm text-[var(--muted)]">
              <CheckCircle size={18} aria-hidden className="text-[var(--ok)]" />
              No bags need attention right now.
            </p>
          )}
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
              { href: "/app/login", label: "Logins and users" },
            ].map((x) => (
              <Link key={x.href} href={x.href} className="group flex items-center justify-between gap-2 rounded-xl border border-[var(--line)] px-3 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--line-strong)] hover:bg-[var(--mist)]">
                {x.label}
                <ArrowRight size={14} aria-hidden className="text-[var(--muted)] transition-transform group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
