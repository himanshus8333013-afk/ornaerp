"use client";

import { useState } from "react";
import { useStore } from "@/lib/client";
import { list, n, s, useDo, type Rec } from "@/lib/ext";
import { todayISO, uid, inr } from "@/lib/money";
import { Badge, Button, Empty, Field, Input, PageHeader, Panel, Select, Stat, Textarea } from "@/components/ui";
import { Notice } from "@/components/desk";
import { DenseRow, DenseTable, ImagePreview, dtd, dtx, num } from "@/components/mfg-desk";
import { DeskGuide } from "@/components/DeskGuide";
import { QuoteTermsDesk } from "@/components/TradeDesk";

type Rail = "detail" | "items" | "document" | "exploration";

const RAIL: { id: Rail; label: string }[] = [
  { id: "detail", label: "Order Detail" },
  { id: "items", label: "Order Items" },
  { id: "document", label: "Document" },
  { id: "exploration", label: "Exploration" },
];

export default function MfgQuotationsPage() {
  const { store, loading, error, run } = useStore();
  const { msg, busy, exec } = useDo(run);
  const [rail, setRail] = useState<Rail>("detail");
  const [selectedId, setSelectedId] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [remarks, setRemarks] = useState("");
  const [lineName, setLineName] = useState("");
  const [purity, setPurity] = useState("14K");
  const [weight, setWeight] = useState(10);
  const [rate, setRate] = useState(5500);
  const [labour, setLabour] = useState(800);

  if (loading) return <Empty>Loading…</Empty>;
  if (error || !store) return <Empty>{error || "Failed"}</Empty>;

  const quotations = list(store, "quotations");
  const customers = list(store, "customers");
  const styles = list(store, "styleMasters");
  const selected = quotations.find((q) => q.id === selectedId) || quotations[0];
  const lines: Rec[] = selected && Array.isArray(selected.lines) ? selected.lines : [];
  const gross = lines.reduce((a, l) => a + n(l.weight), 0);
  const netAmt = lines.reduce((a, l) => a + n(l.total), 0);

  const createQuote = async () => {
    if (!customerId) return;
    const total = weight * rate + labour;
    await exec(
      "create_quotation",
      {
        quotation: {
          id: uid("qt"),
          number: `QO-${String(quotations.length + 90).padStart(4, "0")}`,
          customerId,
          lines: [
            {
              name: lineName || "Style piece",
              purity,
              weight,
              rate,
              labour,
              total,
            },
          ],
          total,
          createdAt: todayISO(),
          shareText: remarks || "Manufacturing quotation",
          status: "draft",
        },
      },
      "Quotation saved",
    );
    setLineName("");
    setRail("items");
  };

  const applyStyle = (id: string) => {
    const st = styles.find((x) => x.id === id);
    if (!st) return;
    setLineName(s(st.styleNo));
    setWeight(n(st.defaultGrossWt) || 10);
  };

  return (
    <div className="min-w-0">
      <PageHeader
        title="Quotation"
        subtitle="Save the quote, then convert it to a product order."
        action={
          selected ? (
            <Button
              type="button"
              disabled={busy || s(selected.status) === "won"}
              onClick={() => exec("quote_to_po", { quotationId: s(selected.id) }, "PO created from QO")}
            >
              Convert → PO
            </Button>
          ) : null
        }
      />
      <DeskGuide desk="quotations" />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Quotations" value={String(quotations.length)} />
        <Stat label="Selected" value={selected ? s(selected.number) : "—"} />
        <Stat label="Gross wt" value={num(gross)} hint={inr(netAmt)} />
      </div>
      <Notice msg={msg} />

      <div className="mt-4 grid gap-4 lg:grid-cols-[180px_1fr_220px]">
        <nav className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-2">
          <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">Quotation</p>
          {RAIL.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRail(r.id)}
              className={`mb-0.5 block w-full rounded-md px-3 py-2 text-left text-sm ${
                rail === r.id ? "bg-[var(--ink)] text-[var(--paper)]" : "hover:bg-[var(--mist)]"
              }`}
            >
              {r.label}
            </button>
          ))}
          <div className="mt-3 border-t border-[var(--line)] pt-2">
            <p className="px-2 text-[10px] uppercase text-[var(--muted)]">Recent</p>
            {quotations.slice(0, 8).map((qt) => (
              <button
                key={s(qt.id)}
                type="button"
                onClick={() => { setSelectedId(s(qt.id)); setRail("items"); }}
                className={`mb-0.5 block w-full rounded-md px-3 py-1.5 text-left text-xs ${
                  s(qt.id) === s(selected?.id) ? "bg-[var(--gold)]/20" : "hover:bg-[var(--mist)]"
                }`}
              >
                {s(qt.number)} · <Badge tone={s(qt.status) === "won" ? "good" : "default"}>{s(qt.status)}</Badge>
              </button>
            ))}
          </div>
        </nav>

        <div className="min-w-0 space-y-4">
          {rail === "detail" ? (
            <Panel title="New quotation (Order Detail)">
              <div className="grid gap-3 md:grid-cols-2">
                <Field label="Client">
                  <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                    <option value="">Select client</option>
                    {customers.map((c) => <option key={s(c.id)} value={s(c.id)}>{s(c.name)}</option>)}
                  </Select>
                </Field>
                <Field label="Order date"><Input type="date" defaultValue={todayISO()} readOnly /></Field>
                <Field label="Style (first line)">
                  <Select value="" onChange={(e) => applyStyle(e.target.value)}>
                    <option value="">From style master…</option>
                    {styles.map((st) => <option key={s(st.id)} value={s(st.id)}>{s(st.styleNo)}</option>)}
                  </Select>
                </Field>
                <Field label="Piece name"><Input value={lineName} onChange={(e) => setLineName(e.target.value)} /></Field>
                <Field label="Purity"><Input value={purity} onChange={(e) => setPurity(e.target.value)} /></Field>
                <Field label="Weight"><Input type="number" step="0.001" value={weight} onChange={(e) => setWeight(Number(e.target.value))} /></Field>
                <Field label="Rate"><Input type="number" value={rate} onChange={(e) => setRate(Number(e.target.value))} /></Field>
                <Field label="Labour"><Input type="number" value={labour} onChange={(e) => setLabour(Number(e.target.value))} /></Field>
                <Field label="Remarks"><Textarea rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} /></Field>
              </div>
              <div className="mt-3 flex gap-2">
                <Button type="button" disabled={busy || !customerId} onClick={createQuote}>Save quotation</Button>
                <Button type="button" variant="ghost" onClick={() => setRail("items")}>Go to items</Button>
              </div>
            </Panel>
          ) : null}

          {rail === "items" ? (
            <Panel title={selected ? `Items · ${s(selected.number)}` : "Items"}>
              {!selected ? <Empty>Create or pick a quotation.</Empty> : (
                <DenseTable headers={["Piece", "Purity", "Weight", "Rate", "Labour", "Total"]}>
                  {lines.map((ln, i) => (
                    <DenseRow key={i}>
                      <td className={dtx}>{s(ln.name)}</td>
                      <td className={dtx}>{s(ln.purity)}</td>
                      <td className={dtd}>{num(ln.weight)}</td>
                      <td className={dtd}>{num(ln.rate, 0)}</td>
                      <td className={dtd}>{num(ln.labour, 0)}</td>
                      <td className={dtd}>{inr(n(ln.total))}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
              )}
            </Panel>
          ) : null}

          {rail === "document" ? (
            <Panel title="Documents">
              <Empty>Attach sketches from PO Document after converting to PO, or note CAD refs in remarks.</Empty>
            </Panel>
          ) : null}

          {rail === "exploration" ? (
            <Panel title="Exploration">
              <p className="mb-2 text-sm text-[var(--muted)]">Open POs created from won quotations.</p>
              <DenseTable headers={["PO", "Client", "Remarks", "Status"]}>
                {list(store, "purchaseOrders")
                  .filter((po) => s(po.remarks).toLowerCase().includes("quotation") || s(po.remarks).toLowerCase().includes("quote"))
                  .map((po) => (
                    <DenseRow key={s(po.id)}>
                      <td className={dtx}>{s(po.orderNo)}</td>
                      <td className={dtx}>{s(po.clientName)}</td>
                      <td className={dtx}>{s(po.remarks)}</td>
                      <td className={dtx}>{s(po.status)}</td>
                    </DenseRow>
                  ))}
              </DenseTable>
            </Panel>
          ) : null}
        </div>

        <div className="space-y-3">
          <ImagePreview note={lineName || s(lines[0]?.name) || "No image data"} subtitle={selected ? s(selected.number) : "QO"} />
          <QuoteTermsDesk key={s(selected?.id)} store={store} busy={busy} exec={exec} quoteId={s(selected?.id)} />
          <Panel title="Summary">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-[var(--muted)]">Gross wt</span><span className="font-medium tabular-nums">{num(gross)}</span></div>
              <div className="flex justify-between"><span className="text-[var(--muted)]">Pieces</span><span className="font-medium">{lines.length}</span></div>
              <div className="flex justify-between border-t border-[var(--line)] pt-2"><span className="text-[var(--muted)]">Net amount</span><span className="font-semibold text-[var(--gold-deep)]">{inr(selected ? n(selected.total) : netAmt)}</span></div>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
