"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useStore } from "@/lib/client";
import { list, n, s, useDo } from "@/lib/ext";
import { grams, todayISO, uid } from "@/lib/money";
import {
  COLOUR_OPTIONS,
  METAL_OPTIONS,
  calculateSimpleWax,
  defaultSimpleWaxInput,
  lotPurity,
  metalOption,
  newLeftoverLot,
  type LeftoverLot,
  type SimpleWaxInput,
} from "@/lib/wax-tree";
import { printHtml } from "@/lib/export";
import { Button, Empty, Field, Input, PageHeader, Panel, Select, Stat } from "@/components/ui";
import { Notice, Tabs } from "@/components/desk";
import { CastingReports } from "@/components/CastingReports";
import { ReceiveCastingPanel } from "@/components/ReceiveCastingPanel";
import type { Department, GhatBag, GhatLot, WaxTreeCalc } from "@/lib/types";
import { DenseRow, DenseTable, dtd, dtx, num } from "@/components/mfg-desk";
import { DeskGuide } from "@/components/DeskGuide";

type PageTab = "entry" | "reports";
const PAGE_TABS: { id: PageTab; label: string }[] = [
  { id: "entry", label: "Tree calculator" },
  { id: "reports", label: "Reports & graphs" },
];

function migrateInput(raw: Record<string, unknown>): SimpleWaxInput {
  const base = defaultSimpleWaxInput();
  const leftoversRaw = raw.leftovers as LeftoverLot[] | undefined;
  const leftovers =
    Array.isArray(leftoversRaw) && leftoversRaw.length
      ? leftoversRaw.map((l) => newLeftoverLot(l))
      : n(raw.leftoverStemG) > 0
        ? [newLeftoverLot({ weightG: n(raw.leftoverStemG), metalCode: "SAME", note: "scrap" })]
        : [newLeftoverLot({ metalCode: "SAME", weightG: 0 })];
  return {
    ...base,
    name: s(raw.name) || s(raw.number) || "",
    date: s(raw.date) || base.date,
    item: s(raw.item),
    quantity: n(raw.quantity),
    colour: s(raw.colour) || base.colour,
    partyName: s(raw.partyName),
    bagQty: n(raw.bagQty),
    waxWeightG: n(raw.waxWeightG),
    metalCode: s(raw.metalCode) || base.metalCode,
    factorOverride: n(raw.factorOverride),
    lossPct: 0,
    leftoverMode: "balance",
    leftovers,
    issueScrapG: -1,
    issuePureG: -1,
    issueAlloyG: -1,
    issueDmWtG: n(raw.issueDmWtG),
    receiveGhatG: n(raw.receiveGhatG),
    receiveScrapG: n(raw.receiveScrapG),
    receiveDustG: n(raw.receiveDustG),
    dmMissing: n(raw.dmMissing),
    note: s(raw.note),
  };
}

function WaxTreeInner() {
  const params = useSearchParams();
  const { store, loading, error, run } = useStore();
  const { msg, busy, exec } = useDo(run);
  const [input, setInput] = useState<SimpleWaxInput>(() => {
    const d = defaultSimpleWaxInput();
    return {
      ...d,
      leftovers: [newLeftoverLot({ metalCode: "SAME", weightG: 0, note: "" })],
      lossPct: 0,
      leftoverMode: "balance",
      issueScrapG: -1,
      issuePureG: -1,
      issueAlloyG: -1,
    };
  });
  const [editId, setEditId] = useState("");
  const [pageTab, setPageTab] = useState<PageTab>(params.get("tab") === "reports" ? "reports" : "entry");
  const [showReceive, setShowReceive] = useState(false);

  useEffect(() => {
    if (params.get("tab") === "reports") setPageTab("reports");
  }, [params]);

  const result = useMemo(() => calculateSimpleWax(input), [input]);
  const saved = list(store, "waxTrees") as unknown as WaxTreeCalc[];
  const customers = list(store, "customers");
  const opt = metalOption(input.metalCode);
  const factor = input.factorOverride > 0 ? input.factorOverride : opt.factor;

  if (loading) return <Empty>Loading…</Empty>;
  if (error || !store) return <Empty>{error || "Failed"}</Empty>;

  const set = <K extends keyof SimpleWaxInput>(key: K, value: SimpleWaxInput[K]) =>
    setInput((prev) => ({ ...prev, [key]: value }));

  const setLot = (id: string, patch: Partial<LeftoverLot>) => {
    setInput((prev) => ({
      ...prev,
      leftovers: prev.leftovers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    }));
  };

  const payload = () => {
    const prev = saved.find((t) => t.id === editId);
    const r = calculateSimpleWax({
      ...input,
      issueScrapG: -1,
      issuePureG: -1,
      issueAlloyG: -1,
      lossPct: 0,
      leftoverMode: "balance",
    });
    return {
      id: editId || uid("wt"),
      number: editId ? s(saved.find((t) => t.id === editId)?.number) : "",
      name: input.name || "Tree",
      date: input.date || todayISO(),
      item: input.item,
      quantity: input.quantity,
      colour: input.colour,
      partyName: input.partyName,
      bagQty: input.bagQty,
      waxWeightG: input.waxWeightG,
      metalCode: input.metalCode,
      factorOverride: input.factorOverride,
      lossPct: 0,
      leftoverMode: "balance" as const,
      leftovers: input.leftovers,
      issueScrapG: -1,
      issuePureG: -1,
      issueAlloyG: -1,
      issueDmWtG: 0,
      receiveGhatG: input.receiveGhatG,
      receiveScrapG: input.receiveScrapG,
      receiveDustG: input.receiveDustG,
      dmMissing: input.dmMissing,
      receiveGhatCount: prev?.receiveGhatCount,
      receiveBrokenPcs: prev?.receiveBrokenPcs,
      receiveRejectedG: prev?.receiveRejectedG,
      receiveRunnerG: prev?.receiveRunnerG,
      receiveBy: prev?.receiveBy,
      receiveAt: prev?.receiveAt,
      receiveNote: prev?.receiveNote,
      receiveMismatchNote: prev?.receiveMismatchNote,
      receiveItems: prev?.receiveItems,
      result: {
        metalWithLossG: r.reqMetalG,
        metalToAddG: r.metalToAddG,
        fineNeededG: r.fineNeededG,
        alloyNeededG: r.alloyNeededG,
        leftoverUsedG: r.leftoverUsedG,
        leftoverUsedFineG: r.leftoverUsedFineG,
        leftoverSurplusG: r.leftoverSurplusG,
        expectedTouch: r.expectedTouch,
        factor: r.factor,
        issueTotalG: r.issueTotalG,
        receiveTotalG: r.receiveTotalG,
        castingLossG: r.castingLossG,
      },
      note: input.note,
      createdAt: todayISO(),
      updatedAt: todayISO(),
    };
  };

  const saveTree = async () => {
    const tree = payload();
    await exec("upsert_wax_tree", { tree }, "Casting saved");
    setEditId(tree.id);
    setShowReceive(true);
  };

  const loadSaved = (id: string) => {
    const t = saved.find((x) => x.id === id);
    if (!t) return;
    setEditId(id);
    const migrated = migrateInput(t as never);
    setInput(migrated);
    setShowReceive(n(t.receiveGhatG) > 0 || n(t.receiveScrapG) > 0 || n(t.receiveDustG) > 0);
    setPageTab("entry");
  };

  const doPrint = () => {
    const r = result;
    printHtml(
      `Casting ${input.name || "tree"}`,
      `<h1>Casting tree</h1>
       <div class="meta">${input.name || "—"} · ${opt.label} · ${input.colour} · factor ×${r.factor}</div>
       <table>
         <tr><th>Party</th><td>${input.partyName || "—"}</td><th>Bag qty</th><td>${input.bagQty}</td></tr>
         <tr><th>Wax wt</th><td>${input.waxWeightG} g</td><th>Req. metal</th><td><b>${r.reqMetalG} g</b></td></tr>
       </table>
       <h2>Issue (auto)</h2>
       <table>
         <tr><th>Scrap</th><th>Pure</th><th>Alloy</th><th>Total</th></tr>
         <tr><td>${r.issueScrapG}</td><td>${r.issuePureG}</td><td>${r.issueAlloyG}</td><td><b>${r.issueTotalG}</b></td></tr>
       </table>
       <h2>Receive</h2>
       <table>
         <tr><th>Ghat</th><th>Scrap</th><th>Dust</th><th>Loss</th></tr>
         <tr><td>${r.receiveGhatG || "—"}</td><td>${r.receiveScrapG || "—"}</td><td>${r.receiveDustG || "—"}</td><td>${r.castingLossG}</td></tr>
       </table>`,
    );
  };

  const hasReceive = result.receiveTotalG > 0;

  return (
    <div className="animate-rise">
      <PageHeader
        title="Casting"
        subtitle="Calculate the tree, issue metal and alloy, then enter receive weight."
        action={
          pageTab === "entry" ? (
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="ghost" onClick={doPrint}>
                Print
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  const d = defaultSimpleWaxInput();
                  setInput({
                    ...d,
                    leftovers: [newLeftoverLot({ metalCode: "SAME", weightG: 0 })],
                    lossPct: 0,
                    leftoverMode: "balance",
                    issueScrapG: -1,
                    issuePureG: -1,
                    issueAlloyG: -1,
                  });
                  setEditId("");
                  setShowReceive(false);
                }}
              >
                New
              </Button>
              <Button type="button" disabled={busy} onClick={saveTree}>
                {editId ? "Update" : "Save"}
              </Button>
            </div>
          ) : undefined
        }
      />
      <DeskGuide desk="casting" />
      <Notice msg={msg} />
      <div className="mt-3">
        <Tabs tabs={PAGE_TABS} value={pageTab} onChange={setPageTab} />
      </div>

      {pageTab === "reports" ? (
        <div className="mt-4">
          <CastingReports rows={saved} onOpen={loadSaved} />
        </div>
      ) : null}

      {pageTab === "entry" ? (
        <>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Req. metal" value={grams(result.reqMetalG)} hint={`${num(input.waxWeightG)} × ${factor}`} />
            <Stat label="Pure to add" value={grams(result.fineNeededG)} hint={`${result.targetTouch} touch`} />
            <Stat label="Alloy to add" value={grams(result.alloyNeededG)} hint="balance to purity" />
            <Stat label="Issue total" value={grams(result.issueTotalG)} hint={`${num(result.issueScrapG)} scrap + pure + alloy`} />
          </div>

          {result.warnings.length ? (
            <div className="mt-3 space-y-1.5">
              {result.warnings.map((w) => (
                <p key={w} className="rounded-lg border border-amber-500/25 bg-amber-500/[0.08] px-3 py-2 text-xs">
                  {w}
                </p>
              ))}
            </div>
          ) : null}

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Panel title="1. Tree details">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="1. Tree no">
                  <Input value={input.name} placeholder="e.g. 897" onChange={(e) => set("name", e.target.value)} />
                </Field>
                <Field label="2. Purity (target metal)">
                  <Select value={input.metalCode} onChange={(e) => set("metalCode", e.target.value)}>
                    {METAL_OPTIONS.map((m) => (
                      <option key={m.code} value={m.code}>
                        {m.label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="3. Colour">
                  <Select value={input.colour} onChange={(e) => set("colour", e.target.value)}>
                    {COLOUR_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="4. Wax wt (g)">
                  <Input
                    type="number"
                    step="0.01"
                    value={input.waxWeightG || ""}
                    onChange={(e) => set("waxWeightG", Number(e.target.value) || 0)}
                  />
                </Field>
                <Field label="5. Bag qty">
                  <Input type="number" value={input.bagQty || ""} onChange={(e) => set("bagQty", Number(e.target.value) || 0)} />
                </Field>
                <Field label="6. Party name">
                  <Input
                    list="cast-parties"
                    value={input.partyName}
                    placeholder="Customer / party"
                    onChange={(e) => set("partyName", e.target.value)}
                  />
                  <datalist id="cast-parties">
                    {customers.map((c) => (
                      <option key={s(c.id)} value={s(c.name)} />
                    ))}
                  </datalist>
                </Field>
                <Field label="Factor (editable)">
                  <Input
                    type="number"
                    step="0.1"
                    value={input.factorOverride || ""}
                    placeholder={`Default ${opt.factor}`}
                    onChange={(e) => set("factorOverride", Number(e.target.value) || 0)}
                  />
                  <p className="mt-1 text-[11px] text-[var(--muted)]">
                    Metal = wax × factor. Blank = {opt.factor} for {opt.label}.
                  </p>
                </Field>
              </div>
            </Panel>

            <Panel
              title="7. Scrap (into tree)"
              action={
                <Button
                  type="button"
                  variant="ghost"
                  className="!px-2 !py-1 text-xs"
                  onClick={() =>
                    setInput((prev) => ({
                      ...prev,
                      leftovers: [...prev.leftovers, newLeftoverLot({ metalCode: "SAME", weightG: 0 })],
                    }))
                  }
                >
                  + Add scrap
                </Button>
              }
            >
              <p className="mb-3 text-xs text-[var(--muted)]">
                Kitna scrap tree mein daal rahe ho — multiple lots OK. Har lot alag karat ho sakta hai (14K + 18K mix).
              </p>
              <div className="space-y-2">
                {input.leftovers.map((lot, i) => {
                  const p = lotPurity(lot, opt.fineRatio);
                  return (
                    <div key={lot.id} className="grid gap-2 rounded-lg border border-[var(--line)] bg-[var(--mist)]/40 p-3 sm:grid-cols-4">
                      <Field label={`Scrap ${i + 1} (g)`}>
                        <Input
                          type="number"
                          step="0.01"
                          value={lot.weightG || ""}
                          onChange={(e) => setLot(lot.id, { weightG: Number(e.target.value) || 0 })}
                        />
                      </Field>
                      <Field label="Scrap purity">
                        <Select value={lot.metalCode} onChange={(e) => setLot(lot.id, { metalCode: e.target.value })}>
                          <option value="SAME">Same as tree ({Math.round(opt.fineRatio * 1000)})</option>
                          {METAL_OPTIONS.map((m) => (
                            <option key={m.code} value={m.code}>
                              {m.label}
                            </option>
                          ))}
                          <option value="CUSTOM">Custom touch</option>
                        </Select>
                      </Field>
                      {lot.metalCode === "CUSTOM" ? (
                        <Field label="Touch">
                          <Input
                            type="number"
                            value={lot.customTouch || ""}
                            placeholder="585"
                            onChange={(e) => setLot(lot.id, { customTouch: Number(e.target.value) || 0 })}
                          />
                        </Field>
                      ) : (
                        <Field label="Fine in this scrap">
                          <Input readOnly value={`${num(Math.round(lot.weightG * p * 100) / 100)} g`} />
                        </Field>
                      )}
                      <div className="flex items-end gap-2">
                        <Field label="Note">
                          <Input value={lot.note} placeholder="stem / button" onChange={(e) => setLot(lot.id, { note: e.target.value })} />
                        </Field>
                        {input.leftovers.length > 1 ? (
                          <Button
                            type="button"
                            variant="ghost"
                            className="!px-2 !py-1 text-xs shrink-0"
                            onClick={() =>
                              setInput((prev) => ({ ...prev, leftovers: prev.leftovers.filter((x) => x.id !== lot.id) }))
                            }
                          >
                            ✕
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 text-xs text-[var(--muted)]">
                Scrap used in pour: <strong className="text-[var(--ink)]">{grams(result.leftoverUsedG)}</strong>
                {" · "}
                Fine credit: <strong className="text-[var(--ink)]">{grams(result.fineFromLeftoverG)}</strong>
                {result.leftoverSurplusG > 0 ? (
                  <> · Held aside (rich scrap): {grams(result.leftoverSurplusG)}</>
                ) : null}
              </p>
            </Panel>
          </div>

          <Panel title="Issue weight (auto from formula)" className="mt-4">
            <p className="mb-3 text-xs text-[var(--muted)]">
              Formula: wax × factor = req metal → minus scrap fine credit → pure + alloy to add. Issue = scrap used + pure + alloy.
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div className="rounded-lg border border-[var(--line)] bg-[var(--mist)]/50 p-3">
                <div className="text-xs text-[var(--muted)]">Scrap</div>
                <div className="mt-1 text-xl font-semibold tabular-nums">{num(result.issueScrapG)}</div>
                <div className="text-[11px] text-[var(--muted)]">g</div>
              </div>
              <div className="rounded-lg border border-[var(--line)] bg-[var(--mist)]/50 p-3">
                <div className="text-xs text-[var(--muted)]">Pure</div>
                <div className="mt-1 text-xl font-semibold tabular-nums text-[var(--gold-deep)]">{num(result.issuePureG)}</div>
                <div className="text-[11px] text-[var(--muted)]">g</div>
              </div>
              <div className="rounded-lg border border-[var(--line)] bg-[var(--mist)]/50 p-3">
                <div className="text-xs text-[var(--muted)]">Alloy</div>
                <div className="mt-1 text-xl font-semibold tabular-nums">{num(result.issueAlloyG)}</div>
                <div className="text-[11px] text-[var(--muted)]">g</div>
              </div>
              <div className="rounded-lg border border-[var(--accent)]/40 bg-[var(--accent)]/10 p-3 sm:col-span-2 lg:col-span-2">
                <div className="text-xs text-[var(--muted)]">Issue total</div>
                <div className="mt-1 text-2xl font-semibold tabular-nums text-[var(--accent-deep)]">{grams(result.issueTotalG)}</div>
                <div className="text-[11px] text-[var(--muted)]">Expect touch ~{result.expectedTouch}</div>
              </div>
            </div>
            <ol className="mt-4 space-y-1.5 text-xs text-[var(--muted)]">
              <li>
                1. Wax → metal: {num(input.waxWeightG)} × {factor} = <strong className="text-[var(--ink)]">{grams(result.metalForWaxG)}</strong>
              </li>
              <li>
                2. Target fine ({result.targetTouch}): <strong className="text-[var(--ink)]">{grams(result.targetFineG)}</strong>
              </li>
              <li>
                3. Fine already in scrap: <strong className="text-[var(--ink)]">{grams(result.fineFromLeftoverG)}</strong>
              </li>
              <li>
                4. Pure still needed: <strong className="text-[var(--ink)]">{grams(result.fineNeededG)}</strong> · Alloy:{" "}
                <strong className="text-[var(--ink)]">{grams(result.alloyNeededG)}</strong>
              </li>
            </ol>
          </Panel>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button type="button" variant="ghost" className="!px-2 !py-1 text-xs" onClick={() => setShowReceive((v) => !v)}>
              {showReceive || hasReceive ? "Hide receive" : "Enter receive"}
            </Button>
            {!editId ? <span className="text-xs text-[var(--muted)]">Save the tree, then open it to fill receive and make bags.</span> : null}
          </div>
          {showReceive || hasReceive || editId ? (
            <ReceiveCastingPanel
              tree={editId ? saved.find((t) => t.id === editId) || null : null}
              departments={list(store, "departments") as unknown as Department[]}
              lots={list(store, "ghatLots") as unknown as GhatLot[]}
              bags={list(store, "ghatBags") as unknown as GhatBag[]}
              busy={busy}
              issueG={result.issueTotalG}
              receive={{ receiveGhatG: input.receiveGhatG, receiveScrapG: input.receiveScrapG, receiveDustG: input.receiveDustG }}
              onReceiveChange={(patch) => setInput((prev) => ({ ...prev, ...patch }))}
              onSave={async (body) => {
                await exec("save_casting_receive", body, "Receive saved and bags updated");
              }}
              onCancelBag={async (bagId) => {
                await exec("cancel_ghat_bag", { bagId }, "Bag cancelled");
              }}
            />
          ) : null}

          <Panel title="Saved trees" className="mt-4">
            {!saved.length ? (
              <Empty>Save a tree to build reports.</Empty>
            ) : (
              <DenseTable headers={["No", "Tree", "Party", "Purity", "Wax", "Issue", "Loss", ""]}>
                {saved.map((t) => (
                  <DenseRow key={s(t.id)} selected={s(t.id) === editId}>
                    <td className={dtx}>{s(t.number)}</td>
                    <td className={dtx}>{s(t.name)}</td>
                    <td className={dtx}>{s(t.partyName) || "—"}</td>
                    <td className={dtx}>{s(t.metalCode)}</td>
                    <td className={dtd}>{num(t.waxWeightG)}</td>
                    <td className={dtd}>{num(t.result?.issueTotalG)}</td>
                    <td className={dtd}>{num(t.result?.castingLossG)}</td>
                    <td className={dtx}>
                      <div className="flex gap-1">
                        <Button type="button" variant="ghost" className="!px-2 !py-1 text-xs" onClick={() => loadSaved(s(t.id))}>
                          Open
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          className="!px-2 !py-1 text-xs"
                          disabled={busy}
                          onClick={() => exec("delete_wax_tree", { id: s(t.id) }, "Deleted")}
                        >
                          Del
                        </Button>
                      </div>
                    </td>
                  </DenseRow>
                ))}
              </DenseTable>
            )}
          </Panel>
        </>
      ) : null}
    </div>
  );
}

export default function WaxTreePage() {
  return (
    <Suspense fallback={<Empty>Loading casting…</Empty>}>
      <WaxTreeInner />
    </Suspense>
  );
}
