"use client";

import Link from "next/link";
import { Children, useMemo, useState, type ReactNode } from "react";
import { Button, Input, Select } from "@/components/ui";
import { ColumnFilter, ListPager, ListToolbar, SortHeader, useListView } from "@/components/list-tools";
import { n, s } from "@/lib/ext";

export type BagRowTone = "none" | "repair" | "unacked" | "overdue";

export function bagTone(row: {
  repairing?: boolean;
  unacknowledged?: boolean;
  status?: string;
  expDelDate?: string;
  asOn?: string;
}): BagRowTone {
  if (row.repairing || row.status === "repair") return "repair";
  if (row.unacknowledged) return "unacked";
  if (row.expDelDate) {
    const asOn = row.asOn ? new Date(row.asOn + (row.asOn.length <= 10 ? "T00:00:00" : "")) : new Date();
    const exp = new Date(row.expDelDate.length <= 10 ? row.expDelDate + "T00:00:00" : row.expDelDate);
    if (!Number.isNaN(exp.getTime()) && exp.getTime() < asOn.getTime()) return "overdue";
  }
  return "none";
}

const TONE_CLASS: Record<BagRowTone, string> = {
  none: "",
  repair: "bg-[#F8E2E2]",
  unacked: "bg-[#E3EEF8]",
  overdue: "bg-[#FBE8D8]",
};

export function StatusLegend() {
  return (
    <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--muted)]">
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3 w-3 rounded-sm bg-[#F8E2E2] ring-1 ring-[#8B2E2E]/30" /> Repairing
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3 w-3 rounded-sm bg-[#E3EEF8] ring-1 ring-[#2B5A8A]/30" /> Unacknowledged
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3 w-3 rounded-sm bg-[#FBE8D8] ring-1 ring-[#8A5A00]/30" /> Overdue
      </span>
    </div>
  );
}

export type FilterState = {
  departmentId: string;
  category: string;
  asOn: string;
  watch: "all" | "watch" | "not_watch";
  bagNo: string;
  showShapes: boolean;
  manufacturerId: string;
  dateFrom: string;
  dateTo: string;
};

export function defaultFilters(asOn = new Date().toISOString().slice(0, 10)): FilterState {
  return {
    departmentId: "",
    category: "",
    asOn,
    watch: "all",
    bagNo: "",
    showShapes: false,
    manufacturerId: "",
    dateFrom: "",
    dateTo: "",
  };
}

export function FilterBar({
  departments,
  categories,
  manufacturers,
  value,
  onChange,
  onShow,
  extra,
}: {
  departments: { id: string; name: string }[];
  categories: string[];
  manufacturers?: { id: string; name: string }[];
  value: FilterState;
  onChange: (next: FilterState) => void;
  onShow?: () => void;
  extra?: ReactNode;
}) {
  const set = <K extends keyof FilterState>(key: K, v: FilterState[K]) => onChange({ ...value, [key]: v });
  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4 [&_label>span:first-child]:text-[13px] [&_label>span:first-child]:font-medium [&_label>span:first-child]:text-[var(--ink-soft)]">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
        <label className="space-y-1 text-xs">
          <span className="text-[var(--muted)]">Department</span>
          <Select value={value.departmentId} onChange={(e) => set("departmentId", e.target.value)}>
            <option value="">All</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </Select>
        </label>
        <label className="space-y-1 text-xs">
          <span className="text-[var(--muted)]">Category</span>
          <Select value={value.category} onChange={(e) => set("category", e.target.value)}>
            <option value="">All</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </label>
        {manufacturers?.length ? (
          <label className="space-y-1 text-xs">
            <span className="text-[var(--muted)]">Manufacturer</span>
            <Select value={value.manufacturerId} onChange={(e) => set("manufacturerId", e.target.value)}>
              <option value="">All</option>
              {manufacturers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </Select>
          </label>
        ) : null}
        <label className="space-y-1 text-xs">
          <span className="text-[var(--muted)]">As on date</span>
          <Input type="date" value={value.asOn} onChange={(e) => set("asOn", e.target.value)} />
        </label>
        <label className="space-y-1 text-xs">
          <span className="text-[var(--muted)]">From</span>
          <Input type="date" value={value.dateFrom} onChange={(e) => set("dateFrom", e.target.value)} />
        </label>
        <label className="space-y-1 text-xs">
          <span className="text-[var(--muted)]">To</span>
          <Input type="date" value={value.dateTo} onChange={(e) => set("dateTo", e.target.value)} />
        </label>
        <label className="space-y-1 text-xs">
          <span className="text-[var(--muted)]">Bag no</span>
          <Input placeholder="Search bag…" value={value.bagNo} onChange={(e) => set("bagNo", e.target.value)} />
        </label>
        <div className="space-y-1 text-xs sm:col-span-2">
          <span className="text-[var(--muted)]">Watch list</span>
          <div className="flex flex-wrap gap-3 pt-2">
            {(
              [
                ["all", "None"],
                ["watch", "Watch list"],
                ["not_watch", "Not in watch list"],
              ] as const
            ).map(([id, label]) => (
              <label key={id} className="inline-flex items-center gap-1.5 text-sm text-[var(--ink)]">
                <input type="radio" name="watch" checked={value.watch === id} onChange={() => set("watch", id)} />
                {label}
              </label>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex items-center gap-1.5 text-sm">
            <input type="checkbox" checked={value.showShapes} onChange={(e) => set("showShapes", e.target.checked)} />
            With shape detail
          </label>
          <StatusLegend />
          {extra}
        </div>
        {onShow ? (
          <Button type="button" variant="gold" onClick={onShow}>
            Show report
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export function ImagePreview({
  title,
  note,
  subtitle,
  src,
}: {
  title?: string;
  note?: string;
  subtitle?: string;
  src?: string;
}) {
  const label = note || title || "No image data";
  return (
    <div className="flex w-full max-w-[180px] flex-col overflow-hidden rounded-lg border border-[var(--line)] bg-[#111] text-white shadow-sm">
      <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-gradient-to-br from-[#1a1a1a] via-[#2a2418] to-[#0d0d0d] p-3 text-center">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={label} className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <div>
            <div className="mx-auto mb-2 h-10 w-16 rounded-full border border-[var(--gold)]/40 bg-[var(--gold)]/10" />
            <p className="text-[10px] leading-snug text-white/70">{label}</p>
          </div>
        )}
      </div>
      {subtitle ? <div className="truncate border-t border-white/10 px-2 py-1 text-[10px] text-white/60">{subtitle}</div> : null}
    </div>
  );
}

export function DeptGroupHeader({ name, count, colSpan = 17 }: { name: string; count?: number; colSpan?: number }) {
  return (
    <tr className="bg-[var(--gold-soft)]">
      <td colSpan={colSpan} className="px-3 py-2 text-xs font-semibold text-[var(--ink)]">
        Curr Dept: {name}
        {count != null ? <span className="ml-2 font-normal text-[var(--muted)]">({count})</span> : null}
      </td>
    </tr>
  );
}

/** Non-table wrapper when grouping cards/sections */
export function DeptGroup({ name, children, count }: { name: string; count?: number; children: ReactNode }) {
  return (
    <div className="border-b border-[var(--line)] last:border-b-0">
      <div className="bg-[var(--mist)] px-3 py-2 text-xs font-semibold text-[var(--ink)]">
        Curr Dept: {name}
        {count != null ? <span className="ml-2 font-normal text-[var(--muted)]">({count})</span> : null}
      </div>
      {children}
    </div>
  );
}

export function DenseTable({
  headers,
  children,
  footer,
  compact,
  pageSize = 50,
}: {
  headers: string[];
  children: ReactNode;
  footer?: ReactNode;
  compact?: boolean;
  pageSize?: number;
}) {
  const rows = Children.toArray(children);
  const view = useListView(rows, pageSize);
  return (
    <div className="max-w-full overflow-x-auto rounded-xl border border-[var(--line)] bg-white">
      <ListToolbar
        query={view.query}
        onQuery={view.setQuery}
        filtersOn={view.filtersOn}
        onFilters={view.setFiltersOn}
        total={view.total}
        sourceTotal={view.sourceTotal}
      />
      <table className={`min-w-full text-left ${compact ? "text-xs" : "text-[13.5px]"}`}>
        <thead className="sticky top-0 z-[1] border-b border-[var(--line)] bg-[#f7f9fb] text-[var(--muted)]">
          <tr>
            {headers.map((h, index) => (
              <th key={`${index}-${h}`} className="whitespace-nowrap px-3 py-2.5 text-[12.5px] font-medium" aria-sort={view.sortCol === index ? (view.sortDir === "asc" ? "ascending" : "descending") : "none"}>
                <SortHeader label={h} active={view.sortCol === index} direction={view.sortDir} onSort={() => view.toggleSort(index)} />
              </th>
            ))}
          </tr>
          {view.filtersOn ? (
            <tr>
              {headers.map((h, index) => (
                <th key={`${index}-${h}-filter`} className="px-3 pb-2 font-normal">
                  <ColumnFilter label={h} value={view.columnFilters[index] || ""} onChange={(value) => view.setColumnFilter(index, value)} />
                </th>
              ))}
            </tr>
          ) : null}
        </thead>
        <tbody className="divide-y divide-[var(--mist-strong)]">
          {view.shown.length ? view.shown : (
            <tr>
              <td colSpan={Math.max(1, headers.length)} className="px-3 py-6 text-center text-[var(--muted)]">
                No rows match this search.
              </td>
            </tr>
          )}
        </tbody>
        {footer ? <tfoot className="bg-[var(--mist)]/80 font-medium">{footer}</tfoot> : null}
      </table>
      <ListPager page={view.page} pages={view.pages} onPage={view.setPage} />
    </div>
  );
}

export function DenseRow({
  tone = "none",
  selected,
  onClick,
  children,
}: {
  tone?: BagRowTone;
  selected?: boolean;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <tr
      onClick={onClick}
      aria-selected={onClick ? Boolean(selected) : undefined}
      className={`transition-colors duration-100 ${
        selected
          ? "bg-[var(--accent-soft)] shadow-[inset_3px_0_0_var(--accent)]"
          : `${TONE_CLASS[tone]} ${onClick ? "hover:bg-[#f4f7f9]" : ""}`
      } ${onClick ? "cursor-pointer" : ""}`}
    >
      {children}
    </tr>
  );
}

export const dtd = "whitespace-nowrap px-3 py-2 tabular-nums";
export const dtx = "whitespace-nowrap px-3 py-2";

export function sumField<T>(rows: T[], pick: (r: T) => number): number {
  return Math.round(rows.reduce((a, r) => a + pick(r), 0) * 1000) / 1000;
}

export const MFG_MENU = [
  { href: "/app", label: "Dashboard", keywords: "overview kpi wip floor charts" },
  { href: "/app/po-orders", label: "Product order", keywords: "purchase order items document bags" },
  { href: "/app/bags", label: "Bags", keywords: "create metal issue transfer loss" },
  { href: "/app/wip", label: "Bag status", keywords: "report overdue department" },
  { href: "/app/production", label: "Production jobs", keywords: "job card karigar wax melt" },
  { href: "/app/wax-tree", label: "Casting", keywords: "casting wax scrap alloy" },
  { href: "/app/ghat-floor", label: "Ghat floor", keywords: "ghat central split" },
  { href: "/app/stock", label: "Stock and tags", keywords: "item tag design sauda bullion" },
  { href: "/app/material", label: "Material lots", keywords: "stock dust requisition" },
  { href: "/app/accounts", label: "Accounts", keywords: "outstanding ledger cash wage" },
  { href: "/app/books", label: "GST, girvi, books", keywords: "gst girvi kitty day book" },
  { href: "/app/mfg-reports", label: "Reports", keywords: "movement production material ledger sale purchase outstanding girvi" },
  { href: "/app/mfg-masters", label: "Production masters", keywords: "routing process employee" },
  { href: "/app/login", label: "Login", keywords: "user switch" },
];

export function MenuSearch({ className = "" }: { className?: string }) {
  const [q, setQ] = useState("");
  const hits = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return [];
    return MFG_MENU.filter((m) => `${m.label} ${m.keywords}`.toLowerCase().includes(needle)).slice(0, 6);
  }, [q]);

  return (
    <div className={`relative ${className}`}>
      <Input
        placeholder="Search manufacturing menus…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Search manufacturing menus"
      />
      {hits.length > 0 ? (
        <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-[var(--line)] bg-white shadow-lg">
          {hits.map((h) => (
            <li key={h.href}>
              <Link
                href={h.href}
                className="block px-3 py-2 text-sm hover:bg-[var(--mist)]"
                onClick={() => setQ("")}
              >
                {h.label}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function filterBags<T extends Record<string, unknown>>(
  bags: T[],
  f: FilterState,
  deptIdKey = "departmentId",
): T[] {
  return bags.filter((b) => {
    if (f.departmentId && s(b[deptIdKey]) !== f.departmentId) return false;
    if (f.category && s(b.category) !== f.category) return false;
    if (f.manufacturerId && s(b.manufacturerId) !== f.manufacturerId) return false;
    if (f.bagNo && !s(b.bagNo).toLowerCase().includes(f.bagNo.toLowerCase())) return false;
    if (f.watch === "watch" && !b.watchList) return false;
    if (f.watch === "not_watch" && b.watchList) return false;
    if (f.dateFrom || f.dateTo) {
      const created = s(b.createdAt).slice(0, 10);
      if (f.dateFrom && created && created < f.dateFrom) return false;
      if (f.dateTo && created && created > f.dateTo) return false;
    }
    return true;
  });
}

export function groupByDept<T extends { departmentId?: string }>(
  bags: T[],
  deptName: (id: string) => string,
): { deptId: string; name: string; rows: T[] }[] {
  const map = new Map<string, T[]>();
  for (const b of bags) {
    const id = s(b.departmentId, "unknown");
    if (!map.has(id)) map.set(id, []);
    map.get(id)!.push(b);
  }
  return Array.from(map.entries()).map(([deptId, rows]) => ({
    deptId,
    name: deptName(deptId),
    rows,
  }));
}

export function num(v: unknown, digits = 3): string {
  const x = n(v);
  return x.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: digits });
}
