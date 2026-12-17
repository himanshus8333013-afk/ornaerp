"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { DeskGuide } from "@/components/DeskGuide";
import { Empty, PageHeader, Panel } from "@/components/ui";

const MOVES: Record<string, string> = {
  masters: "/app/mfg-masters?tab=labour",
  production: "/app/production?tab=reports",
  orders: "/app/trade?tab=repair",
  billing: "/app/books?tab=gst",
  accounts: "/app/accounts?tab=outstanding",
  stock: "/app/stock?tab=views",
  tags: "/app/stock?tab=tags",
  girvi: "/app/books?tab=girvi",
  books: "/app/mfg-reports",
  reports: "/app/mfg-reports",
  controls: "/app/login?tab=owner",
};

const HOMES = [
  { href: "/app/mfg-masters?tab=labour", label: "Labour, alloy, sites, holiday, and salary", desk: "Production masters" },
  { href: "/app/production?tab=reports", label: "Job bag numbers", desk: "Production jobs" },
  { href: "/app/trade?tab=repair", label: "Repair receive and status", desk: "Customer trade" },
  { href: "/app/mfg-quotations", label: "Quotation terms", desk: "Quotation" },
  { href: "/app/books?tab=gst", label: "Previous bill, labour, sundries, and sale return", desk: "GST, girvi, books" },
  { href: "/app/accounts?tab=outstanding", label: "Bill-wise and age-wise outstanding", desk: "Accounts" },
  { href: "/app/accounts?tab=setup", label: "Account groups", desk: "Accounts" },
  { href: "/app/stock?tab=items", label: "Item classes and item detail", desk: "Stock and tags" },
  { href: "/app/stock?tab=views", label: "Opening stock, count, and tagged transfer", desk: "Stock and tags" },
  { href: "/app/stock?tab=tags", label: "Tag print, RFID, hallmark, split, and merge", desk: "Stock and tags" },
  { href: "/app/books?tab=girvi", label: "Pledge place", desk: "GST, girvi, books" },
  { href: "/app/mfg-reports", label: "Registers and prints", desk: "Reports" },
  { href: "/app/login?tab=owner", label: "Company, rights, and shop tools", desk: "Login" },
];

function CompletePageInner() {
  const params = useSearchParams();
  const router = useRouter();
  const tab = params.get("tab") || "";
  const target = tab ? MOVES[tab] || "/app/mfg-masters?tab=labour" : "";

  useEffect(() => {
    if (target) router.replace(target);
  }, [router, target]);

  if (target) return <Empty>Opening the desk that now holds this work…</Empty>;

  return (
    <div className="min-w-0">
      <PageHeader title="Complete" subtitle="Each job now lives on the desk that owns it." />
      <DeskGuide desk="complete" />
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

export default function CompletePage() {
  return (
    <Suspense fallback={<Empty>Loading…</Empty>}>
      <CompletePageInner />
    </Suspense>
  );
}
