"use client";

import { Fragment, useMemo, useState } from "react";
import { useStore } from "@/lib/client";
import { deptSequence, list, n, s, useDo } from "@/lib/ext";
import { exportCsv } from "@/lib/export";
import { Button, Empty, Field, Input, PageHeader, Panel, Textarea } from "@/components/ui";
import { Notice } from "@/components/desk";
import { DeskGuide } from "@/components/DeskGuide";
import {
  DenseRow,
  DenseTable,
  DeptGroupHeader,
  FilterBar,
  ImagePreview,
  MenuSearch,
  bagTone,
  defaultFilters,
  dtd,
  dtx,
  filterBags,
  groupByDept,
  num,
  sumField,
  type FilterState,
} from "@/components/mfg-desk";

export default function WipPage() {
  const { store, loading, error, run } = useStore();
  const { msg, busy, exec } = useDo(run);
  const [filters, setFilters] = useState<FilterState>(defaultFilters());
  const [applied, setApplied] = useState<FilterState>(defaultFilters());
  const [selectedId, setSelectedId] = useState("");
  const [checked, setChecked] = useState<string[]>([]);
  const [view, setView] = useState<"grid" | "pivot">("grid");
  const [noteDraft, setNoteDraft] = useState("");
  const [expDraft, setExpDraft] = useState("");
  const [prdDraft, setPrdDraft] = useState("");

  const bags = list(store, "bags");
  const departments = deptSequence(store);
  const manufacturers = list(store, "manufacturers");

  const categories = useMemo(() => {
    return Array.from(new Set(bags.map((b) => s(b.category)).filter(Boolean))).sort();
  }, [bags]);

  if (loading) return <Empty>Loading…</Empty>;
  if (error || !store) return <Empty>{error || "Failed"}</Empty>;

  const deptName = (id: string) => s(departments.find((d) => d.id === id)?.name, id || "—");
  const rows = filterBags(bags, applied).filter((b) => s(b.status) !== "cancelled");
  const groups = groupByDept(rows, deptName);
  const selected = bags.find((b) => b.id === selectedId) || rows[0];
  const selId = selected ? s(selected.id) : "";

  const totals = {
    gross: sumField(rows, (r) => n(r.grossWt)),
    net: sumField(rows, (r) => n(r.netWtB)),
    pure: sumField(rows, (r) => n(r.pureWt)),
    diaPcs: sumField(rows, (r) => n(r.diaPcs)),
    diaWt: sumField(rows, (r) => n(r.diaWt)),
    cs: sumField(rows, (r) => n(r.csPcs)),
  };

  const pivot = departments.map((d) => {
    const inDept = rows.filter((b) => b.departmentId === d.id);
    return {
      id: s(d.id),
      name: s(d.name),
      count: inDept.length,
      gross: sumField(inDept, (r) => n(r.grossWt)),
      dia: sumField(inDept, (r) => n(r.diaWt)),
      overdue: inDept.filter((b) => bagTone({ ...b, asOn: applied.asOn, repairing: Boolean(b.repairing), unacknowledged: Boolean(b.unacknowledged), status: s(b.status), expDelDate: s(b.expDelDate) }) === "overdue").length,
    };
  }).filter((r) => r.count > 0);

  return (
    <div>
      <PageHeader
        title="Bag Status (WIP)"
        subtitle="Where each bag is now. Move the bag and book loss on Bags."
        action={<div className="w-64"><MenuSearch /></div>}
      />
      <DeskGuide desk="wip" />

      <FilterBar
        departments={departments.map((d) => ({ id: s(d.id), name: s(d.name) }))}
        categories={categories}
        manufacturers={manufacturers.map((m) => ({ id: s(m.id), name: s(m.name) }))}
        value={filters}
        onChange={setFilters}
        onShow={() => setApplied({ ...filters })}
      />
      <Notice msg={msg} />

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant={view === "grid" ? "primary" : "ghost"} onClick={() => setView("grid")}>1 Grid view</Button>
          <Button type="button" variant={view === "pivot" ? "primary" : "ghost"} onClick={() => setView("pivot")}>2 Pivot view</Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() =>
              exportCsv(
                "wip-bag-status.csv",
                ["Bag", "Style", "Dept", "Employee", "Gross", "Net", "Pure", "Dia", "Exp del", "Status"],
                rows.map((b) => [
                  s(b.bagNo),
                  s(b.styleNo),
                  deptName(s(b.departmentId)),
                  s(b.employeeName),
                  n(b.grossWt),
                  n(b.netWtB),
                  n(b.pureWt),
                  n(b.diaWt),
                  s(b.expDelDate),
                  s(b.status),
                ]),
              )
            }
          >
            Export Excel/CSV
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={busy || !checked.length}
            onClick={() =>
              exec(
                "bulk_bag_dates",
                { bagIds: checked, expDelDate: expDraft || undefined, prdDelDate: prdDraft || undefined, notes: noteDraft || undefined },
                `Updated ${checked.length} bags`,
              )
            }
          >
            Bulk dates ({checked.length})
          </Button>
        </div>
        <p className="text-xs text-[var(--muted)]">
          Tip: tick bags for bulk Exp/Prd dates · row click edits one bag · Show report after filters.
        </p>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_200px]">
        <div>
          {view === "pivot" ? (
            <DenseTable headers={["Department", "Bags", "Gross wt", "Dia wt", "Overdue"]}>
              {pivot.map((p) => (
                <DenseRow key={p.id}>
                  <td className={dtx}>{p.name}</td>
                  <td className={dtd}>{p.count}</td>
                  <td className={dtd}>{num(p.gross)}</td>
                  <td className={dtd}>{num(p.dia)}</td>
                  <td className={dtd}>{p.overdue}</td>
                </DenseRow>
              ))}
              <DenseRow>
                <td className={dtx}>Total</td>
                <td className={dtd}>{rows.length}</td>
                <td className={dtd}>{num(totals.gross)}</td>
                <td className={dtd}>{num(totals.diaWt)}</td>
                <td className={dtd}>—</td>
              </DenseRow>
            </DenseTable>
          ) : (
            <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-white">
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-xs">
                  <thead className="sticky top-0 z-[1] bg-[var(--mist)] text-[var(--muted)]">
                    <tr>
                      {["Select", "Employee", "Stamp", "Client", "Bag", "Style", "Order", "Qty", "Gold", "Gross", "Net (B)", "Pure", "Dia pcs", "Dia wt", "CS", "Category", "Exp del", "Days"].map((h) => (
                        <th key={h} className="whitespace-nowrap px-2 py-2 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {!groups.length ? (
                      <tr>
                        <td colSpan={18} className="px-3 py-8 text-center text-[var(--muted)]">
                          No bags match filters. Adjust filters and click Show report.
                        </td>
                      </tr>
                    ) : (
                      groups.map((g) => (
                        <Fragment key={g.deptId}>
                          <DeptGroupHeader name={g.name} count={g.rows.length} colSpan={18} />
                          {g.rows.map((b) => {
                            const tone = bagTone({
                              repairing: Boolean(b.repairing),
                              unacknowledged: Boolean(b.unacknowledged),
                              status: s(b.status),
                              expDelDate: s(b.expDelDate),
                              asOn: applied.asOn,
                            });
                            const id = s(b.id);
                            const shapes = Array.isArray(b.shapes) ? b.shapes : [];
                            return (
                              <Fragment key={id}>
                                <DenseRow
                                  tone={tone}
                                  selected={id === selId}
                                  onClick={() => {
                                    setSelectedId(id);
                                    setNoteDraft(s(b.notes));
                                    setExpDraft(s(b.expDelDate));
                                    setPrdDraft(s(b.prdDelDate));
                                  }}
                                >
                                  <td className={dtx} onClick={(e) => e.stopPropagation()}>
                                    <input
                                      type="checkbox"
                                      checked={checked.includes(id)}
                                      onChange={() =>
                                        setChecked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
                                      }
                                    />
                                  </td>
                                  <td className={dtx}>{s(b.employeeName) || "—"}</td>
                                  <td className={dtx}>{s(b.stampInstruction)}</td>
                                  <td className={dtx}>{s(b.clientName)}</td>
                                  <td className={dtx}>{s(b.bagNo)}</td>
                                  <td className={dtx}>{s(b.styleNo)}</td>
                                  <td className={dtx}>{s(b.orderNo)}</td>
                                  <td className={dtd}>{n(b.bQty)}</td>
                                  <td className={dtx}>{s(b.goldQty)}</td>
                                  <td className={dtd}>{num(b.grossWt)}</td>
                                  <td className={dtd}>{num(b.netWtB)}</td>
                                  <td className={dtd}>{num(b.pureWt)}</td>
                                  <td className={dtd}>{n(b.diaPcs)}</td>
                                  <td className={dtd}>{num(b.diaWt)}</td>
                                  <td className={dtd}>{n(b.csPcs)}</td>
                                  <td className={dtx}>{s(b.category)}</td>
                                  <td className={dtd}>{s(b.expDelDate) || "—"}</td>
                                  <td className={dtd}>{n(b.lastProcessDays)}</td>
                                </DenseRow>
                                {applied.showShapes && shapes.length
                                  ? shapes.map((sh, i) => (
                                      <tr key={`${id}-sh-${i}`} className="bg-[var(--mist)]/50 text-[10px] text-[var(--muted)]">
                                        <td />
                                        <td colSpan={3} className="px-2 py-1">Shape detail</td>
                                        <td className="px-2 py-1" colSpan={2}>{s(sh.shape)}</td>
                                        <td className="px-2 py-1" colSpan={2}>{n(sh.pcs)} pcs</td>
                                        <td className="px-2 py-1" colSpan={2}>{num(sh.wt)} wt</td>
                                        <td colSpan={8} />
                                      </tr>
                                    ))
                                  : null}
                              </Fragment>
                            );
                          })}
                        </Fragment>
                      ))
                    )}
                  </tbody>
                  <tfoot className="bg-[var(--mist)] font-medium">
                    <tr>
                      <td className={dtx} colSpan={9}>Totals ({rows.length} bags)</td>
                      <td className={dtd}>{num(totals.gross)}</td>
                      <td className={dtd}>{num(totals.net)}</td>
                      <td className={dtd}>{num(totals.pure)}</td>
                      <td className={dtd}>{num(totals.diaPcs, 0)}</td>
                      <td className={dtd}>{num(totals.diaWt)}</td>
                      <td className={dtd}>{num(totals.cs, 0)}</td>
                      <td colSpan={2} />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <ImagePreview
            note={selected ? s(selected.imageNote || selected.styleNo) : "Select a bag"}
            subtitle={selected ? `Bag ${s(selected.bagNo)}` : undefined}
            src={s(selected?.imageDataUrl) || undefined}
          />
          {selected ? (
            <Panel title="Dates & notes">
              <Field label="Exp delivery">
                <Input type="date" value={expDraft} onChange={(e) => setExpDraft(e.target.value)} />
              </Field>
              <div className="mt-2">
                <Field label="Prd delivery">
                  <Input type="date" value={prdDraft} onChange={(e) => setPrdDraft(e.target.value)} />
                </Field>
              </div>
              <div className="mt-2">
                <Field label="Notes">
                  <Textarea rows={3} value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} />
                </Field>
              </div>
              <Button
                type="button"
                className="mt-2 w-full"
                disabled={busy}
                onClick={async () => {
                  await exec(
                    "set_bag_dates_notes",
                    { bagId: selId, notes: noteDraft, expDelDate: expDraft, prdDelDate: prdDraft },
                    "Bag dates / notes updated",
                  );
                }}
              >
                Save
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="mt-2 w-full"
                disabled={busy}
                onClick={() => exec("toggle_watch", { bagId: selId }, "Watch toggled")}
              >
                Toggle watch
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="mt-2 w-full"
                disabled={busy}
                onClick={() => exec("vault_bag_to_jewelry", { bagId: selId }, "Sent to jewelry stock")}
              >
                Vault → jewelry tag
              </Button>
            </Panel>
          ) : null}
        </div>
      </div>
    </div>
  );
}
