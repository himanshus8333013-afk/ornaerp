"use client";

import { useMemo, useState } from "react";
import type { WaxTreeCalc } from "@/lib/types";
import { grams } from "@/lib/money";
import { exportCsv } from "@/lib/export";
import {
  METAL_OPTIONS,
  byColour,
  byDay,
  byItem,
  byMetal,
  byMonth,
  byParty,
  castingKpis,
  defaultCastingFilters,
  filterCastings,
  metalPie,
  presetRange,
  uniqueColours,
  uniqueParties,
  type CastingFilters,
} from "@/lib/casting-report";
import { Button, Empty, Field, Input, Panel, Select, Stat } from "@/components/ui";
import {
  CastingGroupBar,
  CastingIssueMixChart,
  CastingMonthChart,
  CastingTrendChart,
  PipelinePie,
} from "@/components/charts";
import { DenseRow, DenseTable, dtd, dtx, num } from "@/components/mfg-desk";

type ReportTab = "overview" | "metal" | "party" | "loss" | "detail";

const REPORT_TABS: { id: ReportTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "metal", label: "Metal wise" },
  { id: "party", label: "Party wise" },
  { id: "loss", label: "Loss" },
  { id: "detail", label: "All trees" },
];

export function CastingReports({
  rows,
  onOpen,
}: {
  rows: WaxTreeCalc[];
  onOpen?: (id: string) => void;
}) {
  const [draft, setDraft] = useState<CastingFilters>(defaultCastingFilters);
  const [filters, setFilters] = useState<CastingFilters>(defaultCastingFilters);
  const [tab, setTab] = useState<ReportTab>("overview");

  const filtered = useMemo(() => filterCastings(rows, filters), [rows, filters]);
  const kpis = useMemo(() => castingKpis(filtered), [filtered]);
  const metalRows = useMemo(() => byMetal(filtered), [filtered]);
  const partyRows = useMemo(() => byParty(filtered), [filtered]);
  const colourRows = useMemo(() => byColour(filtered), [filtered]);
  const itemRows = useMemo(() => byItem(filtered), [filtered]);
  const monthRows = useMemo(() => byMonth(filtered), [filtered]);
  const dayRows = useMemo(() => byDay(filtered), [filtered]);
  const parties = useMemo(() => uniqueParties(rows), [rows]);
  const colours = useMemo(() => uniqueColours(rows), [rows]);

  const setD = <K extends keyof CastingFilters>(key: K, value: CastingFilters[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const apply = () => setFilters({ ...draft });
  const reset = () => {
    const d = defaultCastingFilters();
    setDraft(d);
    setFilters(d);
  };

  const applyPreset = (kind: "this_month" | "last_month" | "last_30" | "this_year" | "all") => {
    const range = presetRange(kind);
    const next = { ...draft, ...range };
    setDraft(next);
    setFilters(next);
  };

  const exportDetail = () => {
    exportCsv(
      `casting-report-${filters.from}_${filters.to}.csv`,
      [
        "No",
        "Date",
        "Tree",
        "Party",
        "Item",
        "Metal",
        "Colour",
        "Qty",
        "Wax",
        "ReqMetal",
        "Issue",
        "Ghat",
        "Receive",
        "Loss",
        "LossPct",
        "Pure",
        "Alloy",
        "ScrapUsed",
        "Dust",
        "DMMissing",
      ],
      filtered.map((t) => {
        const issue = Number(t.result?.issueTotalG) || 0;
        const loss = Number(t.result?.castingLossG) || 0;
        return [
          t.number || "",
          t.date || "",
          t.name || "",
          t.partyName || "",
          t.item || "",
          t.metalCode || "",
          t.colour || "",
          t.quantity || 0,
          t.waxWeightG || 0,
          t.result?.metalWithLossG || 0,
          issue,
          t.receiveGhatG || 0,
          t.result?.receiveTotalG || 0,
          loss,
          issue > 0 ? Number(((loss / issue) * 100).toFixed(2)) : 0,
          t.result?.fineNeededG || 0,
          t.result?.alloyNeededG || 0,
          t.result?.leftoverUsedG || 0,
          t.receiveDustG || 0,
          t.dmMissing || 0,
        ];
      }),
    );
  };

  if (!rows.length) {
    return <Empty>No casting slips yet. Save trees on the Entry tab to build owner reports.</Empty>;
  }

  return (
    <div className="space-y-4">
      <Panel title="Filters">
        <div className="mb-3 flex flex-wrap gap-2">
          {(
            [
              ["this_month", "This month"],
              ["last_month", "Last month"],
              ["last_30", "Last 30 days"],
              ["this_year", "This year"],
              ["all", "All time"],
            ] as const
          ).map(([id, label]) => (
            <Button key={id} type="button" variant="ghost" className="!px-2.5 !py-1 text-xs" onClick={() => applyPreset(id)}>
              {label}
            </Button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
          <Field label="From">
            <Input type="date" value={draft.from} onChange={(e) => setD("from", e.target.value)} />
          </Field>
          <Field label="To">
            <Input type="date" value={draft.to} onChange={(e) => setD("to", e.target.value)} />
          </Field>
          <Field label="Metal">
            <Select value={draft.metalCode} onChange={(e) => setD("metalCode", e.target.value)}>
              <option value="">All metals</option>
              {METAL_OPTIONS.map((m) => (
                <option key={m.code} value={m.code}>
                  {m.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Party">
            <Select value={draft.partyName} onChange={(e) => setD("partyName", e.target.value)}>
              <option value="">All parties</option>
              {parties.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Colour">
            <Select value={draft.colour} onChange={(e) => setD("colour", e.target.value)}>
              <option value="">All colours</option>
              {colours.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Item contains">
            <Input value={draft.item} placeholder="Ring, bangle…" onChange={(e) => setD("item", e.target.value)} />
          </Field>
          <Field label="Min loss (g)">
            <Input type="number" step="0.01" value={draft.minLossG || ""} onChange={(e) => setD("minLossG", Number(e.target.value) || 0)} />
          </Field>
          <Field label="Max loss (g)">
            <Input type="number" step="0.01" value={draft.maxLossG || ""} placeholder="No max" onChange={(e) => setD("maxLossG", Number(e.target.value) || 0)} />
          </Field>
          <Field label="Search">
            <Input value={draft.search} placeholder="Tree no, party, note…" onChange={(e) => setD("search", e.target.value)} />
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" onClick={apply}>
            Apply filters
          </Button>
          <Button type="button" variant="ghost" onClick={reset}>
            Reset
          </Button>
          <Button type="button" variant="ghost" onClick={exportDetail}>
            Export CSV
          </Button>
          <span className="self-center text-xs text-[var(--muted)]">
            Showing {filtered.length} of {rows.length} trees · {filters.from} → {filters.to}
          </span>
        </div>
      </Panel>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
        <Stat label="Trees / lots" value={String(kpis.trees)} hint={`${kpis.scrapLots} scrap lots`} />
        <Stat label="Pieces" value={String(kpis.pcs)} hint={`${kpis.bags} bags`} />
        <Stat label="Wax" value={grams(kpis.waxG)} hint={`Req ${grams(kpis.reqMetalG)}`} />
        <Stat label="Issue metal" value={grams(kpis.issueG)} hint={`${num(kpis.pureG)} pure · ${num(kpis.alloyG)} alloy`} />
        <Stat label="Ghat received" value={grams(kpis.ghatG)} hint={`Dust ${grams(kpis.dustG)}`} />
        <Stat label="Casting loss" value={grams(kpis.lossG)} hint={`${kpis.lossPct}% · avg ${grams(kpis.avgLossPerTree)}/tree`} />
      </div>

      <div role="tablist" className="flex flex-wrap gap-1 rounded-lg border border-[var(--line)] bg-[var(--mist)] p-1">
        {REPORT_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
              tab === t.id ? "bg-[var(--accent)] text-white" : "text-[var(--ink)] hover:bg-white/70"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "overview" ? (
        <div key={`ov-${filters.from}-${filters.to}-${filtered.length}`} className="grid gap-4 lg:grid-cols-2">
          <Panel title="Daily issue & loss">
            {dayRows.length ? <CastingTrendChart data={dayRows} /> : <Empty>No daily points in range.</Empty>}
          </Panel>
          <Panel title="Metal mix (trees)">
            {metalPie(filtered).length ? <PipelinePie data={metalPie(filtered)} /> : <Empty>No metal data.</Empty>}
          </Panel>
          <Panel title="Month wise">
            {monthRows.length ? <CastingMonthChart data={monthRows} /> : <Empty>No months.</Empty>}
          </Panel>
          <Panel title="Colour wise trees & loss">
            {colourRows.length ? <CastingGroupBar data={colourRows} /> : <Empty>No colour data.</Empty>}
          </Panel>
          <Panel title="Item wise" className="lg:col-span-2">
            {itemRows.length ? (
              <DenseTable headers={["Item", "Trees", "Pcs", "Wax", "Issue", "Ghat", "Loss", "Loss %"]}>
                {itemRows.map((r) => (
                  <DenseRow key={r.name}>
                    <td className={dtx}>{r.name}</td>
                    <td className={dtd}>{r.trees}</td>
                    <td className={dtd}>{r.pcs}</td>
                    <td className={dtd}>{num(r.waxG)}</td>
                    <td className={dtd}>{num(r.issueG)}</td>
                    <td className={dtd}>{num(r.ghatG)}</td>
                    <td className={dtd}>{num(r.lossG)}</td>
                    <td className={dtd}>{num(r.lossPct)}%</td>
                  </DenseRow>
                ))}
              </DenseTable>
            ) : (
              <Empty>No items.</Empty>
            )}
          </Panel>
        </div>
      ) : null}

      {tab === "metal" ? (
        <div key={`mt-${filters.from}-${filtered.length}`} className="grid gap-4 lg:grid-cols-2">
          <Panel title="Trees & loss by metal">
            <CastingGroupBar data={metalRows} />
          </Panel>
          <Panel title="Issue mix (scrap / pure / alloy)">
            <CastingIssueMixChart data={metalRows} />
          </Panel>
          <Panel title="Metal summary" className="lg:col-span-2">
            <DenseTable headers={["Metal", "Trees", "Pcs", "Wax", "Scrap used", "Pure", "Alloy", "Issue", "Ghat", "Loss", "%"]}>
              {metalRows.map((r) => (
                <DenseRow key={r.name}>
                  <td className={dtx}>{r.name}</td>
                  <td className={dtd}>{r.trees}</td>
                  <td className={dtd}>{r.pcs}</td>
                  <td className={dtd}>{num(r.waxG)}</td>
                  <td className={dtd}>{num(r.scrapG)}</td>
                  <td className={dtd}>{num(r.pureG)}</td>
                  <td className={dtd}>{num(r.alloyG)}</td>
                  <td className={dtd}>{num(r.issueG)}</td>
                  <td className={dtd}>{num(r.ghatG)}</td>
                  <td className={dtd}>{num(r.lossG)}</td>
                  <td className={dtd}>{num(r.lossPct)}%</td>
                </DenseRow>
              ))}
            </DenseTable>
          </Panel>
        </div>
      ) : null}

      {tab === "party" ? (
        <div key={`pt-${filters.from}-${filtered.length}`} className="grid gap-4 lg:grid-cols-2">
          <Panel title="Party trees & loss">
            <CastingGroupBar data={partyRows} />
          </Panel>
          <Panel title="Party issue mix">
            <CastingIssueMixChart data={partyRows} />
          </Panel>
          <Panel title="Party summary" className="lg:col-span-2">
            <DenseTable headers={["Party", "Trees", "Pcs", "Wax", "Issue", "Ghat", "Loss", "Loss %"]}>
              {partyRows.map((r) => (
                <DenseRow key={r.name}>
                  <td className={dtx}>{r.name}</td>
                  <td className={dtd}>{r.trees}</td>
                  <td className={dtd}>{r.pcs}</td>
                  <td className={dtd}>{num(r.waxG)}</td>
                  <td className={dtd}>{num(r.issueG)}</td>
                  <td className={dtd}>{num(r.ghatG)}</td>
                  <td className={dtd}>{num(r.lossG)}</td>
                  <td className={dtd}>{num(r.lossPct)}%</td>
                </DenseRow>
              ))}
            </DenseTable>
          </Panel>
        </div>
      ) : null}

      {tab === "loss" ? (
        <div key={`ls-${filters.from}-${filtered.length}`} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Total loss" value={grams(kpis.lossG)} hint={`${kpis.lossPct}% of issue`} />
            <Stat label="Avg loss / tree" value={grams(kpis.avgLossPerTree)} />
            <Stat label="Dust recovered" value={grams(kpis.dustG)} />
            <Stat label="DM missing" value={String(kpis.dmMissing)} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Loss trend (daily)">
              {dayRows.length ? <CastingTrendChart data={dayRows} /> : <Empty>No data.</Empty>}
            </Panel>
            <Panel title="Loss by month">
              {monthRows.length ? <CastingMonthChart data={monthRows} /> : <Empty>No data.</Empty>}
            </Panel>
          </div>
          <Panel title="Highest loss trees">
            <DenseTable headers={["No", "Date", "Tree", "Party", "Metal", "Issue", "Receive", "Loss", "%", ""]}>
              {[...filtered]
                .sort((a, b) => (Number(b.result?.castingLossG) || 0) - (Number(a.result?.castingLossG) || 0))
                .slice(0, 20)
                .map((t) => {
                  const issue = Number(t.result?.issueTotalG) || 0;
                  const loss = Number(t.result?.castingLossG) || 0;
                  return (
                    <DenseRow key={t.id}>
                      <td className={dtx}>{t.number}</td>
                      <td className={dtx}>{t.date}</td>
                      <td className={dtx}>{t.name}</td>
                      <td className={dtx}>{t.partyName || "—"}</td>
                      <td className={dtx}>{t.metalCode}</td>
                      <td className={dtd}>{num(issue)}</td>
                      <td className={dtd}>{num(t.result?.receiveTotalG)}</td>
                      <td className={dtd}>{num(loss)}</td>
                      <td className={dtd}>{issue > 0 ? num((loss / issue) * 100) : 0}%</td>
                      <td className={dtx}>
                        {onOpen ? (
                          <Button type="button" variant="ghost" className="!px-2 !py-1 text-xs" onClick={() => onOpen(t.id)}>
                            Open
                          </Button>
                        ) : null}
                      </td>
                    </DenseRow>
                  );
                })}
            </DenseTable>
          </Panel>
        </div>
      ) : null}

      {tab === "detail" ? (
        <Panel title="All casting trees in filter">
          {!filtered.length ? (
            <Empty>No rows match filters.</Empty>
          ) : (
            <DenseTable
              headers={["No", "Date", "Tree", "Party", "Item", "Metal", "Colour", "Wax", "Req", "Issue", "Ghat", "Loss", ""]}
            >
              {filtered.map((t) => (
                <DenseRow key={t.id}>
                  <td className={dtx}>{t.number}</td>
                  <td className={dtx}>{t.date}</td>
                  <td className={dtx}>{t.name}</td>
                  <td className={dtx}>{t.partyName || "—"}</td>
                  <td className={dtx}>{t.item || "—"}</td>
                  <td className={dtx}>{t.metalCode}</td>
                  <td className={dtx}>{t.colour || "—"}</td>
                  <td className={dtd}>{num(t.waxWeightG)}</td>
                  <td className={dtd}>{num(t.result?.metalWithLossG)}</td>
                  <td className={dtd}>{num(t.result?.issueTotalG)}</td>
                  <td className={dtd}>{num(t.receiveGhatG)}</td>
                  <td className={dtd}>{num(t.result?.castingLossG)}</td>
                  <td className={dtx}>
                    {onOpen ? (
                      <Button type="button" variant="ghost" className="!px-2 !py-1 text-xs" onClick={() => onOpen(t.id)}>
                        Open
                      </Button>
                    ) : null}
                  </td>
                </DenseRow>
              ))}
            </DenseTable>
          )}
        </Panel>
      ) : null}
    </div>
  );
}
