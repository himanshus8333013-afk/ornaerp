"use client";

import { useState } from "react";
import { list, n, s } from "@/lib/ext";
import { todayISO } from "@/lib/money";
import { printHtml } from "@/lib/export";
import { Button, Empty, Field, Input, Panel, Select } from "@/components/ui";
import { DenseRow, DenseTable, dtd, dtx, num } from "@/components/mfg-desk";

type Exec = (action: string, payload: Record<string, unknown>, ok?: string) => unknown;

export function StockItemDesk({ store, busy, exec }: { store: unknown; busy: boolean; exec: Exec }) {
  const classes = list(store, "itemClasses");
  const items = list(store, "stockItems");
  const [classKind, setClassKind] = useState("group");
  const [className, setClassName] = useState("");
  const [editClassId, setEditClassId] = useState("");
  const [mergeClassId, setMergeClassId] = useState("");
  const [itemId, setItemId] = useState("");
  const [itemGroup, setItemGroup] = useState("");
  const [itemCategory, setItemCategory] = useState("");
  const [itemQuality, setItemQuality] = useState("");
  const [itemSize, setItemSize] = useState("");
  const [itemGrade, setItemGrade] = useState("");

  return (
    <div className="mt-4 grid min-w-0 gap-4 xl:grid-cols-2">
      <Panel title="Item group, category, quality, size, grade">
        <div className="mb-3 grid gap-2 sm:grid-cols-3">
          <Field label="Kind">
            <Select value={classKind} onChange={(e) => setClassKind(e.target.value)}>
              <option value="group">Group</option>
              <option value="category">Category</option>
              <option value="quality">Quality</option>
              <option value="size">Size</option>
              <option value="grade">Grade</option>
            </Select>
          </Field>
          <Field label="Name"><Input value={className} onChange={(e) => setClassName(e.target.value)} /></Field>
          <div className="flex items-end">
            <Button disabled={busy || !className.trim()} onClick={() => exec(editClassId ? "update_master" : "save_item_class", { kind: editClassId ? "itemClass" : classKind, id: editClassId, name: className }, editClassId ? "Class updated" : "Class saved")}>
              {editClassId ? "Update class" : "Save class"}
            </Button>
          </div>
        </div>
        <div className="mb-3 flex flex-wrap gap-2">
          <Button type="button" variant="ghost" disabled={busy || !editClassId} onClick={() => exec("delete_master", { kind: "itemClass", id: editClassId }, "Class deleted")}>Delete class</Button>
          <Select value={mergeClassId} onChange={(e) => setMergeClassId(e.target.value)}>
            <option value="">Merge into</option>
            {classes.map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.kind)} {s(row.name)}</option>)}
          </Select>
          <Button type="button" variant="ghost" disabled={busy || !editClassId || !mergeClassId} onClick={() => exec("merge_master", { kind: "itemClass", id: editClassId, intoId: mergeClassId }, "Classes merged")}>Merge class</Button>
        </div>
        {classes.length === 0 ? <Empty>Save a group, category, quality, size, or grade. Then put those values on an item.</Empty> : (
          <DenseTable headers={["Kind", "Name"]}>
            {classes.map((row) => (
              <DenseRow key={s(row.id)} selected={s(row.id) === editClassId} onClick={() => { setEditClassId(s(row.id)); setClassKind(s(row.kind, "group")); setClassName(s(row.name)); }}>
                <td className={dtx}>{s(row.kind)}</td>
                <td className={dtx}>{s(row.name)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        )}
      </Panel>
      <Panel title="Item detail">
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="Item">
            <Select value={itemId} onChange={(e) => {
              const id = e.target.value;
              setItemId(id);
              const item = items.find((row) => s(row.id) === id);
              setItemGroup(s(item?.groupName));
              setItemCategory(s(item?.category));
              setItemQuality(s(item?.quality));
              setItemSize(s(item?.size));
              setItemGrade(s(item?.grade));
            }}>
              <option value="">Choose item</option>
              {items.map((item) => <option key={s(item.id)} value={s(item.id)}>{s(item.name)}</option>)}
            </Select>
          </Field>
          <Field label="Group"><Input value={itemGroup} onChange={(e) => setItemGroup(e.target.value)} /></Field>
          <Field label="Category"><Input value={itemCategory} onChange={(e) => setItemCategory(e.target.value)} /></Field>
          <Field label="Quality"><Input value={itemQuality} onChange={(e) => setItemQuality(e.target.value)} /></Field>
          <Field label="Size"><Input value={itemSize} onChange={(e) => setItemSize(e.target.value)} /></Field>
          <Field label="Grade"><Input value={itemGrade} onChange={(e) => setItemGrade(e.target.value)} /></Field>
        </div>
        <Button className="mt-3" disabled={busy || !itemId} onClick={() => exec("save_item_detail", { id: itemId, groupName: itemGroup, category: itemCategory, quality: itemQuality, size: itemSize, grade: itemGrade }, "Item detail saved")}>Save item detail</Button>
        <div className="mt-3">
          <DenseTable headers={["Item", "Group", "Category", "Quality", "Size", "Grade"]}>
            {items.map((item) => (
              <DenseRow key={s(item.id)}>
                <td className={dtx}>{s(item.name)}</td>
                <td className={dtx}>{s(item.groupName) || "none"}</td>
                <td className={dtx}>{s(item.category) || "none"}</td>
                <td className={dtx}>{s(item.quality) || "none"}</td>
                <td className={dtx}>{s(item.size) || "none"}</td>
                <td className={dtx}>{s(item.grade) || "none"}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      </Panel>
    </div>
  );
}

export function StockTagDesk({ store, busy, exec }: { store: unknown; busy: boolean; exec: Exec }) {
  const items = list(store, "stockItems");
  const tags = list(store, "stockTags");
  const rfidFeeds = list(store, "rfidFeeds");
  const hallmarkCerts = list(store, "hallmarkCerts");
  const [stamp, setStamp] = useState("22K");
  const [tagItem, setTagItem] = useState("");
  const [tagGross, setTagGross] = useState(5);
  const [tagNet, setTagNet] = useState(4.8);
  const [tagCount, setTagCount] = useState(2);
  const [tagPick, setTagPick] = useState("");
  const [tagRfid, setTagRfid] = useState("");
  const [tagHallmark, setTagHallmark] = useState("");
  const [rfidScan, setRfidScan] = useState("");
  const [huid, setHuid] = useState("");
  const [splitId, setSplitId] = useState("");
  const [splitNet, setSplitNet] = useState(1);
  const [mergeTarget, setMergeTarget] = useState("");
  const [mergeSource, setMergeSource] = useState("");
  const stockTags = tags.filter((tag) => s(tag.status) === "in_stock");

  return (
    <div className="mt-4 grid min-w-0 gap-4 xl:grid-cols-2">
      <Panel title="Tag generation">
        <div className="mb-3 grid gap-2 sm:grid-cols-2">
          <Field label="Item">
            <Select value={tagItem} onChange={(e) => setTagItem(e.target.value)}>
              <option value="">Choose item</option>
              {items.map((item) => <option key={s(item.id)} value={s(item.id)}>{s(item.name)}</option>)}
            </Select>
          </Field>
          <Field label="Stamp"><Input value={stamp} onChange={(e) => setStamp(e.target.value)} /></Field>
          <Field label="Gross"><Input type="number" step="0.001" value={tagGross} onChange={(e) => setTagGross(Number(e.target.value))} /></Field>
          <Field label="Net"><Input type="number" step="0.001" value={tagNet} onChange={(e) => setTagNet(Number(e.target.value))} /></Field>
          <Field label="Copies"><Input type="number" value={tagCount} onChange={(e) => setTagCount(Number(e.target.value))} /></Field>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy || !tagItem} onClick={() => exec("create_stock_tag", { itemId: tagItem, grossWt: tagGross, netWt: tagNet, stamp }, "Tag created")}>Create one tag</Button>
          <Button variant="ghost" disabled={busy || !tagItem} onClick={() => exec("create_stock_tags", { rows: Array.from({ length: Math.max(1, Math.min(20, tagCount)) }, () => ({ itemId: tagItem, grossWt: tagGross, netWt: tagNet, stamp })) }, "Tags created")}>Create several tags</Button>
        </div>
      </Panel>
      <Panel title="Print, barcode, RFID, hallmark">
        <div className="mb-3 grid gap-2 sm:grid-cols-2">
          <Field label="Tag">
            <Select value={tagPick} onChange={(e) => setTagPick(e.target.value)}>
              <option value="">Choose tag</option>
              {tags.map((tag) => <option key={s(tag.id)} value={s(tag.id)}>{s(tag.tagNo)}</option>)}
            </Select>
          </Field>
          <Field label="RFID"><Input value={tagRfid} onChange={(e) => setTagRfid(e.target.value)} /></Field>
          <Field label="Hallmark"><Input value={tagHallmark} onChange={(e) => setTagHallmark(e.target.value)} /></Field>
          <Field label="RFID feed"><Input value={rfidScan} onChange={(e) => setRfidScan(e.target.value)} placeholder="Scan or type RFID" /></Field>
          <Field label="HUID"><Input value={huid} onChange={(e) => setHuid(e.target.value)} /></Field>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy || !tagPick} onClick={async () => {
            await exec("print_stock_tag", { id: tagPick, rfid: tagRfid, hallmark: tagHallmark }, "Tag marked printed");
            const tag = tags.find((row) => s(row.id) === tagPick);
            if (tag) printHtml(`Tag ${s(tag.tagNo)}`, `<div class="ticket"><h1>${s(tag.tagNo)}</h1><p>Barcode ${s(tag.barcode, s(tag.tagNo))}</p><p>RFID ${tagRfid || s(tag.rfid, "none")}</p><p>Hallmark ${tagHallmark || s(tag.hallmark, "none")}</p><p>Net ${num(n(tag.netWt), 3)} g · Tunch ${num(n(tag.tunch), 2)}</p></div>`);
          }}>Print tag</Button>
          <Button variant="ghost" disabled={busy || !rfidScan} onClick={() => exec("feed_rfid", { rfid: rfidScan, tagNo: tags.find((tag) => s(tag.id) === tagPick)?.tagNo }, "RFID feed saved")}>Feed RFID</Button>
          <Button variant="ghost" disabled={busy || !tagPick} onClick={() => {
            const tag = tags.find((row) => s(row.id) === tagPick);
            exec("issue_hallmark", { id: tagPick, hallmark: tagHallmark, huid }, "Hallmark certificate saved");
            if (tag) printHtml(`Hallmark ${s(tag.tagNo)}`, `<div class="ticket"><h1>Hallmark certificate</h1><p>Tag ${s(tag.tagNo)}</p><p>Hallmark ${tagHallmark || s(tag.hallmark, "none")}</p><p>HUID ${huid || "none"}</p><p>Net ${num(n(tag.netWt), 3)} g</p></div>`);
          }}>Issue hallmark certificate</Button>
        </div>
        <div className="mt-3">
          {rfidFeeds.length === 0 ? <Empty>RFID feeds appear after a scan is saved.</Empty> : (
            <DenseTable headers={["RFID", "Tag", "Matched", "When"]}>
              {rfidFeeds.slice(0, 40).map((row) => (
                <DenseRow key={s(row.id)}>
                  <td className={dtd}>{s(row.rfid)}</td>
                  <td className={dtx}>{s(row.tagNo) || "none"}</td>
                  <td className={dtx}>{row.matched ? "Yes" : "No"}</td>
                  <td className={dtx}>{s(row.at).slice(0, 19).replace("T", " ")}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}
        </div>
        <div className="mt-3">
          {hallmarkCerts.length === 0 ? <Empty>Hallmark certificates appear after a certificate is issued.</Empty> : (
            <DenseTable headers={["Certificate", "Tag", "Hallmark", "HUID"]}>
              {hallmarkCerts.map((row) => (
                <DenseRow key={s(row.id)}>
                  <td className={dtd}>{s(row.number)}</td>
                  <td className={dtx}>{s(row.tagNo)}</td>
                  <td className={dtx}>{s(row.hallmark)}</td>
                  <td className={dtx}>{s(row.huid)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}
        </div>
      </Panel>
      <Panel title="Split and merge">
        <div className="mb-3 grid gap-2 sm:grid-cols-2">
          <Field label="Split tag">
            <Select value={splitId} onChange={(e) => setSplitId(e.target.value)}>
              <option value="">Choose tag</option>
              {stockTags.map((tag) => <option key={s(tag.id)} value={s(tag.id)}>{s(tag.tagNo)} {num(n(tag.netWt), 3)}</option>)}
            </Select>
          </Field>
          <Field label="Split net"><Input type="number" step="0.001" value={splitNet} onChange={(e) => setSplitNet(Number(e.target.value))} /></Field>
          <Field label="Merge into">
            <Select value={mergeTarget} onChange={(e) => setMergeTarget(e.target.value)}>
              <option value="">Target</option>
              {stockTags.map((tag) => <option key={s(tag.id)} value={s(tag.id)}>{s(tag.tagNo)}</option>)}
            </Select>
          </Field>
          <Field label="Merge from">
            <Select value={mergeSource} onChange={(e) => setMergeSource(e.target.value)}>
              <option value="">Source</option>
              {stockTags.map((tag) => <option key={s(tag.id)} value={s(tag.id)}>{s(tag.tagNo)}</option>)}
            </Select>
          </Field>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy || !splitId} onClick={() => {
            const tag = tags.find((row) => s(row.id) === splitId);
            const share = tag && n(tag.netWt) ? splitNet / n(tag.netWt) : 0;
            exec("split_stock_tag", { id: splitId, netWt: splitNet, grossWt: tag ? Math.round(n(tag.grossWt) * share * 1000) / 1000 : splitNet }, "Tag split");
          }}>Split tag</Button>
          <Button variant="ghost" disabled={busy || !mergeTarget || !mergeSource} onClick={() => exec("merge_stock_tags", { targetId: mergeTarget, sourceId: mergeSource }, "Tags merged")}>Merge tags</Button>
        </div>
      </Panel>
    </div>
  );
}

export function StockWorkDesk({ store, busy, exec }: { store: unknown; busy: boolean; exec: Exec }) {
  const items = list(store, "stockItems");
  const tags = list(store, "stockTags");
  const sites = list(store, "sites");
  const openings = list(store, "openingStocks");
  const counts = list(store, "physicalCounts");
  const transfers = list(store, "stockTransfers");
  const approvals = list(store, "approvalStocks");
  const journals = list(store, "stockJournals");
  const metalPosts = list(store, "metalPosts");
  const [openKind, setOpenKind] = useState("metal");
  const [openName, setOpenName] = useState("");
  const [openGross, setOpenGross] = useState(10);
  const [openNet, setOpenNet] = useState(10);
  const [openTunch, setOpenTunch] = useState(91.6);
  const [openSite, setOpenSite] = useState("");
  const [openParty, setOpenParty] = useState("");
  const [stamp, setStamp] = useState("22K");
  const [countTag, setCountTag] = useState("");
  const [countedWt, setCountedWt] = useState(0);
  const [transferTag, setTransferTag] = useState("");
  const [transferTo, setTransferTo] = useState("");
  const [transferKind, setTransferKind] = useState("site");
  const [tagId, setTagId] = useState("");
  const [approvalParty, setApprovalParty] = useState("");
  const [approvalId, setApprovalId] = useState("");
  const [fromItem, setFromItem] = useState("");
  const [toItem, setToItem] = useState("");
  const [journalWt, setJournalWt] = useState(1);

  return (
    <div className="grid min-w-0 gap-4 xl:grid-cols-2">
      <Panel title="Opening stock">
        <div className="mb-3 grid gap-2 sm:grid-cols-2">
          <Field label="Kind">
            <Select value={openKind} onChange={(e) => setOpenKind(e.target.value)}>
              {["loose", "metal", "diamond", "tagged", "approval", "account"].map((kind) => <option key={kind} value={kind}>{kind}</option>)}
            </Select>
          </Field>
          <Field label="Name"><Input value={openName} onChange={(e) => setOpenName(e.target.value)} /></Field>
          <Field label="Gross"><Input type="number" step="0.001" value={openGross} onChange={(e) => setOpenGross(Number(e.target.value))} /></Field>
          <Field label="Net"><Input type="number" step="0.001" value={openNet} onChange={(e) => setOpenNet(Number(e.target.value))} /></Field>
          <Field label="Tunch"><Input type="number" step="0.01" value={openTunch} onChange={(e) => setOpenTunch(Number(e.target.value))} /></Field>
          <Field label="Stamp"><Input value={stamp} onChange={(e) => setStamp(e.target.value)} /></Field>
          <Field label="Site">
            <Select value={openSite} onChange={(e) => setOpenSite(e.target.value)}>
              <option value="">Default site</option>
              {sites.map((site) => <option key={s(site.id)} value={s(site.name)}>{s(site.name)}</option>)}
            </Select>
          </Field>
          <Field label="Party"><Input value={openParty} onChange={(e) => setOpenParty(e.target.value)} /></Field>
        </div>
        <Button disabled={busy || !openName.trim()} onClick={() => exec("post_opening_stock", { kind: openKind, name: openName, grossWt: openGross, netWt: openNet, tunch: openTunch, site: openSite, partyName: openParty, stamp }, "Opening stock saved")}>Post opening</Button>
        <p className="mt-2 text-sm text-[var(--muted)]">Job opening stays on Production masters.</p>
        <div className="mt-3">
          <DenseTable headers={["Kind", "Name", "Site", "Net", "Fine", "Party"]}>
            {openings.filter((row) => s(row.kind) !== "job").map((row) => (
              <DenseRow key={s(row.id)}>
                <td className={dtx}>{s(row.kind)}</td>
                <td className={dtx}>{s(row.name)}</td>
                <td className={dtx}>{s(row.site)}</td>
                <td className={dtd}>{num(n(row.netWt), 3)}</td>
                <td className={dtd}>{num(n(row.fineWt), 3)}</td>
                <td className={dtx}>{s(row.partyName) || "none"}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      </Panel>
      <Panel title="Physical stock">
        <div className="mb-3 grid gap-2 sm:grid-cols-2">
          <Field label="Tag">
            <Select value={countTag} onChange={(e) => setCountTag(e.target.value)}>
              <option value="">Choose tag</option>
              {tags.map((tag) => <option key={s(tag.id)} value={s(tag.tagNo)}>{s(tag.tagNo)} {num(n(tag.netWt), 3)}</option>)}
            </Select>
          </Field>
          <Field label="Counted weight"><Input type="number" step="0.001" value={countedWt} onChange={(e) => setCountedWt(Number(e.target.value))} /></Field>
        </div>
        <Button disabled={busy || !countTag} onClick={() => exec("count_physical", { tagNo: countTag, countedWt }, "Count saved")}>Save count</Button>
        <div className="mt-3">
          {counts.length === 0 ? <Empty>Save a counted weight against a tag.</Empty> : (
            <DenseTable headers={["Tag", "Book", "Counted", "Difference", "Site"]}>
              {counts.map((row) => (
                <DenseRow key={s(row.id)}>
                  <td className={dtd}>{s(row.tagNo)}</td>
                  <td className={dtd}>{num(n(row.bookWt), 3)}</td>
                  <td className={dtd}>{num(n(row.countedWt), 3)}</td>
                  <td className={dtd}>{num(n(row.diffWt), 3)}</td>
                  <td className={dtx}>{s(row.site) || "none"}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}
        </div>
      </Panel>
      <Panel title="Stock transfer">
        <div className="mb-3 grid gap-2 sm:grid-cols-2">
          <Field label="Tag">
            <Select value={transferTag} onChange={(e) => setTransferTag(e.target.value)}>
              <option value="">Choose tag</option>
              {tags.filter((tag) => s(tag.status) === "in_stock").map((tag) => <option key={s(tag.id)} value={s(tag.id)}>{s(tag.tagNo)} {s(tag.site, "Main")}</option>)}
            </Select>
          </Field>
          <Field label="To site">
            <Select value={transferTo} onChange={(e) => setTransferTo(e.target.value)}>
              <option value="">Choose site</option>
              {sites.map((site) => <option key={s(site.id)} value={s(site.name)}>{s(site.name)}</option>)}
            </Select>
          </Field>
          <Field label="Kind">
            <Select value={transferKind} onChange={(e) => setTransferKind(e.target.value)}>
              <option value="site">Site</option>
              <option value="branch">Branch</option>
              <option value="ho">Head office</option>
            </Select>
          </Field>
        </div>
        <Button disabled={busy || !transferTag || !transferTo} onClick={() => exec("transfer_tagged_stock", { tagId: transferTag, toSite: transferTo, kind: transferKind }, "Tag transferred")}>Transfer</Button>
        <div className="mt-3">
          {transfers.length === 0 ? <Empty>Transfer an in-stock tag to a site, branch, or head office.</Empty> : (
            <DenseTable headers={["No", "Tag", "From", "To", "Kind", "Net"]}>
              {transfers.map((row) => (
                <DenseRow key={s(row.id)}>
                  <td className={dtd}>{s(row.number)}</td>
                  <td className={dtx}>{s(row.tagNo)}</td>
                  <td className={dtx}>{s(row.fromSite)}</td>
                  <td className={dtx}>{s(row.toSite)}</td>
                  <td className={dtx}>{s(row.kind)}</td>
                  <td className={dtd}>{num(n(row.netWt), 3)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}
        </div>
      </Panel>
      <Panel title="Approval stock">
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="Tag">
            <Select value={tagId} onChange={(e) => setTagId(e.target.value)}>
              <option value="">Choose tag</option>
              {tags.filter((tag) => s(tag.status) === "in_stock").map((tag) => <option key={s(tag.id)} value={s(tag.id)}>{s(tag.tagNo)}</option>)}
            </Select>
          </Field>
          <Field label="Party"><Input value={approvalParty} onChange={(e) => setApprovalParty(e.target.value)} /></Field>
        </div>
        <Button className="mt-3" disabled={busy || !tagId || !approvalParty.trim()} onClick={() => exec("issue_approval", { tagId, partyName: approvalParty, date: todayISO() }, "Approval issued")}>Send on approval</Button>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Field label="Open approval">
            <Select value={approvalId} onChange={(e) => setApprovalId(e.target.value)}>
              <option value="">Choose approval</option>
              {approvals.filter((row) => s(row.status) === "out").map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.number)} {s(row.tagNo)}</option>)}
            </Select>
          </Field>
          <div className="flex items-end"><Button variant="ghost" disabled={busy || !approvalId} onClick={() => exec("return_approval", { id: approvalId }, "Approval returned")}>Return approval</Button></div>
        </div>
        <div className="mt-3">
          <DenseTable headers={["No", "Tag", "Party", "Status"]}>
            {approvals.map((row) => (
              <DenseRow key={s(row.id)}>
                <td className={dtd}>{s(row.number)}</td>
                <td className={dtx}>{s(row.tagNo)}</td>
                <td className={dtx}>{s(row.partyName)}</td>
                <td className={dtx}>{s(row.status)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      </Panel>
      <Panel title="Stock journal">
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="From item">
            <Select value={fromItem} onChange={(e) => setFromItem(e.target.value)}>
              <option value="">Choose item</option>
              {items.map((item) => <option key={s(item.id)} value={s(item.name)}>{s(item.name)}</option>)}
            </Select>
          </Field>
          <Field label="To item">
            <Select value={toItem} onChange={(e) => setToItem(e.target.value)}>
              <option value="">Choose item</option>
              {items.map((item) => <option key={s(item.id)} value={s(item.name)}>{s(item.name)}</option>)}
            </Select>
          </Field>
          <Field label="Net"><Input type="number" step="0.001" value={journalWt} onChange={(e) => setJournalWt(Number(e.target.value))} /></Field>
        </div>
        <Button className="mt-3" disabled={busy || !fromItem || !toItem} onClick={() => exec("post_stock_journal", { fromItem, toItem, netWt: journalWt, date: todayISO() }, "Stock journal posted")}>Post journal</Button>
        <div className="mt-3">
          {journals.length === 0 ? <Empty>Move weight from one item to another.</Empty> : (
            <DenseTable headers={["No", "From", "To", "Net", "Date"]}>
              {journals.map((row) => (
                <DenseRow key={s(row.id)}>
                  <td className={dtd}>{s(row.number)}</td>
                  <td className={dtx}>{s(row.fromItem)}</td>
                  <td className={dtx}>{s(row.toItem)}</td>
                  <td className={dtd}>{num(n(row.netWt), 3)}</td>
                  <td className={dtx}>{s(row.date)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}
        </div>
      </Panel>
      <Panel title="Metal stock by stamp and site">
        <DenseTable headers={["Source", "Metal", "Gross", "Fine", "Direction"]}>
          {metalPosts.slice(0, 60).map((row) => (
            <DenseRow key={s(row.id)}>
              <td className={dtx}>{s(row.source)}</td>
              <td className={dtx}>{s(row.metal) || "none"}</td>
              <td className={dtd}>{num(n(row.grossWt), 3)}</td>
              <td className={dtd}>{num(n(row.fineWt), 3)}</td>
              <td className={dtx}>{s(row.direction)}</td>
            </DenseRow>
          ))}
        </DenseTable>
        <div className="mt-3">
          <DenseTable headers={["Stamp", "Site", "Tags", "Net"]}>
            {Object.values(tags.reduce<Record<string, { stamp: string; site: string; count: number; net: number }>>((acc, tag) => {
              const key = `${s(tag.stamp, "none")}|${s(tag.site, "none")}`;
              acc[key] = acc[key] || { stamp: s(tag.stamp, "none"), site: s(tag.site, "none"), count: 0, net: 0 };
              if (s(tag.status) === "in_stock") {
                acc[key].count += 1;
                acc[key].net += n(tag.netWt);
              }
              return acc;
            }, {})).map((row) => (
              <DenseRow key={`${row.stamp}-${row.site}`}>
                <td className={dtx}>{row.stamp}</td>
                <td className={dtx}>{row.site}</td>
                <td className={dtd}>{row.count}</td>
                <td className={dtd}>{num(row.net, 3)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      </Panel>
    </div>
  );
}

export function StockDiamondDesk({ store, busy, exec }: { store: unknown; busy: boolean; exec: Exec }) {
  const diamonds = list(store, "diamondMasters");
  const lots = list(store, "diamondLots");
  const [diaKind, setDiaKind] = useState("clarity");
  const [diaName, setDiaName] = useState("");
  const [lotName, setLotName] = useState("");
  const [carat, setCarat] = useState(0.5);
  const [stoneRate, setStoneRate] = useState(25000);

  return (
    <div className="mt-4 grid min-w-0 gap-4 xl:grid-cols-2">
      <Panel title="Diamond and stone setup">
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="Kind">
            <Select value={diaKind} onChange={(e) => setDiaKind(e.target.value)}>
              <option value="clarity">Clarity</option>
              <option value="shape">Shape</option>
              <option value="size">Size</option>
              <option value="colour">Colour</option>
              <option value="lab">Lab</option>
            </Select>
          </Field>
          <Field label="Name"><Input value={diaName} onChange={(e) => setDiaName(e.target.value)} /></Field>
        </div>
        <Button className="mt-3" disabled={busy || !diaName.trim()} onClick={() => exec("save_diamond_master", { kind: diaKind, name: diaName }, "Diamond master saved")}>Save master</Button>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Field label="Lot"><Input value={lotName} onChange={(e) => setLotName(e.target.value)} /></Field>
          <Field label="Carat"><Input type="number" step="0.01" value={carat} onChange={(e) => setCarat(Number(e.target.value))} /></Field>
          <Field label="Rate"><Input type="number" step="0.01" value={stoneRate} onChange={(e) => setStoneRate(Number(e.target.value))} /></Field>
        </div>
        <Button className="mt-3" disabled={busy || !lotName.trim()} onClick={() => exec("save_diamond_lot", { name: lotName, clarity: "VS", shape: "Round", size: "Medium", colour: "G", lab: "GIA", carat, rate: stoneRate }, "Stone lot saved")}>Save stone lot</Button>
      </Panel>
      <Panel title="Saved diamond setup">
        {diamonds.length === 0 && lots.length === 0 ? <Empty>Save clarity, shape, size, colour, lab, or a stone lot.</Empty> : (
          <>
            <DenseTable headers={["Kind", "Name"]}>
              {diamonds.map((row) => (
                <DenseRow key={s(row.id)}>
                  <td className={dtx}>{s(row.kind)}</td>
                  <td className={dtx}>{s(row.name)}</td>
                </DenseRow>
              ))}
            </DenseTable>
            <div className="mt-3">
              <DenseTable headers={["Lot", "Carat", "Rate"]}>
                {lots.map((row) => (
                  <DenseRow key={s(row.id)}>
                    <td className={dtx}>{s(row.name)}</td>
                    <td className={dtd}>{num(n(row.carat), 2)}</td>
                    <td className={dtd}>{num(n(row.rate), 2)}</td>
                  </DenseRow>
                ))}
              </DenseTable>
            </div>
          </>
        )}
      </Panel>
    </div>
  );
}

export function StockBhavDesk({ store, busy, exec }: { store: unknown; busy: boolean; exec: Exec }) {
  const bhavs = list(store, "dailyBhavs");
  const [bhavGold, setBhavGold] = useState(7250);
  const [bhavSilver, setBhavSilver] = useState(92);
  return (
    <Panel title="Daily bhav">
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="Gold"><Input type="number" step="0.01" value={bhavGold} onChange={(e) => setBhavGold(Number(e.target.value))} /></Field>
        <Field label="Silver"><Input type="number" step="0.01" value={bhavSilver} onChange={(e) => setBhavSilver(Number(e.target.value))} /></Field>
      </div>
      <Button className="mt-3" disabled={busy} onClick={() => exec("save_daily_bhav", { gold: bhavGold, silver: bhavSilver, date: todayISO() }, "Daily bhav saved")}>Save daily bhav</Button>
      <div className="mt-3">
        {bhavs.length === 0 ? <Empty>Save today&apos;s gold and silver bhav.</Empty> : (
          <DenseTable headers={["Date", "Gold", "Silver", "Gold change"]}>
            {bhavs.map((row) => (
              <DenseRow key={s(row.id)}>
                <td className={dtx}>{s(row.date)}</td>
                <td className={dtd}>{num(n(row.gold), 2)}</td>
                <td className={dtd}>{num(n(row.silver), 2)}</td>
                <td className={dtd}>{num(n(row.changeGold), 2)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        )}
      </div>
    </Panel>
  );
}
