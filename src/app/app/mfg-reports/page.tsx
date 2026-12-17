"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useStore } from "@/lib/client";
import { deptSequence, list, n, s } from "@/lib/ext";
import { exportCsv, printHtml } from "@/lib/export";
import { SHOP_REPORT_GROUPS, shopReportById, shopReportTable, type ShopReportFilters } from "@/lib/shop-reports";
import { Button, Empty, Field, Input, PageHeader, Panel } from "@/components/ui";
import { DeskGuide } from "@/components/DeskGuide";
import {
  DenseRow,
  DenseTable,
  DeptGroupHeader,
  FilterBar,
  StatusLegend,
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
import { Fragment } from "react";

/** Report catalog mirrored from SJE PLUS screenshot menus */
const REPORT_TREE: { group: string; reports: { id: string; label: string }[] }[] = [
  {
    group: "wip",
    reports: [
      { id: "what_where", label: "What is Where Long" },
      { id: "what_where_sum", label: "What is Where Long Summary" },
      { id: "bag_status", label: "Bag Status Report (WIP)" },
      { id: "bag_material", label: "Bag Material (WIP)" },
      { id: "bag_status_detail", label: "Bag Status Report (With Detail)" },
      { id: "tree_master", label: "Tree / Master Bag Material Stock" },
      { id: "bag_current", label: "Bag Current Status" },
      { id: "floor_stock", label: "Floor Stock Report" },
      { id: "floor_balance", label: "On floor Balance Requirement" },
      { id: "master_bag", label: "Master Bag Status Report (WIP)" },
      { id: "open_order", label: "Open Order Status" },
      { id: "po_open", label: "PO Open Order Status" },
      { id: "jobwork_as_on", label: "Jobwork Stock As On" },
      { id: "jobwork_book", label: "Jobwork Stock Book Report" },
    ],
  },
  {
    group: "movement",
    reports: [
      { id: "bag_move", label: "Bag Movement Report" },
      { id: "dept_move_sum", label: "Daily Dept wise Movement Summary" },
      { id: "dept_move_detail", label: "Daily Dept wise Movement Detail" },
      { id: "bag_move_day", label: "Bag Movement Day Report" },
      { id: "inout_wt", label: "In-Out Weight Report (Department wise)" },
    ],
  },
  {
    group: "production",
    reports: [
      { id: "prod_report", label: "Production Report" },
      { id: "prod_pivot", label: "Production Report (Pivot)" },
      { id: "prod_setting", label: "Production Setting Report" },
      { id: "prod_txn", label: "Production Transaction" },
      { id: "costing", label: "Costing Report" },
      { id: "work_dist", label: "Work Distribution Detail" },
      { id: "bag_loss", label: "Bag Transaction Loss (ItemWise)" },
      { id: "fg_dcb", label: "FG DCB" },
    ],
  },
  {
    group: "material",
    reports: [
      { id: "mat_as_on", label: "Material Stock As On" },
      { id: "mat_book", label: "Material Stock Book Report" },
      { id: "mat_detail", label: "Material Stock Detail Report" },
      { id: "stock_ledger", label: "Stock Ledger" },
      { id: "dust", label: "Dust Collection Report" },
      { id: "dust_month", label: "Month Wise Dust Collection" },
      { id: "mat_txn", label: "Material Transaction Report" },
      { id: "mat_recon", label: "Material Stock Reconciliation" },
      { id: "cert_batch", label: "Material CertBatchNo History" },
      { id: "mat_req_pending", label: "Material Pending Requisition" },
      { id: "recovery_txn", label: "Recovery Transaction Report" },
    ],
  },
];

function defaultReport(group: string) {
  if (group === "movement") return "bag_move";
  if (group === "material") return "mat_as_on";
  if (group === "production") return "prod_report";
  const shop = SHOP_REPORT_GROUPS.find((item) => item.id === group);
  return shop?.reports[0]?.id || "bag_status";
}

function emptyShopFilters(): ShopReportFilters {
  return { from: "", to: "", party: "", query: "" };
}

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function MfgReportsInner() {
  const params = useSearchParams();
  const groupParam = params.get("group") || "wip";
  const { store, loading, error } = useStore(true);
  const [reportId, setReportId] = useState(defaultReport(groupParam));
  const [listQuery, setListQuery] = useState("");
  const [filters, setFilters] = useState<FilterState>(defaultFilters());
  const [applied, setApplied] = useState<FilterState>(defaultFilters());
  const [shopFilters, setShopFilters] = useState<ShopReportFilters>(emptyShopFilters());
  const [shopApplied, setShopApplied] = useState<ShopReportFilters>(emptyShopFilters());

  useEffect(() => {
    setReportId(defaultReport(groupParam));
  }, [groupParam]);

  const bags = list(store, "bags");
  const departments = deptSequence(store);
  const manufacturers = list(store, "manufacturers");
  const categories = useMemo(
    () => Array.from(new Set(bags.map((b) => s(b.category)).filter(Boolean))).sort(),
    [bags],
  );

  if (loading) return <Empty>Loading…</Empty>;
  if (error || !store) return <Empty>{error || "Failed"}</Empty>;

  const deptName = (id: string) => s(departments.find((d) => d.id === id)?.name, id || "—");
  const savedColumns = store?.settings?.mfgReportColumns;
  const bagReportColumns = Array.isArray(savedColumns) && savedColumns.length
    ? savedColumns
    : ["Bag", "Style", "Dept", "Gold", "Gross", "Net", "Pure", "Dia pcs", "Dia wt", "CS pcs", "CS wt"];
  const bagReportCell = (bag: Record<string, unknown>, column: string) => {
    if (column === "Bag") return s(bag.bagNo);
    if (column === "Style") return s(bag.styleNo);
    if (column === "Dept") return deptName(s(bag.departmentId));
    if (column === "Gold") return s(bag.goldQty);
    if (column === "Gross") return num(bag.grossWt);
    if (column === "Net") return num(bag.netWtB);
    if (column === "Pure") return num(bag.pureWt);
    if (column === "Dia pcs") return String(n(bag.diaPcs));
    if (column === "Dia wt") return num(bag.diaWt);
    if (column === "CS pcs") return String(n(bag.csPcs));
    if (column === "CS wt") return num(bag.csWt);
    return "—";
  };
  const rows = filterBags(bags, applied).filter((b) => s(b.status) !== "cancelled");
  const groups = groupByDept(rows, deptName);
  const shownGroups = (() => {
    let left = 200;
    const shown: typeof groups = [];
    for (const group of groups) {
      if (left <= 0) break;
      const slice = group.rows.slice(0, left);
      left -= slice.length;
      shown.push({ ...group, rows: slice });
    }
    return shown;
  })();
  const movements = list(store, "bagMovements");
  const lots = list(store, "materialLots");
  const txns = list(store, "materialTxns");
  const dust = list(store, "dustLogs");
  const pos = list(store, "purchaseOrders");
  const reqs = list(store, "materialRequisitions");
  const recovery = list(store, "recoveryTxns");
  const ledger = list(store, "karigarMetalLedger");
  const employees = list(store, "mfgEmployees");

  const shopReport = shopReportById(reportId);
  const shopTable = shopReport && store ? shopReportTable(store, reportId, shopApplied) : null;
  const activeGroup = REPORT_TREE.find((g) => g.group === groupParam);
  const shopGroup = SHOP_REPORT_GROUPS.find((group) => group.reports.some((report) => report.id === reportId)) || SHOP_REPORT_GROUPS.find((group) => group.id === groupParam);
  const reportLabel = shopReport?.label || REPORT_TREE.flatMap((g) => g.reports).find((r) => r.id === reportId)?.label || reportId;
  const needle = listQuery.trim().toLowerCase();
  const visibleMfg = REPORT_TREE.map((group) => ({
    ...group,
    reports: group.reports.filter((report) => !needle || report.label.toLowerCase().includes(needle) || group.group.includes(needle)),
  })).filter((group) => group.reports.length);
  const visibleShop = SHOP_REPORT_GROUPS.map((group) => ({
    ...group,
    reports: group.reports.filter((report) => !needle || report.label.toLowerCase().includes(needle) || report.caption.toLowerCase().includes(needle) || group.label.toLowerCase().includes(needle)),
  })).filter((group) => group.reports.length);

  const exportCurrent = () => {
    if (shopReport && shopTable) {
      exportCsv(`${reportId}.csv`, shopTable.headers, shopTable.rows);
      return;
    }
    if (reportId.startsWith("mat") || reportId === "cert_batch" || reportId === "stock_ledger") {
      exportCsv(
        `${reportId}.csv`,
        ["Code", "Name", "Type", "Weight", "Qty", "Dept", "Location", "Cert"],
        lots.map((l) => [s(l.code), s(l.name), s(l.type), n(l.weight), n(l.qty), deptName(s(l.departmentId)), s(l.location), s(l.certBatchNo)]),
      );
      return;
    }
    if (reportId.includes("move") || reportId === "inout_wt") {
      exportCsv(
        `${reportId}.csv`,
        ["When", "Bag", "From", "To", "In", "Out", "Loss", "User"],
        movements.map((m) => [s(m.at), s(m.bagNo), deptName(s(m.fromDeptId)), deptName(s(m.toDeptId)), n(m.inWt), n(m.outWt), n(m.lossWt), s(m.userName)]),
      );
      return;
    }
    exportCsv(
      `${reportId}.csv`,
      ["Bag", "Style", "Order", "Client", "Dept", "Employee", "Gross", "Net", "Pure", "Dia pcs", "Dia wt", "Status", "Exp del"],
      rows.map((b) => [
        s(b.bagNo),
        s(b.styleNo),
        s(b.orderNo),
        s(b.clientName),
        deptName(s(b.departmentId)),
        s(b.employeeName),
        n(b.grossWt),
        n(b.netWtB),
        n(b.pureWt),
        n(b.diaPcs),
        n(b.diaWt),
        s(b.status),
        s(b.expDelDate),
      ]),
    );
  };

  const printCurrent = () => {
    if (!shopReport || !shopTable) return;
    const head = shopTable.headers.map((header) => `<th>${escapeHtml(header)}</th>`).join("");
    const body = shopTable.rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`).join("");
    printHtml(
      reportLabel,
      `<h1>${escapeHtml(reportLabel)}</h1>
       <p class="meta">${escapeHtml(shopTable.note)} · ${shopTable.rows.length} rows${shopApplied.from || shopApplied.to ? ` · ${escapeHtml(shopApplied.from || "start")} to ${escapeHtml(shopApplied.to || "today")}` : ""}</p>
       <table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`,
    );
  };

  const pivotByDeptMetal = departments.map((d) => {
    const inDept = rows.filter((b) => b.departmentId === d.id);
    const byMetal = new Map<string, number>();
    for (const b of inDept) {
      const m = s(b.goldQty, "UNK");
      byMetal.set(m, (byMetal.get(m) || 0) + n(b.grossWt));
    }
    return { dept: s(d.name), bags: inDept.length, metals: Array.from(byMetal.entries()) };
  });

  const totals = {
    gross: sumField(rows, (r) => n(r.grossWt)),
    net: sumField(rows, (r) => n(r.netWtB)),
    pure: sumField(rows, (r) => n(r.pureWt)),
    diaPcs: sumField(rows, (r) => n(r.diaPcs)),
    diaWt: sumField(rows, (r) => n(r.diaWt)),
  };

  const whatWhere = departments.map((d) => {
    const inDept = rows.filter((b) => b.departmentId === d.id);
    return {
      dept: s(d.name),
      bags: inDept.length,
      styles: new Set(inDept.map((b) => s(b.styleNo))).size,
      gross: sumField(inDept, (b) => n(b.grossWt)),
      dia: sumField(inDept, (b) => n(b.diaWt)),
      overdue: inDept.filter(
        (b) =>
          bagTone({
            repairing: Boolean(b.repairing),
            unacknowledged: Boolean(b.unacknowledged),
            status: s(b.status),
            expDelDate: s(b.expDelDate),
            asOn: applied.asOn,
          }) === "overdue",
      ).length,
    };
  });

  const openPos = pos.filter((p) => s(p.status) !== "completed" && s(p.status) !== "cancelled");

  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="min-w-0 max-h-[42vh] overflow-y-auto rounded-xl border border-[var(--line)] bg-[var(--panel)] p-2 lg:max-h-[calc(100vh-7rem)]">
        <Field label="Find a report">
          <Input value={listQuery} onChange={(event) => setListQuery(event.target.value)} placeholder="Ledger, sale, girvi, bag" aria-label="Find a report" />
        </Field>
        <p className="mt-3 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">Manufacturing</p>
        {visibleMfg.map((g) => (
          <div key={g.group} className="mb-2">
            <div className="px-2 py-1 text-xs font-semibold capitalize text-[var(--ink)]">{g.group === "wip" ? "WIP" : g.group}</div>
            <ul className="space-y-0.5">
              {g.reports.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => setReportId(r.id)}
                    className={`w-full whitespace-normal break-words rounded-md px-2 py-1.5 text-left text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                      reportId === r.id ? "bg-[var(--ink)] text-[var(--paper)]" : "hover:bg-[var(--mist)]"
                    }`}
                  >
                    {r.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <p className="mt-2 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">Shop print</p>
        {visibleShop.map((g) => (
          <div key={g.id} className="mb-2">
            <div className="px-2 py-1 text-xs font-semibold text-[var(--ink)]">{g.label}</div>
            <ul className="space-y-0.5">
              {g.reports.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => setReportId(r.id)}
                    className={`w-full whitespace-normal break-words rounded-md px-2 py-1.5 text-left text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                      reportId === r.id ? "bg-[var(--ink)] text-[var(--paper)]" : "hover:bg-[var(--mist)]"
                    }`}
                  >
                    {r.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {!visibleMfg.length && !visibleShop.length ? <p className="px-2 py-3 text-xs text-[var(--muted)]">No report matches that search.</p> : null}
      </aside>

      <div className="min-w-0">
        <PageHeader
          title={reportLabel}
          subtitle={
            shopReport
              ? `${shopGroup?.label || "Shop print"} · ${shopTable?.rows.length || 0} rows · print only`
              : `Group: ${(activeGroup?.group || groupParam).toUpperCase()} · As on ${applied.asOn}`
          }
          action={
            <div className="flex flex-wrap gap-2">
              {shopReport ? (
                <Button type="button" variant="ghost" onClick={printCurrent}>
                  Print
                </Button>
              ) : null}
              <Button type="button" variant="ghost" onClick={exportCurrent}>
                Export Excel/CSV
              </Button>
            </div>
          }
        />
        <DeskGuide desk="reports" />
        {shopReport ? (
          <form
            className="mt-3 grid gap-3 rounded-xl border border-[var(--line)] bg-[var(--panel)] p-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto]"
            onSubmit={(event) => {
              event.preventDefault();
              setShopApplied({ ...shopFilters });
            }}
          >
            <Field label="From">
              <Input type="date" value={shopFilters.from} onChange={(event) => setShopFilters({ ...shopFilters, from: event.target.value })} />
            </Field>
            <Field label="To">
              <Input type="date" value={shopFilters.to} onChange={(event) => setShopFilters({ ...shopFilters, to: event.target.value })} />
            </Field>
            <Field label="Party">
              <Input value={shopFilters.party} onChange={(event) => setShopFilters({ ...shopFilters, party: event.target.value })} placeholder="Priya" />
            </Field>
            <Field label="Search">
              <Input value={shopFilters.query} onChange={(event) => setShopFilters({ ...shopFilters, query: event.target.value })} placeholder="Bill or tag" />
            </Field>
            <div className="flex items-end">
              <Button type="submit">Show report</Button>
            </div>
          </form>
        ) : (
          <FilterBar
            departments={departments.map((d) => ({ id: s(d.id), name: s(d.name) }))}
            categories={categories}
            manufacturers={manufacturers.map((m) => ({ id: s(m.id), name: s(m.name) }))}
            value={filters}
            onChange={setFilters}
            onShow={() => setApplied({ ...filters })}
            extra={<StatusLegend />}
          />
        )}

        {!shopReport && rows.length > 200 ? (
          <p className="mt-3 text-sm text-[var(--muted)]">
            Showing the first 200 of {rows.length} bags. Narrow the filters to review the rest. Export includes every matching bag.
          </p>
        ) : null}

        <div className="mt-4">
          {shopReport && shopTable ? (
            <div className="space-y-3">
              <p className="text-sm text-[var(--muted)]">{shopTable.note}</p>
              {shopTable.rows.length ? (
                <DenseTable headers={shopTable.headers} compact>
                  {shopTable.rows.map((row, index) => (
                    <DenseRow key={`${reportId}-${index}`}>
                      {row.map((cell, cellIndex) => (
                        <td key={`${reportId}-${index}-${cellIndex}`} className={cellIndex === 0 ? dtx : dtd}>
                          {cell}
                        </td>
                      ))}
                    </DenseRow>
                  ))}
                </DenseTable>
              ) : (
                <Empty>{shopTable.note} No rows match the current filters.</Empty>
              )}
            </div>
          ) : null}
          {(reportId === "bag_status" || reportId === "bag_status_detail" || reportId === "bag_current" || reportId === "master_bag") && (
            <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-white">
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-xs">
                  <thead className="bg-[var(--mist)] text-[var(--muted)]">
                    <tr>
                      {["Employee", "Stamp", "Client", "Bag", "Style", "Order", "Qty", "Gold", "Gross", "Net (B)", "Pure", "Dia pcs", "Dia wt", "CS", "Category", "Exp del"].map((h) => (
                        <th key={h} className="whitespace-nowrap px-2 py-2 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {shownGroups.map((g) => (
                      <Fragment key={g.deptId}>
                        <DeptGroupHeader name={g.name} count={g.rows.length} colSpan={16} />
                        {g.rows.map((b) => {
                          const tone = bagTone({
                            repairing: Boolean(b.repairing),
                            unacknowledged: Boolean(b.unacknowledged),
                            status: s(b.status),
                            expDelDate: s(b.expDelDate),
                            asOn: applied.asOn,
                          });
                          return (
                            <DenseRow key={s(b.id)} tone={tone}>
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
                            </DenseRow>
                          );
                        })}
                      </Fragment>
                    ))}
                  </tbody>
                  <tfoot className="bg-[var(--mist)] font-medium">
                    <tr>
                      <td className={dtx} colSpan={8}>Totals ({rows.length})</td>
                      <td className={dtd}>{num(totals.gross)}</td>
                      <td className={dtd}>{num(totals.net)}</td>
                      <td className={dtd}>{num(totals.pure)}</td>
                      <td className={dtd}>{num(totals.diaPcs, 0)}</td>
                      <td className={dtd}>{num(totals.diaWt)}</td>
                      <td colSpan={3} />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {(reportId === "what_where" || reportId === "what_where_sum" || reportId === "floor_stock" || reportId === "floor_balance") && (
            <DenseTable headers={["Department", "Bags", "Styles", "Gross wt", "Dia wt", "Overdue"]}>
              {whatWhere.map((r) => (
                <DenseRow key={r.dept}>
                  <td className={dtx}>{r.dept}</td>
                  <td className={dtd}>{r.bags}</td>
                  <td className={dtd}>{r.styles}</td>
                  <td className={dtd}>{num(r.gross)}</td>
                  <td className={dtd}>{num(r.dia)}</td>
                  <td className={dtd}>{r.overdue}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}

          {(reportId === "bag_material" || reportId === "tree_master") && (
            <DenseTable headers={bagReportColumns}>
              {rows.map((b) => (
                <DenseRow key={s(b.id)}>
                  {bagReportColumns.map((column) => (
                    <td key={column} className={column === "Bag" || column === "Style" || column === "Dept" || column === "Gold" ? dtx : dtd}>
                      {bagReportCell(b, column)}
                    </td>
                  ))}
                </DenseRow>
              ))}
            </DenseTable>
          )}

          {(reportId === "open_order" || reportId === "po_open") && (
            <DenseTable headers={["Order no", "Date", "Client", "Status", "Lines", "Net wt", "Dia wt", "Remarks"]}>
              {openPos.map((po) => {
                const ls = Array.isArray(po.lines) ? po.lines : [];
                return (
                  <DenseRow key={s(po.id)}>
                    <td className={dtx}>{s(po.orderNo)}</td>
                    <td className={dtd}>{s(po.orderDate)}</td>
                    <td className={dtx}>{s(po.clientName)}</td>
                    <td className={dtx}>{s(po.status)}</td>
                    <td className={dtd}>{ls.length}</td>
                    <td className={dtd}>{num(ls.reduce((a: number, l: { metalWeights?: { netWtB?: number; netWt?: number } }) => a + n(l.metalWeights?.netWtB ?? l.metalWeights?.netWt), 0))}</td>
                    <td className={dtd}>{num(ls.reduce((a: number, l: { diamond?: { wt?: number } }) => a + n(l.diamond?.wt), 0))}</td>
                    <td className={dtx}>{s(po.remarks)}</td>
                  </DenseRow>
                );
              })}
            </DenseTable>
          )}

          {(reportId === "jobwork_as_on" || reportId === "jobwork_book") && (
            <div className="space-y-4">
              <DenseTable headers={["Bag", "Client", "Dept", "Employee", "Gross", "Pure", "Status", "Notes"]}>
                {rows.map((b) => (
                  <DenseRow key={s(b.id)} tone={bagTone({ repairing: Boolean(b.repairing), status: s(b.status), expDelDate: s(b.expDelDate), asOn: applied.asOn })}>
                    <td className={dtx}>{s(b.bagNo)}</td>
                    <td className={dtx}>{s(b.clientName)}</td>
                    <td className={dtx}>{deptName(s(b.departmentId))}</td>
                    <td className={dtx}>{s(b.employeeName) || "—"}</td>
                    <td className={dtd}>{num(b.grossWt)}</td>
                    <td className={dtd}>{num(b.pureWt)}</td>
                    <td className={dtx}>{s(b.status)}</td>
                    <td className={dtx}>{s(b.notes) || "—"}</td>
                  </DenseRow>
                ))}
              </DenseTable>
              {reportId === "jobwork_book" ? (
                <Panel title="Pivot · Dept × Metal gross">
                  <DenseTable headers={["Department", "Bags", "Metal breakdown"]}>
                    {pivotByDeptMetal.map((r) => (
                      <DenseRow key={r.dept}>
                        <td className={dtx}>{r.dept}</td>
                        <td className={dtd}>{r.bags}</td>
                        <td className={dtx}>
                          {r.metals.map(([m, wt]) => `${m}: ${num(wt)}`).join(" · ") || "—"}
                        </td>
                      </DenseRow>
                    ))}
                  </DenseTable>
                </Panel>
              ) : null}
            </div>
          )}

          {(reportId === "bag_move" || reportId === "bag_move_day" || reportId === "dept_move_detail") && (
            <DenseTable headers={["When", "Bag", "From", "To", "In wt", "Out wt", "Loss", "User", "Note"]}>
              {movements.map((m) => (
                <DenseRow key={s(m.id)}>
                  <td className={dtd}>{new Date(s(m.at)).toLocaleString("en-IN")}</td>
                  <td className={dtx}>{s(m.bagNo)}</td>
                  <td className={dtx}>{deptName(s(m.fromDeptId))}</td>
                  <td className={dtx}>{deptName(s(m.toDeptId))}</td>
                  <td className={dtd}>{num(m.inWt)}</td>
                  <td className={dtd}>{num(m.outWt)}</td>
                  <td className={dtd}>{num(m.lossWt)}</td>
                  <td className={dtx}>{s(m.userName)}</td>
                  <td className={dtx}>{s(m.note)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}

          {(reportId === "dept_move_sum" || reportId === "inout_wt") && (
            <DenseTable headers={["Department", "Moves in", "Moves out", "In wt", "Out wt", "Loss wt"]}>
              {departments.map((d) => {
                const inn = movements.filter((m) => m.toDeptId === d.id);
                const out = movements.filter((m) => m.fromDeptId === d.id);
                return (
                  <DenseRow key={s(d.id)}>
                    <td className={dtx}>{s(d.name)}</td>
                    <td className={dtd}>{inn.length}</td>
                    <td className={dtd}>{out.length}</td>
                    <td className={dtd}>{num(sumField(inn, (m) => n(m.inWt)))}</td>
                    <td className={dtd}>{num(sumField(out, (m) => n(m.outWt)))}</td>
                    <td className={dtd}>{num(sumField(out, (m) => n(m.lossWt)))}</td>
                  </DenseRow>
                );
              })}
            </DenseTable>
          )}

          {(reportId === "mat_as_on" || reportId === "mat_detail" || reportId === "mat_book" || reportId === "mat_recon" || reportId === "cert_batch") && (
            <DenseTable headers={["Code", "Name", "Type", "Weight", "Qty", "Dept", "Location", "Cert batch"]}>
              {lots.map((l) => (
                <DenseRow key={s(l.id)}>
                  <td className={dtx}>{s(l.code)}</td>
                  <td className={dtx}>{s(l.name)}</td>
                  <td className={dtx}>{s(l.type)}</td>
                  <td className={dtd}>{num(l.weight)}</td>
                  <td className={dtd}>{num(l.qty, 2)}</td>
                  <td className={dtx}>{deptName(s(l.departmentId))}</td>
                  <td className={dtx}>{s(l.location)}</td>
                  <td className={dtx}>{s(l.certBatchNo) || "—"}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}

          {(reportId === "stock_ledger" || reportId === "mat_txn") && (
            <DenseTable headers={["When", "Lot", "Kind", "Weight", "Qty", "From", "To", "Note"]}>
              {txns.map((t) => (
                <DenseRow key={s(t.id)}>
                  <td className={dtd}>{new Date(s(t.at)).toLocaleString("en-IN")}</td>
                  <td className={dtx}>{s(lots.find((l) => l.id === t.lotId)?.code)}</td>
                  <td className={dtx}>{s(t.kind)}</td>
                  <td className={dtd}>{num(t.weight)}</td>
                  <td className={dtd}>{num(t.qty, 2)}</td>
                  <td className={dtx}>{deptName(s(t.fromDeptId))}</td>
                  <td className={dtx}>{deptName(s(t.toDeptId))}</td>
                  <td className={dtx}>{s(t.note)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}

          {(reportId === "dust" || reportId === "dust_month") && (
            <DenseTable headers={["When", "Department", "Grams", "Note"]}>
              {dust.map((d) => (
                <DenseRow key={s(d.id)}>
                  <td className={dtd}>{new Date(s(d.at)).toLocaleString("en-IN")}</td>
                  <td className={dtx}>{deptName(s(d.departmentId))}</td>
                  <td className={dtd}>{num(d.grams)}</td>
                  <td className={dtx}>{s(d.note)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}

          {(reportId === "prod_report" || reportId === "prod_setting" || reportId === "prod_txn" || reportId === "fg_dcb") && (
            <DenseTable headers={["Bag", "Style", "Stage", "Dept", "Employee", "Gross", "Pure", "Dia", "Cost", "Status"]}>
              {rows.map((b) => (
                <DenseRow key={s(b.id)}>
                  <td className={dtx}>{s(b.bagNo)}</td>
                  <td className={dtx}>{s(b.styleNo)}</td>
                  <td className={dtx}>{s(b.pipelineStage)}</td>
                  <td className={dtx}>{deptName(s(b.departmentId))}</td>
                  <td className={dtx}>{s(b.employeeName) || "—"}</td>
                  <td className={dtd}>{num(b.grossWt)}</td>
                  <td className={dtd}>{num(b.pureWt)}</td>
                  <td className={dtd}>{n(b.diaPcs)}/{num(b.diaWt)}</td>
                  <td className={dtd}>{num(b.estimatedCost, 0)}</td>
                  <td className={dtx}>{s(b.status)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}

          {(reportId === "prod_pivot" || reportId === "work_dist") && (
            <DenseTable headers={["Department / Employee", "Bags", "Gross", "Dia wt", "Est. cost"]}>
              {employees.map((e) => {
                const mine = rows.filter((b) => b.employeeId === e.id || s(b.employeeName) === s(e.name));
                if (!mine.length) return null;
                return (
                  <DenseRow key={s(e.id)}>
                    <td className={dtx}>{s(e.name)} · {deptName(s(e.departmentId))}</td>
                    <td className={dtd}>{mine.length}</td>
                    <td className={dtd}>{num(sumField(mine, (b) => n(b.grossWt)))}</td>
                    <td className={dtd}>{num(sumField(mine, (b) => n(b.diaWt)))}</td>
                    <td className={dtd}>{num(sumField(mine, (b) => n(b.estimatedCost)), 0)}</td>
                  </DenseRow>
                );
              })}
              {pivotByDeptMetal.map((r) => (
                <DenseRow key={`d-${r.dept}`}>
                  <td className={dtx}>Dept · {r.dept}</td>
                  <td className={dtd}>{r.bags}</td>
                  <td className={dtd}>{num(sumField(r.metals.map(([, wt]) => ({ w: wt })), (x) => x.w))}</td>
                  <td className={dtd}>—</td>
                  <td className={dtd}>—</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}

          {(reportId === "costing" || reportId === "bag_loss") && (
            <DenseTable headers={["Bag", "Style", "Metal cost", "Stone", "Labour", "Est. total", "Loss grams", "Note"]}>
              {rows.map((b) => {
                const loss = ledger.filter((l) => l.bagId === b.id && s(l.kind) === "loss");
                return (
                  <DenseRow key={s(b.id)}>
                    <td className={dtx}>{s(b.bagNo)}</td>
                    <td className={dtx}>{s(b.styleNo)}</td>
                    <td className={dtd}>{num(b.metalCost, 0)}</td>
                    <td className={dtd}>{num(b.stoneCost, 0)}</td>
                    <td className={dtd}>{num(b.labourCost, 0)}</td>
                    <td className={dtd}>{num(b.estimatedCost, 0)}</td>
                    <td className={dtd}>{num(sumField(loss, (l) => n(l.grams)))}</td>
                    <td className={dtx}>{s(b.notes) || "—"}</td>
                  </DenseRow>
                );
              })}
            </DenseTable>
          )}

          {reportId === "mat_req_pending" && (
            <DenseTable headers={["No", "Dept", "Material", "Qty", "Wt", "Status", "When"]}>
              {reqs.filter((r) => s(r.status) === "pending").map((r) => (
                <DenseRow key={s(r.id)}>
                  <td className={dtx}>{s(r.number)}</td>
                  <td className={dtx}>{deptName(s(r.departmentId))}</td>
                  <td className={dtx}>{s(r.materialName)}</td>
                  <td className={dtd}>{num(r.qty, 2)}</td>
                  <td className={dtd}>{num(r.weight)}</td>
                  <td className={dtx}>{s(r.status)}</td>
                  <td className={dtd}>{s(r.requestedAt)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}

          {reportId === "recovery_txn" && (
            <DenseTable headers={["When", "Dept", "Grams", "Pure", "Note"]}>
              {recovery.map((r) => (
                <DenseRow key={s(r.id)}>
                  <td className={dtd}>{new Date(s(r.at)).toLocaleString("en-IN")}</td>
                  <td className={dtx}>{deptName(s(r.departmentId))}</td>
                  <td className={dtd}>{num(r.grams)}</td>
                  <td className={dtd}>{num(r.pureGrams)}</td>
                  <td className={dtx}>{s(r.note)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}
        </div>

        <Panel title="How this desk is used" className="mt-4">
          <p className="text-xs text-[var(--muted)]">
            Manufacturing groups keep the bag print cuts. Shop print groups list the remaining ledger, outstanding, books, stock, sale, purchase, karigar, girvi, and bullion cuts. Daily entry stays on the desk that saves the work. Manufacturing row colours stay Repairing, Unacked, and Overdue.
          </p>
        </Panel>
      </div>
    </div>
  );
}

export default function MfgReportsPage() {
  return (
    <Suspense fallback={<Empty>Loading reports…</Empty>}>
      <MfgReportsInner />
    </Suspense>
  );
}
