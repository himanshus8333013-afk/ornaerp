"use client";

import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/client";
import { list, n, s, useDo, type Rec } from "@/lib/ext";
import { todayISO, uid } from "@/lib/money";
import { printPo } from "@/lib/export";
import { Badge, Button, Empty, Field, Input, PageHeader, Panel, Select, Stat, Textarea } from "@/components/ui";
import { Notice, td, tdMuted } from "@/components/desk";
import { DenseRow, DenseTable, ImagePreview, dtd, dtx, num } from "@/components/mfg-desk";
import { DeskGuide } from "@/components/DeskGuide";
import { MASTER_LIST_IDS, MasterDatalists } from "@/components/MasterDatalists";
import { CARAT_TO_GRAM, defaultMainMasters, qualityForMetal } from "@/lib/main-masters";

type Rail = "search" | "detail" | "items" | "document" | "exploration" | "quote" | "remarks";

const RAIL: { id: Rail; label: string }[] = [
  { id: "search", label: "Search" },
  { id: "detail", label: "Order Detail" },
  { id: "items", label: "Order Items" },
  { id: "document", label: "Document" },
  { id: "exploration", label: "Exploration" },
  { id: "quote", label: "Quote → PO" },
  { id: "remarks", label: "Order remarks" },
];

export default function PoOrdersPage() {
  const { store, loading, error, run } = useStore();
  const { msg, busy, exec } = useDo(run);
  const [rail, setRail] = useState<Rail>("search");
  const [selectedId, setSelectedId] = useState("");
  const [q, setQ] = useState("");
  const [pendingOnly, setPendingOnly] = useState(true);

  const [clientName, setClientName] = useState("");
  const [remarks, setRemarks] = useState("");
  const [remarkText, setRemarkText] = useState("");
  const [remarkEditId, setRemarkEditId] = useState("");
  const [orderRemarks, setOrderRemarks] = useState("");
  const [manufacturerId, setManufacturerId] = useState("");
  const [styleNo, setStyleNo] = useState("");
  const [category, setCategory] = useState("DIAMOND NECKLACE SETS");
  const [metal, setMetal] = useState("G14K");
  const [color, setColor] = useState("YG");
  const [priority, setPriority] = useState("Normal");
  const [stockType, setStockType] = useState("ORDER");
  const [stamp, setStamp] = useState("ORDER");
  const [qty, setQty] = useState(1);
  const [grossWt, setGrossWt] = useState(10);
  const [diaPcs, setDiaPcs] = useState(0);
  const [diaWt, setDiaWt] = useState(0);
  const [editLineId, setEditLineId] = useState("");
  const [docName, setDocName] = useState("");
  const [docNote, setDocNote] = useState("");

  const pos = list(store, "purchaseOrders");
  const bags = list(store, "bags");
  const departments = list(store, "departments");
  const bagTypes = list(store, "bagTypes");
  const styles = list(store, "styleMasters");
  const manufacturers = list(store, "manufacturers");
  const quotations = list(store, "quotations");
  const customers = list(store, "customers");
  const remarkMaster = list(store, "orderRemarks");

  const filtered = useMemo(() => {
    return pos.filter((po) => {
      if (pendingOnly && s(po.status) === "completed") return false;
      const hay = `${s(po.orderNo)} ${s(po.clientName)} ${s(po.remarks)}`.toLowerCase();
      if (q && !hay.includes(q.toLowerCase())) return false;
      return true;
    });
  }, [pos, pendingOnly, q]);

  const selected = pos.find((p) => p.id === selectedId) || filtered[0];
  const selId = selected ? s(selected.id) : "";

  useEffect(() => {
    setOrderRemarks(s(selected?.remarks));
  }, [selected?.id, selected?.remarks]);

  if (loading) return <Empty>Loading…</Empty>;
  if (error || !store) return <Empty>{error || "Failed"}</Empty>;

  const lines: Rec[] = selected && Array.isArray(selected.lines) ? selected.lines : [];
  const docs: Rec[] = selected && Array.isArray(selected.documents) ? selected.documents : [];
  const previewSrc =
    s(docs.find((d) => s(d.dataUrl))?.dataUrl) ||
    s(styles.find((st) => s(st.styleNo) === s(lines[0]?.styleNo))?.imageDataUrl);

  const selectPo = (id: string) => {
    setSelectedId(id);
    setRail("items");
  };

  const applyStyle = (styleId: string) => {
    const st = styles.find((x) => x.id === styleId);
    if (!st) return;
    setStyleNo(s(st.styleNo));
    setCategory(s(st.category));
    setMetal(s(st.metal));
    setColor(s(st.color));
    setGrossWt(n(st.defaultGrossWt) || 10);
    setDiaPcs(n(st.defaultDiaPcs));
    setDiaWt(n(st.defaultDiaWt));
  };

  const mainMasters = store.mainMasters || defaultMainMasters();
  const quality = qualityForMetal(mainMasters, metal);
  const purityPct = quality ? quality.clarityPct : 58.5;
  const lineNetWt = Math.max(0, Math.round((grossWt - diaWt * CARAT_TO_GRAM) * 1000) / 1000);
  const linePureWt = Math.round(lineNetWt * purityPct * 10) / 1000;
  const stockTypeOptions = mainMasters.stockTypes.map((t) => t.code);
  if (stockType && !stockTypeOptions.includes(stockType)) stockTypeOptions.push(stockType);
  const weightHint = `Net ${lineNetWt.toFixed(3)} g (gross − dia ct × ${CARAT_TO_GRAM}) · pure ${linePureWt.toFixed(3)} g at ${quality ? `${quality.code} ${purityPct}%` : `${purityPct}% (no metal quality matched)`}`;

  const linePayload = () => ({
    id: editLineId || uid("pl"),
    styleNo: styleNo || `ST${pos.length + 1}`,
    category,
    qty,
    metal,
    color,
    priority,
    stockType: stockType || "ORDER",
    stampInstruction: stamp,
    diamond: { pcs: diaPcs, wt: diaWt, amount: 0 },
    clientDiamond: { pcs: 0, wt: 0, amount: 0 },
    metalWeights: {
      tagWt: 0,
      grossWt,
      netWt: lineNetWt,
      netWtB: lineNetWt,
      netWtNb: 0,
      pureWt: linePureWt,
      pureWtB: 0,
      lossWt: 0,
      pureLoss: 0,
    },
  });

  const createPo = async () => {
    if (!clientName.trim()) return;
    const po = {
      id: uid("po"),
      orderNo: `PO${7800 + pos.length}/1`,
      clientName: clientName.trim(),
      manufacturerId: manufacturerId || manufacturers.find((m) => m.self)?.id,
      orderDate: todayISO(),
      remarks,
      status: "pending" as const,
      branchId: store.branches[0]?.id || "",
      lines: [linePayload()],
      documents: [],
      createdAt: todayISO(),
    };
    await exec("upsert_po", { po }, "PO saved");
    setSelectedId(po.id);
    setClientName("");
    setEditLineId("");
    setRail("items");
  };

  const addOrUpdateLine = async () => {
    if (!selId) return;
    if (editLineId) {
      await exec("update_po_line", { poId: selId, lineId: editLineId, patch: linePayload() }, "Line updated");
    } else {
      await exec("add_po_line", { poId: selId, line: linePayload() }, "Line added");
    }
    setEditLineId("");
    setStyleNo("");
  };

  const loadLine = (ln: Rec) => {
    setEditLineId(s(ln.id));
    setStyleNo(s(ln.styleNo));
    setCategory(s(ln.category));
    setMetal(s(ln.metal));
    setColor(s(ln.color));
    setPriority(s(ln.priority, "Normal"));
    setStockType(s(ln.stockType, "ORDER"));
    setStamp(s(ln.stampInstruction, "ORDER"));
    setQty(n(ln.qty) || 1);
    setGrossWt(n(ln.metalWeights?.grossWt) || 10);
    setDiaPcs(n(ln.diamond?.pcs));
    setDiaWt(n(ln.diamond?.wt));
    setRail("items");
  };

  const makeBags = async () => {
    if (!selId) return;
    await exec(
      "create_bags_from_po",
      { poId: selId, departmentId: departments[0]?.id, bagTypeId: bagTypes[0]?.id },
      "Bags generated",
    );
  };

  const attachDoc = async (file?: File | null) => {
    if (!selId || !file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || "");
      const po = pos.find((p) => p.id === selId);
      if (!po) return;
      const documents = [
        ...(Array.isArray(po.documents) ? po.documents : []),
        { id: uid("doc"), name: docName || file.name, note: docNote || "Attached", dataUrl },
      ];
      await exec("upsert_po", { po: { ...po, documents } }, "Document attached");
      setDocName("");
      setDocNote("");
    };
    reader.readAsDataURL(file);
  };

  const doPrint = () => {
    if (!selected) return;
    printPo({
      orderNo: s(selected.orderNo),
      clientName: s(selected.clientName),
      orderDate: s(selected.orderDate),
      remarks: s(selected.remarks),
      lines: lines.map((ln) => ({
        styleNo: s(ln.styleNo),
        category: s(ln.category),
        qty: n(ln.qty),
        metal: s(ln.metal),
        grossWt: n(ln.metalWeights?.grossWt),
        diaPcs: n(ln.diamond?.pcs),
        diaWt: n(ln.diamond?.wt),
      })),
    });
  };

  return (
    <div className="min-w-0">
      <PageHeader
        title="PO Order"
        subtitle="Save the order, add lines, then generate bags."
        action={
          <div className="flex gap-2">
            <Button type="button" variant="ghost" disabled={!selected} onClick={doPrint}>
              Print PO
            </Button>
            <Button type="button" variant="ghost" disabled={busy || !selId} onClick={makeBags}>
              Generate bags
            </Button>
          </div>
        }
      />
      <DeskGuide desk="po-orders" />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Open POs" value={String(pos.filter((p) => s(p.status) !== "completed").length)} />
        <Stat label="Lines" value={String(pos.reduce((a, p) => a + (Array.isArray(p.lines) ? p.lines.length : 0), 0))} />
        <Stat label="Selected" value={selected ? s(selected.orderNo) : "—"} hint={selected ? s(selected.clientName) : ""} />
      </div>
      <Notice msg={msg} />
      <MasterDatalists mm={mainMasters} />

      <div className="mt-4 grid min-w-0 gap-4 lg:grid-cols-[180px_minmax(0,1fr)_170px]">
        <nav className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-2" aria-label="PO Order">
          <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">PO Order</p>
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
        </nav>

        <div className="min-w-0">
          {rail === "search" ? (
            <div className="space-y-3">
              <Panel title="Find PO">
                <div className="grid gap-3 md:grid-cols-2">
                  <Field label="Order no / client">
                    <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Enter text to search…" />
                  </Field>
                  <Field label=" ">
                    <label className="mt-6 inline-flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={pendingOnly} onChange={(e) => setPendingOnly(e.target.checked)} />
                      Show pending orders
                    </label>
                  </Field>
                </div>
              </Panel>
              <DenseTable headers={["#", "Order no", "Order date", "Client", "Remarks", "Qty", "Net wt", "Dia wt", "Status"]}>
                {filtered.map((po, i) => {
                  const ls: Rec[] = Array.isArray(po.lines) ? po.lines : [];
                  return (
                    <DenseRow key={s(po.id)} selected={s(po.id) === selId} onClick={() => selectPo(s(po.id))}>
                      <td className={dtd}>{i + 1}</td>
                      <td className={dtx}>{s(po.orderNo)}</td>
                      <td className={dtd}>{s(po.orderDate)}</td>
                      <td className={dtx}>{s(po.clientName)}</td>
                      <td className={dtx}>{s(po.remarks) || "—"}</td>
                      <td className={dtd}>{ls.reduce((a, l) => a + n(l.qty), 0)}</td>
                      <td className={dtd}>{num(ls.reduce((a, l) => a + n(l.metalWeights?.netWtB ?? l.metalWeights?.netWt), 0))}</td>
                      <td className={dtd}>{num(ls.reduce((a, l) => a + n(l.diamond?.wt), 0))}</td>
                      <td className={dtx}>
                        <Badge tone={s(po.status) === "pending" ? "warn" : "default"}>{s(po.status)}</Badge>
                      </td>
                    </DenseRow>
                  );
                })}
              </DenseTable>
            </div>
          ) : null}

          {rail === "detail" ? (
            <Panel title={selected ? s(selected.orderNo) : "New PO"}>
              {selected ? (
                <div className="mb-4 grid gap-2 text-sm sm:grid-cols-2">
                  <div><span className="text-[var(--muted)]">Client</span><div className="font-medium">{s(selected.clientName)}</div></div>
                  <div><span className="text-[var(--muted)]">Date</span><div className="font-medium">{s(selected.orderDate)}</div></div>
                  <div><span className="text-[var(--muted)]">Status</span><div className="font-medium">{s(selected.status)}</div></div>
                  <div><span className="text-[var(--muted)]">Mfr</span><div className="font-medium">{s(manufacturers.find((m) => m.id === selected.manufacturerId)?.name) || "—"}</div></div>
                  <div className="sm:col-span-2"><span className="text-[var(--muted)]">Remarks</span><div className="font-medium">{s(selected.remarks) || "—"}</div></div>
                </div>
              ) : null}
              <h3 className="mb-2 font-medium">Create PO + first line</h3>
              <div className="grid gap-3 md:grid-cols-3">
                <Field label="Client"><Input value={clientName} onChange={(e) => setClientName(e.target.value)} /></Field>
                <Field label="Manufacturer">
                  <Select value={manufacturerId} onChange={(e) => setManufacturerId(e.target.value)}>
                    <option value="">Default / self</option>
                    {manufacturers.map((m) => (
                      <option key={s(m.id)} value={s(m.id)}>{s(m.name)}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="From style master">
                  <Select value="" onChange={(e) => applyStyle(e.target.value)}>
                    <option value="">Pick style…</option>
                    {styles.filter((st) => st.active !== false).map((st) => (
                      <option key={s(st.id)} value={s(st.id)}>{s(st.styleNo)} · {s(st.name)}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Style no"><Input value={styleNo} onChange={(e) => setStyleNo(e.target.value)} /></Field>
                <Field label="Category"><Input list={MASTER_LIST_IDS.category} value={category} onChange={(e) => setCategory(e.target.value)} /></Field>
                <Field label="Metal"><Input list={MASTER_LIST_IDS.metal} value={metal} onChange={(e) => setMetal(e.target.value)} /></Field>
                <Field label="Color"><Input list={MASTER_LIST_IDS.color} value={color} onChange={(e) => setColor(e.target.value)} /></Field>
                <Field label="Stock type">
                  <Select value={stockType} onChange={(e) => setStockType(e.target.value)}>
                    {stockTypeOptions.map((t) => <option key={t} value={t}>{t}</option>)}
                  </Select>
                </Field>
                <Field label="Priority">
                  <Select value={priority} onChange={(e) => setPriority(e.target.value)}>
                    <option>High</option>
                    <option>Normal</option>
                    <option>Low</option>
                  </Select>
                </Field>
                <Field label="Stamp instruction"><Input value={stamp} onChange={(e) => setStamp(e.target.value)} /></Field>
                <Field label="Qty"><Input type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} /></Field>
                <Field label="Gross wt"><Input type="number" step="0.001" value={grossWt} onChange={(e) => setGrossWt(Number(e.target.value))} /></Field>
                <Field label="Dia pcs"><Input type="number" value={diaPcs} onChange={(e) => setDiaPcs(Number(e.target.value))} /></Field>
                <Field label="Dia wt"><Input type="number" step="0.001" value={diaWt} onChange={(e) => setDiaWt(Number(e.target.value))} /></Field>
                <Field label="Saved remark">
                  <Select value="" onChange={(e) => { if (e.target.value) setRemarks(e.target.value); }}>
                    <option value="">Pick a saved remark</option>
                    {remarkMaster.filter((row) => row.active !== false).map((row) => (
                      <option key={s(row.id)} value={s(row.text)}>{s(row.text)}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Remarks"><Textarea rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} /></Field>
              </div>
              <p className="mt-2 text-xs text-[var(--muted)]">{weightHint}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button type="button" disabled={busy || !clientName.trim()} onClick={createPo}>Save PO</Button>
                <Button type="button" variant="ghost" disabled={busy || !selId} onClick={makeBags}>Generate bags</Button>
                <Button type="button" variant="ghost" disabled={!selected} onClick={doPrint}>Print</Button>
              </div>
            </Panel>
          ) : null}

          {rail === "items" ? (
            !selected ? (
              <Empty>Select a PO from Search.</Empty>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-[var(--muted)]">{s(selected.orderNo)} · {s(selected.clientName)}</p>
                  <div className="flex gap-2">
                    <Button type="button" variant="ghost" disabled={!selected} onClick={doPrint}>Print</Button>
                    <Button type="button" disabled={busy} onClick={makeBags}>Generate bags from lines</Button>
                  </div>
                </div>

                <Panel title={editLineId ? `Edit line ${editLineId.slice(-6)}` : "Add line"}>
                  <div className="grid gap-3 md:grid-cols-4">
                    <Field label="Style master">
                      <Select value="" onChange={(e) => applyStyle(e.target.value)}>
                        <option value="">Pick…</option>
                        {styles.filter((st) => st.active !== false).map((st) => (
                          <option key={s(st.id)} value={s(st.id)}>{s(st.styleNo)}</option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Style no"><Input value={styleNo} onChange={(e) => setStyleNo(e.target.value)} /></Field>
                    <Field label="Category"><Input list={MASTER_LIST_IDS.category} value={category} onChange={(e) => setCategory(e.target.value)} /></Field>
                    <Field label="Qty"><Input type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} /></Field>
                    <Field label="Metal"><Input list={MASTER_LIST_IDS.metal} value={metal} onChange={(e) => setMetal(e.target.value)} /></Field>
                    <Field label="Color"><Input list={MASTER_LIST_IDS.color} value={color} onChange={(e) => setColor(e.target.value)} /></Field>
                    <Field label="Stock type">
                      <Select value={stockType} onChange={(e) => setStockType(e.target.value)}>
                        {stockTypeOptions.map((t) => <option key={t} value={t}>{t}</option>)}
                      </Select>
                    </Field>
                    <Field label="Gross wt"><Input type="number" step="0.001" value={grossWt} onChange={(e) => setGrossWt(Number(e.target.value))} /></Field>
                    <Field label="Dia pcs / wt">
                      <div className="flex gap-2">
                        <Input type="number" value={diaPcs} onChange={(e) => setDiaPcs(Number(e.target.value))} />
                        <Input type="number" step="0.001" value={diaWt} onChange={(e) => setDiaWt(Number(e.target.value))} />
                      </div>
                    </Field>
                  </div>
                  <p className="mt-2 text-xs text-[var(--muted)]">{weightHint}</p>
                  <div className="mt-3 flex gap-2">
                    <Button type="button" disabled={busy || !styleNo.trim()} onClick={addOrUpdateLine}>
                      {editLineId ? "Update line" : "Add line"}
                    </Button>
                    {editLineId ? (
                      <Button type="button" variant="ghost" onClick={() => { setEditLineId(""); setStyleNo(""); }}>
                        Cancel edit
                      </Button>
                    ) : null}
                  </div>
                </Panel>

                <DenseTable
                  headers={["Date", "Style", "Category", "Size", "Qty", "Metal", "Color", "Priority", "Stock type", "Stamp", ""]}
                  compact
                >
                  {lines.map((ln) => (
                    <DenseRow key={s(ln.id)}>
                      <td className={dtd}>{s(selected.orderDate)}</td>
                      <td className={dtx}>{s(ln.styleNo)}</td>
                      <td className={dtx}>{s(ln.category)}</td>
                      <td className={dtx}>{s(ln.size) || "—"}</td>
                      <td className={dtd}>{n(ln.qty)}</td>
                      <td className={dtx}>{s(ln.metal)}</td>
                      <td className={dtx}>{s(ln.color)}</td>
                      <td className={dtx}>{s(ln.priority)}</td>
                      <td className={dtx}>{s(ln.stockType)}</td>
                      <td className={dtx}>{s(ln.stampInstruction)}</td>
                      <td className={dtx}>
                        <div className="flex gap-1">
                          <Button type="button" variant="ghost" className="!px-2 !py-1 text-xs" onClick={() => loadLine(ln)}>Edit</Button>
                          <Button
                            type="button"
                            variant="ghost"
                            className="!px-2 !py-1 text-xs"
                            disabled={busy}
                            onClick={() => exec("delete_po_line", { poId: selId, lineId: s(ln.id) }, "Line removed")}
                          >
                            Del
                          </Button>
                        </div>
                      </td>
                    </DenseRow>
                  ))}
                </DenseTable>

                <Panel title="Diamond / Client diamond / Metal">
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-left text-xs">
                      <thead className="bg-[var(--mist)] text-[var(--muted)]">
                        <tr>
                          <th className="px-2 py-1" colSpan={3}>Diamond</th>
                          <th className="px-2 py-1" colSpan={3}>Client diamond</th>
                          <th className="px-2 py-1" colSpan={8}>Metal</th>
                          <th className="px-2 py-1">Bag</th>
                        </tr>
                        <tr>
                          {["Pcs", "Wt", "Amt", "Pcs", "Wt", "Amt", "Tag", "Gross", "Net", "Net(B)", "Net(NB)", "Pure", "Loss", "Pure loss", ""].map((h) => (
                            <th key={h} className={tdMuted}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {lines.map((ln) => {
                          const bag = bags.find((b) => b.id === ln.bagId);
                          return (
                            <tr key={s(ln.id)} className="border-t border-[var(--line)]">
                              <td className={td}>{n(ln.diamond?.pcs)}</td>
                              <td className={td}>{num(ln.diamond?.wt)}</td>
                              <td className={td}>{num(ln.diamond?.amount)}</td>
                              <td className={td}>{n(ln.clientDiamond?.pcs)}</td>
                              <td className={td}>{num(ln.clientDiamond?.wt)}</td>
                              <td className={td}>{num(ln.clientDiamond?.amount)}</td>
                              <td className={td}>{num(ln.metalWeights?.tagWt)}</td>
                              <td className={td}>{num(ln.metalWeights?.grossWt)}</td>
                              <td className={td}>{num(ln.metalWeights?.netWt)}</td>
                              <td className={td}>{num(ln.metalWeights?.netWtB)}</td>
                              <td className={td}>{num(ln.metalWeights?.netWtNb)}</td>
                              <td className={td}>{num(ln.metalWeights?.pureWt)}</td>
                              <td className={td}>{num(ln.metalWeights?.lossWt)}</td>
                              <td className={td}>{num(ln.metalWeights?.pureLoss)}</td>
                              <td className={td}>{bag ? s(bag.bagNo) : "—"}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </Panel>
              </div>
            )
          ) : null}

          {rail === "document" ? (
            <Panel title="Documents / images">
              {!selected ? (
                <Empty>Select a PO first.</Empty>
              ) : (
                <div className="space-y-3">
                  <div className="grid gap-3 md:grid-cols-3">
                    <Field label="Name"><Input value={docName} onChange={(e) => setDocName(e.target.value)} placeholder="CAD / sketch" /></Field>
                    <Field label="Note"><Input value={docNote} onChange={(e) => setDocNote(e.target.value)} /></Field>
                    <Field label="File">
                      <Input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={(e) => attachDoc(e.target.files?.[0])}
                      />
                    </Field>
                  </div>
                  {!docs.length ? <Empty>No image / document data on this PO.</Empty> : (
                    <ul className="space-y-2">
                      {docs.map((d) => (
                        <li key={s(d.id)} className="flex items-center justify-between gap-3 rounded-lg border border-[var(--line)] px-3 py-2 text-sm">
                          <div>
                            <span className="font-medium">{s(d.name)}</span>
                            <span className="ml-2 text-[var(--muted)]">{s(d.note)}</span>
                          </div>
                          {s(d.dataUrl) ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={s(d.dataUrl)} alt="" className="h-12 w-12 rounded object-cover" />
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </Panel>
          ) : null}

          {rail === "exploration" ? (
            <Panel title="Exploration">
              <p className="mb-3 text-sm text-[var(--muted)]">Bags linked to this PO — current dept & weights.</p>
              <DenseTable headers={["Bag", "Style", "Dept", "Gross", "Dia", "Status"]} compact>
                {bags
                  .filter((b) => b.poId === selId || s(b.orderNo) === s(selected?.orderNo))
                  .map((b) => (
                    <DenseRow key={s(b.id)}>
                      <td className={dtx}>{s(b.bagNo)}</td>
                      <td className={dtx}>{s(b.styleNo)}</td>
                      <td className={dtx}>{s(departments.find((d) => d.id === b.departmentId)?.name)}</td>
                      <td className={dtd}>{num(b.grossWt)}</td>
                      <td className={dtd}>{num(b.diaWt)}</td>
                      <td className={dtx}>{s(b.status)}</td>
                    </DenseRow>
                  ))}
              </DenseTable>
            </Panel>
          ) : null}

          {rail === "quote" ? (
            <Panel title="Convert quotation → PO">
              <DenseTable headers={["Quote", "Client", "Total", "Status", "Lines", ""]}>
                {quotations.map((qt) => {
                  const cust = customers.find((c) => c.id === qt.customerId);
                  return (
                    <DenseRow key={s(qt.id)}>
                      <td className={dtx}>{s(qt.number)}</td>
                      <td className={dtx}>{s(cust?.name) || s(qt.customerId)}</td>
                      <td className={dtd}>{num(qt.total, 0)}</td>
                      <td className={dtx}><Badge tone={s(qt.status) === "won" ? "good" : "default"}>{s(qt.status)}</Badge></td>
                      <td className={dtd}>{Array.isArray(qt.lines) ? qt.lines.length : 0}</td>
                      <td className={dtx}>
                        <Button
                          type="button"
                          disabled={busy || s(qt.status) === "won"}
                          className="!px-2 !py-1 text-xs"
                          onClick={async () => {
                            await exec("quote_to_po", { quotationId: s(qt.id) }, "PO created from quote");
                            setRail("search");
                          }}
                        >
                          Make PO
                        </Button>
                      </td>
                    </DenseRow>
                  );
                })}
              </DenseTable>
              {!quotations.length ? <Empty>No quotations in store.</Empty> : null}
            </Panel>
          ) : null}

          {rail === "remarks" ? (
            <div className="space-y-4">
              <Panel title="Order remark master">
                <div className="grid gap-3 md:grid-cols-[1fr_auto]">
                  <Field label="Remark">
                    <Input value={remarkText} onChange={(e) => setRemarkText(e.target.value)} placeholder="Polish both sides" />
                  </Field>
                  <div className="flex items-end gap-2">
                    <Button
                      type="button"
                      disabled={busy || !remarkText.trim()}
                      onClick={async () => {
                        const saved = await exec("save_order_remark", { id: remarkEditId, text: remarkText }, remarkEditId ? "Remark updated" : "Remark saved");
                        if (!saved) return;
                        setRemarkText("");
                        setRemarkEditId("");
                      }}
                    >
                      {remarkEditId ? "Update remark" : "Save remark"}
                    </Button>
                    {remarkEditId ? (
                      <Button type="button" variant="ghost" onClick={() => { setRemarkEditId(""); setRemarkText(""); }}>Cancel</Button>
                    ) : null}
                  </div>
                </div>
                <div className="mt-3">
                  <DenseTable headers={["Remark", ""]}>
                    {remarkMaster.map((row) => (
                      <DenseRow key={s(row.id)}>
                        <td className={dtx}>{s(row.text)}</td>
                        <td className={dtx}>
                          <div className="flex gap-1">
                            <Button type="button" variant="ghost" className="!px-2 !py-1 text-xs" onClick={() => { setRemarkEditId(s(row.id)); setRemarkText(s(row.text)); }}>Edit</Button>
                            <Button type="button" variant="ghost" className="!px-2 !py-1 text-xs" disabled={busy} onClick={() => exec("delete_order_remark", { id: s(row.id) }, "Remark removed")}>Delete</Button>
                          </div>
                        </td>
                      </DenseRow>
                    ))}
                  </DenseTable>
                  {!remarkMaster.length ? <Empty>No saved order remark yet. Save the phrases this shop uses on a product order.</Empty> : null}
                </div>
              </Panel>
              <Panel title={selected ? `Remarks on ${s(selected.orderNo)}` : "Order remarks"}>
                {!selected ? (
                  <Empty>Select a product order from Search, then save its remarks here.</Empty>
                ) : (
                  <div className="grid gap-3">
                    <Field label="Saved remark">
                      <Select value="" onChange={(e) => { if (e.target.value) setOrderRemarks(e.target.value); }}>
                        <option value="">Pick a saved remark</option>
                        {remarkMaster.filter((row) => row.active !== false).map((row) => (
                          <option key={s(row.id)} value={s(row.text)}>{s(row.text)}</option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Remarks on this order">
                      <Textarea rows={3} value={orderRemarks} onChange={(e) => setOrderRemarks(e.target.value)} />
                    </Field>
                    <Button type="button" disabled={busy} onClick={() => exec("update_po_remarks", { poId: selId, remarks: orderRemarks }, "Order remarks saved")}>
                      Save order remarks
                    </Button>
                  </div>
                )}
              </Panel>
            </div>
          ) : null}
        </div>

        <div>
          <ImagePreview
            note={lines[0] ? s(lines[0].styleNo) : "No image data"}
            subtitle={selected ? s(selected.orderNo) : "PO"}
            src={previewSrc || undefined}
          />
        </div>
      </div>
    </div>
  );
}
