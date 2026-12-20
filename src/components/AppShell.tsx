"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { CalendarBlank, List, MagnifyingGlass, SignOut, X } from "@phosphor-icons/react";
import { CommandPalette } from "@/components/CommandPalette";
import { NAV_ICONS } from "@/components/nav-icons";
import { NAV_SECTIONS } from "@/lib/nav";
import { deskAllowed } from "@/lib/desks";

type Gate = "loading" | "open" | "setup" | "login" | "super";

function formatYearDay(value: string) {
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

const ROLE_LABEL: Record<string, string> = {
  owner: "Owner",
  manager: "Manager",
  cashier: "Cashier",
  karigar: "Floor member",
  viewer: "Viewer",
  superadmin: "Super admin",
};

export function Wordmark({ tone = "light", size = "md" }: { tone?: "light" | "dark"; size?: "md" | "lg" }) {
  return (
    <span className={`inline-flex items-center gap-2.5 font-semibold tracking-[-0.02em] ${size === "lg" ? "text-2xl" : "text-[19px]"}`}>
      <span
        aria-hidden
        className={`grid place-items-center rounded-lg bg-[var(--gold)] text-[var(--sidebar)] ${size === "lg" ? "h-9 w-9 text-lg" : "h-7 w-7 text-sm"}`}
      >
        O
      </span>
      <span className={tone === "light" ? "text-white" : "text-[var(--ink)]"}>
        Orna<span className={tone === "light" ? "text-[#5fd0c9]" : "text-[var(--accent)]"}>ERP</span>
      </span>
    </span>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [yearLabel, setYearLabel] = useState("");
  const [gate, setGate] = useState<Gate>("loading");
  const [allowed, setAllowed] = useState<string[]>(["/app", "/app/login"]);
  const [role, setRole] = useState("");
  const [userName, setUserName] = useState("");
  const [orgName, setOrgName] = useState("");
  const [drawer, setDrawer] = useState(false);
  const [leaving, setLeaving] = useState(false);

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
          const users = Array.isArray(store.users) ? store.users : [];
          const current = users.find((u: { id?: string }) => u.id === store.settings.currentUserId);
          setRole(superAdmin ? "superadmin" : String(current?.role || nextRole));
          setUserName(superAdmin ? "Super admin" : String(current?.name || ""));
          setOrgName(String(store.settings.name || ""));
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

  useEffect(() => {
    setDrawer(false);
  }, [pathname]);

  const isActive = (href: string) => {
    const path = href.split("?")[0];
    if (path === "/app") return pathname === "/app";
    return pathname === path || pathname.startsWith(path + "/");
  };

  const current = useMemo(() => {
    for (const section of NAV_SECTIONS) {
      const item = section.items.find((it) => isActive(it.href));
      if (item) return { section: section.title, item };
    }
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const signOut = async () => {
    setLeaving(true);
    try {
      await fetch("/api/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout", payload: {} }),
      });
    } finally {
      setLeaving(false);
      window.dispatchEvent(new Event("ornaerp:store"));
      router.replace("/app/login");
      router.refresh();
    }
  };

  if (gate === "loading") {
    return (
      <div className="grid min-h-[100dvh] place-items-center bg-[var(--canvas)]" aria-busy="true">
        <div className="flex flex-col items-center gap-4">
          <Wordmark tone="dark" size="lg" />
          <span className="h-1 w-28 overflow-hidden rounded-full bg-[var(--mist-strong)]">
            <span className="block h-full w-1/3 animate-pulse rounded-full bg-[var(--accent)]" />
          </span>
        </div>
      </div>
    );
  }

  if (gate === "login" || gate === "setup") {
    return <div className="min-h-[100dvh] bg-[var(--canvas)] text-[var(--ink)]">{children}</div>;
  }

  const nav = (
    <nav className="sidebar-scroll flex-1 overflow-y-auto px-3 pb-4" aria-label="Main">
      {NAV_SECTIONS.map((section) => {
        const items = section.items.filter((item) => allowed.includes(item.href));
        if (!items.length) return null;
        return (
          <div key={section.title} className="mt-4 first:mt-1">
            <div className="px-2.5 pb-1.5 text-[11.5px] font-medium text-white/40">{section.title}</div>
            <ul className="space-y-0.5">
              {items.map((item) => {
                const active = isActive(item.href);
                const Icon = NAV_ICONS[item.href.split("?")[0]];
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      title={item.hint}
                      className={`group flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[13.5px] transition-colors duration-150 ${
                        active ? "bg-white/[0.1] font-medium text-white shadow-[inset_2px_0_0_var(--gold)]" : "text-white/70 hover:bg-[var(--sidebar-hover)] hover:text-white"
                      }`}
                    >
                      {Icon ? (
                        <Icon size={17} weight={active ? "fill" : "regular"} className={active ? "text-[var(--gold)]" : "text-white/50 group-hover:text-white/80"} aria-hidden />
                      ) : null}
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );

  const sidebar = (
    <>
      <div className="px-5 pb-4 pt-5">
        <Link href="/app" aria-label="OrnaERP dashboard">
          <Wordmark />
        </Link>
        {orgName ? <p className="mt-2 truncate text-xs text-white/50">{orgName}</p> : null}
      </div>
      <div className="px-3 pb-2">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event("ornaerp:command-palette"))}
          className="flex h-9 w-full items-center gap-2 rounded-lg border border-white/10 bg-white/[0.06] px-2.5 text-left text-[13px] text-white/55 transition-colors hover:border-white/20 hover:bg-white/10 hover:text-white/80"
        >
          <MagnifyingGlass size={15} aria-hidden />
          Find a desk
          <kbd className="ml-auto rounded border border-white/15 px-1.5 py-px font-sans text-[10.5px] text-white/50">Ctrl K</kbd>
        </button>
      </div>
      {nav}
      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-2.5 rounded-lg px-2 py-1.5">
          <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--sidebar-raised)] text-[13px] font-semibold text-[var(--gold)] ring-1 ring-white/10">
            {(userName || "U").slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-white">{userName || "Signed in"}</p>
            <p className="truncate text-[11.5px] text-white/50">{ROLE_LABEL[role] || role || "Member"}</p>
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            disabled={leaving}
            title="Sign out"
            aria-label="Sign out"
            className="grid h-8 w-8 place-items-center rounded-lg text-white/60 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
          >
            <SignOut size={17} aria-hidden />
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-[100dvh] bg-[var(--canvas)] text-[var(--ink)]">
      <CommandPalette enabled hrefs={allowed} />
      <div className="flex min-h-[100dvh]">
        <aside className="sticky top-0 hidden h-[100dvh] w-[248px] shrink-0 flex-col bg-[var(--sidebar)] lg:flex">{sidebar}</aside>

        {drawer ? (
          <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
            <button type="button" aria-label="Close menu" className="absolute inset-0 bg-[var(--ink)]/45 backdrop-blur-[2px]" onClick={() => setDrawer(false)} />
            <aside className="animate-rise relative flex h-full w-[272px] max-w-[85vw] flex-col bg-[var(--sidebar)] shadow-2xl">
              <button
                type="button"
                onClick={() => setDrawer(false)}
                aria-label="Close menu"
                className="absolute right-3 top-4 grid h-8 w-8 place-items-center rounded-lg text-white/70 hover:bg-white/10"
              >
                <X size={18} aria-hidden />
              </button>
              {sidebar}
            </aside>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-[var(--line)] bg-white/90 px-4 backdrop-blur-md md:px-6">
            <button
              type="button"
              onClick={() => setDrawer(true)}
              aria-label="Open menu"
              className="grid h-9 w-9 place-items-center rounded-lg text-[var(--ink-soft)] hover:bg-[var(--mist)] lg:hidden"
            >
              <List size={20} aria-hidden />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              {current && current.section !== "Home" ? (
                <>
                  <span className="hidden text-[var(--muted)] sm:inline">{current.section}</span>
                  <span className="hidden text-[var(--line-strong)] sm:inline" aria-hidden>
                    /
                  </span>
                </>
              ) : null}
              <span className="truncate font-medium text-[var(--ink)]">{current?.item.label || "OrnaERP"}</span>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event("ornaerp:command-palette"))}
                aria-label="Find a desk"
                className="grid h-9 w-9 place-items-center rounded-lg text-[var(--ink-soft)] hover:bg-[var(--mist)] lg:hidden"
              >
                <MagnifyingGlass size={18} aria-hidden />
              </button>
              {yearLabel ? (
                <span className="hidden items-center gap-1.5 rounded-lg border border-[var(--line)] bg-white px-2.5 py-1 text-[12.5px] text-[var(--ink-soft)] sm:inline-flex">
                  <CalendarBlank size={14} className="text-[var(--muted)]" aria-hidden />
                  <span className="tabular-nums">{yearLabel}</span>
                </span>
              ) : null}
            </div>
          </header>
          <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 md:px-6 lg:px-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
