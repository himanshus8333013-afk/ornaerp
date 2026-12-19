import Link from "next/link";

const MODULES = [
  ["Product orders", "Order lines, styles, documents, and bag generation"],
  ["Bags", "Generation, metal issue, department transfer, and stage loss"],
  ["Production", "Job cards, issue, receive, lots, wax, kachi, and melt"],
  ["Casting", "Wax tree, receive weight, and central ghat split"],
  ["Accounts", "Party ledger, outstanding, cash, bank, journal, and wage recovery"],
  ["Stock", "Item master with metal, stamp, purity, and unit"],
  ["Tags", "Tag stock linked to bags, designs, weight, tunch, and fine"],
  ["Designs", "Style master linked to wax, bags, orders, and tags"],
  ["Sauda", "Pending metal bookings settled into bullion"],
  ["Bullion", "Purchase and sale with fine calculation and party balances"],
  ["Material", "Lots, dust, requisition, and reconciliation"],
  ["GST and books", "GST sale and purchase, girvi pledge and redeem, kitty installments, day book, stock book, and fine book"],
  ["Reports", "WIP, movement, production, and material"],
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)]">
      <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-5 py-5 md:px-10">
        <div className="font-[family-name:var(--font-display)] text-xl tracking-tight md:text-2xl">
          Orna<span className="text-[var(--gold-deep)]">ERP</span>
        </div>
        <nav className="flex items-center gap-3 text-sm">
          <a href="#modules" className="hidden text-[var(--muted)] hover:text-[var(--ink)] sm:inline">
            Modules
          </a>
          <a href="#versions" className="hidden text-[var(--muted)] hover:text-[var(--ink)] sm:inline">
            Versions
          </a>
          <Link
            href="/app"
            className="rounded-md bg-[var(--ink)] px-4 py-2 text-[var(--paper)] transition hover:bg-[#24312a]"
          >
            Open demo
          </Link>
        </nav>
      </header>

      <section className="hero-atmosphere relative min-h-[100svh] overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%2315241c' fill-opacity='0.06'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
          }}
        />
        <div className="relative mx-auto flex min-h-[100svh] max-w-6xl flex-col justify-end px-5 pb-16 pt-28 md:justify-center md:px-10 md:pb-24">
          <p className="animate-rise font-[family-name:var(--font-display)] text-5xl leading-[0.95] tracking-tight md:text-7xl lg:text-8xl">
            <span className="metal-sheen">OrnaERP</span>
          </p>
          <h1 className="animate-rise-delay mt-5 max-w-xl font-[family-name:var(--font-display)] text-2xl leading-snug text-[var(--ink)] md:text-3xl">
            One desk for the entire jewellery floor.
          </h1>
          <p className="animate-rise-delay mt-4 max-w-lg text-base text-[var(--muted)] md:text-lg">
            Orders, bags, production, accounts, stock, tags, GST, girvi, and books in one desk built for jewellery manufacturing.
          </p>
          <div className="animate-rise-delay mt-8 flex flex-wrap gap-3">
            <Link
              href="/app"
              className="rounded-md bg-[var(--gold)] px-5 py-3 text-sm font-semibold text-[var(--ink)] shadow-sm transition hover:brightness-105"
            >
              Try OrnaERP
            </Link>
            <a
              href="#modules"
              className="rounded-md border border-[var(--ink)]/20 bg-white/40 px-5 py-3 text-sm font-medium backdrop-blur transition hover:bg-white/70"
            >
              See modules
            </a>
          </div>
        </div>
      </section>

      <section id="modules" className="mx-auto max-w-6xl px-5 py-20 md:px-10">
        <h2 className="font-[family-name:var(--font-display)] text-3xl md:text-4xl">Modules that work together</h2>
        <p className="mt-2 max-w-2xl text-[var(--muted)]">
          Every feature Jwelly-style jewellery ERPs advertise — rebuilt as original OrnaERP workflows with live local data.
        </p>
        <ul className="mt-10 grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map(([title, body]) => (
            <li key={title} className="border-t border-[var(--line)] pt-4">
              <h3 className="font-semibold text-[var(--ink)]">{title}</h3>
              <p className="mt-1 text-sm text-[var(--muted)]">{body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="versions" className="border-y border-[var(--line)] bg-[var(--ink)] text-[var(--paper)]">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-16 md:grid-cols-4 md:px-10">
          {[
            ["Orders", "Product orders and bag generation"],
            ["Floor", "Casting, ghats, and department transfer"],
            ["Accounts", "Outstanding, metal, and wage recovery"],
            ["Stock", "Tags, designs, sauda, and bullion"],
          ].map(([t, d]) => (
            <div key={t}>
              <h3 className="font-[family-name:var(--font-display)] text-2xl text-[var(--gold)]">{t}</h3>
              <p className="mt-2 text-sm text-white/70">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20 md:px-10">
        <h2 className="font-[family-name:var(--font-display)] text-3xl">How the floor runs</h2>
        <ol className="mt-8 space-y-4 text-[var(--muted)]">
          <li>
            <span className="font-semibold text-[var(--ink)]">1. Book the order</span> — product order, style, and bags.
          </li>
          <li>
            <span className="font-semibold text-[var(--ink)]">2. Run the floor</span> — casting, metal issue, department transfer, and loss.
          </li>
          <li>
            <span className="font-semibold text-[var(--ink)]">3. Close the accounts</span> — party ledger, outstanding, and wage recovery.
          </li>
          <li>
            <span className="font-semibold text-[var(--ink)]">4. Hold the stock</span> — items, tags, designs, sauda, and bullion.
          </li>
        </ol>
        <Link
          href="/app"
          className="mt-10 inline-flex rounded-md bg-[var(--ink)] px-5 py-3 text-sm font-semibold text-[var(--paper)]"
        >
          Launch the working demo →
        </Link>
      </section>

      <footer className="border-t border-[var(--line)] px-5 py-8 text-sm text-[var(--muted)] md:px-10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <span className="font-[family-name:var(--font-display)] text-[var(--ink)]">OrnaERP</span>
          <span>Independent demo · not affiliated with MMI Softwares or Jwelly</span>
        </div>
      </footer>
    </div>
  );
}
