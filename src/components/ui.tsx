"use client";

import { Children, cloneElement, isValidElement, useId, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";
import { Eye, EyeSlash } from "@phosphor-icons/react";
import { ColumnFilter, ListPager, ListToolbar, SortHeader, useListView } from "@/components/list-tools";

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" | "gold" | "quiet"; size?: "sm" | "md" | "lg" }) {
  const base =
    "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-45";
  const sizes = {
    sm: "h-8 px-3 text-[13px]",
    md: "h-9 px-3.5 text-sm",
    lg: "h-11 px-5 text-[15px]",
  };
  const styles = {
    primary: "bg-[var(--accent)] text-white shadow-[0_1px_2px_rgba(10,95,92,0.25)] hover:bg-[var(--accent-deep)] focus-visible:outline-[var(--accent)]",
    gold: "bg-[var(--gold)] text-[var(--ink)] shadow-[0_1px_2px_rgba(154,109,18,0.25)] hover:bg-[#d8a23c] focus-visible:outline-[var(--gold-deep)]",
    ghost: "border border-[var(--line)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--line-strong)] hover:bg-[var(--mist)] focus-visible:outline-[var(--accent)]",
    quiet: "text-[var(--ink-soft)] hover:bg-[var(--mist)] hover:text-[var(--ink)] focus-visible:outline-[var(--accent)]",
    danger: "bg-[var(--bad)] text-white hover:bg-[#931c13] focus-visible:outline-[var(--bad)]",
  };
  return <button type={type} className={`${base} ${sizes[size]} ${styles[variant]} ${className}`} {...props} />;
}

const control =
  "w-full rounded-lg border border-[var(--line)] bg-white text-sm text-[var(--ink)] shadow-[inset_0_1px_1px_rgba(15,36,56,0.03)] transition-[border-color,box-shadow] duration-150 placeholder:text-[#7b8a99] hover:border-[var(--line-strong)] focus:border-[var(--accent)] focus:outline-none focus:ring-[3px] focus:ring-[var(--focus)] disabled:cursor-not-allowed disabled:bg-[var(--mist)] disabled:text-[var(--muted)] [&:is(input,textarea):read-only]:bg-[var(--mist)] [&:is(input,textarea):read-only]:hover:border-[var(--line)]";

export function Input({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  const box = props.type === "checkbox" || props.type === "radio";
  if (box) return <input className={`h-4 w-4 accent-[var(--accent)] ${className}`} {...props} />;
  return <input className={`${control} h-9 px-3 ${className}`} {...props} />;
}

export function Select({ className = "", children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={`${control} h-9 cursor-pointer pl-3 pr-8 ${className}`} {...props}>
      {children}
    </select>
  );
}

export function Textarea({
  className = "",
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${control} min-h-[84px] px-3 py-2 ${className}`} {...props} />;
}

export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] font-medium text-[var(--ink-soft)]">
      {children}
    </label>
  );
}

export function PasswordInput({
  value,
  onChange,
  autoComplete,
  id,
  className = "h-11",
}: {
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  id?: string;
  className?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input id={id} type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} className={`${className} pr-11`} />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? "Hide password" : "Show password"}
        aria-pressed={show}
        className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-[var(--muted)] hover:bg-[var(--mist)] hover:text-[var(--ink)]"
      >
        {show ? <EyeSlash size={17} aria-hidden /> : <Eye size={17} aria-hidden />}
      </button>
    </div>
  );
}

const LABELABLE = new Set<unknown>(["input", "select", "textarea", Input, Select, Textarea, PasswordInput]);

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  const autoId = useId();
  const only = Children.count(children) === 1 && isValidElement<{ id?: string }>(children) && LABELABLE.has(children.type) ? children : null;
  const id = only ? only.props.id || autoId : undefined;
  return (
    <div className="min-w-0">
      <Label htmlFor={id}>{label}</Label>
      {only ? cloneElement(only, { id }) : children}
      {hint ? <p className="mt-1.5 text-xs text-[var(--muted)]">{hint}</p> : null}
    </div>
  );
}

export function Panel({
  title,
  subtitle,
  action,
  children,
  className = "",
}: {
  title?: string;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`min-w-0 rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title ? <h2 className="text-[15px] font-semibold text-[var(--ink)]">{title}</h2> : null}
            {subtitle ? <p className="mt-0.5 text-[13px] text-[var(--muted)]">{subtitle}</p> : null}
          </div>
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
    <div className="overflow-x-auto rounded-xl border border-[var(--line)] bg-white">
      <ListToolbar
        query={view.query}
        onQuery={view.setQuery}
        filtersOn={view.filtersOn}
        onFilters={view.setFiltersOn}
        total={view.total}
        sourceTotal={view.sourceTotal}
      />
      <table className="min-w-full text-left text-sm">
        <thead className="border-b border-[var(--line)] bg-[#f7f9fb] text-[var(--muted)]">
          <tr>
            {headers.map((h, index) => (
              <th key={h} className="whitespace-nowrap px-3 py-2.5 text-[12.5px] font-medium" aria-sort={view.sortCol === index ? (view.sortDir === "asc" ? "ascending" : "descending") : "none"}>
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
        <tbody className="divide-y divide-[var(--mist-strong)] [&>tr:hover]:bg-[#f7f9fb]">
          {view.shown.length ? view.shown : (
            <tr>
              <td colSpan={Math.max(1, headers.length)} className="px-3 py-6 text-center text-[var(--muted)]">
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
    <div className="min-w-0 rounded-2xl border border-[var(--line)] bg-[var(--panel)] px-4 py-3.5">
      <div className="truncate text-[13px] text-[var(--muted)]">{label}</div>
      <div className="mt-1 truncate text-[22px] font-semibold leading-tight tabular-nums tracking-[-0.02em] text-[var(--ink)]">{value}</div>
      {hint ? <div className="mt-0.5 truncate text-xs text-[var(--muted)]">{hint}</div> : null}
    </div>
  );
}

export function Badge({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "good" | "warn" | "bad" }) {
  const map = {
    default: "bg-[var(--mist)] text-[var(--ink-soft)] ring-[var(--line)]",
    good: "bg-[var(--ok-bg)] text-[var(--ok)] ring-[#b7e4cb]",
    warn: "bg-[var(--warn-bg)] text-[var(--warn)] ring-[#f5dc8a]",
    bad: "bg-[var(--bad-bg)] text-[var(--bad)] ring-[#f6c3bd]",
  };
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${map[tone]}`}>{children}</span>;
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
        {total} rows, page {page} of {pages}
      </span>
      <div className="flex gap-2">
        <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Previous
        </Button>
        <Button variant="ghost" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Next
        </Button>
      </div>
    </div>
  );
}

export function Empty({ children, hint }: { children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-[var(--line)] bg-[#fafbfc] px-4 py-8 text-center">
      <p className="text-sm font-medium text-[var(--ink-soft)]">{children}</p>
      {hint ? <p className="mt-1 text-[13px] text-[var(--muted)]">{hint}</p> : null}
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 max-w-3xl">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.025em] text-[var(--ink)]">{title}</h1>
        {subtitle ? <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">{subtitle}</p> : null}
      </div>
      {action ? <div className="flex flex-wrap items-center gap-2">{action}</div> : null}
    </div>
  );
}
