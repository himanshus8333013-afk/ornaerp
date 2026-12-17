"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/client";
import { list, n, s, useDo } from "@/lib/ext";
import { grams } from "@/lib/money";
import { departmentStock, deptName } from "@/lib/ghat";
import { exportCsv } from "@/lib/export";
import type { Department, GhatBag, GhatLot, GhatMove } from "@/lib/types";
import { Button, Empty, Field, Input, PageHeader, Panel, Select, Stat } from "@/components/ui";
import { Notice, Tabs } from "@/components/desk";
import { DenseRow, DenseTable, dtd, dtx, num } from "@/components/mfg-desk";
import { GhatDeptChart } from "@/components/charts";
import { DeskGuide } from "@/components/DeskGuide";

type TabId = "central" | "floor" | "bags" | "reports";
const TABS: { id: TabId; label: string }[] = [
  { id: "central", label: "Central split" },
  { id: "floor", label: "Department stock" },
  { id: "bags", label: "Ghat bag movement" },
  { id: "reports", label: "Reports" },
];

type DraftBag = { itemName: string; pcs: string; weightG: string; note: string };

const blankBag = (): DraftBag => ({ itemName: "", pcs: "1", weightG: "", note: "" });

export default function GhatFloorPage() {
  const { store, loading, error, run } = useStore();
  const { msg, busy, exec } = useDo(run);
  const [tab, setTab] = useState<TabId>("central");
  const [lotId, setLotId] = useState("");
  const [drafts, setDrafts] = useState<DraftBag[]>([blankBag(), blankBag()]);
  const [bagId, setBagId] = useState("");
  const [toDeptId, setToDeptId] = useState("");
  const [outWt, setOutWt] = useState("");
  const [weighWt, setWeighWt] = useState("");
  const [worker, setWorker] = useState("");
  const [moveNote, setMoveNote] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [partyFilter, setPartyFilter] = useState("");
  const [metalFilter, setMetalFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("active");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const departments = (list(store, "departments") as unknown as Department[]).slice().sort((a, b) => a.sequence - b.sequence);
  const lots = list(store, "ghatLots") as unknown as GhatLot[];
  const bags = list(store, "ghatBags") as unknown as GhatBag[];
  const moves = list(store, "ghatMoves") as unknown as GhatMove[];

  const nameOf = (id: string) => deptName({ departments }, id);

  const stock = useMemo(() => departmentStock(bags, moves, departments), [bags, moves, departments]);

  const selectedLot = lots.find((l) => l.id === lotId) || lots.find((l) => l.status === "central" || l.status === "partial");
  const selectedBag = bags.find((b) => b.id === bagId) || null;

  const filteredBags = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bags.filter((b) => {
      if (deptFilter && b.departmentId !== deptFilter) return false;
      if (partyFilter && b.partyName !== partyFilter) return false;
      if (metalFilter && b.metalCode !== metalFilter) return false;
      if (statusFilter && b.status !== statusFilter) return false;
      if (from && String(b.createdAt).slice(0, 10) < from) return false;
      if (to && String(b.createdAt).slice(0, 10) > to) return false;
      if (q) {
        const hay = [b.bagNo, b.itemName, b.partyName, b.treeName, b.metalCode, b.note, nameOf(b.departmentId)].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bags, deptFilter, partyFilter, metalFilter, statusFilter, from, to, search, departments]);

  const filteredMoves = useMemo(() => {
    return moves.filter((m) => {
      const day = String(m.at).slice(0, 10);
      if (from && day < from) return false;
      if (to && day > to) return false;
      if (deptFilter && m.fromDeptId !== deptFilter && m.toDeptId !== deptFilter) return false;
      const bag = bags.find((b) => b.id === m.bagId);
      if (partyFilter && bag?.partyName !== partyFilter) return false;
      if (metalFilter && bag?.metalCode !== metalFilter) return false;
      return true;
    });
  }, [moves, bags, from, to, deptFilter, partyFilter, metalFilter]);

  if (loading) return <Empty>Loading floor…</Empty>;
  if (error || !store) return <Empty>{error || "Failed"}</Empty>;

  const openLots = lots.filter((l) => l.status === "central" || l.status === "partial");
  const activeBags = bags.filter((b) => b.status === "active");
  const floorWt = activeBags.reduce((sum, b) => sum + n(b.currentWt), 0);
  const totalLoss = moves.reduce((sum, m) => sum + n(m.lossWt), 0) + lots.reduce((sum, l) => sum + n(l.centralLossG), 0);
  const parties = Array.from(new Set(bags.map((b) => b.partyName).filter(Boolean))).sort();
  const metals = Array.from(new Set(bags.map((b) => b.metalCode).filter(Boolean))).sort();

  const splitLot = async () => {
    const id = selectedLot?.id;
    if (!id) return;
    const rows = drafts
      .filter((d) => d.itemName.trim() && Number(d.weightG) > 0)
      .map((d) => ({ itemName: d.itemName.trim(), pcs: Number(d.pcs) || 1, weightG: Number(d.weightG), note: d.note }));
    await exec("split_ghat_lot", { lotId: id, bags: rows }, "Bags created at Central");
    setDrafts([blankBag(), blankBag()]);
  };

  const moveBag = async () => {
    if (!selectedBag || !toDeptId) return;
    await exec(
      "move_ghat_bag",
      {
        bagId: selectedBag.id,
        toDeptId,
        inWt: selectedBag.currentWt,
        outWt: outWt === "" ? selectedBag.currentWt : Number(outWt),
        employeeName: worker,
        note: moveNote,
      },
      "Bag moved",
    );
    setOutWt("");
    setMoveNote("");
  };

  const exportReport = () => {
    exportCsv(
      "ghat-floor-report.csv",
      ["Bag", "Item", "Pcs", "Party", "Metal", "Tree", "Dept", "Start", "Now", "Loss", "Status"],
      filteredBags.map((b) => [
        b.bagNo,
        b.itemName,
        b.pcs,
        b.partyName,
        b.metalCode,
        b.treeName,
        nameOf(b.departmentId),
        b.startWt,
        b.currentWt,
        b.lossWt,
        b.status,
      ]),
    );
  };

  return (
    <div className="animate-rise">
      <PageHeader
        title="Ghat floor"
        subtitle="Split cast receive into ghat bags. Production bag transfer stays on Bags."
      />
      <DeskGuide desk="ghat" />
      <Notice msg={msg} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Waiting at Central" value={String(openLots.length)} hint={`${grams(openLots.reduce((s, l) => s + n(l.remainingG), 0))} still to split`} />
        <Stat label="Bags on floor" value={String(activeBags.length)} hint={`${activeBags.reduce((s, b) => s + n(b.pcs), 0)} pcs`} />
        <Stat label="Weight on floor" value={grams(floorWt)} hint="active bags" />
        <Stat label="Tracked loss" value={grams(totalLoss)} hint="moves + central remainder" />
      </div>

      <div className="mt-4">
        <Tabs tabs={TABS} value={tab} onChange={setTab} />
      </div>

      {tab === "central" ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
          <Panel title="Received ghat at Central">
            {!lots.length ? (
              <Empty>No receive weight yet. Enter ghat on a casting slip, then it lands here.</Empty>
            ) : (
              <DenseTable headers={["Lot", "Tree", "Party", "Metal", "Ghat", "Left", "Status"]}>
                {lots.map((l) => (
                  <DenseRow key={l.id} selected={selectedLot?.id === l.id}>
                    <td className={dtx}>
                      <button type="button" className="font-medium underline-offset-2 hover:underline" onClick={() => setLotId(l.id)}>
                        {l.number}
                      </button>
                    </td>
                    <td className={dtx}>{l.treeName}</td>
                    <td className={dtx}>{l.partyName || "—"}</td>
                    <td className={dtx}>{l.metalCode}</td>
                    <td className={dtd}>{num(l.receiveGhatG)}</td>
                    <td className={dtd}>{num(l.remainingG)}</td>
                    <td className={dtx}>{l.status}</td>
                  </DenseRow>
                ))}
              </DenseTable>
            )}
          </Panel>

          <Panel title={selectedLot ? `Split ${selectedLot.number} · tree ${selectedLot.treeName}` : "Split into bags"}>
            {!selectedLot ? (
              <Empty>Pick a lot.</Empty>
            ) : (
              <>
                <p className="mb-3 text-sm text-[var(--muted)]">
                  {selectedLot.partyName || "No party"} · {selectedLot.metalCode} · {selectedLot.colour || "—"} · remaining{" "}
                  <strong className="text-[var(--ink)]">{grams(selectedLot.remainingG)}</strong>
                </p>
                {selectedLot.status === "closed" || selectedLot.remainingG <= 0 ? (
                  <p className="text-sm text-[var(--muted)]">This lot is fully bagged or closed.</p>
                ) : (
                  <>
                    <div className="space-y-2">
                      {drafts.map((d, i) => (
                        <div key={i} className="grid gap-2 rounded-lg border border-[var(--line)] p-2 sm:grid-cols-4">
                          <Field label="Item">
                            <Input
                              value={d.itemName}
                              placeholder="Rings / Nosepin"
                              onChange={(e) => setDrafts((prev) => prev.map((x, j) => (j === i ? { ...x, itemName: e.target.value } : x)))}
                            />
                          </Field>
                          <Field label="Pcs">
                            <Input
                              type="number"
                              value={d.pcs}
                              onChange={(e) => setDrafts((prev) => prev.map((x, j) => (j === i ? { ...x, pcs: e.target.value } : x)))}
                            />
                          </Field>
                          <Field label="Weight (g)">
                            <Input
                              type="number"
                              step="0.01"
                              value={d.weightG}
                              onChange={(e) => setDrafts((prev) => prev.map((x, j) => (j === i ? { ...x, weightG: e.target.value } : x)))}
                            />
                          </Field>
                          <Field label="Note">
                            <Input
                              value={d.note}
                              onChange={(e) => setDrafts((prev) => prev.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)))}
                            />
                          </Field>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button type="button" variant="ghost" onClick={() => setDrafts((prev) => [...prev, blankBag()])}>
                        Add bag row
                      </Button>
                      <Button type="button" disabled={busy} onClick={splitLot}>
                        Make bags
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        disabled={busy}
                        onClick={() => exec("close_ghat_lot", { lotId: selectedLot.id }, "Remainder booked as central loss")}
                      >
                        Close remainder as loss
                      </Button>
                    </div>
                  </>
                )}
                <div className="mt-4">
                  <h3 className="mb-2 text-sm font-semibold">Bags from this lot</h3>
                  <DenseTable headers={["Bag", "Item", "Pcs", "Wt", "Dept", "Loss"]}>
                    {bags
                      .filter((b) => b.lotId === selectedLot.id)
                      .map((b) => (
                        <DenseRow key={b.id}>
                          <td className={dtx}>{b.bagNo}</td>
                          <td className={dtx}>{b.itemName}</td>
                          <td className={dtd}>{b.pcs}</td>
                          <td className={dtd}>{num(b.currentWt)}</td>
                          <td className={dtx}>{nameOf(b.departmentId)}</td>
                          <td className={dtd}>{num(b.lossWt)}</td>
                        </DenseRow>
                      ))}
                  </DenseTable>
                </div>
              </>
            )}
          </Panel>
        </div>
      ) : null}

      {tab === "floor" ? (
        <div className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {stock.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setDeptFilter(d.id);
                  setTab("bags");
                }}
                className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-4 text-left transition hover:border-[var(--accent)]"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-base font-semibold">{d.name}</h2>
                  <span className="text-xs text-[var(--muted)]">{d.bags} bags</span>
                </div>
                <div className="mt-2 text-2xl font-semibold tabular-nums">{grams(d.weightG)}</div>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {d.pcs} pcs · loss from here {grams(d.lossG)}
                  {d.items.length ? ` · ${d.items.join(", ")}` : ""}
                </p>
              </button>
            ))}
          </div>
          <Panel title="Stock and loss by department">
            <GhatDeptChart data={stock.map((d) => ({ name: d.name, weightG: d.weightG, lossG: d.lossG, bags: d.bags }))} />
          </Panel>
        </div>
      ) : null}

      {tab === "bags" ? (
        <div className="mt-4 grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
          <Panel title="Bags">
            <div className="mb-3 grid gap-2 sm:grid-cols-3">
              <Field label="Department">
                <Select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
                  <option value="">All</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Status">
                <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="">All</option>
                  <option value="active">Active</option>
                  <option value="done">Done</option>
                </Select>
              </Field>
              <Field label="Search">
                <Input value={search} placeholder="Bag, item, party…" onChange={(e) => setSearch(e.target.value)} />
              </Field>
            </div>
            <DenseTable headers={["Bag", "Item", "Pcs", "Now", "Loss", "Dept", "Party"]}>
              {filteredBags.map((b) => (
                <DenseRow key={b.id} selected={b.id === bagId}>
                  <td className={dtx}>
                    <button type="button" className="font-medium hover:underline" onClick={() => { setBagId(b.id); setOutWt(String(b.currentWt)); }}>
                      {b.bagNo}
                    </button>
                  </td>
                  <td className={dtx}>{b.itemName}</td>
                  <td className={dtd}>{b.pcs}</td>
                  <td className={dtd}>{num(b.currentWt)}</td>
                  <td className={dtd}>{num(b.lossWt)}</td>
                  <td className={dtx}>{nameOf(b.departmentId)}</td>
                  <td className={dtx}>{b.partyName || "—"}</td>
                </DenseRow>
              ))}
            </DenseTable>
          </Panel>

          <Panel title={selectedBag ? `${selectedBag.bagNo} · ${selectedBag.itemName}` : "Move or weigh"}>
            {!selectedBag ? (
              <Empty>Select a bag to move it or record process loss.</Empty>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-[var(--muted)]">
                  {selectedBag.pcs} pcs · now {grams(selectedBag.currentWt)} · started {grams(selectedBag.startWt)} · loss {grams(selectedBag.lossWt)}
                  <br />
                  {nameOf(selectedBag.departmentId)} · tree {selectedBag.treeName} · {selectedBag.metalCode} · {selectedBag.status}
                </p>
                <Field label="To department">
                  <Select value={toDeptId} onChange={(e) => setToDeptId(e.target.value)}>
                    <option value="">Choose…</option>
                    {departments
                      .filter((d) => d.id !== selectedBag.departmentId && d.active !== false)
                      .map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                  </Select>
                </Field>
                <Field label="Weight leaving (g)">
                  <Input type="number" step="0.01" value={outWt} onChange={(e) => setOutWt(e.target.value)} />
                  <p className="mt-1 text-[11px] text-[var(--muted)]">
                    Loss = current {num(selectedBag.currentWt)} − out weight
                    {outWt !== "" ? ` = ${num(Math.max(0, selectedBag.currentWt - Number(outWt)))} g` : ""}
                  </p>
                </Field>
                <Field label="Worker">
                  <Input value={worker} onChange={(e) => setWorker(e.target.value)} placeholder="Who handed over" />
                </Field>
                <Field label="Note">
                  <Input value={moveNote} onChange={(e) => setMoveNote(e.target.value)} />
                </Field>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" disabled={busy || selectedBag.status !== "active"} onClick={moveBag}>
                    Move bag
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={busy || selectedBag.status !== "active"}
                    onClick={() => exec("complete_ghat_bag", { bagId: selectedBag.id }, "Bag marked done")}
                  >
                    Mark done
                  </Button>
                </div>
                <div className="border-t border-[var(--line)] pt-3">
                  <Field label="Weigh in same department (g)">
                    <Input type="number" step="0.01" value={weighWt} onChange={(e) => setWeighWt(e.target.value)} placeholder={String(selectedBag.currentWt)} />
                  </Field>
                  <Button
                    type="button"
                    variant="ghost"
                    className="mt-2"
                    disabled={busy || !weighWt}
                    onClick={() => exec("weigh_ghat_bag", { bagId: selectedBag.id, weightG: Number(weighWt), employeeName: worker }, "Weight updated")}
                  >
                    Save weight
                  </Button>
                </div>
                <div>
                  <h3 className="mb-2 text-sm font-semibold">History</h3>
                  <ul className="max-h-56 space-y-1.5 overflow-y-auto text-xs">
                    {moves
                      .filter((m) => m.bagId === selectedBag.id)
                      .map((m) => (
                        <li key={m.id} className="rounded-md bg-[var(--mist)] px-2 py-1.5">
                          {nameOf(m.fromDeptId)} → {nameOf(m.toDeptId)} · {num(m.inWt)} → {num(m.outWt)} g · loss {num(m.lossWt)} g
                          <span className="block text-[var(--muted)]">
                            {m.employeeName || "—"} · {m.note || ""} · {new Date(m.at).toLocaleString("en-IN")}
                          </span>
                        </li>
                      ))}
                  </ul>
                </div>
              </div>
            )}
          </Panel>
        </div>
      ) : null}

      {tab === "reports" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Filters">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="From">
                <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
              </Field>
              <Field label="To">
                <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
              </Field>
              <Field label="Department">
                <Select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
                  <option value="">All departments</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Party">
                <Select value={partyFilter} onChange={(e) => setPartyFilter(e.target.value)}>
                  <option value="">All parties</option>
                  {parties.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Metal">
                <Select value={metalFilter} onChange={(e) => setMetalFilter(e.target.value)}>
                  <option value="">All metals</option>
                  {metals.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Status">
                <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="">All</option>
                  <option value="active">Active</option>
                  <option value="done">Done</option>
                </Select>
              </Field>
              <Field label="Search">
                <Input value={search} onChange={(e) => setSearch(e.target.value)} />
              </Field>
            </div>
            <div className="mt-3">
              <Button type="button" variant="ghost" onClick={exportReport}>
                Export CSV
              </Button>
            </div>
          </Panel>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Bags in view" value={String(filteredBags.length)} hint={`${filteredBags.reduce((s, b) => s + n(b.pcs), 0)} pcs`} />
            <Stat label="Weight in view" value={grams(filteredBags.reduce((s, b) => s + n(b.currentWt), 0))} />
            <Stat label="Bag loss in view" value={grams(filteredBags.reduce((s, b) => s + n(b.lossWt), 0))} />
            <Stat label="Move loss in view" value={grams(filteredMoves.reduce((s, m) => s + n(m.lossWt), 0))} hint={`${filteredMoves.length} movements`} />
          </div>

          <Panel title="Department position">
            <GhatDeptChart
              data={departmentStock(filteredBags, filteredMoves, departments).map((d) => ({
                name: d.name,
                weightG: d.weightG,
                lossG: d.lossG,
                bags: d.bags,
              }))}
            />
            <div className="mt-3">
              <DenseTable headers={["Department", "Bags", "Pcs", "Weight", "Loss from dept"]}>
                {departmentStock(filteredBags, filteredMoves, departments).map((d) => (
                  <DenseRow key={d.id}>
                    <td className={dtx}>{d.name}</td>
                    <td className={dtd}>{d.bags}</td>
                    <td className={dtd}>{d.pcs}</td>
                    <td className={dtd}>{num(d.weightG)}</td>
                    <td className={dtd}>{num(d.lossG)}</td>
                  </DenseRow>
                ))}
              </DenseTable>
            </div>
          </Panel>

          <Panel title="Loss by item">
            <DenseTable headers={["Item", "Bags", "Pcs", "Start", "Now", "Loss"]}>
              {Object.values(
                filteredBags.reduce<Record<string, { item: string; bags: number; pcs: number; start: number; now: number; loss: number }>>((acc, b) => {
                  const key = b.itemName || "—";
                  acc[key] = acc[key] || { item: key, bags: 0, pcs: 0, start: 0, now: 0, loss: 0 };
                  acc[key].bags += 1;
                  acc[key].pcs += n(b.pcs);
                  acc[key].start += n(b.startWt);
                  acc[key].now += n(b.currentWt);
                  acc[key].loss += n(b.lossWt);
                  return acc;
                }, {}),
              ).map((r) => (
                <DenseRow key={r.item}>
                  <td className={dtx}>{r.item}</td>
                  <td className={dtd}>{r.bags}</td>
                  <td className={dtd}>{r.pcs}</td>
                  <td className={dtd}>{num(r.start)}</td>
                  <td className={dtd}>{num(r.now)}</td>
                  <td className={dtd}>{num(r.loss)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          </Panel>

          <Panel title="Movement register">
            <DenseTable headers={["When", "Bag", "From", "To", "In", "Out", "Loss", "Worker", "Note"]}>
              {filteredMoves.map((m) => (
                <DenseRow key={m.id}>
                  <td className={dtx}>{new Date(m.at).toLocaleString("en-IN")}</td>
                  <td className={dtx}>{m.bagNo}</td>
                  <td className={dtx}>{nameOf(m.fromDeptId)}</td>
                  <td className={dtx}>{nameOf(m.toDeptId)}</td>
                  <td className={dtd}>{num(m.inWt)}</td>
                  <td className={dtd}>{num(m.outWt)}</td>
                  <td className={dtd}>{num(m.lossWt)}</td>
                  <td className={dtx}>{m.employeeName || "—"}</td>
                  <td className={dtx}>{m.note || "—"}</td>
                </DenseRow>
              ))}
            </DenseTable>
          </Panel>

          <Panel title="Lot balance">
            <DenseTable headers={["Lot", "Tree", "Party", "Received", "Bagged", "Left", "Central loss", "Status"]}>
              {lots.map((l) => (
                <DenseRow key={l.id}>
                  <td className={dtx}>{l.number}</td>
                  <td className={dtx}>{l.treeName}</td>
                  <td className={dtx}>{l.partyName || "—"}</td>
                  <td className={dtd}>{num(l.receiveGhatG)}</td>
                  <td className={dtd}>{num(l.distributedG)}</td>
                  <td className={dtd}>{num(l.remainingG)}</td>
                  <td className={dtd}>{num(l.centralLossG)}</td>
                  <td className={dtx}>{l.status}</td>
                </DenseRow>
              ))}
            </DenseTable>
          </Panel>
        </div>
      ) : null}
    </div>
  );
}
