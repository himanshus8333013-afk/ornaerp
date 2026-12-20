"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowElbowDownLeft, MagnifyingGlass } from "@phosphor-icons/react";
import { NAV_ICONS } from "@/components/nav-icons";
import { NAV_ITEMS } from "@/lib/nav";

const COMMANDS = NAV_ITEMS;

export function CommandPalette({ enabled = true, hrefs }: { enabled?: boolean; hrefs?: string[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setOpen(false);
      return;
    }
    const openPalette = () => {
      setOpen(true);
      setQ("");
      setActive(0);
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
        setQ("");
        setActive(0);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("ornaerp:command-palette", openPalette);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("ornaerp:command-palette", openPalette);
    };
  }, [enabled]);

  const hits = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const source = hrefs?.length ? COMMANDS.filter((item) => hrefs.includes(item.href)) : COMMANDS;
    if (!needle) return source;
    return source.filter((c) => `${c.label} ${c.hint} ${c.keywords}`.toLowerCase().includes(needle)).slice(0, 10);
  }, [q, hrefs]);

  useEffect(() => {
    setActive(0);
  }, [q]);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[var(--ink)]/40 px-4 pt-[12vh] backdrop-blur-[3px]"
      onClick={() => setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Find a desk"
    >
      <div
        className="animate-rise w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--paper)] shadow-[var(--shadow-float)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative border-b border-[var(--line)]">
          <MagnifyingGlass size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]" aria-hidden />
          <input
            autoFocus
            aria-label="Find a desk"
            className="h-14 w-full bg-transparent pl-11 pr-4 text-[15px] text-[var(--ink)] outline-none placeholder:text-[#7b8a99]"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Find a desk, for example bags or GST"
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((i) => Math.min(i + 1, hits.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((i) => Math.max(i - 1, 0));
              } else if (e.key === "Enter" && hits[active]) {
                e.preventDefault();
                go(hits[active].href);
              }
            }}
          />
        </div>
        <ul className="max-h-[22rem] overflow-y-auto p-1.5">
          {hits.map((h, i) => {
            const Icon = NAV_ICONS[h.href.split("?")[0]];
            return (
              <li key={h.href + h.label}>
                <button
                  type="button"
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors duration-100 ${
                    i === active ? "bg-[var(--accent-soft)]" : "hover:bg-[var(--mist)]"
                  }`}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(h.href)}
                >
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${i === active ? "bg-white text-[var(--accent-deep)]" : "bg-[var(--mist)] text-[var(--ink-soft)]"}`}>
                    {Icon ? <Icon size={17} aria-hidden /> : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-[var(--ink)]">{h.label}</span>
                    <span className="block truncate text-xs text-[var(--muted)]">{h.hint}</span>
                  </span>
                  {i === active ? <ArrowElbowDownLeft size={15} className="shrink-0 text-[var(--accent-deep)]" aria-hidden /> : null}
                </button>
              </li>
            );
          })}
          {!hits.length ? <li className="px-3 py-8 text-center text-sm text-[var(--muted)]">No desk matches that search.</li> : null}
        </ul>
        <div className="flex items-center gap-4 border-t border-[var(--line)] bg-[#fafbfc] px-4 py-2 text-[11.5px] text-[var(--muted)]">
          <span>Arrow keys to move</span>
          <span>Enter to open</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
}
