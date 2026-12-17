"use client";

import { useState } from "react";
import { list, n, s } from "@/lib/ext";
import { todayISO } from "@/lib/money";
import { Button, Empty, Field, Input, Panel, Select } from "@/components/ui";
import { DenseRow, DenseTable, dtd, dtx, num } from "@/components/mfg-desk";

type Exec = (action: string, payload: Record<string, unknown>, ok?: string) => unknown;

export function MasterLabourDesk({ store, busy, exec }: { store: unknown; busy: boolean; exec: Exec }) {
  const labourRates = list(store, "labourRates");
  const [partyName, setPartyName] = useState("");
  const [itemName, setItemName] = useState("");
  const [stamp, setStamp] = useState("22K");
  const [labour, setLabour] = useState(12);
  const [wastage, setWastage] = useState(2);
  const [weightFrom, setWeightFrom] = useState(0);
  const [weightTo, setWeightTo] = useState(50);

  return (
    <Panel title="Labour and wastage">
      <div className="mb-3 grid gap-2 sm:grid-cols-2">
        <Field label="Party"><Input value={partyName} onChange={(e) => setPartyName(e.target.value)} /></Field>
        <Field label="Item"><Input value={itemName} onChange={(e) => setItemName(e.target.value)} /></Field>
        <Field label="Stamp"><Input value={stamp} onChange={(e) => setStamp(e.target.value)} /></Field>
        <Field label="Labour"><Input type="number" step="0.01" value={labour} onChange={(e) => setLabour(Number(e.target.value))} /></Field>
        <Field label="Wastage %"><Input type="number" step="0.01" value={wastage} onChange={(e) => setWastage(Number(e.target.value))} /></Field>
        <Field label="Weight from"><Input type="number" step="0.001" value={weightFrom} onChange={(e) => setWeightFrom(Number(e.target.value))} /></Field>
        <Field label="Weight to"><Input type="number" step="0.001" value={weightTo} onChange={(e) => setWeightTo(Number(e.target.value))} /></Field>
      </div>
      <Button disabled={busy} onClick={() => exec("save_labour_depth", { partyName, itemName, stamp, labour, wastage, weightFrom, weightTo, upon: "weight" }, "Labour rate saved")}>Save rate</Button>
      <div className="mt-3">
        {labourRates.length === 0 ? <Empty>Save labour and wastage for a party, item, stamp, and weight range.</Empty> : (
          <DenseTable headers={["Party", "Item", "Stamp", "From", "To", "Labour", "Wastage"]}>
            {labourRates.map((row) => (
              <DenseRow key={s(row.id)}>
                <td className={dtx}>{s(row.partyName) || "none"}</td>
                <td className={dtx}>{s(row.itemName) || "none"}</td>
                <td className={dtx}>{s(row.stamp) || "none"}</td>
                <td className={dtd}>{num(n(row.weightFrom), 3)}</td>
                <td className={dtd}>{n(row.weightTo) ? num(n(row.weightTo), 3) : "Any"}</td>
                <td className={dtd}>{num(n(row.labour), 2)}</td>
                <td className={dtd}>{num(n(row.wastage), 2)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        )}
      </div>
    </Panel>
  );
}

export function MasterAlloyDesk({ store, busy, exec }: { store: unknown; busy: boolean; exec: Exec }) {
  const alloys = list(store, "alloys");
  const [alloyName, setAlloyName] = useState("Copper");
  const [alloyName2, setAlloyName2] = useState("Silver");
  const [alloyName3, setAlloyName3] = useState("Zinc");
  const [alloyName4, setAlloyName4] = useState("");
  const [percent, setPercent] = useState(6);
  const [percent2, setPercent2] = useState(2);
  const [percent3, setPercent3] = useState(0.4);
  const [percent4, setPercent4] = useState(0);
  const [tunchFrom, setTunchFrom] = useState(91);
  const [tunchTo, setTunchTo] = useState(92);

  return (
    <Panel title="Alloy chart">
      <div className="mb-3 grid gap-2 sm:grid-cols-2">
        <Field label="Tunch from"><Input type="number" step="0.1" value={tunchFrom} onChange={(e) => setTunchFrom(Number(e.target.value))} /></Field>
        <Field label="Tunch to"><Input type="number" step="0.1" value={tunchTo} onChange={(e) => setTunchTo(Number(e.target.value))} /></Field>
        <Field label="Alloy 1"><Input value={alloyName} onChange={(e) => setAlloyName(e.target.value)} /></Field>
        <Field label="%"><Input type="number" step="0.01" value={percent} onChange={(e) => setPercent(Number(e.target.value))} /></Field>
        <Field label="Alloy 2"><Input value={alloyName2} onChange={(e) => setAlloyName2(e.target.value)} /></Field>
        <Field label="%"><Input type="number" step="0.01" value={percent2} onChange={(e) => setPercent2(Number(e.target.value))} /></Field>
        <Field label="Alloy 3"><Input value={alloyName3} onChange={(e) => setAlloyName3(e.target.value)} /></Field>
        <Field label="%"><Input type="number" step="0.01" value={percent3} onChange={(e) => setPercent3(Number(e.target.value))} /></Field>
        <Field label="Alloy 4"><Input value={alloyName4} onChange={(e) => setAlloyName4(e.target.value)} /></Field>
        <Field label="%"><Input type="number" step="0.01" value={percent4} onChange={(e) => setPercent4(Number(e.target.value))} /></Field>
      </div>
      <Button disabled={busy || !alloyName.trim()} onClick={() => exec("save_alloy_mix", { tunchFrom, tunchTo, alloyName, percent, alloyName2, percent2, alloyName3, percent3, alloyName4, percent4 }, "Alloy row saved")}>Save alloy row</Button>
      <div className="mt-3">
        {alloys.length === 0 ? <Empty>Save an alloy mix for a tunch range.</Empty> : (
          <DenseTable headers={["Tunch", "1", "2", "3", "4"]}>
            {alloys.map((row) => (
              <DenseRow key={s(row.id)}>
                <td className={dtx}>{num(n(row.tunchFrom), 1)} to {num(n(row.tunchTo), 1)}</td>
                <td className={dtx}>{s(row.alloyName)} {num(n(row.percent), 2)}</td>
                <td className={dtx}>{s(row.alloyName2)} {num(n(row.percent2), 2)}</td>
                <td className={dtx}>{s(row.alloyName3) || "none"} {num(n(row.percent3), 2)}</td>
                <td className={dtx}>{s(row.alloyName4) || "none"} {num(n(row.percent4), 2)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        )}
      </div>
    </Panel>
  );
}

export function MasterSiteDesk({ store, busy, exec }: { store: unknown; busy: boolean; exec: Exec }) {
  const sites = list(store, "sites");
  const branches = list(store, "branches");
  const [siteName, setSiteName] = useState("");
  const [branchName, setBranchName] = useState("");
  const [branchCity, setBranchCity] = useState("");
  const [editSiteId, setEditSiteId] = useState("");
  const [mergeSiteId, setMergeSiteId] = useState("");

  return (
    <Panel title="Sites and branches">
      <div className="mb-3 grid gap-2 sm:grid-cols-2">
        <Field label="Site"><Input value={siteName} onChange={(e) => setSiteName(e.target.value)} /></Field>
        <div className="flex items-end"><Button disabled={busy || !siteName.trim()} onClick={() => exec("save_site", { name: siteName, kind: "site" }, "Site saved")}>Save site</Button></div>
        <Field label="Branch"><Input value={branchName} onChange={(e) => setBranchName(e.target.value)} /></Field>
        <Field label="City"><Input value={branchCity} onChange={(e) => setBranchCity(e.target.value)} /></Field>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy || !branchName.trim()} onClick={() => exec("save_branch", { name: branchName, city: branchCity }, "Branch saved")}>Save branch</Button>
        <Button type="button" variant="ghost" disabled={busy || !editSiteId} onClick={() => exec("update_master", { kind: "site", id: editSiteId, name: siteName }, "Site updated")}>Update site</Button>
        <Button type="button" variant="ghost" disabled={busy || !editSiteId} onClick={() => exec("delete_master", { kind: "site", id: editSiteId }, "Site deleted")}>Delete site</Button>
        <Select value={mergeSiteId} onChange={(e) => setMergeSiteId(e.target.value)}>
          <option value="">Merge into</option>
          {sites.map((site) => <option key={s(site.id)} value={s(site.id)}>{s(site.name)}</option>)}
        </Select>
        <Button type="button" variant="ghost" disabled={busy || !editSiteId || !mergeSiteId} onClick={() => exec("merge_master", { kind: "site", id: editSiteId, intoId: mergeSiteId }, "Sites merged")}>Merge site</Button>
      </div>
      <div className="mt-3">
        {sites.length === 0 ? <Empty>Save a site before stock is transferred.</Empty> : (
          <DenseTable headers={["Site", "Kind", "Branch"]}>
            {sites.map((site) => (
              <DenseRow key={s(site.id)} selected={s(site.id) === editSiteId} onClick={() => { setEditSiteId(s(site.id)); setSiteName(s(site.name)); }}>
                <td className={dtx}>{s(site.name)}</td>
                <td className={dtx}>{s(site.kind)}</td>
                <td className={dtx}>{s(branches.find((branch) => branch.id === site.branchId)?.name, "none")}</td>
              </DenseRow>
            ))}
          </DenseTable>
        )}
      </div>
      <div className="mt-3">
        <DenseTable headers={["Branch", "City"]}>
          {branches.map((branch) => (
            <DenseRow key={s(branch.id)}>
              <td className={dtx}>{s(branch.name)}</td>
              <td className={dtx}>{s(branch.city) || "none"}</td>
            </DenseRow>
          ))}
        </DenseTable>
      </div>
    </Panel>
  );
}

export function MasterPayDesk({ store, busy, exec }: { store: unknown; busy: boolean; exec: Exec }) {
  const holidays = list(store, "holidays");
  const salaries = list(store, "salarySheets");
  const [holidayDate, setHolidayDate] = useState(todayISO());
  const [holidayName, setHolidayName] = useState("");
  const [salaryMonth, setSalaryMonth] = useState(todayISO().slice(0, 7));
  const [dailyRate, setDailyRate] = useState(500);

  return (
    <Panel title="Holidays and salary">
      <div className="mb-3 grid gap-2 sm:grid-cols-2">
        <Field label="Holiday date"><Input type="date" value={holidayDate} onChange={(e) => setHolidayDate(e.target.value)} /></Field>
        <Field label="Holiday"><Input value={holidayName} onChange={(e) => setHolidayName(e.target.value)} /></Field>
        <div className="flex items-end"><Button disabled={busy || !holidayName.trim()} onClick={() => exec("save_holiday", { date: holidayDate, name: holidayName }, "Holiday saved")}>Save holiday</Button></div>
        <Field label="Salary month"><Input type="month" value={salaryMonth} onChange={(e) => setSalaryMonth(e.target.value)} /></Field>
        <Field label="Daily rate"><Input type="number" value={dailyRate} onChange={(e) => setDailyRate(Number(e.target.value))} /></Field>
      </div>
      <Button disabled={busy} onClick={() => exec("make_salary_sheet", { month: salaryMonth, dailyRate }, "Salary sheet made")}>Make salary sheet</Button>
      <div className="mt-3">
        {holidays.length === 0 ? <Empty>Save a holiday before the salary sheet uses it.</Empty> : (
          <DenseTable headers={["Date", "Holiday"]}>
            {holidays.map((row) => <DenseRow key={s(row.id)}><td className={dtx}>{s(row.date)}</td><td className={dtx}>{s(row.name)}</td></DenseRow>)}
          </DenseTable>
        )}
      </div>
      <div className="mt-3">
        {salaries.length === 0 ? <Empty>Make a salary sheet for the month. Print it on Reports.</Empty> : (
          <DenseTable headers={["Employee", "Month", "Days", "Holidays", "Net"]}>
            {salaries.map((row) => (
              <DenseRow key={s(row.id)}>
                <td className={dtx}>{s(row.employeeName)}</td>
                <td className={dtx}>{s(row.month)}</td>
                <td className={dtd}>{n(row.daysPresent)}</td>
                <td className={dtd}>{n(row.holidayDays)}</td>
                <td className={dtd}>{num(n(row.netPay), 2)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        )}
      </div>
    </Panel>
  );
}
