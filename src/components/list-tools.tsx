"use client";

import { Children, isValidElement, useEffect, useMemo, useState, type ReactNode } from "react";
import { CaretDown, CaretUp, Funnel, MagnifyingGlass } from "@phosphor-icons/react";

function nodeText(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join(" ");
  if (isValidElement<{ children?: ReactNode }>(node)) return nodeText(node.props.children);
  return "";
}

function rowCells(row: ReactNode): string[] {
  if (!isValidElement<{ children?: ReactNode }>(row)) return [nodeText(row)];
  return Children.toArray(row.props.children).map((cell) => nodeText(cell).replace(/\s+/g, " ").trim());
}

function compareCells(a: string, b: string) {
  const left = a.replace(/,/g, "").replace(/[^\d.-]/g, "");
  const right = b.replace(/,/g, "").replace(/[^\d.-]/g, "");
  const leftNum = Number(left);
  const rightNum = Number(right);
  const numeric = left !== "" && right !== "" && Number.isFinite(leftNum) && Number.isFinite(rightNum) && /[\d]/.test(a) && /[\d]/.test(b);
  if (numeric) return leftNum - rightNum;
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

export function useListView(rows: ReactNode[], pageSize: number) {
  const [query, setQuery] = useState("");
  const [filtersOn, setFiltersOn] = useState(false);
  const [columnFilters, setColumnFilters] = useState<string[]>([]);
  const [sortCol, setSortCol] = useState<number | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);

  const prepared = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = rows.filter((row) => {
      const cells = rowCells(row);
      if (needle && !cells.join(" ").toLowerCase().includes(needle)) return false;
      return columnFilters.every((value, index) => {
        const needleCol = value.trim().toLowerCase();
        if (!needleCol) return true;
        return (cells[index] || "").toLowerCase().includes(needleCol);
      });
    });
    if (sortCol == null) return filtered;
    return filtered.slice().sort((a, b) => {
      const result = compareCells(rowCells(a)[sortCol] || "", rowCells(b)[sortCol] || "");
      return sortDir === "asc" ? result : -result;
    });
  }, [rows, query, columnFilters, sortCol, sortDir]);

  const pages = Math.max(1, Math.ceil(prepared.length / pageSize));
  const safePage = Math.min(page, pages);
  const shown = prepared.length > pageSize ? prepared.slice((safePage - 1) * pageSize, safePage * pageSize) : prepared;

  useEffect(() => {
    setPage(1);
  }, [query, columnFilters, sortCol, sortDir, rows.length]);

  function toggleSort(index: number) {
    if (sortCol === index) setSortDir((dir) => (dir === "asc" ? "desc" : "asc"));
    else {
      setSortCol(index);
      setSortDir("asc");
    }
  }

  function setColumnFilter(index: number, value: string) {
    setColumnFilters((prev) => {
      const next = prev.slice();
      next[index] = value;
      return next;
    });
  }

  return {
    query,
    setQuery,
    filtersOn,
    setFiltersOn,
    columnFilters,
    setColumnFilter,
    sortCol,
    sortDir,
    toggleSort,
    page: safePage,
    pages,
    setPage,
    shown,
    total: prepared.length,
    sourceTotal: rows.length,
  };
}

export function ListToolbar({
  query,
  onQuery,
  filtersOn,
  onFilters,
  total,
  sourceTotal,
}: {
  query: string;
  onQuery: (value: string) => void;
  filtersOn: boolean;
  onFilters: (value: boolean) => void;
  total: number;
  sourceTotal: number;
}) {
  if (sourceTotal === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-[var(--line)] bg-white px-3 py-2.5">
      <label className="relative min-w-[12rem] flex-1">
        <span className="sr-only">Search this list</span>
        <MagnifyingGlass size={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)]" aria-hidden />
        <input
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          className="h-8 w-full rounded-lg border border-[var(--line)] bg-[#fafbfc] pl-8 pr-2.5 text-[13px] text-[var(--ink)] outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-[#7b8a99] hover:border-[var(--line-strong)] focus:border-[var(--accent)] focus:bg-white focus:ring-[3px] focus:ring-[var(--focus)]"
          placeholder="Search name, number, or amount"
        />
      </label>
      <button
        type="button"
        className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[13px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
          filtersOn ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-deep)]" : "border-[var(--line)] bg-white text-[var(--ink-soft)] hover:bg-[var(--mist)]"
        }`}
        aria-pressed={filtersOn}
        onClick={() => onFilters(!filtersOn)}
      >
        <Funnel size={14} aria-hidden />
        {filtersOn ? "Hide filters" : "Column filters"}
      </button>
      <span className="ml-auto text-xs tabular-nums text-[var(--muted)]">
        {total === sourceTotal ? `${total} rows` : `${total} of ${sourceTotal} rows`}
      </span>
    </div>
  );
}

export function SortHeader({
  label,
  active,
  direction,
  onSort,
}: {
  label: string;
  active: boolean;
  direction: "asc" | "desc";
  onSort: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSort}
      className={`inline-flex items-center gap-1 font-medium hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${active ? "text-[var(--ink)]" : "text-[var(--muted)]"}`}
    >
      {label}
      {active ? (direction === "asc" ? <CaretUp size={11} weight="bold" aria-hidden /> : <CaretDown size={11} weight="bold" aria-hidden />) : null}
    </button>
  );
}

export function ColumnFilter({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <input
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-label={`Filter ${label}`}
      className="h-7 w-full min-w-[4.5rem] rounded-md border border-[var(--line)] bg-white px-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--focus)]"
      placeholder="Filter"
    />
  );
}

export function ListPager({
  page,
  pages,
  onPage,
}: {
  page: number;
  pages: number;
  onPage: (page: number) => void;
}) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-2 border-t border-[var(--line)] bg-[#fafbfc] px-3 py-2 text-xs text-[var(--muted)]">
      <span className="tabular-nums">
        Page {page} of {pages}
      </span>
      <div className="flex items-center gap-1.5">
        <button type="button" className="h-7 rounded-md border border-[var(--line)] bg-white px-2.5 text-[var(--ink-soft)] hover:bg-[var(--mist)] disabled:opacity-40" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Previous
        </button>
        <button type="button" className="h-7 rounded-md border border-[var(--line)] bg-white px-2.5 text-[var(--ink-soft)] hover:bg-[var(--mist)] disabled:opacity-40" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}
