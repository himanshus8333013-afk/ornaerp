"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui";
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
      className="fixed inset-0 z-50 flex items-start justify-center bg-[var(--ink)]/40 px-4 pt-[12vh] backdrop-blur-sm"
      onClick={() => setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Jump to menu"
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--paper)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-[var(--line)] p-3">
          <Input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Jump to any desk… (Ctrl+K)"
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
          <p className="mt-1.5 text-[10px] text-[var(--muted)]">↑↓ navigate · Enter open · Esc close</p>
        </div>
        <ul className="max-h-80 overflow-y-auto p-1">
          {hits.map((h, i) => (
            <li key={h.href + h.label}>
              <button
                type="button"
                className={`flex w-full items-start justify-between gap-3 rounded-lg px-3 py-2.5 text-left ${
                  i === active ? "bg-[var(--ink)] text-[var(--paper)]" : "hover:bg-[var(--mist)]"
                }`}
                onMouseEnter={() => setActive(i)}
                onClick={() => go(h.href)}
              >
                <span>
                  <span className="block text-sm font-medium">{h.label}</span>
                  <span className={`block text-xs ${i === active ? "text-white/60" : "text-[var(--muted)]"}`}>{h.hint}</span>
                </span>
                <Link
                  href={h.href}
                  className={`shrink-0 text-[10px] ${i === active ? "text-[var(--gold)]" : "text-[var(--muted)]"}`}
                  onClick={(e) => e.preventDefault()}
                >
                  Open
                </Link>
              </button>
            </li>
          ))}
          {!hits.length ? <li className="px-3 py-6 text-center text-sm text-[var(--muted)]">No matches</li> : null}
        </ul>
      </div>
    </div>
  );
}
