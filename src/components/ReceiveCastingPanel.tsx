"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { grams, todayISO, uid } from "@/lib/money";
import { bagMetalWt, RECEIVE_ITEMS } from "@/lib/ghat";
import type { Department, GhatBag, GhatLot, ReceiveItemLine, WaxTreeCalc } from "@/lib/types";
import { Button, Field, Input, Panel, Select } from "@/components/ui";
import { DenseRow, DenseTable, dtd, dtx, num } from "@/components/mfg-desk";

type BagDraft = {
  key: string;
  itemName: string;
  pcs: string;
  size: string;
  styleNo: string;
  grossWt: string;
  tareWt: string;
  stoneWt: string;
  stonePcs: string;
  netWt: string;
  label: string;
  employeeName: string;
  toDeptId: string;
  note: string;
};

const blankItem = (itemName = "Rings"): ReceiveItemLine => ({
  id: uid("ri"),
  itemName,
  pcs: 0,
  brokenPcs: 0,
  weightG: 0,
  size: "",
  note: "",
});

const blankBag = (itemName = "Rings"): BagDraft => ({
  key: uid("bd"),
  itemName,
  pcs: "1",
  size: "",
  styleNo: "",
  grossWt: "",
  tareWt: "",
  stoneWt: "",
  stonePcs: "",
  netWt: "",
  label: "",
  employeeName: "",
  toDeptId: "",
  note: "",
});

function metalOf(bag: BagDraft) {
  const net = Number(bag.netWt);
  if (Number.isFinite(net) && net > 0) return Math.round(net * 100) / 100;
  return bagMetalWt(Number(bag.grossWt) || 0, Number(bag.tareWt) || 0, Number(bag.stoneWt) || 0);
}

export function ReceiveCastingPanel({
  tree,
  departments,
  lots,
  bags,
  busy,
  issueG,
  receive,
  onReceiveChange,
  onSave,
  onCancelBag,
}: {
  tree: WaxTreeCalc | null;
  departments: Department[];
  lots: GhatLot[];
  bags: GhatBag[];
  busy: boolean;
  issueG: number;
  receive: {
    receiveGhatG: number;
    receiveScrapG: number;
    receiveDustG: number;
  };
  onReceiveChange: (patch: Partial<{ receiveGhatG: number; receiveScrapG: number; receiveDustG: number }>) => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
  onCancelBag: (bagId: string) => Promise<void>;
}) {
  const [ghatCount, setGhatCount] = useState("");
  const [brokenPcs, setBrokenPcs] = useState("");
  const [runner, setRunner] = useState("");
  const [rejected, setRejected] = useState("");
  const [receiveBy, setReceiveBy] = useState("");
  const [receiveAt, setReceiveAt] = useState(todayISO());
  const [receiveNote, setReceiveNote] = useState("");
  const [mismatch, setMismatch] = useState("");
  const [items, setItems] = useState<ReceiveItemLine[]>([blankItem("Rings"), blankItem("Necklace")]);
  const [drafts, setDrafts] = useState<BagDraft[]>([blankBag("Rings")]);
  const [makeBags, setMakeBags] = useState(true);

  useEffect(() => {
    if (!tree) return;
    setGhatCount(tree.receiveGhatCount ? String(tree.receiveGhatCount) : "");
    setBrokenPcs(tree.receiveBrokenPcs ? String(tree.receiveBrokenPcs) : "");
    setRunner(tree.receiveRunnerG ? String(tree.receiveRunnerG) : "");
    setRejected(tree.receiveRejectedG ? String(tree.receiveRejectedG) : "");
    setReceiveBy(tree.receiveBy || "");
    setReceiveAt(tree.receiveAt || todayISO());
    setReceiveNote(tree.receiveNote || "");
    setMismatch(tree.receiveMismatchNote || "");
    setItems(tree.receiveItems?.length ? tree.receiveItems.map((row) => ({ ...row })) : [blankItem("Rings"), blankItem("Necklace")]);
    setDrafts([blankBag("Rings")]);
  }, [tree?.id]);

  const lot = lots.find((l) => l.castingId === tree?.id);
  const lotBags = bags.filter((b) => b.castingId === tree?.id && b.status !== "cancelled");
  const cancelled = bags.filter((b) => b.castingId === tree?.id && b.status === "cancelled");
  const itemPcs = items.reduce((sum, row) => sum + (Number(row.pcs) || 0), 0);
  const itemWt = Math.round(items.reduce((sum, row) => sum + (Number(row.weightG) || 0), 0) * 100) / 100;
  const draftWt = Math.round(drafts.reduce((sum, row) => sum + metalOf(row), 0) * 100) / 100;
  const draftPcs = drafts.reduce((sum, row) => sum + (Number(row.pcs) || 0), 0);
  const ghat = Number(receive.receiveGhatG) || 0;
  const receivedAll =
    Math.round((ghat + (Number(receive.receiveScrapG) || 0) + (Number(receive.receiveDustG) || 0) + (Number(runner) || 0) + (Number(rejected) || 0)) * 100) / 100;
  const loss = Math.round((issueG - receivedAll) * 100) / 100;
  const remaining = lot ? lot.remainingG : ghat;
  const activeDepts = departments.filter((d) => d.active !== false).sort((a, b) => a.sequence - b.sequence);
  const deptName = (id: string) => departments.find((d) => d.id === id)?.name || "—";

  const warnings = useMemo(() => {
    const list: string[] = [];
    if (ghatCount && itemPcs && Number(ghatCount) !== itemPcs) list.push(`Item pcs ${itemPcs} do not match ghat count ${ghatCount}.`);
    if (itemWt > 0 && ghat > 0 && Math.abs(itemWt - ghat) > 0.05) list.push(`Item weights ${itemWt} g differ from ghat ${ghat} g.`);
    if (makeBags && draftWt - remaining > 0.009) list.push(`New bags ${draftWt} g are more than remaining ${remaining} g.`);
    if (issueG > 0 && receivedAll - issueG > 0.05) list.push(`Received ${receivedAll} g is above issued ${issueG} g.`);
    if (loss < -0.05) list.push("Receive is heavier than issue. Check the scale or add a reason.");
    return list;
  }, [ghatCount, itemPcs, itemWt, ghat, makeBags, draftWt, remaining, issueG, receivedAll, loss]);

  const fillBagsFromItems = () => {
    const rows = items.filter((row) => row.itemName && row.pcs > 0);
    if (!rows.length) return;
    setDrafts(
      rows.map((row) => ({
        ...blankBag(row.itemName),
        pcs: String(row.pcs),
        size: row.size,
        grossWt: row.weightG ? String(row.weightG) : "",
        netWt: row.weightG ? String(row.weightG) : "",
        note: row.note,
      })),
    );
    setMakeBags(true);
  };

  const save = async () => {
    if (!tree) return;
    const bagRows = makeBags
      ? drafts
          .filter((row) => row.itemName.trim() && metalOf(row) > 0)
          .map((row) => ({
            itemName: row.itemName.trim(),
            pcs: Number(row.pcs) || 0,
            size: row.size,
            styleNo: row.styleNo,
            grossWt: Number(row.grossWt) || 0,
            tareWt: Number(row.tareWt) || 0,
            stoneWt: Number(row.stoneWt) || 0,
            stonePcs: Number(row.stonePcs) || 0,
            netWt: Number(row.netWt) || 0,
            weightG: metalOf(row),
            label: row.label,
            employeeName: row.employeeName || receiveBy,
            toDeptId: row.toDeptId,
            note: row.note,
          }))
      : [];
    await onSave({
      treeId: tree.id,
      receiveGhatG: ghat,
      receiveScrapG: receive.receiveScrapG,
      receiveDustG: receive.receiveDustG,
      receiveRunnerG: Number(runner) || 0,
      receiveRejectedG: Number(rejected) || 0,
      receiveGhatCount: Number(ghatCount) || 0,
      receiveBrokenPcs: Number(brokenPcs) || 0,
      receiveBy,
      receiveAt,
      receiveNote,
      receiveMismatchNote: mismatch,
      receiveItems: items.filter((row) => row.itemName && (row.pcs > 0 || row.weightG > 0)),
      bags: bagRows,
    });
    setDrafts([blankBag("Rings")]);
  };

  return (
    <Panel title="Receive weight and bags" className="mt-4">
      <p className="text-sm text-[var(--muted)]">
        Fill ghat weight, how many pieces came off the tree, and the item count. Bags are made here with gross, tare, stone, and metal weight. They land at Central unless a first department is chosen.
      </p>
      {!tree ? (
        <p className="mt-3 text-sm">Save the tree first. Then open it and enter receive details.</p>
      ) : (
        <div className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Ghat weight (g)">
              <Input type="number" step="0.01" min="0" value={receive.receiveGhatG || ""} onChange={(e) => onReceiveChange({ receiveGhatG: Number(e.target.value) || 0 })} />
            </Field>
            <Field label="Scrap back (g)">
              <Input type="number" step="0.01" min="0" value={receive.receiveScrapG || ""} onChange={(e) => onReceiveChange({ receiveScrapG: Number(e.target.value) || 0 })} />
            </Field>
            <Field label="Casting dust (g)">
              <Input type="number" step="0.01" min="0" value={receive.receiveDustG || ""} onChange={(e) => onReceiveChange({ receiveDustG: Number(e.target.value) || 0 })} />
            </Field>
            <Field label="Runner / sprue (g)">
              <Input type="number" step="0.01" min="0" value={runner} onChange={(e) => setRunner(e.target.value)} />
            </Field>
            <Field label="Rejected pieces (g)">
              <Input type="number" step="0.01" min="0" value={rejected} onChange={(e) => setRejected(e.target.value)} />
            </Field>
            <Field label="Ghat count (pcs)">
              <Input type="number" min="0" step="1" value={ghatCount} onChange={(e) => setGhatCount(e.target.value)} />
            </Field>
            <Field label="Broken pcs">
              <Input type="number" min="0" step="1" value={brokenPcs} onChange={(e) => setBrokenPcs(e.target.value)} />
            </Field>
            <Field label="Received by">
              <Input value={receiveBy} placeholder="Name" onChange={(e) => setReceiveBy(e.target.value)} />
            </Field>
            <Field label="Receive date">
              <Input type="date" value={receiveAt} onChange={(e) => setReceiveAt(e.target.value)} />
            </Field>
            <Field label="Receive note">
              <Input value={receiveNote} onChange={(e) => setReceiveNote(e.target.value)} />
            </Field>
            <div className="rounded-lg border border-[var(--line)] p-3">
              <div className="text-xs text-[var(--muted)]">Casting loss</div>
              <div className={`mt-1 text-xl font-semibold tabular-nums ${loss < 0 ? "text-[var(--bad)]" : "text-[var(--bad)]"}`}>{grams(loss)}</div>
              <div className="text-[11px] text-[var(--muted)]">issue {num(issueG)} − receive {num(receivedAll)}</div>
            </div>
            <div className="rounded-lg border border-[var(--line)] p-3">
              <div className="text-xs text-[var(--muted)]">Still to bag</div>
              <div className="mt-1 text-xl font-semibold tabular-nums">{grams(remaining)}</div>
              <div className="text-[11px] text-[var(--muted)]">{lot ? `${lot.number} · ${lot.status}` : "Lot opens on save"}</div>
            </div>
          </div>

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">Items on this tree</h3>
              <Button type="button" variant="ghost" className="!px-2 !py-1 text-xs" onClick={() => setItems((prev) => [...prev, blankItem("Other")])}>
                Add item
              </Button>
            </div>
            <div className="space-y-2">
              {items.map((row, i) => (
                <div key={row.id} className="grid gap-2 rounded-lg border border-[var(--line)] p-2 sm:grid-cols-3 lg:grid-cols-6">
                  <Field label="Item">
                    <Select value={RECEIVE_ITEMS.includes(row.itemName as (typeof RECEIVE_ITEMS)[number]) ? row.itemName : "Other"} onChange={(e) => setItems((prev) => prev.map((x, j) => (j === i ? { ...x, itemName: e.target.value } : x)))}>
                      {RECEIVE_ITEMS.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  {!RECEIVE_ITEMS.includes(row.itemName as (typeof RECEIVE_ITEMS)[number]) || row.itemName === "Other" ? (
                    <Field label="Other name">
                      <Input value={row.itemName === "Other" ? "" : row.itemName} placeholder="Item name" onChange={(e) => setItems((prev) => prev.map((x, j) => (j === i ? { ...x, itemName: e.target.value || "Other" } : x)))} />
                    </Field>
                  ) : null}
                  <Field label="Pcs">
                    <Input type="number" min="0" value={row.pcs || ""} onChange={(e) => setItems((prev) => prev.map((x, j) => (j === i ? { ...x, pcs: Number(e.target.value) || 0 } : x)))} />
                  </Field>
                  <Field label="Broken">
                    <Input type="number" min="0" value={row.brokenPcs || ""} onChange={(e) => setItems((prev) => prev.map((x, j) => (j === i ? { ...x, brokenPcs: Number(e.target.value) || 0 } : x)))} />
                  </Field>
                  <Field label="Weight (g)">
                    <Input type="number" step="0.01" min="0" value={row.weightG || ""} onChange={(e) => setItems((prev) => prev.map((x, j) => (j === i ? { ...x, weightG: Number(e.target.value) || 0 } : x)))} />
                  </Field>
                  <Field label="Size">
                    <Input value={row.size} onChange={(e) => setItems((prev) => prev.map((x, j) => (j === i ? { ...x, size: e.target.value } : x)))} />
                  </Field>
                  <div className="flex items-end gap-2">
                    <Field label="Note">
                      <Input value={row.note} onChange={(e) => setItems((prev) => prev.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)))} />
                    </Field>
                    <Button type="button" variant="ghost" className="!px-2 !py-1 text-xs" onClick={() => setItems((prev) => prev.filter((_, j) => j !== i))}>
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-[var(--muted)]">
              Counted {itemPcs} pcs · item weight {grams(itemWt)}
              {tree.bagQty ? ` · planned bags ${tree.bagQty}` : ""}
            </p>
          </div>

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">Bags from this receive</h3>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="ghost" className="!px-2 !py-1 text-xs" onClick={fillBagsFromItems}>
                  Make one bag per item
                </Button>
                <Button type="button" variant="ghost" className="!px-2 !py-1 text-xs" onClick={() => setDrafts((prev) => [...prev, blankBag()])}>
                  Add bag
                </Button>
              </div>
            </div>
            <label className="mb-2 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={makeBags} onChange={(e) => setMakeBags(e.target.checked)} />
              Create these bags when receive is saved
            </label>
            {makeBags ? (
              <div className="space-y-2">
                {drafts.map((row, i) => (
                  <div key={row.key} className="rounded-lg border border-[var(--line)] p-3">
                    <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
                      <Field label="Item">
                        <Input value={row.itemName} onChange={(e) => setDrafts((prev) => prev.map((x, j) => (j === i ? { ...x, itemName: e.target.value } : x)))} />
                      </Field>
                      <Field label="Pcs">
                        <Input type="number" min="1" value={row.pcs} onChange={(e) => setDrafts((prev) => prev.map((x, j) => (j === i ? { ...x, pcs: e.target.value } : x)))} />
                      </Field>
                      <Field label="Size">
                        <Input value={row.size} onChange={(e) => setDrafts((prev) => prev.map((x, j) => (j === i ? { ...x, size: e.target.value } : x)))} />
                      </Field>
                      <Field label="Style">
                        <Input value={row.styleNo} onChange={(e) => setDrafts((prev) => prev.map((x, j) => (j === i ? { ...x, styleNo: e.target.value } : x)))} />
                      </Field>
                      <Field label="Gross (g)">
                        <Input type="number" step="0.01" min="0" value={row.grossWt} onChange={(e) => setDrafts((prev) => prev.map((x, j) => (j === i ? { ...x, grossWt: e.target.value } : x)))} />
                      </Field>
                      <Field label="Bag tare (g)">
                        <Input type="number" step="0.01" min="0" value={row.tareWt} onChange={(e) => setDrafts((prev) => prev.map((x, j) => (j === i ? { ...x, tareWt: e.target.value } : x)))} />
                      </Field>
                      <Field label="Stone wt (g)">
                        <Input type="number" step="0.01" min="0" value={row.stoneWt} onChange={(e) => setDrafts((prev) => prev.map((x, j) => (j === i ? { ...x, stoneWt: e.target.value } : x)))} />
                      </Field>
                      <Field label="Stone pcs">
                        <Input type="number" min="0" value={row.stonePcs} onChange={(e) => setDrafts((prev) => prev.map((x, j) => (j === i ? { ...x, stonePcs: e.target.value } : x)))} />
                      </Field>
                      <Field label="Metal net (g)">
                        <Input type="number" step="0.01" min="0" value={row.netWt} placeholder={String(metalOf(row) || "")} onChange={(e) => setDrafts((prev) => prev.map((x, j) => (j === i ? { ...x, netWt: e.target.value } : x)))} />
                      </Field>
                      <Field label="Label">
                        <Input value={row.label} placeholder="Bag mark" onChange={(e) => setDrafts((prev) => prev.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                      </Field>
                      <Field label="Packed by">
                        <Input value={row.employeeName} onChange={(e) => setDrafts((prev) => prev.map((x, j) => (j === i ? { ...x, employeeName: e.target.value } : x)))} />
                      </Field>
                      <Field label="First department">
                        <Select value={row.toDeptId} onChange={(e) => setDrafts((prev) => prev.map((x, j) => (j === i ? { ...x, toDeptId: e.target.value } : x)))}>
                          <option value="">Central</option>
                          {activeDepts
                            .filter((d) => d.kind !== "central")
                            .map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.name}
                              </option>
                            ))}
                        </Select>
                      </Field>
                      <div className="flex items-end gap-2 sm:col-span-2">
                        <Field label="Note">
                          <Input value={row.note} onChange={(e) => setDrafts((prev) => prev.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)))} />
                        </Field>
                        <Button type="button" variant="ghost" className="!px-2 !py-1 text-xs" onClick={() => setDrafts((prev) => prev.filter((_, j) => j !== i))}>
                          Remove
                        </Button>
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-[var(--muted)]">
                      Metal in bag {grams(metalOf(row))}
                      {Number(row.grossWt) > 0 ? ` · gross ${num(Number(row.grossWt))} − tare ${num(Number(row.tareWt) || 0)} − stone ${num(Number(row.stoneWt) || 0)}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            ) : null}
            <p className="mt-2 text-xs text-[var(--muted)]">
              New bags {drafts.filter((d) => metalOf(d) > 0).length} · {draftPcs} pcs · {grams(draftWt)}
            </p>
          </div>

          {warnings.length ? (
            <div className="space-y-1">
              {warnings.map((w) => (
                <p key={w} className="rounded-lg border border-amber-500/25 bg-amber-500/[0.08] px-3 py-2 text-xs">
                  {w}
                </p>
              ))}
              <Field label="Mismatch reason (required if counts or weights differ)">
                <Input value={mismatch} onChange={(e) => setMismatch(e.target.value)} placeholder="Why the count or weight differs" />
              </Field>
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button type="button" disabled={busy || ghat <= 0} onClick={() => void save()}>
              Save receive and bags
            </Button>
            <Link href="/app/ghat-floor" className="inline-flex items-center text-sm font-medium text-[var(--accent-deep)] underline-offset-2 hover:underline">
              Open ghat floor
            </Link>
            <Link href="/app/departments" className="inline-flex items-center text-sm font-medium text-[var(--accent-deep)] underline-offset-2 hover:underline">
              Departments
            </Link>
          </div>

          {lotBags.length ? (
            <div>
              <h3 className="mb-2 text-sm font-semibold">Bags already made</h3>
              <DenseTable headers={["Bag", "Item", "Pcs", "Size", "Start", "Now", "Stone", "Dept", "Status", ""]}>
                {lotBags.map((b) => (
                  <DenseRow key={b.id}>
                    <td className={dtx}>{b.bagNo}</td>
                    <td className={dtx}>{b.itemName}</td>
                    <td className={dtd}>{b.pcs}</td>
                    <td className={dtx}>{b.size || "—"}</td>
                    <td className={dtd}>{num(b.startWt)}</td>
                    <td className={dtd}>{num(b.currentWt)}</td>
                    <td className={dtd}>{num(b.stoneWt || 0)}</td>
                    <td className={dtx}>{deptName(b.departmentId)}</td>
                    <td className={dtx}>{b.status}</td>
                    <td className={dtx}>
                      {b.status === "active" ? (
                        <Button type="button" variant="ghost" className="!px-2 !py-1 text-xs" disabled={busy} onClick={() => void onCancelBag(b.id)}>
                          Cancel
                        </Button>
                      ) : null}
                    </td>
                  </DenseRow>
                ))}
              </DenseTable>
              {cancelled.length ? <p className="mt-2 text-xs text-[var(--muted)]">{cancelled.length} cancelled bag(s) returned weight to Central.</p> : null}
            </div>
          ) : null}
        </div>
      )}
    </Panel>
  );
}
