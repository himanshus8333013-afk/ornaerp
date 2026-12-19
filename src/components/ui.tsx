"use client";

import { Children, cloneElement, isValidElement, useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";
import { ColumnFilter, ListPager, ListToolbar, SortHeader, useListView } from "@/components/list-tools";

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" | "gold" }) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50";
  const styles = {
    primary: "bg-[var(--accent)] text-white hover:bg-[var(--accent-deep)] focus-visible:outline-[var(--accent)]",
    gold: "bg-[var(--gold)] text-[var(--ink)] hover:brightness-105 focus-visible:outline-[var(--ink)]",
    ghost: "bg-[var(--paper)] text-[var(--ink)] border border-[var(--line)] hover:bg-[var(--mist)]",
    danger: "bg-[var(--bad)] text-white hover:brightness-95",
  };
  return <button className={`${base} ${styles[variant]} ${className}`} {...props} />;
}

export function Input({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25 ${className}`}
      {...props}
    />
  );
}

export function Select({ className = "", children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25 ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({
  className = "",
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25 ${className}`}
      {...props}
    />
  );
}

export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return <label htmlFor={htmlFor} className="mb-1 block text-xs font-medium text-[var(--muted)]">{children}</label>;
}

const LABELABLE = new Set<unknown>(["input", "select", "textarea", Input, Select, Textarea]);

export function Field({ label, children }: { label: string; children: ReactNode }) {
  const autoId = useId();
  const only = Children.count(children) === 1 && isValidElement<{ id?: string }>(children) && LABELABLE.has(children.type) ? children : null;
  const id = only ? only.props.id || autoId : undefined;
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      {only ? cloneElement(only, { id }) : children}
    </div>
  );
}

export function Panel({
  title,
  action,
  children,
  className = "",
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`animate-rise min-w-0 rounded-xl border border-[var(--line)] bg-[var(--panel)] p-4 shadow-[0_1px_2px_rgba(16,42,67,0.04)] ${className}`}
    >
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between gap-3 border-b border-[var(--mist)] pb-2">
          {title ? <h2 className="text-base font-semibold text-[var(--ink)]">{title}</h2> : <span />}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Table({ headers, children, pageSize = 50 }: { headers: string[]; children: ReactNode; pageSize?: number }) {
  const rows = Children.toArray(children);
  const view = useListView(rows, pageSize);
  return (
    <div className="overflow-x-auto rounded-lg border border-[var(--line)]">
      <ListToolbar
        query={view.query}
        onQuery={view.setQuery}
        filtersOn={view.filtersOn}
        onFilters={view.setFiltersOn}
        total={view.total}
        sourceTotal={view.sourceTotal}
      />
      <table className="min-w-full text-left text-sm">
        <thead className="bg-[var(--mist)] text-[var(--muted)]">
          <tr>
            {headers.map((h, index) => (
              <th key={h} className="px-3 py-2 font-medium whitespace-nowrap" aria-sort={view.sortCol === index ? (view.sortDir === "asc" ? "ascending" : "descending") : "none"}>
                <SortHeader label={h} active={view.sortCol === index} direction={view.sortDir} onSort={() => view.toggleSort(index)} />
              </th>
            ))}
          </tr>
          {view.filtersOn ? (
            <tr>
              {headers.map((h, index) => (
                <th key={`${h}-filter`} className="px-3 pb-2 font-normal">
                  <ColumnFilter label={h} value={view.columnFilters[index] || ""} onChange={(value) => view.setColumnFilter(index, value)} />
                </th>
              ))}
            </tr>
          ) : null}
        </thead>
        <tbody className="divide-y divide-[var(--line)] bg-white">
          {view.shown.length ? view.shown : (
            <tr>
              <td colSpan={Math.max(1, headers.length)} className="px-3 py-4 text-[var(--muted)]">
                No rows match this search.
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <ListPager page={view.page} pages={view.pages} onPage={view.setPage} />
    </div>
  );
}

export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="animate-rise rounded-xl border border-[var(--line)] bg-[var(--panel)] p-4 shadow-[0_1px_2px_rgba(16,42,67,0.04)]">
      <div className="text-xs font-medium text-[var(--muted)]">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-[var(--ink)]">{value}</div>
      {hint ? <div className="mt-1 text-xs text-[var(--muted)]">{hint}</div> : null}
    </div>
  );
}

export function Badge({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "good" | "warn" | "bad" }) {
  const map = {
    default: "bg-[var(--mist)] text-[var(--ink)]",
    good: "bg-[var(--ok-bg)] text-[var(--ok)]",
    warn: "bg-[var(--warn-bg)] text-[var(--warn)]",
    bad: "bg-[var(--bad-bg)] text-[var(--bad)]",
  };
  return <span className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${map[tone]}`}>{children}</span>;
}

export function Pager({
  page,
  pages,
  total,
  onPage,
}: {
  page: number;
  pages: number;
  total: number;
  onPage: (page: number) => void;
}) {
  if (pages <= 1) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-[var(--muted)]">
      <span>
        {total} rows · page {page} of {pages}
      </span>
      <div className="flex gap-2">
        <Button type="button" variant="ghost" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Previous
        </Button>
        <Button type="button" variant="ghost" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Next
        </Button>
      </div>
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-sm text-[var(--muted)]">{children}</p>;
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink)]">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-[var(--muted)]">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}
