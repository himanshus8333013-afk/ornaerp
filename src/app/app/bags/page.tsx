"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useStore } from "@/lib/client";
import { DeskGuide } from "@/components/DeskGuide";
import { deptSequence, list, n, s, useDo } from "@/lib/ext";
import { todayISO, uid } from "@/lib/money";
import { printBagTicket } from "@/lib/export";
import { Badge, Button, Empty, Field, Input, PageHeader, Pager, Panel, Select, Stat, Textarea } from "@/components/ui";
import { Notice, Tabs } from "@/components/desk";
import {
  DenseRow,
  DenseTable,
  ImagePreview,
  MenuSearch,
  bagTone,
  dtd,
  dtx,
  num,
} from "@/components/mfg-desk";

type Tab = "list" | "create" | "issue" | "move" | "tree" | "batch" | "reject" | "attendance";

const TABS: { id: Tab; label: string }[] = [
  { id: "list", label: "All bags" },
  { id: "create", label: "Create / edit" },
  { id: "issue", label: "Metal issue" },
  { id: "move", label: "Dept transfer" },
  { id: "tree", label: "Tree / shapes" },
  { id: "batch", label: "Batch ops" },
  { id: "reject", label: "Rejection" },
  { id: "attendance", label: "Attendance" },
];

function BagsPageInner() {
  const params = useSearchParams();
  const { store, loading, error, run } = useStore();
  const { msg, busy, exec } = useDo(run);
  const [tab, setTab] = useState<Tab>("list");

  useEffect(() => {
    const next = params.get("tab") as Tab | null;
    if (next && TABS.some((item) => item.id === next)) setTab(next);
  }, [params]);
  const [selectedId, setSelectedId] = useState("");
  const [checked, setChecked] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 50;

  const [bagNo, setBagNo] = useState("");
  const [styleNo, setStyleNo] = useState("");
  const [clientName, setClientName] = useState("");
  const [category, setCategory] = useState("DIAMOND NECKLACE SETS");
  const [orderNo, setOrderNo] = useState("");
  const [deptId, setDeptId] = useState("");
  const [empId, setEmpId] = useState("");
  const [goldQty, setGoldQty] = useState("G14K");
  const [grossWt, setGrossWt] = useState(10);
  const [netWtB, setNetWtB] = useState(9);
  const [pureWt, setPureWt] = useState(5.2);
  const [diaPcs, setDiaPcs] = useState(0);
  const [diaWt, setDiaWt] = useState(0);
  const [expDel, setExpDel] = useState("");
  const [notes, setNotes] = useState("");
  const [watchList, setWatchList] = useState(false);
  const [repairing, setRepairing] = useState(false);

  const [issueLotId, setIssueLotId] = useState("");
  const [issueGross, setIssueGross] = useState(5);
  const [issueLess, setIssueLess] = useState(0);
  const [issueTunch, setIssueTunch] = useState(91.6);
  const [issueStamp, setIssueStamp] = useState("22K");
  const [issueMetal, setIssueMetal] = useState("G22K");

  const [moveTo, setMoveTo] = useState("");
  const [moveIn, setMoveIn] = useState(0);
  const [moveOut, setMoveOut] = useState(0);
  const [moveNote, setMoveNote] = useState("");

  const [childCount, setChildCount] = useState(2);
  const [shapeName, setShapeName] = useState("Round");
  const [shapePcs, setShapePcs] = useState(10);
  const [shapeWt, setShapeWt] = useState(0.5);
  const [bulkExp, setBulkExp] = useState("");
  const [bulkPrd, setBulkPrd] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [rejectNote, setRejectNote] = useState("");
  const [punchEmp, setPunchEmp] = useState("");
  const [punchType, setPunchType] = useState<"in" | "out">("in");

  const bags = list(store, "bags");
  const departments = deptSequence(store);
  const employees = list(store, "mfgEmployees");
  const bagTypes = list(store, "bagTypes");
  const movements = list(store, "bagMovements");
  const materialLots = list(store, "materialLots");
  const metalIssues = list(store, "metalIssues");
  const pos = list(store, "purchaseOrders");
  const rejections = list(store, "rejectionReasons");
  const attendance = list(store, "workerAttendance");

  const deptName = (id: string) => s(departments.find((d) => d.id === id)?.name, id || "—");
  const filtered = bags.filter((b) => {
    if (!q) return true;
    const hay = `${s(b.bagNo)} ${s(b.styleNo)} ${s(b.clientName)} ${s(b.orderNo)}`.toLowerCase();
    return hay.includes(q.toLowerCase());
  });
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pages);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  const selected = bags.find((b) => b.id === selectedId) || filtered[0];
  const selId = selected ? s(selected.id) : "";

  useEffect(() => {
    if (tab !== "move" || !selected) return;
    setMoveIn(n(selected.grossWt));
    setMoveOut(n(selected.grossWt));
  }, [tab, selId]);

  if (loading) return <Empty>Loading…</Empty>;
  if (error || !store) return <Empty>{error || "Failed"}</Empty>;

  const toggleCheck = (id: string) => {
    setChecked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const loadEdit = (id: string) => {
    const b = bags.find((x) => x.id === id);
    if (!b) return;
    setSelectedId(id);
    setBagNo(s(b.bagNo));
    setStyleNo(s(b.styleNo));
    setClientName(s(b.clientName));
    setCategory(s(b.category));
    setOrderNo(s(b.orderNo));
    setDeptId(s(b.departmentId));
    setEmpId(s(b.employeeId));
    setGoldQty(s(b.goldQty, "G14K"));
    setGrossWt(n(b.grossWt));
    setNetWtB(n(b.netWtB));
    setPureWt(n(b.pureWt));
    setDiaPcs(n(b.diaPcs));
    setDiaWt(n(b.diaWt));
    setExpDel(s(b.expDelDate));
    setNotes(s(b.notes));
    setWatchList(Boolean(b.watchList));
    setRepairing(Boolean(b.repairing));
    setMoveIn(n(b.grossWt));
    setMoveOut(n(b.grossWt));
    setTab("create");
  };

  const saveBag = async () => {
    const emp = employees.find((e) => e.id === empId);
    const bag = {
      id: selectedId && bags.some((b) => b.id === selectedId) ? selectedId : uid("bg"),
      bagNo: bagNo || String(5700 + bags.length),
      orderNo,
      styleNo,
      clientName,
      category,
      bagTypeId: bagTypes[0]?.id,
      departmentId: deptId || s(departments[0]?.id),
      employeeId: empId || undefined,
      employeeName: s(emp?.name),
      stampInstruction: "ORDER",
      bQty: 1,
      goldQty,
      grossWt,
      netWtB,
      pureWt,
      diaPcs,
      diaWt,
      csPcs: 0,
      csWt: 0,
      status: repairing ? ("repair" as const) : ("active" as const),
      repairing,
      unacknowledged: false,
      watchList,
      expDelDate: expDel || undefined,
      notes,
      imageNote: styleNo,
      lastProcessDays: 0,
      pipelineStage: selected?.pipelineStage || "cad_wax",
      createdAt: todayISO(),
    };
    await exec("upsert_bag", { bag }, "Bag saved");
    setSelectedId(bag.id);
    setTab("list");
  };

  const doMove = async () => {
    if (!selId || !moveTo) return;
    await exec(
      "move_bag",
      {
        bagId: selId,
        toDeptId: moveTo,
        inWt: moveIn,
        outWt: moveOut,
        note: moveNote,
        employeeId: empId || undefined,
      },
      "Bag moved",
    );
    setTab("list");
  };

  const printLabel = () => {
    if (!selected) return;
    printBagTicket({
      bagNo: s(selected.bagNo),
      styleNo: s(selected.styleNo),
      orderNo: s(selected.orderNo),
      clientName: s(selected.clientName),
      goldQty: s(selected.goldQty),
      grossWt: n(selected.grossWt),
      netWtB: n(selected.netWtB),
      pureWt: n(selected.pureWt),
      diaPcs: n(selected.diaPcs),
      diaWt: n(selected.diaWt),
      department: deptName(s(selected.departmentId)),
    });
  };

  const onBagImage = (file?: File | null) => {
    if (!file || !selId) return;
    const reader = new FileReader();
    reader.onload = () => {
      exec("set_bag_image", { bagId: selId, dataUrl: String(reader.result || ""), note: file.name }, "Image set");
    };
    reader.readAsDataURL(file);
  };

  return (
    <div>
      <PageHeader
        title="Bags"
        subtitle="Create the bag, issue metal, move department, and book stage loss on this desk."
        action={<div className="w-64"><MenuSearch /></div>}
      />
      <DeskGuide desk="bags" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Stat label="Open bags" value={String(bags.filter((b) => s(b.status) !== "done").length)} />
        <Stat label="On watch" value={String(bags.filter((b) => b.watchList).length)} />
        <Stat label="Repairing" value={String(bags.filter((b) => b.repairing).length)} />
        <Stat label="Unacked" value={String(bags.filter((b) => b.unacknowledged).length)} />
        <Stat label="Masters" value={String(bags.filter((b) => b.isMaster).length)} />
      </div>

      <div className="mt-5"><Tabs tabs={TABS} value={tab} onChange={setTab} /></div>
      <Notice msg={msg} />

      {tab === "list" ? (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            <Input className="max-w-xs" placeholder="Search bag / style / client…" value={q} onChange={(e) => setQ(e.target.value)} />
            <Button type="button" variant="ghost" onClick={() => { setSelectedId(""); setTab("create"); }}>New bag</Button>
            <Button type="button" variant="ghost" disabled={!selected} onClick={printLabel}>Print label</Button>
            <Button
              type="button"
              variant="ghost"
              disabled={busy || !checked.length}
              onClick={() => exec("batch_ack_bags", { bagIds: checked }, `Acked ${checked.length}`).then(() => setChecked([]))}
            >
              Ack selected ({checked.length})
            </Button>
          </div>
          <div className="grid gap-4 lg:grid-cols-[1fr_180px]">
            <DenseTable
              headers={["", "Bag", "Style", "Order", "Client", "Dept", "Employee", "Gross", "Dia", "Flags", ""]}
              compact
            >
              {pageRows.map((b) => {
                const tone = bagTone({
                  repairing: Boolean(b.repairing),
                  unacknowledged: Boolean(b.unacknowledged),
                  status: s(b.status),
                  expDelDate: s(b.expDelDate),
                });
                const id = s(b.id);
                return (
                  <DenseRow key={id} tone={tone} selected={id === selId} onClick={() => setSelectedId(id)}>
                    <td className={dtd} onClick={(e) => e.stopPropagation()}>
                      <input type="checkbox" checked={checked.includes(id)} onChange={() => toggleCheck(id)} />
                    </td>
                    <td className={dtx}>
                      {s(b.bagNo)}
                      {b.isMaster ? <span className="ml-1"><Badge>Master</Badge></span> : null}
                      {b.parentBagId ? <span className="ml-1 text-[10px] text-[var(--muted)]">child</span> : null}
                    </td>
                    <td className={dtx}>{s(b.styleNo)}</td>
                    <td className={dtx}>{s(b.orderNo)}</td>
                    <td className={dtx}>{s(b.clientName)}</td>
                    <td className={dtx}>{deptName(s(b.departmentId))}</td>
                    <td className={dtx}>{s(b.employeeName) || "—"}</td>
                    <td className={dtd}>{num(b.grossWt)}</td>
                    <td className={dtd}>{n(b.diaPcs)}/{num(b.diaWt)}</td>
                    <td className={dtx}>
                      <div className="flex flex-wrap gap-1">
                        {b.watchList ? <Badge tone="warn">Watch</Badge> : null}
                        {b.repairing ? <Badge tone="bad">Repair</Badge> : null}
                        {b.unacknowledged ? <Badge>Unacked</Badge> : null}
                      </div>
                    </td>
                    <td className={dtx}>
                      <div className="flex gap-1">
                        <Button type="button" variant="ghost" className="!px-2 !py-1 text-xs" onClick={(e) => { e.stopPropagation(); loadEdit(id); }}>Edit</Button>
                        <Button
                          type="button"
                          variant="ghost"
                          className="!px-2 !py-1 text-xs"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedId(id);
                            setMoveIn(n(b.grossWt));
                            setMoveOut(n(b.grossWt));
                            setTab("move");
                          }}
                        >
                          Move
                        </Button>
                      </div>
                    </td>
                  </DenseRow>
                );
              })}
            </DenseTable>
            <Pager page={safePage} pages={pages} total={filtered.length} onPage={setPage} />
            <div className="space-y-2">
              <ImagePreview
                note={selected ? s(selected.imageNote || selected.styleNo) : "Select a bag"}
                subtitle={selected ? `Bag ${s(selected.bagNo)}` : undefined}
                src={s(selected?.imageDataUrl) || undefined}
              />
              {selected ? (
                <div className="space-y-2">
                  <Input type="file" accept="image/*" onChange={(e) => onBagImage(e.target.files?.[0])} />
                  <Button type="button" variant="ghost" className="w-full" onClick={printLabel}>Print bag label</Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full"
                    disabled={busy}
                    onClick={() => exec("toggle_watch", { bagId: selId }, selected.watchList ? "Removed from watch" : "Added to watch")}
                  >
                    {selected.watchList ? "Unwatch" : "Add to watch"}
                  </Button>
                  {selected.unacknowledged ? (
                    <Button type="button" className="w-full" disabled={busy} onClick={() => exec("ack_bag", { bagId: selId }, "Acknowledged")}>
                      Acknowledge
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full"
                    disabled={busy || Boolean(selected?.bomIssuedAt)}
                    onClick={() => exec("issue_bom_to_bag", { bagId: selId }, "BOM issued")}
                  >
                    {selected?.bomIssuedAt ? "BOM already issued" : "Issue BOM to bag"}
                  </Button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {tab === "create" ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_180px]">
          <Panel title={selectedId ? `Edit bag ${bagNo || ""}` : "New bag"}>
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Bag no"><Input value={bagNo} onChange={(e) => setBagNo(e.target.value)} placeholder="Auto" /></Field>
              <Field label="Style no"><Input value={styleNo} onChange={(e) => setStyleNo(e.target.value)} /></Field>
              <Field label="Order no">
                <Select value={orderNo} onChange={(e) => setOrderNo(e.target.value)}>
                  <option value="">Custom…</option>
                  {pos.map((p) => <option key={s(p.id)} value={s(p.orderNo)}>{s(p.orderNo)} · {s(p.clientName)}</option>)}
                </Select>
              </Field>
              <Field label="Or type order no"><Input value={orderNo} onChange={(e) => setOrderNo(e.target.value)} /></Field>
              <Field label="Client"><Input value={clientName} onChange={(e) => setClientName(e.target.value)} /></Field>
              <Field label="Category"><Input value={category} onChange={(e) => setCategory(e.target.value)} /></Field>
              <Field label="Department">
                <Select value={deptId} onChange={(e) => setDeptId(e.target.value)}>
                  <option value="">Select</option>
                  {departments.map((d) => <option key={s(d.id)} value={s(d.id)}>{s(d.name)}</option>)}
                </Select>
              </Field>
              <Field label="Employee">
                <Select value={empId} onChange={(e) => setEmpId(e.target.value)}>
                  <option value="">Unassigned</option>
                  {employees.map((e) => <option key={s(e.id)} value={s(e.id)}>{s(e.name)}</option>)}
                </Select>
              </Field>
              <Field label="Gold qty"><Input value={goldQty} onChange={(e) => setGoldQty(e.target.value)} /></Field>
              <Field label="Gross wt"><Input type="number" step="0.001" value={grossWt} onChange={(e) => setGrossWt(Number(e.target.value))} /></Field>
              <Field label="Net wt (B)"><Input type="number" step="0.001" value={netWtB} onChange={(e) => setNetWtB(Number(e.target.value))} /></Field>
              <Field label="Pure wt"><Input type="number" step="0.001" value={pureWt} onChange={(e) => setPureWt(Number(e.target.value))} /></Field>
              <Field label="Dia pcs"><Input type="number" value={diaPcs} onChange={(e) => setDiaPcs(Number(e.target.value))} /></Field>
              <Field label="Dia wt"><Input type="number" step="0.001" value={diaWt} onChange={(e) => setDiaWt(Number(e.target.value))} /></Field>
              <Field label="Exp delivery"><Input type="date" value={expDel} onChange={(e) => setExpDel(e.target.value)} /></Field>
              <Field label="Notes"><Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
            </div>
            <div className="mt-3 flex flex-wrap gap-4">
              <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={watchList} onChange={(e) => setWatchList(e.target.checked)} /> Watch list</label>
              <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={repairing} onChange={(e) => setRepairing(e.target.checked)} /> Repairing</label>
            </div>
            <Button type="button" className="mt-4" disabled={busy || !styleNo.trim()} onClick={saveBag}>Save bag</Button>
          </Panel>
          <ImagePreview note={styleNo || "New bag"} subtitle={bagNo || "Preview"} src={s(selected?.imageDataUrl) || undefined} />
        </div>
      ) : null}

      {tab === "issue" ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Panel title="Direct metal issue to bag">
            {!selected ? (
              <Empty>Select a bag from the list first.</Empty>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                <Field label="Bag"><Input value={`${s(selected.bagNo)} · ${s(selected.styleNo)} · ${num(selected.grossWt)} g`} readOnly /></Field>
                <Field label="Metal lot">
                  <Select value={issueLotId} onChange={(e) => setIssueLotId(e.target.value)}>
                    <option value="">Select lot</option>
                    {materialLots.map((lot) => (
                      <option key={s(lot.id)} value={s(lot.id)}>{s(lot.code)} · {s(lot.name)} · {num(lot.weight)} g</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Metal"><Input value={issueMetal} onChange={(e) => setIssueMetal(e.target.value)} /></Field>
                <Field label="Stamp"><Input value={issueStamp} onChange={(e) => setIssueStamp(e.target.value)} /></Field>
                <Field label="Gross wt"><Input type="number" step="0.001" value={issueGross} onChange={(e) => setIssueGross(Number(e.target.value))} /></Field>
                <Field label="Less wt"><Input type="number" step="0.001" value={issueLess} onChange={(e) => setIssueLess(Number(e.target.value))} /></Field>
                <Field label="Tunch"><Input type="number" step="0.01" value={issueTunch} onChange={(e) => setIssueTunch(Number(e.target.value))} /></Field>
                <div className="flex items-end">
                  <Button
                    type="button"
                    disabled={busy || !selId || !issueLotId}
                    onClick={() =>
                      exec(
                        "issue_metal_to_bag",
                        { bagId: selId, lotId: issueLotId, grossWt: issueGross, lessWt: issueLess, tunch: issueTunch, stamp: issueStamp, metal: issueMetal },
                        "Metal issued to bag",
                      )
                    }
                  >
                    Issue metal
                  </Button>
                </div>
              </div>
            )}
          </Panel>
          <Panel title="Issues on this bag">
            <DenseTable headers={["When", "Bag", "Metal", "Gross", "Net", "Tunch", "Fine"]} compact>
              {metalIssues.filter((row) => !selected || s(row.bagId) === s(selected.id)).slice(0, 30).map((row) => (
                <DenseRow key={s(row.id)}>
                  <td className={dtd}>{s(row.at).slice(0, 16).replace("T", " ")}</td>
                  <td className={dtx}>{s(row.bagNo)}</td>
                  <td className={dtx}>{s(row.metal)}</td>
                  <td className={dtd}>{num(row.grossWt)}</td>
                  <td className={dtd}>{num(row.netWt)}</td>
                  <td className={dtd}>{num(row.tunch)}</td>
                  <td className={dtd}>{num(row.fineWt)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          </Panel>
        </div>
      ) : null}

      {tab === "move" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Department transfer">
            {!selected ? (
              <Empty>Select a bag from the list first.</Empty>
            ) : (
              <div className="grid gap-3 md:grid-cols-3">
                <Field label="Bag"><Input value={`${s(selected.bagNo)} · ${s(selected.styleNo)}`} readOnly /></Field>
                <Field label="Current dept"><Input value={deptName(s(selected.departmentId))} readOnly /></Field>
                <Field label="Move to">
                  <Select value={moveTo} onChange={(e) => setMoveTo(e.target.value)}>
                    <option value="">Select department</option>
                    {departments.filter((d) => d.id !== selected.departmentId).map((d) => (
                      <option key={s(d.id)} value={s(d.id)}>{s(d.name)}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="In weight"><Input type="number" step="0.001" value={moveIn} onChange={(e) => setMoveIn(Number(e.target.value))} /></Field>
                <Field label="Out weight"><Input type="number" step="0.001" value={moveOut} onChange={(e) => setMoveOut(Number(e.target.value))} /></Field>
                <Field label="Assign employee">
                  <Select value={empId} onChange={(e) => setEmpId(e.target.value)}>
                    <option value="">Keep current</option>
                    {employees.map((e) => <option key={s(e.id)} value={s(e.id)}>{s(e.name)}</option>)}
                  </Select>
                </Field>
                <Field label="Note"><Input value={moveNote} onChange={(e) => setMoveNote(e.target.value)} /></Field>
              </div>
            )}
            <Button type="button" className="mt-3" disabled={busy || !selected || !moveTo} onClick={doMove}>Transfer bag</Button>
          </Panel>
          <Panel title="Recent movements">
            <DenseTable headers={["When", "Bag", "From", "To", "In", "Out", "Loss", "By"]} compact>
              {movements.slice(0, 30).map((m) => (
                <DenseRow key={s(m.id)}>
                  <td className={dtd}>{new Date(s(m.at)).toLocaleString("en-IN")}</td>
                  <td className={dtx}>{s(m.bagNo)}</td>
                  <td className={dtx}>{deptName(s(m.fromDeptId))}</td>
                  <td className={dtx}>{deptName(s(m.toDeptId))}</td>
                  <td className={dtd}>{num(m.inWt)}</td>
                  <td className={dtd}>{num(m.outWt)}</td>
                  <td className={dtd}>{num(m.lossWt)}</td>
                  <td className={dtx}>{s(m.userName)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          </Panel>
        </div>
      ) : null}

      {tab === "tree" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Split master / tree bag">
            {!selected ? <Empty>Select a bag first.</Empty> : (
              <div className="grid gap-3 md:grid-cols-3">
                <Field label="Master bag"><Input value={`${s(selected.bagNo)} · ${num(selected.grossWt)} g`} readOnly /></Field>
                <Field label="Child count"><Input type="number" min={1} value={childCount} onChange={(e) => setChildCount(Number(e.target.value))} /></Field>
                <div className="flex items-end">
                  <Button
                    type="button"
                    disabled={busy}
                    onClick={() => exec("split_master_bag", { bagId: selId, childCount }, "Tree split done")}
                  >
                    Split into children
                  </Button>
                </div>
              </div>
            )}
          </Panel>
          <Panel title="Diamond shapes on bag">
            {!selected ? <Empty>Select a bag.</Empty> : (
              <>
                <div className="grid gap-3 md:grid-cols-4">
                  <Field label="Shape"><Input value={shapeName} onChange={(e) => setShapeName(e.target.value)} /></Field>
                  <Field label="Pcs"><Input type="number" value={shapePcs} onChange={(e) => setShapePcs(Number(e.target.value))} /></Field>
                  <Field label="Wt"><Input type="number" step="0.001" value={shapeWt} onChange={(e) => setShapeWt(Number(e.target.value))} /></Field>
                  <div className="flex items-end">
                    <Button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        const next = [...(Array.isArray(selected.shapes) ? selected.shapes : []), { shape: shapeName, pcs: shapePcs, wt: shapeWt }];
                        exec("set_bag_shapes", { bagId: selId, shapes: next }, "Shape saved");
                      }}
                    >
                      Add shape
                    </Button>
                  </div>
                </div>
                <div className="mt-3">
                  <DenseTable headers={["Shape", "Pcs", "Wt"]} compact>
                    {(Array.isArray(selected.shapes) ? selected.shapes : []).map((sh, i) => (
                      <DenseRow key={`${s(sh.shape)}-${i}`}>
                        <td className={dtx}>{s(sh.shape)}</td>
                        <td className={dtd}>{n(sh.pcs)}</td>
                        <td className={dtd}>{num(sh.wt)}</td>
                      </DenseRow>
                    ))}
                  </DenseTable>
                </div>
                {!(Array.isArray(selected.shapes) && selected.shapes.length) ? (
                  <p className="mt-2 text-xs text-[var(--muted)]">No shapes yet.</p>
                ) : null}
                <div className="mt-3">
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={busy || !(Array.isArray(selected.shapes) && selected.shapes.length)}
                    onClick={() => exec("set_bag_shapes", { bagId: selId, shapes: [] }, "Shapes cleared")}
                  >
                    Clear shapes
                  </Button>
                </div>
              </>
            )}
          </Panel>
          <Panel title="Tree structure">
            <DenseTable headers={["Bag", "Parent", "Master?", "Children", "Gross"]}>
              {bags.filter((b) => b.isMaster || b.parentBagId).map((b) => (
                <DenseRow key={s(b.id)} selected={s(b.id) === selId} onClick={() => setSelectedId(s(b.id))}>
                  <td className={dtx}>{s(b.bagNo)}</td>
                  <td className={dtx}>{s(bags.find((p) => p.id === b.parentBagId)?.bagNo) || "—"}</td>
                  <td className={dtx}>{b.isMaster ? "Yes" : "—"}</td>
                  <td className={dtd}>{bags.filter((c) => c.parentBagId === b.id).length}</td>
                  <td className={dtd}>{num(b.grossWt)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          </Panel>
        </div>
      ) : null}

      {tab === "batch" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Bulk dates / notes on selected bags">
            <p className="mb-2 text-xs text-[var(--muted)]">Select bags on All bags tab first ({checked.length} selected).</p>
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Exp delivery"><Input type="date" value={bulkExp} onChange={(e) => setBulkExp(e.target.value)} /></Field>
              <Field label="Prd delivery"><Input type="date" value={bulkPrd} onChange={(e) => setBulkPrd(e.target.value)} /></Field>
              <Field label="Notes"><Input value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                type="button"
                disabled={busy || !checked.length}
                onClick={() =>
                  exec(
                    "bulk_bag_dates",
                    { bagIds: checked, expDelDate: bulkExp || undefined, prdDelDate: bulkPrd || undefined, notes: notes || undefined },
                    "Bulk dates applied",
                  )
                }
              >
                Apply bulk dates
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={busy || !checked.length}
                onClick={() => exec("batch_ack_bags", { bagIds: checked }, "Batch acknowledged")}
              >
                Batch acknowledge
              </Button>
              <Button type="button" variant="ghost" onClick={() => setChecked(bags.filter((b) => b.unacknowledged).map((b) => s(b.id)))}>
                Select all unacked
              </Button>
            </div>
          </Panel>
        </div>
      ) : null}

      {tab === "reject" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Reject bag → repair">
            {!selected ? <Empty>Select a bag.</Empty> : (
              <div className="grid gap-3 md:grid-cols-3">
                <Field label="Bag"><Input value={s(selected.bagNo)} readOnly /></Field>
                <Field label="Reason">
                  <Select value={rejectReason} onChange={(e) => setRejectReason(e.target.value)}>
                    <option value="">Select</option>
                    {rejections.map((r) => <option key={s(r.id)} value={s(r.id)}>{s(r.name)}</option>)}
                  </Select>
                </Field>
                <Field label="Note"><Input value={rejectNote} onChange={(e) => setRejectNote(e.target.value)} /></Field>
              </div>
            )}
            <Button
              type="button"
              className="mt-3"
              disabled={busy || !selId || !rejectReason}
              onClick={() => exec("reject_bag", { bagId: selId, rejectionReasonId: rejectReason, note: rejectNote }, "Bag rejected")}
            >
              Reject bag
            </Button>
          </Panel>
          <DenseTable headers={["Bag", "Style", "Reason", "Notes", "Status"]}>
            {bags.filter((b) => b.repairing || b.rejectionReasonId).map((b) => (
              <DenseRow key={s(b.id)}>
                <td className={dtx}>{s(b.bagNo)}</td>
                <td className={dtx}>{s(b.styleNo)}</td>
                <td className={dtx}>{s(rejections.find((r) => r.id === b.rejectionReasonId)?.name) || "—"}</td>
                <td className={dtx}>{s(b.notes)}</td>
                <td className={dtx}><Badge tone="bad">{s(b.status)}</Badge></td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      ) : null}

      {tab === "attendance" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Worker punch">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Employee">
                <Select value={punchEmp} onChange={(e) => setPunchEmp(e.target.value)}>
                  <option value="">Select</option>
                  {employees.map((e) => <option key={s(e.id)} value={s(e.id)}>{s(e.name)}</option>)}
                </Select>
              </Field>
              <Field label="Type">
                <Select value={punchType} onChange={(e) => setPunchType(e.target.value as "in" | "out")}>
                  <option value="in">In</option>
                  <option value="out">Out</option>
                </Select>
              </Field>
              <div className="flex items-end">
                <Button
                  type="button"
                  disabled={busy || !punchEmp}
                  onClick={() => exec("punch_worker", { employeeId: punchEmp, type: punchType, date: todayISO() }, `Punched ${punchType}`)}
                >
                  Punch {punchType}
                </Button>
              </div>
            </div>
          </Panel>
          <DenseTable headers={["Date", "Employee", "Dept", "In", "Out", "Present", "Note"]}>
            {attendance.slice(0, 40).map((a) => (
              <DenseRow key={s(a.id)}>
                <td className={dtd}>{s(a.date)}</td>
                <td className={dtx}>{s(a.employeeName)}</td>
                <td className={dtx}>{deptName(s(a.departmentId))}</td>
                <td className={dtd}>{a.inAt ? new Date(s(a.inAt)).toLocaleTimeString("en-IN") : "—"}</td>
                <td className={dtd}>{a.outAt ? new Date(s(a.outAt)).toLocaleTimeString("en-IN") : "—"}</td>
                <td className={dtx}>{a.present ? <Badge tone="good">Yes</Badge> : <Badge>No</Badge>}</td>
                <td className={dtx}>{s(a.note) || "—"}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      ) : null}
    </div>
  );
}

export default function BagsPage() {
  return (
    <Suspense fallback={<Empty>Loading bags…</Empty>}>
      <BagsPageInner />
    </Suspense>
  );
}
