"use client";

import { useState } from "react";
import { list, n, s } from "@/lib/ext";
import { todayISO } from "@/lib/money";
import { exportCsv } from "@/lib/export";
import { Button, Empty, Field, Input, Panel, Select } from "@/components/ui";
import { Tabs } from "@/components/desk";
import { DenseRow, DenseTable, dtd, dtx } from "@/components/mfg-desk";
import { ShopDesk } from "@/components/ShopDesk";

type View = "year" | "transfer" | "stream" | "close" | "hisab" | "reports" | "mail" | "data" | "shop";

const VIEWS: { id: View; label: string }[] = [
  { id: "year", label: "Year" },
  { id: "transfer", label: "Transfer" },
  { id: "stream", label: "Streamline" },
  { id: "close", label: "Close accounts" },
  { id: "hisab", label: "Hisab final" },
  { id: "reports", label: "Reports" },
  { id: "mail", label: "Mail and mobile" },
  { id: "data", label: "Data" },
  { id: "shop", label: "Shop" },
];

export function OwnerTools({
  store,
  busy,
  exec,
}: {
  store: unknown;
  busy: boolean;
  exec: (action: string, payload: Record<string, unknown>, ok?: string) => unknown;
}) {
  const [view, setView] = useState<View>("year");
  const settings = (store as { settings?: Record<string, unknown> })?.settings || {};
  const [closeYear, setCloseYear] = useState(String(settings.fyFrom || todayISO()).slice(0, 4));
  const [fyFrom, setFyFrom] = useState(s(settings.fyFrom, "2026-04-01"));
  const [fyTo, setFyTo] = useState(s(settings.fyTo, "2027-03-31"));
  const [book, setBook] = useState("");
  const [tagPrefix, setTagPrefix] = useState(s(settings.tagPrefix, "TG"));
  const [tagNext, setTagNext] = useState(n(settings.tagNextNo) || 1);
  const [partyId, setPartyId] = useState("");
  const [caption, setCaption] = useState("Sale and outstanding");
  const [fromDate, setFromDate] = useState(`${todayISO().slice(0, 8)}01`);
  const [toDate, setToDate] = useState(todayISO());
  const [reportId, setReportId] = useState("");
  const [mailParty, setMailParty] = useState("");
  const [mailDoc, setMailDoc] = useState("Ledger");
  const [mailEmail, setMailEmail] = useState("");
  const [mailId, setMailId] = useState("");
  const [seriesKind, setSeriesKind] = useState("sale");
  const [backupName, setBackupName] = useState("");
  const [transferName, setTransferName] = useState("");
  const [branchId, setBranchId] = useState("");
  const [benchKey, setBenchKey] = useState("gstDocs");

  const parties = list(store, "accountParties");
  const yearCloses = list(store, "yearCloses");
  const runs = list(store, "ownerRuns");
  const transfers = list(store, "transferFiles");
  const duplicates = list(store, "duplicateStudded");
  const billwise = list(store, "billwiseRows");
  const cards = list(store, "jobCards");
  const reports = list(store, "reportSaves");
  const mails = list(store, "mailRequirements");
  const mobiles = list(store, "mobileTransfers");
  const backups = list(store, "backupFiles");
  const compares = list(store, "dataCompares");
  const dataIds = list(store, "dataIds");
  const branches = list(store, "branches");
  const series = list(store, "voucherSeries");
  const closedParties = parties.filter((party) => party.closed === true);
  const openHisab = cards.filter((card) => card.hisabClosed !== true);
  const zeroHisab = openHisab.filter((card) => n(card.balanceWt) <= 0.009);

  return (
    <div className="mt-4 min-w-0 space-y-4">
      <Panel title="Owner tools">
        <p className="mb-3 text-sm text-[var(--muted)]">
          Year, transfer, streamline, close account, hisab final, report save, mail, mobile transfer, and data checks stay on Login. Daily posting stays on the working desk.
        </p>
        <Tabs tabs={VIEWS} value={view} onChange={setView} />
      </Panel>

      {view === "year" && (
        <div className="grid min-w-0 gap-4 xl:grid-cols-2">
          <Panel title="Close year and refresh">
            <p className="mb-3 text-sm text-[var(--muted)]">Closed years {((settings.closedYears as string[]) || []).join(", ") || "none"}. Working year {s(settings.fyFrom, "2026-04-01")} to {s(settings.fyTo, "2027-03-31")}.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Close year"><Input value={closeYear} onChange={(e) => setCloseYear(e.target.value)} /></Field>
              <div className="flex items-end"><Button disabled={busy} onClick={() => exec("close_year", { year: closeYear }, "Year closed")}>Close year</Button></div>
            </div>
            <Button className="mt-3" variant="ghost" disabled={busy} onClick={() => exec("refresh_year", {}, "Year balances refreshed")}>Refresh balances</Button>
            <div className="mt-3">
              {yearCloses.length === 0 ? <Empty>No year is closed yet.</Empty> : (
                <DenseTable headers={["Year", "Closed at"]} compact>
                  {yearCloses.map((row) => (
                    <DenseRow key={s(row.id)}>
                      <td className={dtx}>{s(row.year)}</td>
                      <td className={dtx}>{s(row.closedAt).slice(0, 19).replace("T", " ")}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
              )}
            </div>
          </Panel>
          <Panel title="Change year">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Year start"><Input type="date" value={fyFrom} onChange={(e) => setFyFrom(e.target.value)} /></Field>
              <Field label="Year end"><Input type="date" value={fyTo} onChange={(e) => setFyTo(e.target.value)} /></Field>
            </div>
            <Button className="mt-3" disabled={busy} onClick={() => exec("change_year", { fyFrom, fyTo }, "Working year changed")}>Change year</Button>
          </Panel>
        </div>
      )}

      {view === "transfer" && (
        <div className="grid min-w-0 gap-4 xl:grid-cols-2">
          <Panel title="Transfer registers">
            <p className="mb-3 text-sm text-[var(--muted)]">Writes GST, vouchers, tags, girvi, bullion, cash sale, and party rows to a transfer file.</p>
            <Button disabled={busy} onClick={() => exec("transfer_data", {}, "Transfer file saved")}>Save transfer</Button>
            <Button className="mt-2" variant="ghost" disabled={busy} onClick={() => exec("transfer_to_books", {}, "Books transfer checked")}>Transfer to books</Button>
            <div className="mt-3">
              {transfers.length === 0 ? <Empty>No transfer file yet.</Empty> : (
                <DenseTable headers={["File", "Registers"]} compact>
                  {transfers.map((row) => (
                    <DenseRow key={s(row.id)} onClick={() => setTransferName(s(row.name))}>
                      <td className={dtx}>{s(row.name)}</td>
                      <td className={dtx}>{Array.isArray(row.collections) ? row.collections.join(", ") : ""}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
              )}
            </div>
          </Panel>
          <Panel title="Import transfer">
            <Field label="Transfer file"><Input value={transferName} onChange={(e) => setTransferName(e.target.value)} /></Field>
            <Button className="mt-3" disabled={busy || !transferName} onClick={() => exec("import_transfer", { name: transferName }, "Transfer imported")}>Import transfer</Button>
          </Panel>
        </div>
      )}

      {view === "stream" && (
        <div className="grid min-w-0 gap-4 xl:grid-cols-2">
          <Panel title="Tag prefix and streamline">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Tag prefix"><Input value={tagPrefix} onChange={(e) => setTagPrefix(e.target.value)} /></Field>
              <Field label="Next tag number"><Input type="number" value={tagNext} onChange={(e) => setTagNext(Number(e.target.value))} /></Field>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button disabled={busy} onClick={() => exec("save_tag_prefix", { prefix: tagPrefix, nextNo: tagNext }, "Tag prefix saved")}>Save tag prefix</Button>
              <Button variant="ghost" disabled={busy} onClick={() => exec("streamline_tags", {}, "Tags streamlined")}>Streamline tags</Button>
              <Button variant="ghost" disabled={busy} onClick={() => exec("apply_tag_std_wt", {}, "Tag standard weight saved")}>Set tag standard weight</Button>
              <Button variant="ghost" disabled={busy} onClick={() => exec("find_duplicate_studded", {}, "Duplicate studded details checked")}>Find duplicate studded details</Button>
            </div>
            <div className="mt-3">
              {duplicates.length === 0 ? <Empty>Run the duplicate check to list repeated tag, RFID, or hallmark values.</Empty> : (
                <DenseTable headers={["Kind", "Value", "Rows"]} compact>
                  {duplicates.map((row) => (
                    <DenseRow key={s(row.id)}>
                      <td className={dtx}>{s(row.key)}</td>
                      <td className={dtx}>{s(row.value)}</td>
                      <td className={dtx}>{s(row.tags)}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
              )}
            </div>
          </Panel>
          <Panel title="Numbers, bills, and rates">
            <div className="flex flex-wrap gap-2">
              <Button variant="ghost" disabled={busy} onClick={() => exec("streamline_girvi", {}, "Girvi numbers streamlined")}>Streamline girvi</Button>
              <Button variant="ghost" disabled={busy} onClick={() => exec("streamline_bullion", {}, "Bullion numbers streamlined")}>Streamline bullion</Button>
              <Button variant="ghost" disabled={busy} onClick={() => exec("rebuild_billwise", {}, "Billwise balance rebuilt")}>Rebuild billwise balance</Button>
              <Button variant="ghost" disabled={busy} onClick={() => exec("streamline_issue_rates", {}, "Issue rates streamlined")}>Streamline issue rates</Button>
              <Button variant="ghost" disabled={busy} onClick={() => exec("streamline_cash_sales", {}, "Cash sales streamlined")}>Streamline cash sales</Button>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="Series for max bill number">
                <Select value={seriesKind} onChange={(e) => setSeriesKind(e.target.value)}>
                  {series.map((row) => <option key={s(row.id)} value={s(row.kind)}>{s(row.kind)}</option>)}
                </Select>
              </Field>
              <div className="flex items-end"><Button disabled={busy} onClick={() => exec("repair_max_billno", { kind: seriesKind }, "Max bill number repaired")}>Repair max bill number</Button></div>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="Girvi branch">
                <Select value={branchId} onChange={(e) => setBranchId(e.target.value)}>
                  <option value="">First branch</option>
                  {branches.map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.name)}</option>)}
                </Select>
              </Field>
              <div className="flex items-end"><Button variant="ghost" disabled={busy} onClick={() => exec("streamline_girvi_branch", { branchId }, "Girvi branch assigned")}>Assign girvi branch</Button></div>
            </div>
            <Field label="Voucher book">
              <Select value={book} onChange={(e) => setBook(e.target.value)}>
                <option value="">All books</option>
                <option value="cash">Cash</option>
                <option value="bank">Bank</option>
                <option value="journal">Journal</option>
                <option value="metal">Metal</option>
              </Select>
            </Field>
            <Button className="mt-3" variant="ghost" disabled={busy} onClick={() => exec("renumber_vouchers", { book }, "Vouchers renumbered")}>Renumber vouchers</Button>
            <div className="mt-3">
              {billwise.length === 0 ? <Empty>Billwise rows appear after the billwise rebuild.</Empty> : (
                <DenseTable headers={["Bill", "Party", "Kind", "Unpaid", "Date"]} compact>
                  {billwise.slice(0, 50).map((row) => (
                    <DenseRow key={s(row.id)}>
                      <td className={dtx}>{s(row.number)}</td>
                      <td className={dtx}>{s(row.partyName)}</td>
                      <td className={dtx}>{s(row.kind)}</td>
                      <td className={dtd}>{n(row.unpaid).toFixed(2)}</td>
                      <td className={dtx}>{s(row.date)}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
              )}
            </div>
          </Panel>
        </div>
      )}

      {view === "close" && (
        <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <Panel title="Closed accounts">
            {closedParties.length === 0 ? <Empty>No account is closed. A party with zero amount and zero fine can be closed.</Empty> : (
              <DenseTable headers={["Party", "Amount", "Gold", "Silver"]}>
                {closedParties.map((party) => (
                  <DenseRow key={s(party.id)}>
                    <td className={dtx}>{s(party.name)}</td>
                    <td className={dtd}>{n(party.amountDue).toFixed(2)}</td>
                    <td className={dtd}>{n(party.fineGold).toFixed(3)}</td>
                    <td className={dtd}>{n(party.fineSilver).toFixed(3)}</td>
                  </DenseRow>
                ))}
              </DenseTable>
            )}
          </Panel>
          <Panel title="Close account">
            <Field label="Party">
              <Select value={partyId} onChange={(e) => setPartyId(e.target.value)}>
                <option value="">Choose party</option>
                {parties.filter((party) => party.closed !== true).map((party) => (
                  <option key={s(party.id)} value={s(party.id)}>{s(party.name)} · {n(party.amountDue).toFixed(2)}</option>
                ))}
              </Select>
            </Field>
            <Button className="mt-3" disabled={busy || !partyId} onClick={() => exec("close_account", { partyId }, "Account closed")}>Close account</Button>
          </Panel>
        </div>
      )}

      {view === "hisab" && (
        <Panel title="Hisab final">
          <p className="mb-3 text-sm text-[var(--muted)]">Closes every open job card whose balance is already zero. A card with metal still with the karigar stays open. Daily hisab close stays on Production jobs.</p>
          <p className="text-sm">Open hisab {openHisab.length} · Ready to close {zeroHisab.length}</p>
          <Button className="mt-3" disabled={busy || zeroHisab.length === 0} onClick={() => exec("hisab_final", {}, "Hisab final saved")}>Close ready hisab</Button>
          <div className="mt-3">
            {openHisab.length === 0 ? <Empty>No open hisab.</Empty> : (
              <DenseTable headers={["Job", "Karigar", "Balance", "Status"]} compact>
                {openHisab.slice(0, 50).map((card) => (
                  <DenseRow key={s(card.id)}>
                    <td className={dtx}>{s(card.jobNo)}</td>
                    <td className={dtx}>{s(card.karigarName)}</td>
                    <td className={dtd}>{n(card.balanceWt).toFixed(3)}</td>
                    <td className={dtx}>{s(card.status)}</td>
                  </DenseRow>
                ))}
              </DenseTable>
            )}
          </div>
        </Panel>
      )}

      {view === "reports" && (
        <div className="grid min-w-0 gap-4 xl:grid-cols-2">
          <Panel title="Save report">
            <div className="grid gap-3">
              <Field label="Caption"><Input value={caption} onChange={(e) => setCaption(e.target.value)} /></Field>
              <Field label="From"><Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} /></Field>
              <Field label="To"><Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} /></Field>
              <Button disabled={busy} onClick={() => exec("save_report_snapshot", { caption, fromDate, toDate }, "Report saved")}>Save report</Button>
            </div>
          </Panel>
          <Panel title="Verify saved report">
            <Field label="Saved report">
              <Select value={reportId} onChange={(e) => setReportId(e.target.value)}>
                <option value="">Choose report</option>
                {reports.map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.caption)} · {s(row.fromDate)}</option>)}
              </Select>
            </Field>
            <Button className="mt-3" disabled={busy || !reportId} onClick={() => exec("verify_report_snapshot", { id: reportId }, "Report verified")}>Verify report</Button>
            <div className="mt-3">
              {reports.length === 0 ? <Empty>Save a report before verify.</Empty> : (
                <DenseTable headers={["Caption", "Sales", "Total", "Outstanding", "Check"]} compact>
                  {reports.map((row) => (
                    <DenseRow key={s(row.id)}>
                      <td className={dtx}>{s(row.caption)}</td>
                      <td className={dtd}>{n(row.saleCount)}</td>
                      <td className={dtd}>{n(row.saleTotal).toFixed(2)}</td>
                      <td className={dtd}>{n(row.outstanding).toFixed(2)}</td>
                      <td className={dtx}>{row.verified === true ? "Match" : s(row.verifyNote, "Not checked")}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
              )}
            </div>
          </Panel>
        </div>
      )}

      {view === "mail" && (
        <div className="grid min-w-0 gap-4 xl:grid-cols-2">
          <Panel title="Mail requirement">
            <div className="grid gap-3">
              <Field label="Party"><Input value={mailParty} onChange={(e) => setMailParty(e.target.value)} /></Field>
              <Field label="Document"><Input value={mailDoc} onChange={(e) => setMailDoc(e.target.value)} /></Field>
              <Field label="Email"><Input value={mailEmail} onChange={(e) => setMailEmail(e.target.value)} /></Field>
              <Button disabled={busy} onClick={() => exec("save_mail_requirement", { partyName: mailParty, document: mailDoc, email: mailEmail, date: todayISO() }, "Mail requirement saved")}>Save mail requirement</Button>
            </div>
            <div className="mt-3">
              <Field label="Open requirement">
                <Select value={mailId} onChange={(e) => setMailId(e.target.value)}>
                  <option value="">Choose requirement</option>
                  {mails.filter((row) => s(row.status) === "open").map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.partyName)} · {s(row.document)}</option>)}
                </Select>
              </Field>
              <Button className="mt-3" variant="ghost" disabled={busy || !mailId} onClick={() => exec("mark_mail_sent", { id: mailId }, "Mail marked sent")}>Mark sent</Button>
            </div>
            <div className="mt-3">
              {mails.length === 0 ? <Empty>No mail requirement yet.</Empty> : (
                <DenseTable headers={["Party", "Document", "Email", "Status"]} compact>
                  {mails.map((row) => (
                    <DenseRow key={s(row.id)}>
                      <td className={dtx}>{s(row.partyName)}</td>
                      <td className={dtx}>{s(row.document)}</td>
                      <td className={dtx}>{s(row.email)}</td>
                      <td className={dtx}>{s(row.status)}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
              )}
            </div>
          </Panel>
          <Panel title="Mobile transfer">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="From"><Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} /></Field>
              <Field label="To"><Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} /></Field>
            </div>
            <Button className="mt-3" disabled={busy} onClick={() => exec("mobile_transfer", { fromDate, toDate }, "Mobile transfer saved")}>Save mobile transfer</Button>
            <div className="mt-3">
              {mobiles.length === 0 ? <Empty>No mobile transfer yet.</Empty> : (
                <DenseTable headers={["No", "From", "To", "Bills", "Amount"]} compact>
                  {mobiles.map((row) => (
                    <DenseRow key={s(row.id)}>
                      <td className={dtx}>{s(row.number)}</td>
                      <td className={dtx}>{s(row.fromDate)}</td>
                      <td className={dtx}>{s(row.toDate)}</td>
                      <td className={dtd}>{n(row.billCount)}</td>
                      <td className={dtd}>{n(row.amount).toFixed(2)}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
              )}
            </div>
          </Panel>
        </div>
      )}

      {view === "shop" && <ShopDesk store={store} busy={busy} exec={exec} />}

      {view === "data" && (
        <div className="grid min-w-0 gap-4 xl:grid-cols-2">
          <Panel title="Work bench and data ids">
            <Field label="Collection">
              <Select value={benchKey} onChange={(e) => setBenchKey(e.target.value)}>
                {["gstDocs", "accountParties", "accountVouchers", "stockTags", "girviPledges", "bullionEntries", "jobCards", "bags"].map((key) => (
                  <option key={key} value={key}>{key}</option>
                ))}
              </Select>
            </Field>
            <p className="mt-2 text-sm">{list(store, benchKey).length} rows in {benchKey}.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                variant="ghost"
                onClick={() => {
                  const rows = list(store, benchKey);
                  const headers = rows[0] ? Object.keys(rows[0]).slice(0, 8) : ["id"];
                  exportCsv(`${benchKey}.csv`, headers, rows.map((row) => headers.map((header) => s(row[header]))));
                }}
              >
                Export work bench
              </Button>
              <Button disabled={busy} onClick={() => exec("list_data_ids", {}, "Data id list saved")}>List data ids</Button>
            </div>
            <div className="mt-3">
              {dataIds.length === 0 ? <Empty>List data ids to see each collection count and sample ids.</Empty> : (
                <DenseTable headers={["Collection", "Count", "Sample ids"]} compact>
                  {dataIds.slice(0, 50).map((row) => (
                    <DenseRow key={s(row.collection)}>
                      <td className={dtx}>{s(row.collection)}</td>
                      <td className={dtd}>{n(row.count)}</td>
                      <td className={dtx}>{s(row.sample) || "—"}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
              )}
            </div>
          </Panel>
          <Panel title="Compare data">
            <Field label="Backup file">
              <Select value={backupName} onChange={(e) => setBackupName(e.target.value)}>
                <option value="">Choose backup</option>
                {backups.map((row) => <option key={s(row.id)} value={s(row.name)}>{s(row.name)}</option>)}
              </Select>
            </Field>
            <Button className="mt-3" disabled={busy || !backupName} onClick={() => exec("compare_backup", { name: backupName }, "Backup compared")}>Compare data</Button>
            <div className="mt-3">
              {compares.length === 0 ? <Empty>Make a backup on the Shop view, then compare it here.</Empty> : (
                <DenseTable headers={["Backup", "Match", "Differ", "When"]} compact>
                  {compares.map((row) => (
                    <DenseRow key={s(row.id)}>
                      <td className={dtx}>{s(row.backupName)}</td>
                      <td className={dtd}>{n(row.matched)}</td>
                      <td className={dtd}>{n(row.differed)}</td>
                      <td className={dtx}>{s(row.at).slice(0, 19).replace("T", " ")}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
              )}
            </div>
          </Panel>
        </div>
      )}

      <Panel title="Owner tool log">
        {runs.length === 0 ? <Empty>Owner tools write a line here after each run.</Empty> : (
          <DenseTable headers={["Tool", "Note", "Count", "When"]} compact>
            {runs.slice(0, 20).map((row) => (
              <DenseRow key={s(row.id)}>
                <td className={dtx}>{s(row.kind)}</td>
                <td className={dtx}>{s(row.note)}</td>
                <td className={dtd}>{n(row.count)}</td>
                <td className={dtx}>{s(row.at).slice(0, 19).replace("T", " ")}</td>
              </DenseRow>
            ))}
          </DenseTable>
        )}
      </Panel>
    </div>
  );
}
