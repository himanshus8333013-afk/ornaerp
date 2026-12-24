"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useStore } from "@/lib/client";
import { deptSequence, list, n, s, useDo } from "@/lib/ext";
import { todayISO, uid, inr } from "@/lib/money";
import { Badge, Button, Empty, Field, Input, PageHeader, Panel, Select, Stat, Textarea } from "@/components/ui";
import { Notice, Tabs } from "@/components/desk";
import { DenseRow, DenseTable, ImagePreview, bagTone, dtd, dtx, num } from "@/components/mfg-desk";
import { DeskGuide } from "@/components/DeskGuide";
import { normalizeMainMasters, qualityForMetal } from "@/lib/main-masters";

type Tab = "lookup" | "inward" | "sale" | "ops";

const TABS: { id: Tab; label: string }[] = [
  { id: "lookup", label: "Lookup" },
  { id: "inward", label: "Self inward" },
  { id: "sale", label: "Sale / memo" },
  { id: "ops", label: "Merge · split · ack" },
];

function JewelryInner() {
  const params = useSearchParams();
  const initial = (params.get("tab") as Tab) || "lookup";
  const { store, loading, error, run } = useStore();
  const { msg, busy, exec } = useDo(run);
  const [tab, setTab] = useState<Tab>(TABS.some((t) => t.id === initial) ? initial : "lookup");

  useEffect(() => {
    const t = params.get("tab") as Tab | null;
    if (t && TABS.some((x) => x.id === t)) setTab(t);
  }, [params]);

  const [q, setQ] = useState("");
  const [metal, setMetal] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [mergeOther, setMergeOther] = useState("");

  const [styleNo, setStyleNo] = useState("");
  const [category, setCategory] = useState("");
  const [pieceMetal, setPieceMetal] = useState("");
  const [color, setColor] = useState("");
  const [gross, setGross] = useState(10);
  const [net, setNet] = useState(9);
  const [pure, setPure] = useState(5.2);
  const [diaPcs, setDiaPcs] = useState(0);
  const [diaWt, setDiaWt] = useState(0);
  const [amount, setAmount] = useState(50000);
  const [party, setParty] = useState("Self stock");
  const [saleParty, setSaleParty] = useState("");
  const [saleAmount, setSaleAmount] = useState(0);
  const [note, setNote] = useState("");
  const [fromBag, setFromBag] = useState("");

  const pieces = list(store, "jewelryPieces");
  const txns = list(store, "jewelryTxns");
  const bags = list(store, "bags");
  const departments = deptSequence(store);
  const styles = list(store, "styleMasters");
  const vaultBags = bags.filter((b) => s(b.pipelineStage) === "vault_inward" || s(b.status) === "done");
  const mm = useMemo(() => normalizeMainMasters(store?.mainMasters), [store?.mainMasters]);

  const filteredPieces = useMemo(() => {
    return pieces.filter((p) => {
      if (metal && qualityForMetal(mm, s(p.metal))?.id !== metal) return false;
      if (!q) return true;
      const hay = `${s(p.tagNo)} ${s(p.styleNo)} ${s(p.partyName)} ${s(p.category)}`.toLowerCase();
      return hay.includes(q.toLowerCase());
    });
  }, [pieces, q, metal, mm]);

  const filteredBags = useMemo(() => {
    return bags.filter((b) => {
      if (metal && qualityForMetal(mm, s(b.goldQty))?.id !== metal) return false;
      if (!q) return true;
      const hay = `${s(b.styleNo)} ${s(b.bagNo)} ${s(b.clientName)} ${s(b.category)}`.toLowerCase();
      return hay.includes(q.toLowerCase());
    });
  }, [bags, q, metal, mm]);

  if (loading) return <Empty>Loading…</Empty>;
  if (error || !store) return <Empty>{error || "Failed"}</Empty>;

  const selected = pieces.find((p) => p.id === selectedId) || filteredPieces[0];
  const deptName = (id: string) => s(departments.find((d) => d.id === id)?.name, "—");
  const inStock = pieces.filter((p) => s(p.status) === "stock").length;
  const onMemo = pieces.filter((p) => s(p.status) === "memo_out").length;

  const applyStyle = (id: string) => {
    const st = styles.find((x) => x.id === id);
    if (!st) return;
    setStyleNo(s(st.styleNo));
    setCategory(s(st.category));
    setPieceMetal(s(st.metal));
    setColor(s(st.color));
    setGross(n(st.defaultGrossWt));
    setNet(n(st.defaultNetWt));
    setPure(n(st.defaultPureWt));
    setDiaPcs(n(st.defaultDiaPcs));
    setDiaWt(n(st.defaultDiaWt));
  };

  const pieceQuality = pieceMetal ? qualityForMetal(mm, pieceMetal) : undefined;
  const inwardBlocker = (() => {
    if (!styleNo.trim()) return "Enter the style number.";
    if (!category) return "Choose a category.";
    if (!mm.categories.some((c) => c.name === category)) return `Category "${category}" is not in the Category master.`;
    if (!pieceQuality) return pieceMetal ? `Metal "${pieceMetal}" is not in the Metal quality master.` : "Choose the metal quality.";
    if (color && !mm.metalColors.some((c) => c.code === color)) return `Colour "${color}" is not in the Metal colour master.`;
    if (![gross, net, pure, diaPcs, diaWt, amount].every((v) => Number.isFinite(v) && v >= 0)) return "Weights and amount must be 0 or more.";
    if (gross <= 0) return "Gross weight must be above 0.";
    if (net > gross) return "Net weight cannot be more than gross.";
    if (pure > net) return "Pure weight cannot be more than net.";
    if (!Number.isInteger(diaPcs)) return "Diamond pieces must be a whole number.";
    if (diaWt > 0 && diaPcs === 0) return "Enter diamond pieces for the diamond weight.";
    return "";
  })();

  const saveInward = async () => {
    if (inwardBlocker) return;
    const done = await exec(
      "upsert_jewelry_piece",
      {
        txnKind: "inward",
        note: note || "Self inward",
        piece: {
          id: uid("jp"),
          tagNo: "",
          styleNo: styleNo || "STYLE",
          category,
          metal: pieceMetal,
          color,
          grossWt: gross,
          netWt: net,
          pureWt: pure,
          diaPcs,
          diaWt,
          amount,
          partyName: party,
          branchId: store.branches[0]?.id || "",
          status: "stock",
          acknowledged: false,
          createdAt: todayISO(),
        },
      },
      "Piece inwarded",
    );
    if (!done) return;
    setStyleNo("");
    setNote("");
    setTab("lookup");
  };

  return (
    <div>
      <PageHeader
        title="Finished jewelry"
        subtitle="Piece inward, sale, memo, merge, and split. Tag master stays on Stock and tags."
      />
      <DeskGuide desk="jewelry" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="In stock" value={String(inStock)} />
        <Stat label="On memo" value={String(onMemo)} />
        <Stat label="Sold" value={String(pieces.filter((p) => s(p.status) === "sold").length)} />
        <Stat label="Unacked" value={String(pieces.filter((p) => !p.acknowledged && s(p.status) === "stock").length)} />
      </div>
      <div className="mt-5"><Tabs tabs={TABS} value={tab} onChange={setTab} /></div>
      <Notice msg={msg} />

      {tab === "lookup" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Find piece or bag">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Style / tag / bag / client">
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="NS00574E or TG-1001…" />
              </Field>
              <Field label="Metal">
                <Select value={metal} onChange={(e) => setMetal(e.target.value)}>
                  <option value="">All</option>
                  {mm.metalQualities.map((mq) => <option key={mq.id} value={mq.id}>{mq.code}</option>)}
                </Select>
              </Field>
            </div>
          </Panel>
          <div className="grid gap-4 lg:grid-cols-[1fr_180px]">
            <div className="space-y-4">
              <DenseTable headers={["Tag", "Style", "Category", "Metal", "Gross", "Dia", "Amount", "Status", "Ack"]}>
                {filteredPieces.map((p) => (
                  <DenseRow key={s(p.id)} selected={s(p.id) === s(selected?.id)} onClick={() => setSelectedId(s(p.id))}>
                    <td className={dtx}>{s(p.tagNo)}</td>
                    <td className={dtx}>{s(p.styleNo)}</td>
                    <td className={dtx}>{s(p.category)}</td>
                    <td className={dtx}>{s(p.metal)}</td>
                    <td className={dtd}>{num(p.grossWt)}</td>
                    <td className={dtd}>{n(p.diaPcs)}/{num(p.diaWt)}</td>
                    <td className={dtd}>{inr(n(p.amount))}</td>
                    <td className={dtx}><Badge tone={s(p.status) === "stock" ? "good" : s(p.status) === "sold" ? "default" : "warn"}>{s(p.status)}</Badge></td>
                    <td className={dtx}>{p.acknowledged ? "Yes" : "No"}</td>
                  </DenseRow>
                ))}
              </DenseTable>
              <Panel title="WIP / bag lookup">
                <DenseTable headers={["Bag", "Style", "Client", "Dept", "Gross", "Status"]} compact>
                  {filteredBags.slice(0, 20).map((b) => (
                    <DenseRow
                      key={s(b.id)}
                      tone={bagTone({ repairing: Boolean(b.repairing), unacknowledged: Boolean(b.unacknowledged), status: s(b.status), expDelDate: s(b.expDelDate) })}
                    >
                      <td className={dtx}>{s(b.bagNo)}</td>
                      <td className={dtx}>{s(b.styleNo)}</td>
                      <td className={dtx}>{s(b.clientName)}</td>
                      <td className={dtx}>{deptName(s(b.departmentId))}</td>
                      <td className={dtd}>{num(b.grossWt)}</td>
                      <td className={dtx}>{s(b.status)}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
              </Panel>
            </div>
            <ImagePreview
              note={selected ? s(selected.imageNote || selected.styleNo) : "Select a piece"}
              subtitle={selected ? s(selected.tagNo) : undefined}
              src={s(selected?.imageDataUrl) || undefined}
            />
          </div>
        </div>
      ) : null}

      {tab === "inward" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Self inward / opening / manufactured">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="From style master">
                <Select value="" onChange={(e) => applyStyle(e.target.value)}>
                  <option value="">Pick style…</option>
                  {styles.map((st) => <option key={s(st.id)} value={s(st.id)}>{s(st.styleNo)} · {s(st.name)}</option>)}
                </Select>
              </Field>
              <Field label="Style no"><Input value={styleNo} onChange={(e) => setStyleNo(e.target.value)} /></Field>
              <Field label="Category">
                <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="">Choose…</option>
                  {mm.categories.map((c) => <option key={c.id} value={c.name}>{c.name} ({c.code})</option>)}
                  {category && !mm.categories.some((c) => c.name === category) ? <option value={category}>{category} (not in master)</option> : null}
                </Select>
              </Field>
              <Field label="Metal quality" hint={pieceQuality ? `${pieceQuality.clarityPct}% pure` : undefined}>
                <Select value={pieceMetal} onChange={(e) => setPieceMetal(e.target.value)}>
                  <option value="">Choose…</option>
                  {mm.metalQualities.map((mq) => <option key={mq.id} value={mq.code}>{mq.code} · {mq.clarityPct}%</option>)}
                  {pieceMetal && !mm.metalQualities.some((mq) => mq.code === pieceMetal) ? <option value={pieceMetal}>{pieceMetal}{pieceQuality ? ` (saves as ${pieceQuality.code})` : " (not in master)"}</option> : null}
                </Select>
              </Field>
              <Field label="Metal colour">
                <Select value={color} onChange={(e) => setColor(e.target.value)}>
                  <option value="">None</option>
                  {mm.metalColors.map((c) => <option key={c.id} value={c.code}>{c.name} ({c.code})</option>)}
                  {color && !mm.metalColors.some((c) => c.code === color) ? <option value={color}>{color} (not in master)</option> : null}
                </Select>
              </Field>
              <Field label="Party"><Input value={party} onChange={(e) => setParty(e.target.value)} /></Field>
              <Field label="Gross / Net / Pure (g)">
                <div className="flex gap-1">
                  <Input type="number" min={0} step="0.001" aria-label="Gross weight" value={gross} onChange={(e) => setGross(Number(e.target.value))} />
                  <Input type="number" min={0} step="0.001" aria-label="Net weight" value={net} onChange={(e) => setNet(Number(e.target.value))} />
                  <Input type="number" min={0} step="0.001" aria-label="Pure weight" value={pure} onChange={(e) => setPure(Number(e.target.value))} />
                  <Button
                    type="button"
                    variant="ghost"
                    className="!px-2 text-xs"
                    disabled={!pieceQuality || !(net > 0)}
                    title="Pure = net × purity of the metal quality"
                    onClick={() => pieceQuality && setPure(Math.round(net * pieceQuality.clarityPct * 10) / 1000)}
                  >
                    From purity
                  </Button>
                </div>
              </Field>
              <Field label="Dia pcs / wt">
                <div className="flex gap-1">
                  <Input type="number" min={0} step="1" aria-label="Diamond pieces" value={diaPcs} onChange={(e) => setDiaPcs(Number(e.target.value))} />
                  <Input type="number" min={0} step="0.001" aria-label="Diamond weight (ct)" value={diaWt} onChange={(e) => setDiaWt(Number(e.target.value))} />
                </div>
              </Field>
              <Field label="Amount"><Input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} /></Field>
              <Field label="Note"><Textarea rows={1} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Button type="button" disabled={busy || Boolean(inwardBlocker)} onClick={saveInward}>Save inward</Button>
              {inwardBlocker ? <span className="text-sm text-slate-500">{inwardBlocker}</span> : null}
            </div>
          </Panel>
          <Panel title="Vault bag → jewelry tag">
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Finished bag">
                <Select value={fromBag} onChange={(e) => setFromBag(e.target.value)}>
                  <option value="">Select vault / done bag</option>
                  {vaultBags.map((b) => <option key={s(b.id)} value={s(b.id)}>{s(b.bagNo)} · {s(b.styleNo)}</option>)}
                </Select>
              </Field>
              <div className="flex items-end">
                <Button
                  type="button"
                  disabled={busy || !fromBag}
                  onClick={() => exec("vault_bag_to_jewelry", { bagId: fromBag }, "Bag vaulted to jewelry tag")}
                >
                  Create tag from bag
                </Button>
              </div>
            </div>
          </Panel>
        </div>
      ) : null}

      {tab === "sale" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Sale / sale return / memo">
            {!selected ? <Empty>Select a stock piece from Lookup first.</Empty> : (
              <div className="grid gap-3 md:grid-cols-3">
                <Field label="Piece"><Input value={`${s(selected.tagNo)} · ${s(selected.styleNo)}`} readOnly /></Field>
                <Field label="Party"><Input value={saleParty} onChange={(e) => setSaleParty(e.target.value)} placeholder="Customer / memo party" /></Field>
                <Field label="Amount"><Input type="number" value={saleAmount || n(selected.amount)} onChange={(e) => setSaleAmount(Number(e.target.value))} /></Field>
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                type="button"
                disabled={busy || !selected || s(selected.status) !== "stock"}
                onClick={() => exec("jewelry_action", { pieceId: s(selected!.id), kind: "sale", partyName: saleParty, amount: saleAmount || selected!.amount }, "Sold")}
              >
                Sale
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={busy || !selected || s(selected.status) !== "sold"}
                onClick={() => exec("jewelry_action", { pieceId: s(selected!.id), kind: "sale_return" }, "Sale return")}
              >
                Sale return
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={busy || !selected || s(selected.status) !== "stock"}
                onClick={() => exec("jewelry_action", { pieceId: s(selected!.id), kind: "memo_out", partyName: saleParty || "Memo party" }, "Memo outward")}
              >
                Memo outward
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={busy || !selected || s(selected.status) !== "memo_out"}
                onClick={() => exec("jewelry_action", { pieceId: s(selected!.id), kind: "memo_in" }, "Memo inward")}
              >
                Memo inward
              </Button>
            </div>
          </Panel>
          <DenseTable headers={["When", "Kind", "Tag", "Party", "Gross", "Amount", "Note"]}>
            {txns.slice(0, 30).map((t) => (
              <DenseRow key={s(t.id)}>
                <td className={dtd}>{new Date(s(t.at)).toLocaleString("en-IN")}</td>
                <td className={dtx}><Badge>{s(t.kind)}</Badge></td>
                <td className={dtx}>{s(t.tagNo)}</td>
                <td className={dtx}>{s(t.partyName)}</td>
                <td className={dtd}>{num(t.grossWt)}</td>
                <td className={dtd}>{inr(n(t.amount))}</td>
                <td className={dtx}>{s(t.note)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      ) : null}

      {tab === "ops" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Acknowledge · merge · split · broken / lost / repair">
            {!selected ? <Empty>Pick a piece on Lookup.</Empty> : (
              <>
                <p className="mb-3 text-sm">Selected: <strong>{s(selected.tagNo)}</strong> · {s(selected.styleNo)} · {s(selected.status)}</p>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" disabled={busy} onClick={() => exec("jewelry_action", { pieceId: s(selected.id), kind: selected.acknowledged ? "unack" : "ack" }, selected.acknowledged ? "Unacked" : "Acknowledged")}>
                    {selected.acknowledged ? "Unacknowledge" : "Acknowledge"}
                  </Button>
                  <Button type="button" variant="ghost" disabled={busy} onClick={() => exec("jewelry_action", { pieceId: s(selected.id), kind: "split" }, "Split into A/B")}>Split</Button>
                  <Button type="button" variant="ghost" disabled={busy} onClick={() => exec("jewelry_action", { pieceId: s(selected.id), kind: "broken" }, "Marked broken")}>Broken</Button>
                  <Button type="button" variant="ghost" disabled={busy} onClick={() => exec("jewelry_action", { pieceId: s(selected.id), kind: "lost" }, "Marked lost")}>Lost</Button>
                  <Button type="button" variant="ghost" disabled={busy} onClick={() => exec("jewelry_action", { pieceId: s(selected.id), kind: "repair" }, "Sent to repair")}>Repair</Button>
                </div>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  <Field label="Merge with">
                    <Select value={mergeOther} onChange={(e) => setMergeOther(e.target.value)}>
                      <option value="">Select second piece</option>
                      {pieces.filter((p) => p.id !== selected.id && s(p.status) === "stock").map((p) => (
                        <option key={s(p.id)} value={s(p.id)}>{s(p.tagNo)} · {s(p.styleNo)}</option>
                      ))}
                    </Select>
                  </Field>
                  <div className="flex items-end">
                    <Button
                      type="button"
                      disabled={busy || !mergeOther}
                      onClick={() => exec("jewelry_action", { pieceId: s(selected.id), kind: "merge", otherId: mergeOther }, "Merged")}
                    >
                      Merge pieces
                    </Button>
                  </div>
                </div>
              </>
            )}
          </Panel>
        </div>
      ) : null}
    </div>
  );
}

export default function JewelryPage() {
  return (
    <Suspense fallback={<Empty>Loading jewelry…</Empty>}>
      <JewelryInner />
    </Suspense>
  );
}
