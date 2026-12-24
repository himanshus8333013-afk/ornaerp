"use client";

import { useState } from "react";
import { list, n, s } from "@/lib/ext";
import { todayISO } from "@/lib/money";
import { printHtml } from "@/lib/export";
import { Button, Empty, Field, Input, Panel, Select } from "@/components/ui";
import { DenseRow, DenseTable, dtd, dtx, num } from "@/components/mfg-desk";
import { OpeningStockPanel } from "@/components/OpeningStockPanel";
import { metalLotStock } from "@/lib/material-stock";
import type { StoreData } from "@/lib/types";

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
  const tags = list(store, "stockTags");
  const sites = list(store, "sites");
  const counts = list(store, "physicalCounts");
  const transfers = list(store, "stockTransfers");
  const approvals = list(store, "approvalStocks");
  const journals = list(store, "stockJournals");
  const parties = list(store, "accountParties");
  const metalStock = metalLotStock(store as StoreData);
  const [countTag, setCountTag] = useState("");
  const [countedWt, setCountedWt] = useState(0);
  const [transferTag, setTransferTag] = useState("");
  const [transferTo, setTransferTo] = useState("");
  const [tagId, setTagId] = useState("");
  const [approvalParty, setApprovalParty] = useState("");
  const [approvalId, setApprovalId] = useState("");

  return (
    <div className="grid min-w-0 gap-4 xl:grid-cols-2">
      <OpeningStockPanel store={store as StoreData} busy={busy} exec={exec} />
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
      <Panel title="Tag transfer" subtitle="Moves a tagged piece to another site. Loose metal and stone lots move with Transfer on Material lots, Stock ledger.">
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
              {sites.map((site) => <option key={s(site.id)} value={s(site.name)}>{s(site.name)} ({s(site.kind) === "ho" ? "head office" : s(site.kind, "site")})</option>)}
            </Select>
          </Field>
        </div>
        <Button disabled={busy || !transferTag || !transferTo} onClick={() => exec("transfer_tagged_stock", { tagId: transferTag, toSite: transferTo, date: todayISO() }, "Tag transferred")}>Transfer</Button>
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
          <Field label="Party">
            <Input list="approval-parties" value={approvalParty} onChange={(e) => setApprovalParty(e.target.value)} placeholder="Account party or customer name" />
            <datalist id="approval-parties">
              {parties.map((party) => <option key={s(party.id)} value={s(party.name)} />)}
            </datalist>
          </Field>
        </div>
        <Button className="mt-3" disabled={busy || !tagId || !approvalParty.trim()} onClick={() => exec("issue_approval", { tagId, partyName: approvalParty, date: todayISO() }, "Approval issued")}>Send on approval</Button>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Field label="Open approval">
            <Select value={approvalId} onChange={(e) => setApprovalId(e.target.value)}>
              <option value="">Choose approval</option>
              {approvals.filter((row) => s(row.status) === "out").map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.number)} {s(row.tagNo)}</option>)}
            </Select>
          </Field>
          <div className="flex items-end"><Button variant="ghost" disabled={busy || !approvalId} onClick={() => exec("return_approval", { id: approvalId, date: todayISO() }, "Approval returned")}>Return approval</Button></div>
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
        <p className="text-sm text-[var(--ink-soft)]">Converting one material into another now moves real lot stock and lives on <a className="font-medium text-[var(--accent)] underline-offset-2 hover:underline" href="/app/material?tab=journal">Material lots, Stock journal</a>.</p>
        {journals.some((row) => !row.lines) ? <p className="mt-2 text-sm text-[var(--muted)]">Older item journals stay listed there and in Stock reports.</p> : null}
      </Panel>
      <Panel title="Metal stock by quality and site" subtitle="Loose metal from Material lots, then tagged pieces by stamp.">
        {metalStock.length === 0 ? <Empty>No metal lot holds stock yet.</Empty> : (
          <DenseTable headers={["Metal", "Quality", "Site", "Lots", "Weight", "Fine"]}>
            {metalStock.map((row) => (
              <DenseRow key={row.key}>
                <td className={dtx}>{row.metal}</td>
                <td className={dtx}>{row.quality}</td>
                <td className={dtx}>{row.site}</td>
                <td className={dtd}>{row.lots}</td>
                <td className={dtd}>{num(row.weight, 3)}</td>
                <td className={dtd}>{row.fine === null ? "—" : num(row.fine, 3)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        )}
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

export function StockDiamondDesk({ store }: { store: unknown; busy: boolean; exec: Exec }) {
  const diamonds = list(store, "diamondMasters");
  const oldLots = list(store, "diamondLots");
  const stoneLots = list(store, "materialLots").filter((l) => s(l.type) === "diamond" && !s(l.mergedInto));
  const link = "font-medium text-[var(--accent)] underline-offset-2 hover:underline";

  return (
    <div className="mt-4 grid min-w-0 gap-4 xl:grid-cols-2">
      <Panel title="Diamond and stone stock">
        <p className="text-sm text-[var(--ink-soft)]">
          Shape, quality (clarity), colour and size come from <a className={link} href="/app/mfg-masters?tab=mainmaster">Main masters</a>. Stone stock is held in <a className={link} href="/app/material">Material lots</a>, so every carat moves through one ledger. Rates for pricing stay on this tab.
        </p>
        <div className="mt-3">
          {stoneLots.length === 0 ? <Empty>No diamond or stone lot yet. Open one on Material lots.</Empty> : (
            <DenseTable headers={["Lot", "Name", "Weight", "Pcs"]}>
              {stoneLots.map((row) => (
                <DenseRow key={s(row.id)}>
                  <td className={dtx}>{s(row.code)}</td>
                  <td className={dtx}>{s(row.name)}</td>
                  <td className={dtd}>{num(n(row.weight), 3)} {s(row.unit)}</td>
                  <td className={dtd}>{n(row.qty)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}
        </div>
      </Panel>
      {diamonds.length > 0 || oldLots.length > 0 ? (
        <Panel title="Older diamond setup (read only)">
          <p className="mb-3 text-sm text-[var(--muted)]">Saved before stone stock moved to Material lots. Re-create what is still held as a Material lot with Opening stock.</p>
          {diamonds.length > 0 ? (
            <DenseTable headers={["Kind", "Name"]}>
              {diamonds.map((row) => (
                <DenseRow key={s(row.id)}>
                  <td className={dtx}>{s(row.kind)}</td>
                  <td className={dtx}>{s(row.name)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          ) : null}
          {oldLots.length > 0 ? (
            <div className="mt-3">
              <DenseTable headers={["Lot", "Carat", "Rate"]}>
                {oldLots.map((row) => (
                  <DenseRow key={s(row.id)}>
                    <td className={dtx}>{s(row.name)}</td>
                    <td className={dtd}>{num(n(row.carat), 2)}</td>
                    <td className={dtd}>{num(n(row.rate), 2)}</td>
                  </DenseRow>
                ))}
              </DenseTable>
            </div>
          ) : null}
        </Panel>
      ) : null}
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
