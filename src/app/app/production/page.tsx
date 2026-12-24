"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useStore } from "@/lib/client";
import { list, n, s, useDo } from "@/lib/ext";
import { grams, todayISO } from "@/lib/money";
import { Button, Empty, Field, Input, PageHeader, Panel, Select, Stat } from "@/components/ui";
import { Notice, Tabs } from "@/components/desk";
import { DenseRow, DenseTable, dtd, dtx, num } from "@/components/mfg-desk";
import { DeskGuide } from "@/components/DeskGuide";
import { normalizeMainMasters } from "@/lib/main-masters";
import { purityPct } from "@/lib/material-stock";
import { karigarStoneBalances, openStoneOnCard, stoneLotFits, type StoneKind, type StoneMode } from "@/lib/karigar-stone";

type Tab =
  | "jobs"
  | "cards"
  | "issue"
  | "lots"
  | "wax"
  | "kachi"
  | "masters"
  | "reports";

const TABS: { id: Tab; label: string }[] = [
  { id: "cards", label: "Job cards" },
  { id: "issue", label: "Issue / receive" },
  { id: "jobs", label: "Jobs" },
  { id: "lots", label: "Lots" },
  { id: "wax", label: "Wax" },
  { id: "kachi", label: "Kachi / melt" },
  { id: "masters", label: "Masters" },
  { id: "reports", label: "Reports" },
];

function ProductionInner() {
  const params = useSearchParams();
  const initial = params.get("tab");
  const { store, loading, error, run } = useStore();
  const { msg, busy, exec } = useDo(run);
  const [tab, setTab] = useState<Tab>(TABS.some((item) => item.id === initial) ? (initial as Tab) : "cards");
  const [lotQuery, setLotQuery] = useState("");
  const [lotStatus, setLotStatus] = useState("all");

  useEffect(() => {
    const next = params.get("tab");
    if (next && TABS.some((item) => item.id === next)) setTab(next as Tab);
  }, [params]);
  const [jobId, setJobId] = useState("");
  const [bagId, setBagId] = useState("");
  const [karigarName, setKarigarName] = useState("");
  const [design, setDesign] = useState("");
  const [tunch, setTunch] = useState(91.6);
  const [grossWt, setGrossWt] = useState(10);
  const [lessWt, setLessWt] = useState(0);
  const [pcs, setPcs] = useState(1);
  const [cardId, setCardId] = useState("");
  const [issueWt, setIssueWt] = useState(10);
  const [issueLot, setIssueLot] = useState("");
  const [receiveWt, setReceiveWt] = useState(9.8);
  const [lossWt, setLossWt] = useState(0);
  const [dustWt, setDustWt] = useState(0);
  const [toJobId, setToJobId] = useState("");
  const [stoneWt, setStoneWt] = useState("");
  const [stonePcs, setStonePcs] = useState("");
  const [stoneKind, setStoneKind] = useState<StoneKind>("diamond");
  const [stoneLot, setStoneLot] = useState("");
  const [recvLot, setRecvLot] = useState("__");
  const [recvMode, setRecvMode] = useState<StoneMode>("return");
  const [recvWt, setRecvWt] = useState("");
  const [recvPcs, setRecvPcs] = useState("");
  const [lotNo, setLotNo] = useState("");
  const [lotWt, setLotWt] = useState(20);
  const [lotTunch, setLotTunch] = useState(91.6);
  const [lotSource, setLotSource] = useState("");
  const [lotPick, setLotPick] = useState<string[]>([]);
  const [lotMove, setLotMove] = useState(1);
  const [waxDesign, setWaxDesign] = useState("");
  const [waxWt, setWaxWt] = useState(2);
  const [waxPcs, setWaxPcs] = useState(1);
  const [kachiWt, setKachiWt] = useState(10);
  const [kachiTunch, setKachiTunch] = useState(91.6);
  const [testWt, setTestWt] = useState(0.2);
  const [testTunch, setTestTunch] = useState(91.6);
  const [meltWt, setMeltWt] = useState(10);
  const [meltTunch, setMeltTunch] = useState(80);
  const [fromTunch, setFromTunch] = useState(91.6);
  const [toTunch, setToTunch] = useState(75);
  const [convertWt, setConvertWt] = useState(10);
  const [stampName, setStampName] = useState("");
  const [stampTunch, setStampTunch] = useState(91.6);
  const [alloyFrom, setAlloyFrom] = useState(91);
  const [alloyTo, setAlloyTo] = useState(92);
  const [alloyName, setAlloyName] = useState("Copper");
  const [alloyPct, setAlloyPct] = useState(6);
  const [labourParty, setLabourParty] = useState("");
  const [labourAmt, setLabourAmt] = useState(12);
  const [wastage, setWastage] = useState(2);
  const [jobName, setJobName] = useState("");
  const [allowedLoss, setAllowedLoss] = useState(2);
  const [issueItem, setIssueItem] = useState("Gold");
  const [receiveItem, setReceiveItem] = useState("Gold");
  const [fromJobId, setFromJobId] = useState("");
  const [ruleToJobId, setRuleToJobId] = useState("");

  const jobs = list(store, "jobMasters");
  const cards = list(store, "jobCards");
  const bags = list(store, "bags");
  const lots = list(store, "prodLots");
  const txns = list(store, "jobTxns");
  const losses = list(store, "bagLossBooks");
  const issues = list(store, "metalIssues");
  const selectedCard = cards.find((c) => s(c.id) === cardId) || cards[0];

  const report = useMemo(() => {
    const open = cards.filter((c) => !c.hisabClosed);
    const pendingHisab = cards.filter((c) => !c.hisabClosed && n(c.balanceWt) > 0);
    const loss = cards.reduce((sum, c) => sum + n(c.lossWt), 0);
    const lossFine = cards.reduce((sum, c) => sum + n(c.lossFine), 0);
    const consumed = lots.reduce((sum, l) => sum + n(l.consumedWt), 0);
    return { open: open.length, pendingHisab: pendingHisab.length, loss, lossFine, consumed };
  }, [cards, lots]);

  if (loading) return <Empty>Loading…</Empty>;
  if (error || !store) return <Empty>{error || "Failed"}</Empty>;

  const jobNameOf = (id: string) => s(jobs.find((j) => j.id === id)?.name, id || "—");
  const mm = normalizeMainMasters(store.mainMasters);
  const stoneLots = (store.materialLots || []).filter((l) => !l.mergedInto && stoneLotFits(mm, l, stoneKind));
  const stoneLotRow = stoneLots.find((l) => l.id === stoneLot);
  const metalLots = (store.materialLots || []).filter((l) => !l.mergedInto && l.type === "metal" && l.unit === "g");
  const issueLotRow = metalLots.find((l) => l.id === issueLot);
  const sourceRow = metalLots.find((l) => l.id === lotSource);
  const sourcePurity = sourceRow ? mm.metalQualities.find((q) => q.id === sourceRow.qualityId)?.clarityPct ?? purityPct(sourceRow.purity) : undefined;
  const openStone = selectedCard ? [...openStoneOnCard(store, s(selectedCard.id), stoneKind).values()].filter((row) => row.wt > 0.0005) : [];
  const recvRow = openStone.find((row) => row.lotId === recvLot) || (openStone.length === 1 ? openStone[0] : undefined);
  const lotCode = (id: string) => (id ? s((store.materialLots || []).find((l) => l.id === id)?.code, "Deleted lot") : "Issued before lots were linked");
  const stoneBalances = karigarStoneBalances(store);
  const numOrNaN = (v: string) => (v.trim() === "" ? 0 : Number(v));
  const issueBlocker = !selectedCard ? "Choose a job card." : !stoneLotRow ? `Choose the ${stoneKind} lot.` : !(numOrNaN(stoneWt) > 0) ? "Enter the weight." : !Number.isInteger(numOrNaN(stonePcs)) || numOrNaN(stonePcs) < 0 ? "Pieces must be a whole number." : "";
  const recvBlocker = !selectedCard ? "Choose a job card." : !recvRow ? `This job holds no ${stoneKind}.` : !(numOrNaN(recvWt) > 0) ? "Enter the weight." : numOrNaN(recvWt) - recvRow.wt > 0.0005 ? `Only ${num(recvRow.wt)} ${recvRow.unit} is with the karigar.` : !Number.isInteger(numOrNaN(recvPcs)) || numOrNaN(recvPcs) < 0 ? "Pieces must be a whole number." : "";
  const issueStoneNow = async () => {
    if (issueBlocker || !stoneLotRow) return;
    const done = await exec("stone_issue", { cardId: selectedCard?.id, stoneKind, lotId: stoneLotRow.id, wt: numOrNaN(stoneWt), pcs: numOrNaN(stonePcs) }, `${stoneKind === "diamond" ? "Diamond" : "Stone"} issued from ${stoneLotRow.code}`);
    if (done) { setStoneWt(""); setStonePcs(""); }
  };
  const receiveStoneNow = async () => {
    if (recvBlocker || !recvRow) return;
    const done = await exec("stone_receive", { cardId: selectedCard?.id, stoneKind, lotId: recvRow.lotId, mode: recvMode, wt: numOrNaN(recvWt), pcs: numOrNaN(recvPcs) }, recvMode === "set" ? "Marked as set" : recvMode === "loss" ? "Loss booked" : "Returned to lot");
    if (done) { setRecvWt(""); setRecvPcs(""); }
  };
  const shownLots = lots.filter((l) => {
    if (lotStatus !== "all" && s(l.status) !== lotStatus) return false;
    const hay = `${s(l.lotNo)} ${s(l.design)} ${s(l.stampId)}`.toLowerCase();
    return !lotQuery.trim() || hay.includes(lotQuery.trim().toLowerCase());
  });

  return (
    <div className="min-w-0">
      <PageHeader title="Production jobs" subtitle="Job card, karigar issue and receive, wax, kachi, and melt." />
      <DeskGuide desk="production" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Open job cards" value={String(report.open)} />
        <Stat label="Pending hisab" value={String(report.pendingHisab)} />
        <Stat label="Job loss" value={grams(report.loss)} hint={`${num(report.lossFine)} g fine`} />
        <Stat label="Metal issued to bags" value={String(issues.length)} />
      </div>
      <Notice msg={msg} />
      <div className="mt-4">
        <Tabs tabs={TABS} value={tab} onChange={setTab} />
      </div>

      {tab === "cards" ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-[340px_1fr]">
          <Panel title="New job card">
            <div className="grid gap-2">
              <Field label="Job">
                <Select value={jobId} onChange={(e) => setJobId(e.target.value)}>
                  <option value="">Select job</option>
                  {jobs.filter((j) => j.active !== false).map((j) => (
                    <option key={s(j.id)} value={s(j.id)}>{s(j.name)}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Bag">
                <Select value={bagId} onChange={(e) => setBagId(e.target.value)}>
                  <option value="">No bag</option>
                  {bags.map((b) => (
                    <option key={s(b.id)} value={s(b.id)}>{s(b.bagNo)} · {s(b.styleNo)}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Karigar"><Input value={karigarName} onChange={(e) => setKarigarName(e.target.value)} /></Field>
              <Field label="Design"><Input value={design} onChange={(e) => setDesign(e.target.value)} /></Field>
              <Field label="Tunch"><Input type="number" step="0.01" value={tunch} onChange={(e) => setTunch(Number(e.target.value))} /></Field>
              <Field label="Gross wt"><Input type="number" step="0.001" value={grossWt} onChange={(e) => setGrossWt(Number(e.target.value))} /></Field>
              <Field label="Less wt"><Input type="number" step="0.001" value={lessWt} onChange={(e) => setLessWt(Number(e.target.value))} /></Field>
              <Field label="Pieces"><Input type="number" value={pcs} onChange={(e) => setPcs(Number(e.target.value))} /></Field>
              <Button
                type="button"
                disabled={busy || !jobId || !karigarName.trim()}
                onClick={() =>
                  exec("save_job_card", {
                    jobId,
                    bagId,
                    karigarName,
                    design,
                    tunch,
                    grossWt,
                    lessWt,
                    pcs,
                    deliveryDate: todayISO(),
                  }, "Job card saved")
                }
              >
                Save job card
              </Button>
            </div>
          </Panel>
          <DenseTable headers={["Job no", "Job", "Bag", "Karigar", "Net", "Fine", "Balance", "Loss", "Status"]}>
            {cards.map((c) => (
              <DenseRow key={s(c.id)} selected={s(c.id) === s(selectedCard?.id)} onClick={() => setCardId(s(c.id))}>
                <td className={dtx}>{s(c.jobNo)}</td>
                <td className={dtx}>{jobNameOf(s(c.jobId))}</td>
                <td className={dtx}>{s(c.bagNo) || "—"}</td>
                <td className={dtx}>{s(c.karigarName) || "—"}</td>
                <td className={dtd}>{num(c.netWt)}</td>
                <td className={dtd}>{num(c.fineWt)}</td>
                <td className={dtd}>{num(c.balanceWt)}</td>
                <td className={dtd}>{num(c.lossWt)}</td>
                <td className={dtx}>{s(c.status)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      ) : null}

      {tab === "issue" ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Panel title="Issue, receive, transfer, hisab">
            <div className="grid gap-2">
              <Field label="Job card">
                <Select value={s(selectedCard?.id)} onChange={(e) => setCardId(e.target.value)}>
                  {cards.map((c) => (
                    <option key={s(c.id)} value={s(c.id)}>{s(c.jobNo)} · {jobNameOf(s(c.jobId))} · {s(c.status)}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Take metal from lot" hint={issueLotRow ? `Balance ${num(issueLotRow.weight)} g` : "Optional. Leave blank if the metal is already on the floor."}>
                <Select value={issueLot} onChange={(e) => setIssueLot(e.target.value)}>
                  <option value="">No lot</option>
                  {metalLots.map((l) => <option key={l.id} value={l.id}>{l.code} · {l.name} · {num(l.weight)} g</option>)}
                </Select>
              </Field>
              <Field label="Issue net wt"><Input type="number" min={0} step="0.001" value={issueWt} onChange={(e) => setIssueWt(Number(e.target.value))} /></Field>
              <Button type="button" disabled={busy || !selectedCard || !(issueWt > 0)} onClick={() => exec("job_issue", { cardId: selectedCard?.id, grossWt: issueWt, netWt: issueWt, tunch: selectedCard?.tunch, pcs, lotId: issueLot || undefined }, issueLotRow ? `Issued from ${issueLotRow.code}` : "Issued")}>Issue to karigar</Button>
              <Field label="Receive net wt"><Input type="number" step="0.001" value={receiveWt} onChange={(e) => setReceiveWt(Number(e.target.value))} /></Field>
              <Field label="Loss wt (0 = balance difference)"><Input type="number" step="0.001" value={lossWt} onChange={(e) => setLossWt(Number(e.target.value))} /></Field>
              <Field label="Dust wt"><Input type="number" step="0.001" value={dustWt} onChange={(e) => setDustWt(Number(e.target.value))} /></Field>
              <Button type="button" disabled={busy || !selectedCard} onClick={() => exec("job_receive", { cardId: selectedCard?.id, grossWt: receiveWt, netWt: receiveWt, tunch: selectedCard?.tunch, lossWt, dustWt }, "Received")}>Receive from karigar</Button>
              <Field label="Next job">
                <Select value={toJobId} onChange={(e) => setToJobId(e.target.value)}>
                  <option value="">Select job</option>
                  {jobs.map((j) => <option key={s(j.id)} value={s(j.id)}>{s(j.name)}</option>)}
                </Select>
              </Field>
              <Button type="button" variant="ghost" disabled={busy || !selectedCard || !toJobId} onClick={() => exec("job_transfer", { cardId: selectedCard?.id, toJobId }, "Transferred")}>Transfer to next job</Button>
              <Button type="button" variant="ghost" disabled={busy || !selectedCard} onClick={() => exec("close_hisab", { cardId: selectedCard?.id }, "Hisab closed")}>Close hisab</Button>
              <Button type="button" variant="ghost" disabled={busy || !selectedCard} onClick={() => exec("close_hisab", { cardId: selectedCard?.id, bookBalanceAsLoss: true }, "Balance booked as loss")}>Close and book balance as loss</Button>
            </div>
          </Panel>
          <Panel title="Diamond and stone to karigar" subtitle="Issued stone comes out of a material lot. When it comes back, return it to the lot, mark it set in the piece, or book it as lost.">
            <div className="grid gap-3">
              <Field label="Kind">
                <Select value={stoneKind} onChange={(e) => { setStoneKind(e.target.value as StoneKind); setStoneLot(""); setRecvLot("__"); }}>
                  <option value="diamond">Diamond</option>
                  <option value="stone">Colour stone / CZ</option>
                </Select>
              </Field>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Issue from lot" hint={stoneLotRow ? `Balance ${num(stoneLotRow.weight)} ${stoneLotRow.unit}${stoneLotRow.qty ? ` · ${num(stoneLotRow.qty, 0)} pcs` : ""}` : stoneLots.length ? undefined : `No ${stoneKind} lot on Material lots yet.`}>
                  <Select value={stoneLot} onChange={(e) => setStoneLot(e.target.value)}>
                    <option value="">Choose lot</option>
                    {stoneLots.map((l) => <option key={l.id} value={l.id}>{l.code} · {l.name} · {num(l.weight)} {l.unit}</option>)}
                  </Select>
                </Field>
                <Field label={`Weight (${stoneLotRow?.unit || "ct"})`}><Input type="number" min={0} step="0.001" inputMode="decimal" value={stoneWt} onChange={(e) => setStoneWt(e.target.value)} /></Field>
                <Field label="Pieces"><Input type="number" min={0} step="1" inputMode="numeric" value={stonePcs} onChange={(e) => setStonePcs(e.target.value)} /></Field>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button type="button" disabled={busy || Boolean(issueBlocker)} onClick={issueStoneNow}>Issue to karigar</Button>
                {issueBlocker ? <span className="text-sm text-[var(--muted)]">{issueBlocker}</span> : null}
              </div>
              <div className="mt-2 border-t border-[var(--line)] pt-3">
                <p className="mb-2 text-[13px] font-medium text-[var(--ink-soft)]">With karigar on {s(selectedCard?.jobNo) || "this job"}</p>
                {openStone.length ? (
                  <div className="grid gap-3 sm:grid-cols-4">
                    <Field label="Lot">
                      <Select value={recvRow ? recvRow.lotId : "__"} onChange={(e) => setRecvLot(e.target.value)}>
                        {openStone.length > 1 ? <option value="__">Choose lot</option> : null}
                        {openStone.map((row) => <option key={row.lotId || "legacy"} value={row.lotId}>{lotCode(row.lotId)} · {num(row.wt)} {row.unit}{row.pcs > 0 ? ` · ${num(row.pcs, 0)} pcs` : ""}</option>)}
                      </Select>
                    </Field>
                    <Field label="What happened">
                      <Select value={recvMode} onChange={(e) => setRecvMode(e.target.value as StoneMode)}>
                        <option value="return">Returned (back to lot)</option>
                        <option value="set">Set in the piece</option>
                        <option value="loss">Lost / broken</option>
                      </Select>
                    </Field>
                    <Field label={`Weight (${recvRow?.unit || "ct"})`}><Input type="number" min={0} step="0.001" inputMode="decimal" value={recvWt} onChange={(e) => setRecvWt(e.target.value)} /></Field>
                    <Field label="Pieces"><Input type="number" min={0} step="1" inputMode="numeric" value={recvPcs} onChange={(e) => setRecvPcs(e.target.value)} /></Field>
                  </div>
                ) : (
                  <p className="text-sm text-[var(--muted)]">The karigar holds no {stoneKind} on this job.</p>
                )}
                {openStone.length ? (
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <Button type="button" variant="ghost" disabled={busy || Boolean(recvBlocker)} onClick={receiveStoneNow}>Receive</Button>
                    {recvBlocker ? <span className="text-sm text-[var(--muted)]">{recvBlocker}</span> : null}
                  </div>
                ) : null}
              </div>
            </div>
          </Panel>
          <Panel title="Job movements">
            <DenseTable headers={["When", "Job", "Kind", "Net", "Fine", "Loss", "Loss fine"]} compact>
              {txns.slice(0, 40).map((t) => (
                <DenseRow key={s(t.id)}>
                  <td className={dtd}>{s(t.at).slice(0, 16).replace("T", " ")}</td>
                  <td className={dtx}>{s(t.jobNo)}</td>
                  <td className={dtx}>{s(t.kind)}</td>
                  <td className={dtd}>{num(t.netWt)}</td>
                  <td className={dtd}>{num(t.fineWt)}</td>
                  <td className={dtd}>{num(t.lossWt)}</td>
                  <td className={dtd}>{num(t.lossFine)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          </Panel>
        </div>
      ) : null}

      {tab === "jobs" ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Panel title="Job master">
            <div className="grid gap-2">
              <Field label="Job name"><Input value={jobName} onChange={(e) => setJobName(e.target.value)} /></Field>
              <Field label="Allowed loss %"><Input type="number" step="0.01" value={allowedLoss} onChange={(e) => setAllowedLoss(Number(e.target.value))} /></Field>
              <Button type="button" disabled={busy || !jobName.trim()} onClick={() => exec("save_job_master", { name: jobName, allowedLossPct: allowedLoss }, "Job saved")}>Save job</Button>
              <Field label="Job for item rule">
                <Select value={jobId} onChange={(e) => setJobId(e.target.value)}>
                  <option value="">Select job</option>
                  {jobs.map((j) => <option key={s(j.id)} value={s(j.id)}>{s(j.name)}</option>)}
                </Select>
              </Field>
              <Field label="Issue item"><Input value={issueItem} onChange={(e) => setIssueItem(e.target.value)} /></Field>
              <Field label="Receive item"><Input value={receiveItem} onChange={(e) => setReceiveItem(e.target.value)} /></Field>
              <Button type="button" variant="ghost" disabled={busy || !jobId} onClick={() => exec("save_job_item", { jobId, issueItem, receiveItem, pcs }, "Job item saved")}>Save job item</Button>
              <Field label="From job">
                <Select value={fromJobId} onChange={(e) => setFromJobId(e.target.value)}>
                  <option value="">Select</option>
                  {jobs.map((j) => <option key={s(j.id)} value={s(j.id)}>{s(j.name)}</option>)}
                </Select>
              </Field>
              <Field label="To job">
                <Select value={ruleToJobId} onChange={(e) => setRuleToJobId(e.target.value)}>
                  <option value="">Select</option>
                  {jobs.map((j) => <option key={s(j.id)} value={s(j.id)}>{s(j.name)}</option>)}
                </Select>
              </Field>
              <Button type="button" variant="ghost" disabled={busy || !fromJobId || !ruleToJobId} onClick={() => exec("save_job_transfer_rule", { fromJobId, toJobId: ruleToJobId, issueItem, receiveItem, tunch, meltTunch: 0, pcs }, "Transfer rule saved")}>Save transfer rule</Button>
            </div>
          </Panel>
          <Panel title="Jobs">
            <DenseTable headers={["Job", "Allowed loss %", "Finished", "Active"]} compact>
              {jobs.map((j) => (
                <DenseRow key={s(j.id)}>
                  <td className={dtx}>{s(j.name)}</td>
                  <td className={dtd}>{num(j.allowedLossPct)}</td>
                  <td className={dtx}>{j.finished ? "Yes" : "No"}</td>
                  <td className={dtx}>{j.active === false ? "No" : "Yes"}</td>
                </DenseRow>
              ))}
            </DenseTable>
          </Panel>
        </div>
      ) : null}

      {tab === "lots" ? (
        <div className="mt-4 grid min-w-0 gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
          <Panel title="Lot">
            <div className="grid gap-2">
              <Field label="Lot no"><Input value={lotNo} onChange={(e) => setLotNo(e.target.value)} placeholder="Auto" /></Field>
              <Field label="Metal from lot">
                <Select value={lotSource} onChange={(e) => setLotSource(e.target.value)}>
                  <option value="">Choose metal lot</option>
                  {metalLots.filter((l) => l.rawMaterialId).map((l) => (
                    <option key={l.id} value={l.id}>{l.code} · {l.name} ({num(l.weight)} g)</option>
                  ))}
                </Select>
              </Field>
              <Field label="Gross wt"><Input type="number" step="0.001" value={lotWt} onChange={(e) => setLotWt(Number(e.target.value))} /></Field>
              {!sourceRow ? null : sourcePurity === undefined ? (
                <Field label="Tunch (lot has no metal quality)"><Input type="number" step="0.01" value={lotTunch} onChange={(e) => setLotTunch(Number(e.target.value))} /></Field>
              ) : (
                <p className="text-sm text-[var(--muted)]">Tunch {num(sourcePurity)} from the lot&apos;s metal quality.</p>
              )}
              <Field label="Design"><Input value={design} onChange={(e) => setDesign(e.target.value)} /></Field>
              <Button type="button" disabled={busy || !lotSource || !(lotWt > 0)} onClick={() => exec("save_lot", { lotNo, sourceLotId: lotSource, grossWt: lotWt, tunch: lotTunch, design }, "Lot saved")}>Create lot</Button>
              <Field label="Consume / reject wt"><Input type="number" step="0.001" value={lotMove} onChange={(e) => setLotMove(Number(e.target.value))} /></Field>
              <Button type="button" variant="ghost" disabled={busy || lotPick.length < 2} onClick={() => exec("merge_lots", { ids: lotPick }, "Lots merged")}>Merge selected</Button>
            </div>
          </Panel>
          <div className="min-w-0 space-y-3">
            <Panel title="Lot ID list">
              <div className="mb-3 grid gap-3 sm:grid-cols-2">
                <Field label="Find lot"><Input value={lotQuery} onChange={(e) => setLotQuery(e.target.value)} placeholder="Lot, design, or stamp" /></Field>
                <Field label="Status">
                  <Select value={lotStatus} onChange={(e) => setLotStatus(e.target.value)}>
                    <option value="all">All</option>
                    <option value="open">Open</option>
                    <option value="merged">Merged</option>
                    <option value="closed">Closed</option>
                  </Select>
                </Field>
              </div>
              <DenseTable headers={["", "Lot ID", "Metal from", "Date", "Design", "Gross", "Left", "Tunch", "Effective", "Consumed", "Reject", "Status", "Merged into", ""]}>
                {shownLots.map((l) => (
                    <DenseRow key={s(l.id)}>
                      <td className={dtd}>
                        <input
                          type="checkbox"
                          checked={lotPick.includes(s(l.id))}
                          onChange={() => setLotPick((prev) => (prev.includes(s(l.id)) ? prev.filter((x) => x !== s(l.id)) : [...prev, s(l.id)]))}
                        />
                      </td>
                      <td className={dtx}>{s(l.lotNo)}</td>
                      <td className={dtx}>{s(l.sourceLotCode) || (lots.some((row) => s(row.id) !== s(l.id) && s(row.mergedInto) === s(l.id)) ? "Merged lots" : "Typed in")}</td>
                      <td className={dtd}>{s(l.createdAt)}</td>
                      <td className={dtx}>{s(l.design) || "—"}</td>
                      <td className={dtd}>{num(l.grossWt)}</td>
                      <td className={dtd}>{num(n(l.grossWt) - n(l.consumedWt) - n(l.rejectWt))}</td>
                      <td className={dtd}>{num(l.tunch)}</td>
                      <td className={dtd}>{num(l.effectiveTunch)}</td>
                      <td className={dtd}>{num(l.consumedWt)}</td>
                      <td className={dtd}>{num(l.rejectWt)}</td>
                      <td className={dtx}>{s(l.status)}</td>
                      <td className={dtx}>{s(lots.find((row) => s(row.id) === s(l.mergedInto))?.lotNo, "—")}</td>
                      <td className={dtx}>
                        <div className="flex flex-wrap gap-1">
                          <Button type="button" variant="ghost" className="!px-2 !py-1 text-xs" disabled={busy || s(l.status) !== "open"} onClick={() => exec("consume_lot", { lotId: l.id, weight: lotMove }, "Consumed")}>Consume</Button>
                          <Button type="button" variant="ghost" className="!px-2 !py-1 text-xs" disabled={busy || s(l.status) !== "open"} onClick={() => exec("reject_lot", { lotId: l.id, weight: lotMove }, "Rejected")}>Reject</Button>
                        </div>
                      </td>
                    </DenseRow>
                  ))}
              </DenseTable>
              {!lots.length ? <Empty>No lot ID is saved yet. Create a lot on the left.</Empty> : null}
              {lots.length && !shownLots.length ? <Empty>No lot matches that find or status. Clear the find, or choose All.</Empty> : null}
            </Panel>
          </div>
        </div>
      ) : null}

      {tab === "wax" ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-[320px_1fr]">
          <Panel title="Wax feeding">
            <div className="grid gap-2">
              <Field label="Design"><Input value={waxDesign} onChange={(e) => setWaxDesign(e.target.value)} /></Field>
              <Field label="Pieces"><Input type="number" value={waxPcs} onChange={(e) => setWaxPcs(Number(e.target.value))} /></Field>
              <Field label="Wax wt"><Input type="number" step="0.001" value={waxWt} onChange={(e) => setWaxWt(Number(e.target.value))} /></Field>
              <Field label="Job">
                <Select value={jobId} onChange={(e) => setJobId(e.target.value)}>
                  <option value="">Select job</option>
                  {jobs.map((j) => <option key={s(j.id)} value={s(j.id)}>{s(j.name)}</option>)}
                </Select>
              </Field>
              <Button type="button" disabled={busy} onClick={() => exec("save_wax_feed", { design: waxDesign, pcs: waxPcs, waxWt, jobId, waxDate: todayISO() }, "Wax saved")}>Save wax</Button>
            </div>
          </Panel>
          <DenseTable headers={["Wax no", "Design", "Pcs", "Wax wt", "Job", "Cast", ""]}>
            {list(store, "waxFeeds").map((w) => (
              <DenseRow key={s(w.id)}>
                <td className={dtx}>{s(w.waxNo)}</td>
                <td className={dtx}>{s(w.design)}</td>
                <td className={dtd}>{n(w.pcs)}</td>
                <td className={dtd}>{num(w.waxWt)}</td>
                <td className={dtx}>{jobNameOf(s(w.jobId))}</td>
                <td className={dtx}>{w.casted ? "Cast" : "Open"}</td>
                <td className={dtx}>
                  <Button type="button" variant="ghost" className="!px-2 !py-1 text-xs" disabled={busy || Boolean(w.casted)} onClick={() => exec("mark_wax_cast", { id: w.id }, "Marked cast")}>Mark cast</Button>
                </td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      ) : null}

      {tab === "kachi" ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Panel title="Kachi test">
            <div className="grid gap-2">
              <Field label="Weight"><Input type="number" step="0.001" value={kachiWt} onChange={(e) => setKachiWt(Number(e.target.value))} /></Field>
              <Field label="Tunch"><Input type="number" step="0.01" value={kachiTunch} onChange={(e) => setKachiTunch(Number(e.target.value))} /></Field>
              <Field label="Test weight"><Input type="number" step="0.001" value={testWt} onChange={(e) => setTestWt(Number(e.target.value))} /></Field>
              <Field label="Test tunch"><Input type="number" step="0.01" value={testTunch} onChange={(e) => setTestTunch(Number(e.target.value))} /></Field>
              <Field label="Party"><Input value={karigarName} onChange={(e) => setKarigarName(e.target.value)} /></Field>
              <Button type="button" disabled={busy} onClick={() => exec("save_kachi", { weight: kachiWt, tunch: kachiTunch, testWeight: testWt, testTunch, partyName: karigarName }, "Kachi saved")}>Save kachi</Button>
            </div>
          </Panel>
          <Panel title="Melt and stamp conversion">
            <div className="grid gap-2">
              <Field label="Melt weight"><Input type="number" step="0.001" value={meltWt} onChange={(e) => setMeltWt(Number(e.target.value))} /></Field>
              <Field label="Current tunch"><Input type="number" step="0.01" value={meltTunch} onChange={(e) => setMeltTunch(Number(e.target.value))} /></Field>
              <Button type="button" disabled={busy} onClick={() => exec("melt_metal", { weight: meltWt, tunch: meltTunch }, "Melted")}>Melt</Button>
              <Field label="Convert weight"><Input type="number" step="0.001" value={convertWt} onChange={(e) => setConvertWt(Number(e.target.value))} /></Field>
              <Field label="From tunch"><Input type="number" step="0.01" value={fromTunch} onChange={(e) => setFromTunch(Number(e.target.value))} /></Field>
              <Field label="To tunch"><Input type="number" step="0.01" value={toTunch} onChange={(e) => setToTunch(Number(e.target.value))} /></Field>
              <Button type="button" variant="ghost" disabled={busy} onClick={() => exec("convert_stamp", { weight: convertWt, fromTunch, toTunch }, "Converted")}>Convert stamp</Button>
            </div>
          </Panel>
          <DenseTable headers={["Ref", "Weight", "Tunch", "Fine", "Test wt", "Test tunch", "Test fine", "Party"]}>
            {list(store, "kachiEntries").map((k) => (
              <DenseRow key={s(k.id)}>
                <td className={dtx}>{s(k.refNo)}</td>
                <td className={dtd}>{num(k.weight)}</td>
                <td className={dtd}>{num(k.tunch)}</td>
                <td className={dtd}>{num(k.fine)}</td>
                <td className={dtd}>{num(k.testWeight)}</td>
                <td className={dtd}>{num(k.testTunch)}</td>
                <td className={dtd}>{num(k.testFine)}</td>
                <td className={dtx}>{s(k.partyName) || "—"}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      ) : null}

      {tab === "masters" ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <Panel title="Stamp">
            <div className="grid gap-2">
              <Field label="Name"><Input value={stampName} onChange={(e) => setStampName(e.target.value)} /></Field>
              <Field label="Tunch"><Input type="number" step="0.01" value={stampTunch} onChange={(e) => setStampTunch(Number(e.target.value))} /></Field>
              <Button type="button" disabled={busy} onClick={() => exec("save_stamp", { name: stampName, tunch: stampTunch, metal: "gold" }, "Stamp saved")}>Save stamp</Button>
            </div>
            <div className="mt-3 text-sm">{list(store, "stamps").map((st) => `${s(st.name)} ${num(st.tunch)}`).join(" · ")}</div>
          </Panel>
          <Panel title="Alloy chart">
            <div className="grid gap-2">
              <Field label="From tunch"><Input type="number" value={alloyFrom} onChange={(e) => setAlloyFrom(Number(e.target.value))} /></Field>
              <Field label="To tunch"><Input type="number" value={alloyTo} onChange={(e) => setAlloyTo(Number(e.target.value))} /></Field>
              <Field label="Alloy"><Input value={alloyName} onChange={(e) => setAlloyName(e.target.value)} /></Field>
              <Field label="Percent"><Input type="number" value={alloyPct} onChange={(e) => setAlloyPct(Number(e.target.value))} /></Field>
              <Button type="button" disabled={busy} onClick={() => exec("save_alloy", { tunchFrom: alloyFrom, tunchTo: alloyTo, alloyName, percent: alloyPct }, "Alloy saved")}>Save alloy</Button>
            </div>
            <div className="mt-3 space-y-1 text-sm">
              {list(store, "alloys").map((a) => (
                <div key={s(a.id)}>{num(a.tunchFrom)}–{num(a.tunchTo)} · {s(a.alloyName)} {num(a.percent)}%</div>
              ))}
            </div>
          </Panel>
          <Panel title="Labour and wastage">
            <div className="grid gap-2">
              <Field label="Party"><Input value={labourParty} onChange={(e) => setLabourParty(e.target.value)} /></Field>
              <Field label="Labour"><Input type="number" value={labourAmt} onChange={(e) => setLabourAmt(Number(e.target.value))} /></Field>
              <Field label="Wastage"><Input type="number" value={wastage} onChange={(e) => setWastage(Number(e.target.value))} /></Field>
              <Button type="button" disabled={busy} onClick={() => exec("save_labour", { partyName: labourParty, itemName: design, stampId: "", jobId, labour: labourAmt, wastage, upon: "weight" }, "Labour saved")}>Save labour</Button>
            </div>
            <div className="mt-3 space-y-1 text-sm">
              {list(store, "labourRates").map((r) => (
                <div key={s(r.id)}>{s(r.partyName) || "General"} · labour {num(r.labour)} · wastage {num(r.wastage)}</div>
              ))}
            </div>
          </Panel>
        </div>
      ) : null}

      {tab === "reports" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Job bags" action={<Button disabled={busy} onClick={() => exec("assign_job_bags", {}, "Job bags numbered")}>Number job bags</Button>}>
            {cards.filter((card) => card.hisabClosed !== true).length === 0 ? (
              <Empty>No open job card yet. Save a job card, then number the job bags.</Empty>
            ) : (
              <DenseTable headers={["Job bag", "Job", "Karigar", "Balance", "Status"]} compact>
                {cards.filter((card) => card.hisabClosed !== true).map((card) => (
                  <DenseRow key={s(card.id)}>
                    <td className={dtd}>{s(card.jobBagNo) || "none"}</td>
                    <td className={dtx}>{s(card.jobNo)} {s(card.bagNo)}</td>
                    <td className={dtx}>{s(card.karigarName)}</td>
                    <td className={dtd}>{num(n(card.balanceWt), 3)}</td>
                    <td className={dtx}>{s(card.status)}</td>
                  </DenseRow>
                ))}
              </DenseTable>
            )}
          </Panel>
          <Panel title="Pending lots">
            <DenseTable headers={["Lot", "Left wt", "Tunch", "Design"]} compact>
              {lots.filter((l) => s(l.status) === "open").map((l) => (
                <DenseRow key={s(l.id)}>
                  <td className={dtx}>{s(l.lotNo)}</td>
                  <td className={dtd}>{num(n(l.grossWt) - n(l.consumedWt) - n(l.rejectWt))}</td>
                  <td className={dtd}>{num(l.effectiveTunch || l.tunch)}</td>
                  <td className={dtx}>{s(l.design) || "—"}</td>
                </DenseRow>
              ))}
            </DenseTable>
          </Panel>
          <Panel title="Karigar diamond / stone balance" subtitle="By lot. Open is what the karigar still holds.">
            {stoneBalances.length === 0 ? (
              <Empty>No diamond or stone has been issued to a karigar yet.</Empty>
            ) : (
              <DenseTable headers={["Karigar", "Kind", "Lot", "Material", "Issued", "Returned", "Set", "Lost", "Open", "Open pcs", "Jobs"]} compact>
                {stoneBalances.map((row) => (
                  <DenseRow key={`${row.karigar}|${row.kind}|${row.lotId}`}>
                    <td className={dtx}>{row.karigar}</td>
                    <td className={dtx}>{row.kind === "diamond" ? "Diamond" : "Stone"}</td>
                    <td className={dtx}>{row.lotCode}</td>
                    <td className={dtx}>{row.material}</td>
                    <td className={dtd}>{num(row.issuedWt)} {row.unit}</td>
                    <td className={dtd}>{num(row.returnedWt)}</td>
                    <td className={dtd}>{num(row.setWt)}</td>
                    <td className={`${dtd} ${row.lossWt > 0 ? "text-[var(--bad)]" : ""}`}>{num(row.lossWt)}</td>
                    <td className={`${dtd} font-semibold`}>{num(row.openWt)} {row.unit}</td>
                    <td className={dtd}>{num(row.openPcs, 0)}</td>
                    <td className={dtx}>{row.jobs.join(", ")}</td>
                  </DenseRow>
                ))}
              </DenseTable>
            )}
          </Panel>
          <Panel title="Pending hisab">
            <DenseTable headers={["Job no", "Karigar", "Balance", "Balance fine", "Job"]} compact>
              {cards.filter((c) => !c.hisabClosed).map((c) => (
                <DenseRow key={s(c.id)}>
                  <td className={dtx}>{s(c.jobNo)}</td>
                  <td className={dtx}>{s(c.karigarName) || "—"}</td>
                  <td className={dtd}>{num(c.balanceWt)}</td>
                  <td className={dtd}>{num(c.balanceFine)}</td>
                  <td className={dtx}>{jobNameOf(s(c.jobId))}</td>
                </DenseRow>
              ))}
            </DenseTable>
          </Panel>
          <Panel title="Loss by department">
            <DenseTable headers={["Bag", "Department", "In", "Out", "Loss", "Loss fine"]} compact>
              {losses.slice(0, 50).map((l) => (
                <DenseRow key={s(l.id)}>
                  <td className={dtx}>{s(l.bagNo)}</td>
                  <td className={dtx}>{s(l.stage)}</td>
                  <td className={dtd}>{num(l.inWt)}</td>
                  <td className={dtd}>{num(l.outWt)}</td>
                  <td className={dtd}>{num(l.lossWt)}</td>
                  <td className={dtd}>{num(l.lossFine)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          </Panel>
          <Panel title="Job issue and receive">
            <DenseTable headers={["Job", "Kind", "Net", "Loss", "When"]} compact>
              {txns.filter((t) => s(t.kind) === "issue" || s(t.kind) === "receive").slice(0, 50).map((t) => (
                <DenseRow key={s(t.id)}>
                  <td className={dtx}>{s(t.jobNo)}</td>
                  <td className={dtx}>{s(t.kind)}</td>
                  <td className={dtd}>{num(t.netWt)}</td>
                  <td className={dtd}>{num(t.lossWt)}</td>
                  <td className={dtd}>{s(t.at).slice(0, 10)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          </Panel>
        </div>
      ) : null}
    </div>
  );
}

export default function ProductionPage() {
  return (
    <Suspense fallback={<Empty>Loading production…</Empty>}>
      <ProductionInner />
    </Suspense>
  );
}
