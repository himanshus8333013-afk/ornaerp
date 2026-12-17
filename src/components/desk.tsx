import type { ReactNode } from "react";
import type { Msg } from "@/lib/ext";

export function Notice({ msg }: { msg: Msg }) {
  if (!msg) return null;
  const tone =
    msg.tone === "ok"
      ? "border-[#1B5E35]/30 bg-[#E4F2E8] text-[#1B5E35]"
      : "border-[#8B2E2E]/30 bg-[#F8E2E2] text-[#8B2E2E]";
  return (
    <p role="status" className={`mt-3 rounded-md border px-3 py-2 text-sm ${tone}`}>
      {msg.text}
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
    <div role="tablist" className="flex flex-wrap gap-1 rounded-lg border border-[var(--line)] bg-[var(--mist)] p-1">
      {tabs.map((t) => {
        const active = t.id === value;
        return (
          <button
            key={t.id}
            role="tab"
            aria-selected={active}
            type="button"
            onClick={() => onChange(t.id)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
              active ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--ink)] hover:bg-white/70"
            }`}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

export function Kv({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-dashed border-[var(--line)] py-1.5 text-sm last:border-b-0">
      <span className="text-[var(--muted)]">{label}</span>
      <span className="text-right font-medium">{children}</span>
    </div>
  );
}

export const td = "px-3 py-2";
export const tdMuted = "px-3 py-2 text-xs text-[var(--muted)]";
