import type { ReactNode } from "react";
import { CheckCircle, WarningCircle } from "@phosphor-icons/react/dist/ssr";
import type { Msg } from "@/lib/ext";

export function Notice({ msg }: { msg: Msg }) {
  if (!msg) return null;
  const ok = msg.tone === "ok";
  const Icon = ok ? CheckCircle : WarningCircle;
  return (
    <p
      role={ok ? "status" : "alert"}
      className={`mt-3 flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-sm ${
        ok ? "border-[#b7e4cb] bg-[var(--ok-bg)] text-[var(--ok)]" : "border-[#f6c3bd] bg-[var(--bad-bg)] text-[var(--bad)]"
      }`}
    >
      <Icon size={18} weight="fill" className="mt-px shrink-0" aria-hidden />
      <span>{msg.text}</span>
    </p>
  );
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="max-w-full overflow-x-auto">
      <div role="tablist" className="inline-flex min-w-max gap-1 rounded-xl border border-[var(--line)] bg-[var(--mist)] p-1">
        {tabs.map((t) => {
          const active = t.id === value;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => onChange(t.id)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-[13.5px] font-medium transition-[background-color,color,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
                active
                  ? "bg-white text-[var(--accent-deep)] shadow-[0_1px_2px_rgba(15,36,56,0.1),0_0_0_1px_rgba(15,36,56,0.04)]"
                  : "text-[var(--ink-soft)] hover:bg-white/60 hover:text-[var(--ink)]"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Kv({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-[var(--mist-strong)] py-2 text-sm last:border-b-0">
      <span className="text-[var(--muted)]">{label}</span>
      <span className="text-right font-medium tabular-nums">{children}</span>
    </div>
  );
}

export const td = "px-3 py-2";
export const tdMuted = "px-3 py-2 text-xs text-[var(--muted)]";
