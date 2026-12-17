"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { DeskGuide } from "@/components/DeskGuide";
import { Empty, PageHeader, Panel } from "@/components/ui";

const MOVES: Record<string, string> = {
  billing: "/app/books?tab=gst",
  accounts: "/app/accounts?tab=setup",
  stock: "/app/stock?tab=diamond",
  girvi: "/app/books?tab=girvi",
  kitty: "/app/books?tab=kitty",
  bullion: "/app/stock?tab=bullion",
  books: "/app/books?tab=day",
  controls: "/app/login?tab=owner",
};

const HOMES = [
  { href: "/app/books?tab=gst", label: "Cash sale, estimate, old gold, and purchase return", desk: "GST, girvi, books" },
  { href: "/app/accounts?tab=setup", label: "Sub account and currency", desk: "Accounts" },
  { href: "/app/accounts?tab=bank", label: "Bank reconcile", desk: "Accounts" },
  { href: "/app/stock?tab=diamond", label: "Diamond setup and stone lots", desk: "Stock and tags" },
  { href: "/app/stock?tab=views", label: "Approval and stock journal", desk: "Stock and tags" },
  { href: "/app/books?tab=girvi", label: "Girvi loss", desk: "GST, girvi, books" },
  { href: "/app/books?tab=kitty", label: "Online kitty", desk: "GST, girvi, books" },
  { href: "/app/stock?tab=bullion", label: "Daily bhav", desk: "Stock and tags" },
  { href: "/app/books?tab=day", label: "Daily sheet, GSTR, TDS, and statements", desk: "GST, girvi, books" },
  { href: "/app/login?tab=owner", label: "Freeze, day close, backup, reminders, and messages", desk: "Login" },
];

function MissingPageInner() {
  const params = useSearchParams();
  const router = useRouter();
  const tab = params.get("tab") || "";
  const target = tab ? MOVES[tab] || "/app/books?tab=gst" : "";

  useEffect(() => {
    if (target) router.replace(target);
  }, [router, target]);

  if (target) return <Empty>Opening the desk that now holds this work…</Empty>;

  return (
    <div className="min-w-0">
      <PageHeader title="Extras" subtitle="Each job now lives on the desk that owns it." />
      <DeskGuide desk="missing" />
      <Panel title="Where the work moved">
        <ul className="space-y-2 text-sm">
          {HOMES.map((row) => (
            <li key={row.href + row.label}>
              <Link className="text-[var(--accent-deep)] underline-offset-2 hover:underline" href={row.href}>
                {row.label}
              </Link>
              <span className="text-[var(--muted)]"> · {row.desk}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

export default function MissingPage() {
  return (
    <Suspense fallback={<Empty>Loading…</Empty>}>
      <MissingPageInner />
    </Suspense>
  );
}
