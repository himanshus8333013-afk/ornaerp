"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Input } from "@/components/ui";
import { CommandPalette } from "@/components/CommandPalette";
import { NAV_ITEMS, NAV_SECTIONS } from "@/lib/nav";
import { deskAllowed } from "@/lib/desks";

function formatYearDay(value: string) {
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).replace(/ /g, "-");
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [yearLabel, setYearLabel] = useState("01-Apr-2026 to 31-Mar-2027");
  const [gate, setGate] = useState<"open" | "setup" | "login" | "super">("login");
  const [allowed, setAllowed] = useState<string[]>(["/app", "/app/login"]);
  const [role, setRole] = useState("");

  useEffect(() => {
    let live = true;
    const load = () => {
      fetch("/api/store", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((store) => {
          if (!live || !store?.settings) return;
          const setupNeeded = Boolean(store.setupNeeded);
          const loginRequired = Boolean(store.loginRequired || store.entryRequired);
          const superAdmin = Boolean(store.superAdmin);
          const nextRole = String(store.deskRole || "");
          const nextAllowed = Array.isArray(store.allowedDesks) ? store.allowedDesks.map(String) : [];
          setRole(nextRole);
          setAllowed(nextAllowed.length ? nextAllowed : ["/app", "/app/login"]);
          setGate(superAdmin ? "super" : setupNeeded ? "setup" : loginRequired ? "login" : "open");
          if ((loginRequired || setupNeeded) && pathname !== "/app/login") {
            router.replace("/app/login");
            return;
          }
          if (superAdmin && pathname !== "/app" && pathname !== "/app/login") {
            router.replace("/app");
            return;
          }
          if (!loginRequired && !setupNeeded && !superAdmin && nextRole && !deskAllowed(pathname, nextRole)) {
            router.replace("/app");
            return;
          }
          const from = formatYearDay(String(store.settings.fyFrom || "2026-04-01"));
          const to = formatYearDay(String(store.settings.fyTo || "2027-03-31"));
          setYearLabel(`${from} to ${to}`);
        })
        .catch(() => undefined);
    };
    load();
    window.addEventListener("ornaerp:store", load);
    return () => {
      live = false;
      window.removeEventListener("ornaerp:store", load);
    };
  }, [pathname, router]);

  const visibleItems = useMemo(
    () => NAV_ITEMS.filter((item) => !allowed.length || allowed.includes(item.href)),
    [allowed],
  );

  const hits = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return [];
    return visibleItems.filter((item) => `${item.label} ${item.hint} ${item.keywords}`.toLowerCase().includes(needle)).slice(0, 8);
  }, [q, visibleItems]);

  const isActive = (href: string) => {
    const path = href.split("?")[0];
    if (path === "/app") return pathname === "/app";
    return pathname === path || pathname.startsWith(path + "/");
  };

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)]">
      <CommandPalette enabled={gate === "open" || gate === "super"} hrefs={allowed} />
      <div className="flex min-h-screen">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-white/10 bg-[var(--sidebar)] text-white md:flex md:flex-col">
          <div className="border-b border-white/10 px-4 py-4">
            <Link href="/app" className="text-2xl font-semibold tracking-tight">
              Orna<span className="text-[var(--accent)]">ERP</span>
            </Link>
            <p className="mt-1 text-[10px] font-medium tracking-wide text-white/50">One desk for each job</p>
            {gate === "open" || gate === "super" ? (
              <div className="mt-3">
                <Input
                  placeholder="Search menu"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  className="!border-white/20 !bg-white/10 !text-white placeholder:!text-white/40"
                />
                <button
                  type="button"
                  className="mt-2 w-full rounded-md border border-white/15 bg-white/5 px-2 py-1.5 text-left text-[10px] text-white/55 hover:bg-[var(--sidebar-hover)]"
                  onClick={() => window.dispatchEvent(new Event("ornaerp:command-palette"))}
                >
                  Press <kbd className="rounded bg-white/15 px-1">Ctrl</kbd>+<kbd className="rounded bg-white/15 px-1">K</kbd> to jump
                </button>
                {hits.length > 0 ? (
                  <ul className="mt-1 overflow-hidden rounded-md border border-white/15 bg-[#132a42]">
                    {hits.map((hit) => (
                      <li key={hit.href}>
                        <Link href={hit.href} className="block px-2 py-1.5 text-xs hover:bg-white/10" onClick={() => setQ("")}>
                          {hit.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : (
              <p className="mt-3 text-xs leading-5 text-white/65">
                {gate === "setup" ? "Set up the organisation before any shop desk." : "Sign in to open a desk."}
              </p>
            )}
          </div>
          <nav className="flex-1 overflow-y-auto p-2" aria-label="Main">
            {gate === "open" || gate === "super"
              ? NAV_SECTIONS.map((section) => {
                  const items = section.items.filter((item) => allowed.includes(item.href));
                  if (!items.length) return null;
                  return (
                  <div key={section.title} className="mb-3">
                    <div className="px-3 pb-1 pt-2 text-[10px] font-medium tracking-wide text-white/45">{section.title}</div>
                    <div className="space-y-0.5">
                      {items.map((item) => {
                        const active = isActive(item.href);
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            aria-current={active ? "page" : undefined}
                            className={`block rounded-lg px-3 py-1.5 text-sm transition ${
                              active
                                ? "bg-[var(--accent)] font-medium text-white shadow-sm"
                                : "text-white/75 hover:bg-[var(--sidebar-hover)] hover:text-white"
                            }`}
                          >
                            {item.label}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                  );
                })
              : null}
          </nav>
          <div className="border-t border-white/10 p-3 text-[10px] text-white/45">
            {role === "superadmin" ? "Organisation approval" : "Orders, bags, casting, stock, accounts"}
          </div>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-10 border-b border-[var(--line)] bg-[var(--paper)]/95 px-4 py-2 backdrop-blur">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <Link href="/app" className="font-[family-name:var(--font-display)] text-lg md:hidden">
                  OrnaERP
                </Link>
                <p className="hidden text-xs text-[var(--muted)] sm:block">{yearLabel}</p>
              </div>
              <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                <Link href="/app/login" className="underline-offset-2 hover:underline">
                  Login
                </Link>
                <Link href="/" className="underline-offset-2 hover:underline">
                  Home
                </Link>
              </div>
            </div>
            {gate === "open" || gate === "super" ? (
            <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1 md:hidden">
              {visibleItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`whitespace-nowrap rounded-full border px-3 py-1 text-xs ${
                    isActive(item.href) ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent-deep)]" : "border-[var(--line)]"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>
            ) : (
              <p className="mt-2 text-xs text-[var(--muted)] md:hidden">
                {gate === "setup" ? "Set up the organisation before any shop desk." : "Sign in to open a desk."}
              </p>
            )}
          </header>
          <main className="flex-1 p-3 md:p-5">{children}</main>
        </div>
      </div>
    </div>
  );
}
