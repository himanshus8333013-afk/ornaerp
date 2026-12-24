"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useStore } from "@/lib/client";
import { deptSequence, list, n, s, useDo } from "@/lib/ext";
import { todayISO, uid } from "@/lib/money";
import { Badge, Button, Empty, Field, Input, PageHeader, Panel, Select, Stat } from "@/components/ui";
import { Notice, Tabs } from "@/components/desk";
import { DenseRow, DenseTable, dtd, dtx, num } from "@/components/mfg-desk";
import { DeskGuide } from "@/components/DeskGuide";
import { MasterAlloyDesk, MasterLabourDesk, MasterPayDesk, MasterSiteDesk } from "@/components/MasterDesk";
import { BaseMetalCalcDesk, MainMasterDesk } from "@/components/MainMasterDesk";

type Tab =
  | "mainmaster"
  | "basemetal"
  | "bagtypes"
  | "processes"
  | "routing"
  | "rejection"
  | "employees"
  | "watch"
  | "deptwhere"
  | "manufacturers"
  | "dustcol"
  | "rejalloc"
  | "bagtypemap"
  | "reportsetup"
  | "jobopening"
  | "labour"
  | "alloy"
  | "sites"
  | "pay";

type TabGroup = "items" | "flow" | "people" | "loss" | "setup";

const TAB_GROUPS: { id: TabGroup; label: string; tabs: { id: Tab; label: string }[] }[] = [
  {
    id: "items",
    label: "Items, metal and stone",
    tabs: [
      { id: "mainmaster", label: "Main master" },
      { id: "basemetal", label: "Base metal calc" },
    ],
  },
  {
    id: "flow",
    label: "Bags and process",
    tabs: [
      { id: "bagtypes", label: "Bag type" },
      { id: "processes", label: "Process master" },
      { id: "routing", label: "Production routing" },
      { id: "bagtypemap", label: "Bag type map" },
      { id: "watch", label: "Bag watch list" },
      { id: "deptwhere", label: "Dept what is where" },
    ],
  },
  {
    id: "people",
    label: "People",
    tabs: [
      { id: "employees", label: "Employee" },
      { id: "manufacturers", label: "Manufacturer" },
      { id: "pay", label: "Holiday and salary" },
    ],
  },
  {
    id: "loss",
    label: "Rejection and loss",
    tabs: [
      { id: "rejection", label: "Rejection reason" },
      { id: "rejalloc", label: "Rejection alloc" },
      { id: "dustcol", label: "Dust collector" },
    ],
  },
  {
    id: "setup",
    label: "Rates and setup",
    tabs: [
      { id: "labour", label: "Labour" },
      { id: "alloy", label: "Alloy" },
      { id: "sites", label: "Sites" },
      { id: "reportsetup", label: "Report setup" },
      { id: "jobopening", label: "Job opening" },
    ],
  },
];

const TABS = TAB_GROUPS.flatMap((g) => g.tabs);
const groupOf = (tab: Tab) => TAB_GROUPS.find((g) => g.tabs.some((t) => t.id === tab)) || TAB_GROUPS[0];

const BAG_REPORT_COLUMNS = ["Bag", "Style", "Dept", "Gold", "Gross", "Net", "Pure", "Dia pcs", "Dia wt", "CS pcs", "CS wt"];

function MfgMastersInner() {
  const params = useSearchParams();
  const initial = (params.get("tab") as Tab) || "mainmaster";
  const { store, loading, error, run } = useStore();
  const { msg, busy, exec } = useDo(run);
  const [tab, setTab] = useState<Tab>(TABS.some((t) => t.id === initial) ? initial : "mainmaster");

  useEffect(() => {
    const t = params.get("tab") as Tab | null;
    if (t && TABS.some((x) => x.id === t)) setTab(t);
  }, [params]);

  useEffect(() => {
    const saved = store?.settings?.mfgReportColumns;
    if (Array.isArray(saved) && saved.length) setReportColumns(saved);
    if (store?.settings?.mfgDefaultTunch) setReportTunch(store.settings.mfgDefaultTunch);
    if (typeof store?.settings?.mfgUseEffectiveTunch === "boolean") setUseEffectiveTunch(store.settings.mfgUseEffectiveTunch);
  }, [store]);

  const [btName, setBtName] = useState("");
  const [btCode, setBtCode] = useState("");
  const [btDept, setBtDept] = useState("");

  const [pName, setPName] = useState("");
  const [pCode, setPCode] = useState("");
  const [pDept, setPDept] = useState("");
  const [pSeq, setPSeq] = useState(1);

  const [rName, setRName] = useState("");
  const [rBagType, setRBagType] = useState("");
  const [rSteps, setRSteps] = useState<{ departmentId: string; name: string; sequence: number }[]>([]);

  const [rjName, setRjName] = useState("");
  const [rjCode, setRjCode] = useState("");

  const [eName, setEName] = useState("");
  const [eCode, setECode] = useState("");
  const [eDept, setEDept] = useState("");
  const [eRole, setERole] = useState("Worker");

  const [mfName, setMfName] = useState("");
  const [mfCode, setMfCode] = useState("");
  const [mfSelf, setMfSelf] = useState(false);
  const [dcName, setDcName] = useState("");
  const [dcCode, setDcCode] = useState("");
  const [raReason, setRaReason] = useState("");
  const [raMfr, setRaMfr] = useState("");
  const [raDept, setRaDept] = useState("");
  const [reportColumns, setReportColumns] = useState<string[]>(BAG_REPORT_COLUMNS);
  const [reportTunch, setReportTunch] = useState(91.6);
  const [useEffectiveTunch, setUseEffectiveTunch] = useState(true);
  const [jobOpenNo, setJobOpenNo] = useState("");
  const [jobOpenId, setJobOpenId] = useState("");
  const [jobOpenGross, setJobOpenGross] = useState(10);
  const [jobOpenNet, setJobOpenNet] = useState(9.2);
  const [jobOpenTunch, setJobOpenTunch] = useState(91.6);
  const [jobOpenStamp, setJobOpenStamp] = useState("22K");
  const [jobOpenSite, setJobOpenSite] = useState("");
  const [jobOpenParty, setJobOpenParty] = useState("");
  const [jobOpenDate, setJobOpenDate] = useState(todayISO());
  const [mapBt, setMapBt] = useState("");
  const [mapMfr, setMapMfr] = useState("");
  const [mapDept, setMapDept] = useState("");

  if (loading) return <Empty>Loading…</Empty>;
  if (error || !store) return <Empty>{error || "Failed"}</Empty>;

  const departments = deptSequence(store);
  const bagTypes = list(store, "bagTypes");
  const processes = list(store, "processes");
  const routings = list(store, "routings");
  const rejections = list(store, "rejectionReasons");
  const employees = list(store, "mfgEmployees");
  const manufacturers = list(store, "manufacturers");
  const dustCollectors = list(store, "dustCollectorTypes");
  const rejAllocs = list(store, "rejectionAllocations");
  const bagTypeMaps = list(store, "bagTypeDeptMaps");
  const activeGroup = groupOf(tab);
  const deptName = (id: string) => s(departments.find((d) => d.id === id)?.name, "—");
  const mfrName = (id: string) => s(manufacturers.find((m) => m.id === id)?.name, "—");

  const addRoutingStep = () => {
    const d = departments[rSteps.length];
    if (!d) return;
    setRSteps((prev) => [...prev, { departmentId: s(d.id), name: s(d.name), sequence: prev.length + 1 }]);
  };

  return (
    <div className="min-w-0">
      <PageHeader
        title="Production masters"
        subtitle="Main master, base metal rules, bag type, process, routing, rejection, employee, manufacturer, labour, alloy, sites, report setup, and job opening."
      />
      <DeskGuide desk="masters" />

      <div className="mt-4">
        <Tabs
          tabs={TAB_GROUPS.map((g) => ({ id: g.id, label: g.label }))}
          value={activeGroup.id}
          onChange={(id) => setTab((TAB_GROUPS.find((g) => g.id === id) || TAB_GROUPS[0]).tabs[0].id)}
        />
        {activeGroup.tabs.length > 1 ? (
          <div role="tablist" aria-label={activeGroup.label} className="mt-2 flex flex-wrap gap-x-1 gap-y-1 border-b border-[var(--line)]">
            {activeGroup.tabs.map((t) => {
              const active = t.id === tab;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(t.id)}
                  className={`-mb-px border-b-2 px-3 py-2 text-sm transition-colors ${
                    active ? "border-[var(--accent)] font-medium text-[var(--accent-deep)]" : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      {activeGroup.id === "flow" || activeGroup.id === "people" ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Stat label="Bag types" value={String(bagTypes.length)} />
          <Stat label="Processes" value={String(processes.length)} />
          <Stat label="Routings" value={String(routings.length)} />
          <Stat label="Rejection" value={String(rejections.length)} />
          <Stat label="Employees" value={String(employees.filter((e) => e.active !== false).length)} />
        </div>
      ) : null}
      {tab !== "mainmaster" && tab !== "basemetal" ? <Notice msg={msg} /> : null}

      {tab === "mainmaster" ? <div className="mt-4"><MainMasterDesk store={store} busy={busy} exec={exec} msg={msg} /></div> : null}
      {tab === "basemetal" ? <div className="mt-4"><BaseMetalCalcDesk store={store} busy={busy} exec={exec} msg={msg} /></div> : null}

      {tab === "bagtypes" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Add bag type">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Name"><Input value={btName} onChange={(e) => setBtName(e.target.value)} /></Field>
              <Field label="Code"><Input value={btCode} onChange={(e) => setBtCode(e.target.value)} /></Field>
              <Field label="Default dept">
                <Select value={btDept} onChange={(e) => setBtDept(e.target.value)}>
                  <option value="">—</option>
                  {departments.map((d) => <option key={s(d.id)} value={s(d.id)}>{s(d.name)}</option>)}
                </Select>
              </Field>
            </div>
            <Button
              type="button"
              className="mt-3"
              disabled={busy || !btName.trim()}
              onClick={() =>
                exec(
                  "upsert_bag_type",
                  { bagType: { id: uid("bt"), name: btName, code: btCode || btName.slice(0, 3).toUpperCase(), defaultDeptId: btDept || undefined, active: true } },
                  "Bag type saved",
                ).then(() => { setBtName(""); setBtCode(""); })
              }
            >
              Save
            </Button>
          </Panel>
          <DenseTable headers={["Code", "Name", "Default dept", "Active"]}>
            {bagTypes.map((b) => (
              <DenseRow key={s(b.id)}>
                <td className={dtx}>{s(b.code)}</td>
                <td className={dtx}>{s(b.name)}</td>
                <td className={dtx}>{deptName(s(b.defaultDeptId))}</td>
                <td className={dtx}>{b.active !== false ? <Badge tone="good">Active</Badge> : <Badge>Off</Badge>}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      ) : null}

      {tab === "processes" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Add process">
            <div className="grid gap-3 md:grid-cols-4">
              <Field label="Name"><Input value={pName} onChange={(e) => setPName(e.target.value)} /></Field>
              <Field label="Code"><Input value={pCode} onChange={(e) => setPCode(e.target.value)} /></Field>
              <Field label="Default dept">
                <Select value={pDept} onChange={(e) => setPDept(e.target.value)}>
                  <option value="">—</option>
                  {departments.map((d) => <option key={s(d.id)} value={s(d.id)}>{s(d.name)}</option>)}
                </Select>
              </Field>
              <Field label="Sequence"><Input type="number" value={pSeq} onChange={(e) => setPSeq(Number(e.target.value))} /></Field>
            </div>
            <Button
              type="button"
              className="mt-3"
              disabled={busy || !pName.trim()}
              onClick={() =>
                exec(
                  "upsert_process",
                  { process: { id: uid("pr"), name: pName, code: pCode || pName.slice(0, 4).toUpperCase(), defaultDeptId: pDept || undefined, sequence: pSeq, active: true } },
                  "Process saved",
                ).then(() => { setPName(""); setPCode(""); setPSeq(processes.length + 2); })
              }
            >
              Save
            </Button>
          </Panel>
          <DenseTable headers={["Seq", "Code", "Name", "Default dept", "Active"]}>
            {processes
              .slice()
              .sort((a, b) => n(a.sequence) - n(b.sequence))
              .map((p) => (
                <DenseRow key={s(p.id)}>
                  <td className={dtd}>{n(p.sequence)}</td>
                  <td className={dtx}>{s(p.code)}</td>
                  <td className={dtx}>{s(p.name)}</td>
                  <td className={dtx}>{deptName(s(p.defaultDeptId))}</td>
                  <td className={dtx}>{p.active !== false ? <Badge tone="good">Active</Badge> : <Badge>Off</Badge>}</td>
                </DenseRow>
              ))}
          </DenseTable>
        </div>
      ) : null}

      {tab === "routing" ? (
        <div className="mt-4 space-y-4">
          <Panel title="New routing">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Routing name"><Input value={rName} onChange={(e) => setRName(e.target.value)} /></Field>
              <Field label="Bag type">
                <Select value={rBagType} onChange={(e) => setRBagType(e.target.value)}>
                  <option value="">—</option>
                  {bagTypes.map((b) => <option key={s(b.id)} value={s(b.id)}>{s(b.name)}</option>)}
                </Select>
              </Field>
              <Field label=" ">
                <Button type="button" variant="ghost" className="mt-5" onClick={addRoutingStep}>Add next dept step</Button>
              </Field>
            </div>
            {rSteps.length ? (
              <ul className="mt-3 space-y-1 text-sm">
                {rSteps.map((st, i) => (
                  <li key={i} className="rounded border border-[var(--line)] px-2 py-1">
                    {st.sequence}. {st.name} ({deptName(st.departmentId)})
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-[var(--muted)]">Add steps in floor order (CAD → CAM → DIA…).</p>
            )}
            <Button
              type="button"
              className="mt-3"
              disabled={busy || !rName.trim() || !rSteps.length}
              onClick={() =>
                exec(
                  "upsert_routing",
                  {
                    routing: {
                      id: uid("rt"),
                      name: rName,
                      bagTypeId: rBagType || undefined,
                      steps: rSteps.map((st) => ({
                        id: uid("rs"),
                        processId: "",
                        departmentId: st.departmentId,
                        sequence: st.sequence,
                        name: st.name,
                      })),
                    },
                  },
                  "Routing saved",
                ).then(() => { setRName(""); setRSteps([]); })
              }
            >
              Save routing
            </Button>
          </Panel>
          {routings.map((r) => (
            <Panel key={s(r.id)} title={s(r.name)}>
              <p className="mb-2 text-xs text-[var(--muted)]">
                Bag type: {s(bagTypes.find((b) => b.id === r.bagTypeId)?.name, "—")}
              </p>
              <DenseTable headers={["Seq", "Step", "Department"]}>
                {(Array.isArray(r.steps) ? r.steps : [])
                  .slice()
                  .sort((a: { sequence?: number }, b: { sequence?: number }) => n(a.sequence) - n(b.sequence))
                  .map((st: { id?: string; sequence?: number; name?: string; departmentId?: string }) => (
                    <DenseRow key={s(st.id)}>
                      <td className={dtd}>{n(st.sequence)}</td>
                      <td className={dtx}>{s(st.name)}</td>
                      <td className={dtx}>{deptName(s(st.departmentId))}</td>
                    </DenseRow>
                  ))}
              </DenseTable>
            </Panel>
          ))}
        </div>
      ) : null}

      {tab === "rejection" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Add rejection reason">
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Name"><Input value={rjName} onChange={(e) => setRjName(e.target.value)} /></Field>
              <Field label="Code"><Input value={rjCode} onChange={(e) => setRjCode(e.target.value)} /></Field>
            </div>
            <Button
              type="button"
              className="mt-3"
              disabled={busy || !rjName.trim()}
              onClick={() =>
                exec(
                  "upsert_rejection",
                  { rejection: { id: uid("rj"), name: rjName, code: rjCode || "RJ", active: true } },
                  "Rejection reason saved",
                ).then(() => { setRjName(""); setRjCode(""); })
              }
            >
              Save
            </Button>
          </Panel>
          <DenseTable headers={["Code", "Name", "Active"]}>
            {rejections.map((r) => (
              <DenseRow key={s(r.id)}>
                <td className={dtx}>{s(r.code)}</td>
                <td className={dtx}>{s(r.name)}</td>
                <td className={dtx}>{r.active !== false ? <Badge tone="good">Active</Badge> : <Badge>Off</Badge>}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      ) : null}

      {tab === "employees" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Add employee">
            <div className="grid gap-3 md:grid-cols-4">
              <Field label="Name"><Input value={eName} onChange={(e) => setEName(e.target.value)} /></Field>
              <Field label="Code"><Input value={eCode} onChange={(e) => setECode(e.target.value)} /></Field>
              <Field label="Department">
                <Select value={eDept} onChange={(e) => setEDept(e.target.value)}>
                  <option value="">—</option>
                  {departments.map((d) => <option key={s(d.id)} value={s(d.id)}>{s(d.name)}</option>)}
                </Select>
              </Field>
              <Field label="Role"><Input value={eRole} onChange={(e) => setERole(e.target.value)} /></Field>
            </div>
            <Button
              type="button"
              className="mt-3"
              disabled={busy || !eName.trim()}
              onClick={() =>
                exec(
                  "upsert_mfg_employee",
                  {
                    employee: {
                      id: uid("me"),
                      name: eName,
                      code: eCode || `E${employees.length + 100}`,
                      departmentId: eDept || undefined,
                      role: eRole,
                      active: true,
                    },
                  },
                  "Employee saved",
                ).then(() => { setEName(""); setECode(""); })
              }
            >
              Save
            </Button>
          </Panel>
          <DenseTable headers={["Code", "Name", "Department", "Role", "Active"]}>
            {employees.map((e) => (
              <DenseRow key={s(e.id)}>
                <td className={dtx}>{s(e.code)}</td>
                <td className={dtx}>{s(e.name)}</td>
                <td className={dtx}>{deptName(s(e.departmentId))}</td>
                <td className={dtx}>{s(e.role)}</td>
                <td className={dtx}>{e.active !== false ? <Badge tone="good">Active</Badge> : <Badge>Off</Badge>}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      ) : null}

      {tab === "manufacturers" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Add manufacturer">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Name"><Input value={mfName} onChange={(e) => setMfName(e.target.value)} /></Field>
              <Field label="Code"><Input value={mfCode} onChange={(e) => setMfCode(e.target.value)} /></Field>
              <Field label=" ">
                <label className="mt-6 inline-flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={mfSelf} onChange={(e) => setMfSelf(e.target.checked)} /> Self unit
                </label>
              </Field>
            </div>
            <Button
              type="button"
              className="mt-3"
              disabled={busy || !mfName.trim()}
              onClick={() =>
                exec(
                  "upsert_manufacturer",
                  { manufacturer: { id: uid("mf"), name: mfName, code: mfCode || mfName.slice(0, 3).toUpperCase(), self: mfSelf, active: true } },
                  "Manufacturer saved",
                ).then(() => { setMfName(""); setMfCode(""); setMfSelf(false); })
              }
            >
              Save
            </Button>
          </Panel>
          <DenseTable headers={["Code", "Name", "Self", "Active"]}>
            {manufacturers.map((m) => (
              <DenseRow key={s(m.id)}>
                <td className={dtx}>{s(m.code)}</td>
                <td className={dtx}>{s(m.name)}</td>
                <td className={dtx}>{m.self ? <Badge tone="good">Self</Badge> : "—"}</td>
                <td className={dtx}>{m.active !== false ? <Badge tone="good">Active</Badge> : <Badge>Off</Badge>}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      ) : null}

      {tab === "dustcol" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Dust collector type">
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Name"><Input value={dcName} onChange={(e) => setDcName(e.target.value)} /></Field>
              <Field label="Code"><Input value={dcCode} onChange={(e) => setDcCode(e.target.value)} /></Field>
            </div>
            <Button
              type="button"
              className="mt-3"
              disabled={busy || !dcName.trim()}
              onClick={() =>
                exec(
                  "upsert_dust_collector",
                  { dustCollector: { id: uid("dc"), name: dcName, code: dcCode || "DC", active: true } },
                  "Collector saved",
                ).then(() => { setDcName(""); setDcCode(""); })
              }
            >
              Save
            </Button>
          </Panel>
          <DenseTable headers={["Code", "Name", "Active"]}>
            {dustCollectors.map((d) => (
              <DenseRow key={s(d.id)}>
                <td className={dtx}>{s(d.code)}</td>
                <td className={dtx}>{s(d.name)}</td>
                <td className={dtx}>{d.active !== false ? <Badge tone="good">Active</Badge> : <Badge>Off</Badge>}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      ) : null}

      {tab === "rejalloc" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Rejection allocation (reason × manufacturer × dept)">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Reason">
                <Select value={raReason} onChange={(e) => setRaReason(e.target.value)}>
                  <option value="">Select</option>
                  {rejections.map((r) => <option key={s(r.id)} value={s(r.id)}>{s(r.name)}</option>)}
                </Select>
              </Field>
              <Field label="Manufacturer">
                <Select value={raMfr} onChange={(e) => setRaMfr(e.target.value)}>
                  <option value="">Select</option>
                  {manufacturers.map((m) => <option key={s(m.id)} value={s(m.id)}>{s(m.name)}</option>)}
                </Select>
              </Field>
              <Field label="Department">
                <Select value={raDept} onChange={(e) => setRaDept(e.target.value)}>
                  <option value="">Select</option>
                  {departments.map((d) => <option key={s(d.id)} value={s(d.id)}>{s(d.name)}</option>)}
                </Select>
              </Field>
            </div>
            <Button
              type="button"
              className="mt-3"
              disabled={busy || !raReason || !raMfr || !raDept}
              onClick={() =>
                exec(
                  "upsert_rejection_alloc",
                  { allocation: { id: uid("ra"), rejectionReasonId: raReason, manufacturerId: raMfr, departmentId: raDept } },
                  "Allocation saved",
                )
              }
            >
              Save allocation
            </Button>
          </Panel>
          <DenseTable headers={["Reason", "Manufacturer", "Department"]}>
            {rejAllocs.map((a) => (
              <DenseRow key={s(a.id)}>
                <td className={dtx}>{s(rejections.find((r) => r.id === a.rejectionReasonId)?.name)}</td>
                <td className={dtx}>{mfrName(s(a.manufacturerId))}</td>
                <td className={dtx}>{deptName(s(a.departmentId))}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      ) : null}

      {tab === "bagtypemap" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Bag type → manufacturer → default dept">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Bag type">
                <Select value={mapBt} onChange={(e) => setMapBt(e.target.value)}>
                  <option value="">Select</option>
                  {bagTypes.map((b) => <option key={s(b.id)} value={s(b.id)}>{s(b.name)}</option>)}
                </Select>
              </Field>
              <Field label="Manufacturer">
                <Select value={mapMfr} onChange={(e) => setMapMfr(e.target.value)}>
                  <option value="">Select</option>
                  {manufacturers.map((m) => <option key={s(m.id)} value={s(m.id)}>{s(m.name)}</option>)}
                </Select>
              </Field>
              <Field label="Department">
                <Select value={mapDept} onChange={(e) => setMapDept(e.target.value)}>
                  <option value="">Select</option>
                  {departments.map((d) => <option key={s(d.id)} value={s(d.id)}>{s(d.name)}</option>)}
                </Select>
              </Field>
            </div>
            <Button
              type="button"
              className="mt-3"
              disabled={busy || !mapBt || !mapMfr || !mapDept}
              onClick={() =>
                exec(
                  "upsert_bag_type_map",
                  { map: { id: uid("bd"), bagTypeId: mapBt, manufacturerId: mapMfr, departmentId: mapDept } },
                  "Map saved",
                )
              }
            >
              Save map
            </Button>
          </Panel>
          <DenseTable headers={["Bag type", "Manufacturer", "Department"]}>
            {bagTypeMaps.map((m) => (
              <DenseRow key={s(m.id)}>
                <td className={dtx}>{s(bagTypes.find((b) => b.id === m.bagTypeId)?.name)}</td>
                <td className={dtx}>{mfrName(s(m.manufacturerId))}</td>
                <td className={dtx}>{deptName(s(m.departmentId))}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      ) : null}

      {tab === "watch" ? (
        <div className="mt-4">
          <Panel title="Bag watch list">
            <DenseTable headers={["Bag", "Style", "Client", "Dept", "Exp del", "Notes"]}>
              {list(store, "bags")
                .filter((b) => b.watchList)
                .map((b) => (
                  <DenseRow key={s(b.id)}>
                    <td className={dtx}>{s(b.bagNo)}</td>
                    <td className={dtx}>{s(b.styleNo)}</td>
                    <td className={dtx}>{s(b.clientName)}</td>
                    <td className={dtx}>{deptName(s(b.departmentId))}</td>
                    <td className={dtd}>{s(b.expDelDate) || "—"}</td>
                    <td className={dtx}>{s(b.notes) || "—"}</td>
                  </DenseRow>
                ))}
            </DenseTable>
          </Panel>
        </div>
      ) : null}

      {tab === "reportsetup" ? (
        <div className="mt-4">
          <Panel title="Bag material report columns">
            <p className="mb-3 text-sm text-[var(--muted)]">Manufacturing reports use these columns for bag material and tree stock.</p>
            <div className="grid gap-2 sm:grid-cols-3">
              {BAG_REPORT_COLUMNS.map((column) => (
                <label key={column} className="flex items-center gap-2 text-sm text-[var(--ink)]">
                  <input
                    type="checkbox"
                    checked={reportColumns.includes(column)}
                    onChange={(event) => setReportColumns((prev) => event.target.checked ? [...prev, column] : prev.filter((item) => item !== column))}
                  />
                  {column}
                </label>
              ))}
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="Default report tunch">
                <Input type="number" step="0.01" value={reportTunch} onChange={(event) => setReportTunch(Number(event.target.value))} />
              </Field>
              <Field label="Lot tunch on print">
                <Select value={useEffectiveTunch ? "effective" : "book"} onChange={(event) => setUseEffectiveTunch(event.target.value === "effective")}>
                  <option value="effective">Effective tunch</option>
                  <option value="book">Book tunch</option>
                </Select>
              </Field>
            </div>
            <p className="mt-2 text-sm text-[var(--muted)]">Lot prints use this tunch when a lot has no tunch of its own.</p>
            <Button className="mt-3" disabled={busy} onClick={() => exec("save_mfg_report_setup", { columns: BAG_REPORT_COLUMNS.filter((column) => reportColumns.includes(column)), defaultTunch: reportTunch, useEffectiveTunch }, "Report setup saved")}>
              Save report setup
            </Button>
          </Panel>
        </div>
      ) : null}

      {tab === "jobopening" ? (
        <div className="mt-4 grid min-w-0 gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
          <Panel title="Job opening stock">
            <div className="grid gap-2">
              <Field label="Job number"><Input value={jobOpenNo} onChange={(event) => setJobOpenNo(event.target.value)} placeholder="JB-1001" /></Field>
              <Field label="Job">
                <Select value={jobOpenId} onChange={(event) => setJobOpenId(event.target.value)}>
                  <option value="">Select job</option>
                  {list(store, "jobMasters").map((job) => (
                    <option key={s(job.id)} value={s(job.id)}>{s(job.name)}</option>
                  ))}
                </Select>
              </Field>
              {!list(store, "jobMasters").length ? <p className="text-sm text-[var(--muted)]">No job master yet. Save a job on Production jobs, or enter the job number alone.</p> : null}
              <Field label="Gross wt"><Input type="number" step="0.001" value={jobOpenGross} onChange={(event) => setJobOpenGross(Number(event.target.value))} /></Field>
              <Field label="Net wt"><Input type="number" step="0.001" value={jobOpenNet} onChange={(event) => setJobOpenNet(Number(event.target.value))} /></Field>
              <Field label="Tunch"><Input type="number" step="0.01" value={jobOpenTunch} onChange={(event) => setJobOpenTunch(Number(event.target.value))} /></Field>
              <Field label="Stamp"><Input value={jobOpenStamp} onChange={(event) => setJobOpenStamp(event.target.value)} /></Field>
              <Field label="Site">
                <Select value={jobOpenSite} onChange={(event) => setJobOpenSite(event.target.value)}>
                  <option value="">Default site</option>
                  {list(store, "sites").map((site) => <option key={s(site.id)} value={s(site.name)}>{s(site.name)}</option>)}
                </Select>
              </Field>
              <Field label="Karigar or party"><Input value={jobOpenParty} onChange={(event) => setJobOpenParty(event.target.value)} /></Field>
              <Field label="Date"><Input type="date" value={jobOpenDate} onChange={(event) => setJobOpenDate(event.target.value)} /></Field>
              <Button
                type="button"
                disabled={busy || !jobOpenNo.trim()}
                onClick={() => exec("post_opening_stock", {
                  kind: "job",
                  jobNo: jobOpenNo,
                  jobId: jobOpenId,
                  name: list(store, "jobMasters").find((job) => s(job.id) === jobOpenId)?.name || jobOpenNo,
                  grossWt: jobOpenGross,
                  netWt: jobOpenNet,
                  tunch: jobOpenTunch,
                  stamp: jobOpenStamp,
                  site: jobOpenSite,
                  partyName: jobOpenParty,
                  date: jobOpenDate,
                }, "Job opening saved")}
              >
                Save job opening
              </Button>
            </div>
          </Panel>
          <div className="min-w-0 space-y-4">
            <Panel title="Job stock">
              <DenseTable headers={["Job no", "Job", "Party", "Net", "Fine", "Stamp", "Date", ""]}>
                {list(store, "openingStocks").filter((row) => s(row.kind) === "job").map((row) => (
                  <DenseRow key={s(row.id)}>
                    <td className={dtx}>{s(row.jobNo) || "—"}</td>
                    <td className={dtx}>{s(row.jobName) || s(row.name)}</td>
                    <td className={dtx}>{s(row.partyName) || "—"}</td>
                    <td className={dtd}>{num(row.netWt)}</td>
                    <td className={dtd}>{num(row.fineWt)}</td>
                    <td className={dtx}>{s(row.stamp) || "—"}</td>
                    <td className={dtd}>{s(row.date)}</td>
                    <td className={dtx}>
                      <Button type="button" variant="quiet" disabled={busy} onClick={() => { if (window.confirm(`Delete job opening ${s(row.jobNo)}?`)) void exec("delete_opening_stock", { id: s(row.id) }, "Job opening deleted"); }}>Delete</Button>
                    </td>
                  </DenseRow>
                ))}
              </DenseTable>
              {!list(store, "openingStocks").some((row) => s(row.kind) === "job") ? <Empty>No job opening stock yet. Save a job number and weight on the left.</Empty> : null}
            </Panel>
            <Panel title="Job number wise">
              <DenseTable headers={["Job no", "Entries", "Net", "Fine"]}>
                {Object.values(list(store, "openingStocks").filter((row) => s(row.kind) === "job").reduce<Record<string, { jobNo: string; count: number; net: number; fine: number }>>((acc, row) => {
                  const jobNo = s(row.jobNo) || s(row.name) || "—";
                  acc[jobNo] = acc[jobNo] || { jobNo, count: 0, net: 0, fine: 0 };
                  acc[jobNo].count += 1;
                  acc[jobNo].net += n(row.netWt);
                  acc[jobNo].fine += n(row.fineWt);
                  return acc;
                }, {})).map((row) => (
                  <DenseRow key={row.jobNo}>
                    <td className={dtx}>{row.jobNo}</td>
                    <td className={dtd}>{row.count}</td>
                    <td className={dtd}>{num(row.net)}</td>
                    <td className={dtd}>{num(row.fine)}</td>
                  </DenseRow>
                ))}
              </DenseTable>
              {!list(store, "openingStocks").some((row) => s(row.kind) === "job") ? <Empty>Job number wise totals appear after the first job opening is saved.</Empty> : null}
            </Panel>
          </div>
        </div>
      ) : null}

      {tab === "labour" ? <div className="mt-4"><MasterLabourDesk store={store} busy={busy} exec={exec} /></div> : null}
      {tab === "alloy" ? <div className="mt-4"><MasterAlloyDesk store={store} busy={busy} exec={exec} /></div> : null}
      {tab === "sites" ? <div className="mt-4"><MasterSiteDesk store={store} busy={busy} exec={exec} /></div> : null}
      {tab === "pay" ? <div className="mt-4"><MasterPayDesk store={store} busy={busy} exec={exec} /></div> : null}

      {tab === "deptwhere" ? (
        <div className="mt-4">
          <Panel title="Department what is where">
            <DenseTable headers={["Department", "Seq", "Open bags", "Gross wt", "Employees"]}>
              {departments.map((d) => {
                const bags = list(store, "bags").filter((b) => b.departmentId === d.id && s(b.status) !== "done");
                const emps = employees.filter((e) => e.departmentId === d.id);
                return (
                  <DenseRow key={s(d.id)}>
                    <td className={dtx}>{s(d.name)}</td>
                    <td className={dtd}>{n(d.sequence)}</td>
                    <td className={dtd}>{bags.length}</td>
                    <td className={dtd}>{num(bags.reduce((a, b) => a + n(b.grossWt), 0))}</td>
                    <td className={dtx}>{emps.map((e) => s(e.name)).join(", ") || "—"}</td>
                  </DenseRow>
                );
              })}
            </DenseTable>
          </Panel>
        </div>
      ) : null}
    </div>
  );
}

export default function MfgMastersPage() {
  return (
    <Suspense fallback={<Empty>Loading masters…</Empty>}>
      <MfgMastersInner />
    </Suspense>
  );
}
