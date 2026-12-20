"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ClipboardText, Fire, Package, ShieldCheck, Tag } from "@phosphor-icons/react";
import { Wordmark } from "@/components/AppShell";

const FLOW = [
  { icon: ClipboardText, title: "Product order", text: "Book the order, pick the style, generate bags." },
  { icon: Package, title: "Bags", text: "Issue metal, move departments, book stage loss." },
  { icon: Fire, title: "Casting", text: "Wax tree, receive weight, split into ghat bags." },
  { icon: Tag, title: "Stock and tags", text: "Tag finished pieces with weight, tunch, and fine." },
];

export function AuthLayout({
  children,
  wide = false,
  aside,
}: {
  children: ReactNode;
  wide?: boolean;
  aside?: ReactNode;
}) {
  return (
    <div className="grid min-h-[100dvh] lg:grid-cols-[minmax(380px,0.85fr)_minmax(0,1.15fr)]">
      <aside className="auth-brand relative hidden flex-col justify-between overflow-hidden px-10 py-10 text-white lg:flex xl:px-14">
        <Link href="/" aria-label="OrnaERP home" className="w-fit">
          <Wordmark size="lg" />
        </Link>

        {aside || (
          <div className="max-w-md">
            <h2 className="text-[34px] font-semibold leading-[1.12] tracking-[-0.03em]">
              Run the whole jewellery floor from one desk.
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-white/65">
              Orders, bags, casting, stock, and accounts share one record, so every gram is traced.
            </p>
            <ol className="mt-10 space-y-5">
              {FLOW.map((step, index) => (
                <li key={step.title} className="flex gap-4">
                  <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/[0.07] ring-1 ring-white/10">
                    <step.icon size={19} className="text-[var(--gold)]" aria-hidden />
                    {index < FLOW.length - 1 ? (
                      <span aria-hidden className="absolute left-1/2 top-full h-5 w-px -translate-x-1/2 bg-white/15" />
                    ) : null}
                  </span>
                  <span className="pt-0.5">
                    <span className="block text-[14.5px] font-medium text-white">{step.title}</span>
                    <span className="block text-[13px] leading-relaxed text-white/55">{step.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}

        <p className="flex max-w-sm items-start gap-2.5 text-[13px] leading-relaxed text-white/55">
          <ShieldCheck size={18} className="mt-px shrink-0 text-[#5fd0c9]" aria-hidden />
          Every new organisation is approved by the super admin before anyone can sign in.
        </p>
      </aside>

      <main className="flex min-w-0 flex-col bg-[var(--canvas)] lg:bg-white">
        <div className="flex items-center justify-between px-5 pt-5 sm:px-8 lg:hidden">
          <Link href="/" aria-label="OrnaERP home">
            <Wordmark tone="dark" />
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
          <div className={`w-full ${wide ? "max-w-[760px]" : "max-w-[420px]"}`}>{children}</div>
        </div>
      </main>
    </div>
  );
}
