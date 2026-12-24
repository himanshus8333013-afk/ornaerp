"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { DeskGuide } from "@/components/DeskGuide";
import { useStore } from "@/lib/client";
import { list, n, s, useDo } from "@/lib/ext";
import { inr, todayISO } from "@/lib/money";
import { STOCK_VIEWS, stockViewTable, tagCalc, type StockViewId } from "@/lib/stock-views";
import { printHtml } from "@/lib/export";
import { Badge, Button, Empty, Field, Input, PageHeader, Panel, Select, Stat } from "@/components/ui";
import { Notice, Tabs } from "@/components/desk";
import { DenseRow, DenseTable, dtd, dtx, num } from "@/components/mfg-desk";
import { StockBhavDesk, StockDiamondDesk, StockItemDesk, StockTagDesk, StockWorkDesk } from "@/components/StockDesk";
import { MASTER_LIST_IDS, MasterDatalists } from "@/components/MasterDatalists";
import { normalizeMainMasters, qualityForStamp } from "@/lib/main-masters";

type Tab = "items" | "tags" | "links" | "sauda" | "bullion" | "views" | "box" | "diamond";

const TABS: { id: Tab; label: string }[] = [
  { id: "items", label: "Item master" },
  { id: "tags", label: "Tag stock" },
  { id: "links", label: "Design connections" },
  { id: "sauda", label: "Pending sauda" },
  { id: "bullion", label: "Bullion" },
  { id: "views", label: "Stock views" },
  { id: "box", label: "Box tags" },
  { id: "diamond", label: "Diamond rates" },
];

function fineOf(net: number, tunch: number) {
  return Math.round(((Math.max(0, net) * Math.max(0, tunch)) / 100 + Number.EPSILON) * 1000) / 1000;
}

function StockPageInner() {
  const params = useSearchParams();
  const { store, loading, error, run } = useStore();
  const { msg, busy, exec } = useDo(run);
  const [tab, setTab] = useState<Tab>("items");

  useEffect(() => {
    const raw = params.get("tab");
    const next = (raw === "designs" ? "links" : raw) as Tab | null;
    if (next && TABS.some((item) => item.id === next)) setTab(next);
  }, [params]);
  const [q, setQ] = useState("");

  const [itemCode, setItemCode] = useState("");
  const [itemName, setItemName] = useState("");
  const [itemMetal, setItemMetal] = useState("gold");
  const [itemStamp, setItemStamp] = useState("");
  const [itemCategory, setItemCategory] = useState("");
  const [itemPurity, setItemPurity] = useState(91.6);
  const [itemUnit, setItemUnit] = useState("g");
  const [itemId, setItemId] = useState("");
  const [mergeFrom, setMergeFrom] = useState("");
  const [mergeInto, setMergeInto] = useState("");
  const [masterKind, setMasterKind] = useState("groupCode");
  const [masterName, setMasterName] = useState("");
  const [masterCode, setMasterCode] = useState("");
  const [masterRate, setMasterRate] = useState(0);
  const [masterId, setMasterId] = useState("");
  const [masterInto, setMasterInto] = useState("");
  const [reorderLevel, setReorderLevel] = useState(0);
  const [minStock, setMinStock] = useState(0);
  const [itemRemark, setItemRemark] = useState("");
  const [itemGroupCode, setItemGroupCode] = useState("");
  const [itemTagCode, setItemTagCode] = useState("");

  const [bagId, setBagId] = useState("");
  const [tagNo, setTagNo] = useState("");
  const [tagStatus, setTagStatus] = useState("in_stock");

  const [saudaParty, setSaudaParty] = useState("");
  const [saudaSide, setSaudaSide] = useState("buy");
  const [saudaMetal, setSaudaMetal] = useState("gold");
  const [saudaWt, setSaudaWt] = useState(10);
  const [saudaTunch, setSaudaTunch] = useState(99.5);
  const [saudaRate, setSaudaRate] = useState(0);
  const [settleWt, setSettleWt] = useState(0);

  const [bullSide, setBullSide] = useState("purchase");
  const [bullParty, setBullParty] = useState("");
  const [bullMetal, setBullMetal] = useState("gold");
  const [bullLot, setBullLot] = useState("");
  const [bullGross, setBullGross] = useState(10);
  const [bullLess, setBullLess] = useState(0);
  const [bullTunch, setBullTunch] = useState(99.5);
  const [bullRate, setBullRate] = useState(0);

  const [viewId, setViewId] = useState<StockViewId>("inHand");
  const [weightFrom, setWeightFrom] = useState(0);
  const [weightTo, setWeightTo] = useState(0);
  const [minAge, setMinAge] = useState(0);
  const [calcGross, setCalcGross] = useState(10);
  const [calcLess, setCalcLess] = useState(0);
  const [calcTunch, setCalcTunch] = useState(91.6);
  const [calcRate, setCalcRate] = useState(0);
  const [calcLabour, setCalcLabour] = useState(0);
  const [modifyId, setModifyId] = useState("");
  const [modifyGross, setModifyGross] = useState(0);
  const [modifyNet, setModifyNet] = useState(0);
  const [modifyTunch, setModifyTunch] = useState(91.6);
  const [modifyExtra, setModifyExtra] = useState(0);
  const [modifyStamp, setModifyStamp] = useState("");
  const [closeDate, setCloseDate] = useState(todayISO());
  const [rateParty, setRateParty] = useState("");
  const [rateTagCode, setRateTagCode] = useState("");
  const [rateItem, setRateItem] = useState("");
  const [rateAmount, setRateAmount] = useState(0);
  const [rateLabour, setRateLabour] = useState(0);

  const [boxNo, setBoxNo] = useState("");
  const [boxTagId, setBoxTagId] = useState("");
  const [boxOutTagId, setBoxOutTagId] = useState("");
  const [boxSite, setBoxSite] = useState("");
  const [boxNote, setBoxNote] = useState("");

  const [clarity, setClarity] = useState("VS");
  const [clarityColour, setClarityColour] = useState("G");
  const [claritySize, setClaritySize] = useState("Medium");
  const [clarityShape, setClarityShape] = useState("Round");
  const [clarityRate, setClarityRate] = useState(0);
  const [rapShape, setRapShape] = useState("Round");
  const [rapColour, setRapColour] = useState("G");
  const [rapClarity, setRapClarity] = useState("VS");
  const [rapFrom, setRapFrom] = useState(0.3);
  const [rapTo, setRapTo] = useState(0.39);
  const [rapRate, setRapRate] = useState(0);
  const [labelLine, setLabelLine] = useState("");
  const [labelCopies, setLabelCopies] = useState(1);
  const [labelBarcode, setLabelBarcode] = useState("yes");
  const [labelHallmark, setLabelHallmark] = useState("yes");
  const [dailyItem, setDailyItem] = useState("");
  const [dailyKind, setDailyKind] = useState("in");
  const [dailyWt, setDailyWt] = useState(0);
  const [dailyQty, setDailyQty] = useState(0);
  const [dailyNote, setDailyNote] = useState("");
  const [bullView, setBullView] = useState("trade");
  const [bullName, setBullName] = useState("");
  const [bullNameMetal, setBullNameMetal] = useState("gold");
  const [njParty, setNjParty] = useState("");
  const [njSide, setNjSide] = useState("naam");
  const [njMetal, setNjMetal] = useState("gold");
  const [njWeight, setNjWeight] = useState(10);
  const [njTunch, setNjTunch] = useState(99.5);
  const [mcxGold, setMcxGold] = useState(7200);
  const [mcxSilver, setMcxSilver] = useState(85);
  const [mxParty, setMxParty] = useState("");
  const [mxSide, setMxSide] = useState("buy");
  const [mxMetal, setMxMetal] = useState("gold");
  const [mxQty, setMxQty] = useState(100);
  const [mxRate, setMxRate] = useState(7200);
  const [mxClearId, setMxClearId] = useState("");
  const [mxClearRate, setMxClearRate] = useState(7250);
  const [mxDeleteId, setMxDeleteId] = useState("");
  const [hisabParty, setHisabParty] = useState("");
  const [bdParty, setBdParty] = useState("");
  const [bdMetal, setBdMetal] = useState("gold");
  const [bdWeight, setBdWeight] = useState(10);
  const [bdRate, setBdRate] = useState(7200);
  const [bdId, setBdId] = useState("");
  const [bdSettle, setBdSettle] = useState(7250);

  const items = list(store, "stockItems");
  const mmData = useMemo(() => normalizeMainMasters(store?.mainMasters), [store?.mainMasters]);
  const stampQuality = qualityForStamp(mmData, itemStamp);
  const tags = list(store, "stockTags");
  const designs = list(store, "stockDesigns");
  const saudas = list(store, "pendingSaudas");
  const bullion = list(store, "bullionEntries");
  const bullionNames = list(store, "bullionNames").filter((row) => row.active !== false);
  const naamJamas = list(store, "naamJamas");
  const mcxSaudas = list(store, "mcxSaudas");
  const mcxClearings = list(store, "mcxClearings");
  const badlas = list(store, "badlaEntries");
  const bags = list(store, "bags");
  const wax = list(store, "waxFeeds");
  const orders = list(store, "purchaseOrders");
  const parties = list(store, "accountParties");
  const lots = list(store, "materialLots");
  const stockMasters = list(store, "stockMasters");
  const trees = list(store, "waxTrees");
  const boxMoves = list(store, "boxTagMoves");
  const clarityRates = list(store, "clarityRates");
  const rapaportRates = list(store, "rapaportRates");
  const dailyMoves = list(store, "dailyStockMoves");
  const sites = list(store, "sites");

  const needle = q.trim().toLowerCase();
  const shownItems = items.filter((i) => !needle || `${s(i.code)} ${s(i.name)} ${s(i.metal)} ${s(i.stamp)}`.toLowerCase().includes(needle));
  const shownTags = tags.filter((t) => {
    if (tagStatus && s(t.status) !== tagStatus && tab === "tags") {
      /* status filter applies on tag stock */
    }
    if (tagStatus && s(t.status) !== tagStatus) return false;
    return !needle || `${s(t.tagNo)} ${s(t.bagNo)} ${s(t.styleNo)} ${s(t.designCode)} ${s(t.partyName)}`.toLowerCase().includes(needle);
  });

  const links = useMemo(() => {
    return designs.map((d) => {
      const style = s(d.styleNo) || s(d.code);
      const code = s(d.code);
      const name = s(d.name);
      const same = (value: string) => {
        const v = value.toLowerCase();
        return v === style.toLowerCase() || v === code.toLowerCase() || v === name.toLowerCase();
      };
      const linkedBags = bags.filter((b) => same(s(b.styleNo)));
      const linkedWax = wax.filter((w) => same(s(w.design)));
      const linkedTrees = trees.filter((t) => same(s(t.item)) || same(s(t.name)));
      const linkedLines = orders.flatMap((po) =>
        (Array.isArray(po.lines) ? po.lines : [])
          .filter((line) => same(s((line as { styleNo?: string }).styleNo)))
          .map((line) => ({ orderNo: s(po.orderNo), styleNo: s((line as { styleNo?: string }).styleNo), bagId: s((line as { bagId?: string }).bagId) })),
      );
      const linkedTags = tags.filter((t) => s(t.designId) === s(d.id) || same(s(t.styleNo)) || same(s(t.designCode)));
      return { design: d, linkedBags, linkedWax, linkedTrees, linkedLines, linkedTags };
    });
  }, [designs, bags, wax, trees, orders, tags]);

  const tagFine = tags.filter((t) => s(t.status) === "in_stock").reduce((sum, t) => sum + n(t.fineWt), 0);
  const pendingSauda = saudas.filter((row) => s(row.status) !== "settled").reduce((sum, row) => sum + n(row.pendingWt), 0);
  const bullFine = bullion.reduce((sum, row) => sum + (s(row.side) === "purchase" ? n(row.fineWt) : -n(row.fineWt)), 0);
  const previewFine = fineOf(bullGross - bullLess, bullTunch);
  const saudaFine = fineOf(saudaWt, saudaTunch);
  const viewTable = store
    ? stockViewTable(store, viewId, { query: q, weightFrom, weightTo, minAge })
    : { headers: ["View"], rows: [], note: "" };
  const calc = tagCalc(calcGross, calcLess, calcTunch, calcRate, calcLabour);
  const inHandTags = tags.filter((tag) => s(tag.status) === "in_stock");
  const boxedTags = tags.filter((tag) => s(tag.boxNo));

  useEffect(() => {
    const setting = store?.settings?.labelPrint;
    if (!setting) return;
    setLabelLine(setting.shopLine || store.settings.name || "");
    setLabelCopies(setting.copies || 1);
    setLabelBarcode(setting.showBarcode === false ? "no" : "yes");
    setLabelHallmark(setting.showHallmark === false ? "no" : "yes");
  }, [store]);

  if (loading) return <Empty>Loading stock…</Empty>;
  if (error || !store) return <Empty>{error || "Failed"}</Empty>;

  return (
    <div className="min-w-0">
      <PageHeader
        title="Stock and tags"
        subtitle="Items, tags, designs, sauda, bullion, stock views, box tags, diamond rates, opening, and approval."
      />
      <DeskGuide desk="stock" />
      <Notice msg={msg} />
      <MasterDatalists mm={store.mainMasters} />
      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Items" value={String(items.length)} />
        <Stat label="Tags in stock" value={String(tags.filter((t) => s(t.status) === "in_stock").length)} hint={`${num(tagFine, 3)} g fine`} />
        <Stat label="Designs" value={String(designs.length)} />
        <Stat label="Pending sauda" value={`${num(pendingSauda, 3)} g`} hint={`${num(bullFine, 3)} g bullion fine`} />
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs tabs={TABS} value={tab} onChange={setTab} />
        <Input className="sm:max-w-xs" placeholder="Search code, tag, bag, design" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {tab === "items" && (
        <div className="min-w-0 space-y-4">
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <Panel title="Item master">
            {shownItems.length === 0 ? (
              <Empty>No items yet. Add metal, stamp, purity, and unit.</Empty>
            ) : (
              <DenseTable headers={["Code", "Name", "Category", "Metal", "Stamp", "Purity", "Unit", "Reorder", "Status"]}>
                {shownItems.map((item) => (
                  <DenseRow
                    key={s(item.id)}
                    selected={s(item.id) === itemId}
                    onClick={() => {
                      setItemId(s(item.id));
                      setItemCode(s(item.code));
                      setItemName(s(item.name));
                      setItemMetal(s(item.metal, "gold"));
                      setItemStamp(s(item.stamp));
                      setItemCategory(s(item.category));
                      setItemPurity(n(item.purity) || 91.6);
                      setItemUnit(s(item.unit, "g"));
                      setReorderLevel(n(item.reorderLevel));
                      setMinStock(n(item.minStock));
                      setItemRemark(s(item.remark));
                      setItemGroupCode(s(item.groupCode));
                      setItemTagCode(s(item.taggingCode));
                    }}
                  >
                    <td className={dtd}>{s(item.code)}</td>
                    <td className={dtx}>{s(item.name)}</td>
                    <td className={dtx}>{s(item.category) || "—"}</td>
                    <td className={dtx}>{s(item.metal)}</td>
                    <td className={dtx}>
                      {s(item.stamp) ? (item.qualityId ? s(item.stamp) : <Badge tone="warn">{s(item.stamp)} · not in master</Badge>) : "—"}
                    </td>
                    <td className={dtd}>{num(n(item.purity), 2)}</td>
                    <td className={dtx}>{s(item.unit)}</td>
                    <td className={dtd}>{n(item.reorderLevel) ? num(n(item.reorderLevel), 3) : "—"}</td>
                    <td className={dtx}>
                      <Badge tone={item.active === false ? "warn" : "good"}>{item.active === false ? "Inactive" : "Active"}</Badge>
                    </td>
                  </DenseRow>
                ))}
              </DenseTable>
            )}
          </Panel>
          <Panel title="Save item">
            <div className="space-y-3">
              <Field label="Code">
                <Input value={itemCode} onChange={(e) => setItemCode(e.target.value)} />
              </Field>
              <Field label="Name">
                <Input value={itemName} onChange={(e) => setItemName(e.target.value)} />
              </Field>
              <Field label="Metal">
                <Select value={itemMetal} onChange={(e) => setItemMetal(e.target.value)}>
                  <option value="gold">Gold</option>
                  <option value="silver">Silver</option>
                  <option value="platinum">Platinum</option>
                </Select>
              </Field>
              <Field label="Category">
                <Select value={itemCategory} onChange={(e) => setItemCategory(e.target.value)}>
                  <option value="">None</option>
                  {mmData.categories.map((c) => <option key={c.id} value={c.name}>{c.name} ({c.code})</option>)}
                  {itemCategory && !mmData.categories.some((c) => c.name === itemCategory) ? <option value={itemCategory}>{itemCategory} (not in master)</option> : null}
                </Select>
              </Field>
              <Field label="Stamp (metal quality)">
                <Select value={itemStamp} onChange={(e) => setItemStamp(e.target.value)}>
                  <option value="">No stamp, enter purity</option>
                  {mmData.metalQualities.map((mq) => <option key={mq.id} value={mq.code}>{mq.code} · {mq.clarityPct}%</option>)}
                  {itemStamp && !stampQuality ? <option value={itemStamp}>{itemStamp} (not in master)</option> : null}
                </Select>
              </Field>
              <Field label="Purity %">
                <Input
                  type="number"
                  step="0.01"
                  readOnly={Boolean(stampQuality)}
                  className={stampQuality ? "bg-[var(--mist)] text-[var(--muted)]" : ""}
                  value={stampQuality ? stampQuality.clarityPct : itemPurity}
                  onChange={(e) => setItemPurity(Number(e.target.value))}
                />
              </Field>
              <p className="-mt-1 text-xs text-[var(--muted)]">
                {stampQuality ? (
                  <>
                    Purity comes from Main master, metal quality {stampQuality.code}.{" "}
                    <Link className="text-[var(--accent)] hover:underline" href="/app/mfg-masters?tab=mainmaster">Change it there</Link>
                  </>
                ) : itemStamp ? (
                  `Stamp ${itemStamp} is not in Main master. Pick one from the list, or choose "No stamp".`
                ) : (
                  "No stamp: type the purity. Pick a stamp to take purity from Main master."
                )}
              </p>
              <Field label="Unit">
                <Select value={itemUnit} onChange={(e) => setItemUnit(e.target.value)}>
                  <option value="g">g</option>
                  <option value="ct">ct</option>
                  <option value="pcs">pcs</option>
                </Select>
              </Field>
              <Button
                disabled={busy}
                onClick={() =>
                  exec("save_stock_item", {
                    id: itemId || undefined,
                    code: itemCode,
                    name: itemName,
                    metal: itemMetal,
                    stamp: itemStamp,
                    category: itemCategory,
                    purity: itemPurity,
                    unit: itemUnit,
                  }, itemId ? "Item updated" : "Item saved")
                }
              >
                {itemId ? "Update item" : "Save item"}
              </Button>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="ghost" disabled={busy || !itemId} onClick={() => exec("set_item_active", { id: itemId, active: false }, "Item made inactive")}>
                  Make inactive
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => {
                    setItemId("");
                    setItemCode("");
                    setItemName("");
                    setItemStamp("");
                    setItemCategory("");
                  }}
                >
                  New item
                </Button>
              </div>
              <div className="grid gap-2">
                <Field label="Reorder level">
                  <Input type="number" value={reorderLevel} onChange={(e) => setReorderLevel(Number(e.target.value))} />
                </Field>
                <Field label="Minimum stock">
                  <Input type="number" value={minStock} onChange={(e) => setMinStock(Number(e.target.value))} />
                </Field>
                <Field label="Remark">
                  <Input value={itemRemark} onChange={(e) => setItemRemark(e.target.value)} />
                </Field>
                <Field label="Group code">
                  <Input value={itemGroupCode} onChange={(e) => setItemGroupCode(e.target.value)} />
                </Field>
                <Field label="Tagging code">
                  <Input value={itemTagCode} onChange={(e) => setItemTagCode(e.target.value)} />
                </Field>
                <Button type="button" variant="ghost" disabled={busy || !itemId} onClick={() => exec("save_item_limits", { id: itemId, reorderLevel, minStock, remark: itemRemark, groupCode: itemGroupCode, taggingCode: itemTagCode }, "Item limits saved")}>
                  Save limits
                </Button>
              </div>
              <div className="grid gap-2">
                <Field label="Merge this item">
                  <Select value={mergeFrom} onChange={(e) => setMergeFrom(e.target.value)}>
                    <option value="">Choose item</option>
                    {items.map((item) => <option key={s(item.id)} value={s(item.id)}>{s(item.code)} · {s(item.name)}</option>)}
                  </Select>
                </Field>
                <Field label="Into item">
                  <Select value={mergeInto} onChange={(e) => setMergeInto(e.target.value)}>
                    <option value="">Keep this item</option>
                    {items.map((item) => <option key={s(item.id)} value={s(item.id)}>{s(item.code)} · {s(item.name)}</option>)}
                  </Select>
                </Field>
                <Button type="button" variant="ghost" disabled={busy || !mergeFrom || !mergeInto} onClick={() => exec("merge_stock_items", { fromId: mergeFrom, intoId: mergeInto }, "Items merged")}>
                  Merge items
                </Button>
              </div>
            </div>
          </Panel>
        </div>
          <Panel title="Item masters">
            <div className="grid gap-2 sm:grid-cols-2">
              <Field label="Master">
                <Select value={masterKind} onChange={(e) => setMasterKind(e.target.value)}>
                  <option value="groupCode">Group code</option>
                  <option value="unit">Unit</option>
                  <option value="remark">Remark</option>
                  <option value="taggingCode">Tagging code</option>
                  <option value="extraField">Extra field</option>
                  <option value="itemRate">Item rate</option>
                  <option value="stampRate">Stamp rate</option>
                </Select>
              </Field>
              <Field label="Name"><Input value={masterName} onChange={(e) => setMasterName(e.target.value)} /></Field>
              <Field label="Code"><Input value={masterCode} onChange={(e) => setMasterCode(e.target.value)} /></Field>
              <Field label="Rate"><Input type="number" value={masterRate} onChange={(e) => setMasterRate(Number(e.target.value))} /></Field>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button disabled={busy} onClick={() => exec("save_stock_master", { id: masterId || undefined, kind: masterKind, name: masterName, code: masterCode, rate: masterRate, itemName: masterName, stamp: masterName }, masterId ? "Master updated" : "Master saved")}>
                {masterId ? "Update master" : "Save master"}
              </Button>
              <Button type="button" variant="ghost" disabled={busy || !masterId} onClick={() => exec("delete_stock_master", { id: masterId }, "Master deleted")}>
                Delete master
              </Button>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <Field label="Merge master">
                <Select value={masterId} onChange={(e) => setMasterId(e.target.value)}>
                  <option value="">Choose</option>
                  {stockMasters.map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.kind)} · {s(row.name)}</option>)}
                </Select>
              </Field>
              <Field label="Keep master">
                <Select value={masterInto} onChange={(e) => setMasterInto(e.target.value)}>
                  <option value="">Choose</option>
                  {stockMasters.map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.kind)} · {s(row.name)}</option>)}
                </Select>
              </Field>
            </div>
            <Button className="mt-2" type="button" variant="ghost" disabled={busy || !masterId || !masterInto} onClick={() => exec("merge_stock_master", { fromId: masterId, intoId: masterInto }, "Masters merged")}>
              Merge masters
            </Button>
            <div className="mt-3">
              <DenseTable headers={["Kind", "Name", "Code", "Rate"]}>
                {stockMasters.map((row) => (
                  <DenseRow
                    key={s(row.id)}
                    selected={s(row.id) === masterId}
                    onClick={() => {
                      setMasterId(s(row.id));
                      setMasterKind(s(row.kind, "groupCode"));
                      setMasterName(s(row.name));
                      setMasterCode(s(row.code));
                      setMasterRate(n(row.rate));
                    }}
                  >
                    <td className={dtx}>{s(row.kind)}</td>
                    <td className={dtx}>{s(row.name)}</td>
                    <td className={dtd}>{s(row.code)}</td>
                    <td className={dtd}>{n(row.rate) ? num(n(row.rate), 2) : "—"}</td>
                  </DenseRow>
                ))}
              </DenseTable>
            </div>
          </Panel>
          <StockItemDesk store={store} busy={busy} exec={exec} />
        </div>
      )}

      {tab === "tags" && (
        <div className="min-w-0 space-y-4">
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <Panel title="Tag stock">
            <div className="mb-3 max-w-xs">
              <Field label="Status">
                <Select value={tagStatus} onChange={(e) => setTagStatus(e.target.value)}>
                  <option value="">All</option>
                  <option value="in_stock">In stock</option>
                  <option value="issued">Issued</option>
                  <option value="sold">Sold</option>
                  <option value="melted">Melted</option>
                </Select>
              </Field>
            </div>
            {shownTags.length === 0 ? (
              <Empty>No tags yet. Create a tag from a bag.</Empty>
            ) : (
              <DenseTable headers={["Tag", "Bag", "Design", "Gross", "Net", "Tunch", "Fine", "Status", "Party", "Box", "Move"]}>
                {shownTags.map((tag) => (
                  <DenseRow key={s(tag.id)}>
                    <td className={dtd}>{s(tag.tagNo)}</td>
                    <td className={dtx}>
                      <Link className="text-[var(--accent)]" href="/app/bags">
                        {s(tag.bagNo) || "—"}
                      </Link>
                    </td>
                    <td className={dtx}>{s(tag.designCode) || s(tag.styleNo) || "—"}</td>
                    <td className={dtd}>{num(n(tag.grossWt), 3)}</td>
                    <td className={dtd}>{num(n(tag.netWt), 3)}</td>
                    <td className={dtd}>{num(n(tag.tunch), 2)}</td>
                    <td className={dtd}>{num(n(tag.fineWt), 3)}</td>
                    <td className={dtx}>{s(tag.status).replace("_", " ")}</td>
                    <td className={dtx}>{s(tag.partyName) || "—"}</td>
                    <td className={dtx}>{s(tag.boxNo) || "—"}</td>
                    <td className={dtx}>
                      <Select
                        value={s(tag.status)}
                        disabled={busy || s(tag.status) === "sold"}
                        onChange={(e) => exec("set_tag_status", { id: s(tag.id), status: e.target.value })}
                      >
                        <option value="in_stock">In stock</option>
                        <option value="issued">Issued</option>
                        <option value="sold">Sold</option>
                        <option value="melted">Melted</option>
                      </Select>
                    </td>
                  </DenseRow>
                ))}
              </DenseTable>
            )}
          </Panel>
          <Panel title="Tag from bag">
            <div className="space-y-3">
              <Field label="Bag">
                <Select value={bagId} onChange={(e) => setBagId(e.target.value)}>
                  <option value="">Choose bag</option>
                  {bags.map((bag) => (
                    <option key={s(bag.id)} value={s(bag.id)}>
                      {s(bag.bagNo)} · {s(bag.styleNo)} · {num(n(bag.grossWt), 3)} g
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Tag number">
                <Input value={tagNo} onChange={(e) => setTagNo(e.target.value)} placeholder="Leave blank to use bag number" />
              </Field>
              <Button disabled={busy || !bagId} onClick={() => exec("tag_from_bag", { bagId, tagNo })}>
                Create tag
              </Button>
              <p className="text-xs text-[var(--muted)]">Fine is net weight × tunch / 100. The tag keeps the bag, style, design, and party.</p>
            </div>
          </Panel>
        </div>
          <StockTagDesk store={store} busy={busy} exec={exec} />
        </div>
      )}

      {tab === "links" && (
        <Panel title="Design connections">
          <p className="mb-3 text-sm text-[var(--muted)]">
            Every style from Style master shows here with its bags, wax, orders, and tags.{" "}
            <Link className="font-medium text-[var(--accent)] underline-offset-2 hover:underline" href="/app/styles">
              Add or edit a design in Style master
            </Link>
          </p>
          {links.length === 0 ? (
            <Empty>No designs yet. Add one in Style master.</Empty>
          ) : (
            <DenseTable headers={["Design", "Bags", "Wax", "Casting", "Orders", "Tags"]}>
              {links.map((row) => (
                <DenseRow key={s(row.design.id)}>
                  <td className={dtx}>
                    {s(row.design.code)} · {s(row.design.name)}
                  </td>
                  <td className={dtx}>
                    {row.linkedBags.length ? (
                      <Link className="text-[var(--accent)]" href="/app/bags">
                        {row.linkedBags.map((b) => s(b.bagNo)).slice(0, 6).join(", ")}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className={dtx}>
                    {row.linkedWax.length ? (
                      <Link className="text-[var(--accent)]" href="/app/production">
                        {row.linkedWax.map((w) => s(w.waxNo)).slice(0, 4).join(", ")}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className={dtx}>
                    {row.linkedTrees.length ? (
                      <Link className="text-[var(--accent)]" href="/app/wax-tree">
                        {row.linkedTrees.map((t) => s(t.number) || s(t.name)).slice(0, 4).join(", ")}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className={dtx}>
                    {row.linkedLines.length ? (
                      <Link className="text-[var(--accent)]" href="/app/po-orders">
                        {row.linkedLines.map((line) => line.orderNo).slice(0, 4).join(", ")}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className={dtd}>{row.linkedTags.length || "—"}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}
        </Panel>
      )}

      {tab === "sauda" && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <Panel title="Pending sauda">
            {saudas.length === 0 ? (
              <Empty>No pending sauda.</Empty>
            ) : (
              <DenseTable headers={["No", "Party", "Side", "Metal", "Weight", "Pending", "Tunch", "Fine", "Rate", "Amount", "Status", "Settle"]}>
                {saudas.map((row) => (
                  <DenseRow key={s(row.id)}>
                    <td className={dtd}>{s(row.number)}</td>
                    <td className={dtx}>
                      <Link className="text-[var(--accent)]" href="/app/accounts">
                        {s(row.partyName)}
                      </Link>
                    </td>
                    <td className={dtx}>{s(row.side)}</td>
                    <td className={dtx}>{s(row.metal)}</td>
                    <td className={dtd}>{num(n(row.weight), 3)}</td>
                    <td className={dtd}>{num(n(row.pendingWt), 3)}</td>
                    <td className={dtd}>{num(n(row.tunch), 2)}</td>
                    <td className={dtd}>{num(n(row.fineWt), 3)}</td>
                    <td className={dtd}>{num(n(row.rate), 2)}</td>
                    <td className={dtd}>{inr(n(row.amount))}</td>
                    <td className={dtx}>{s(row.status)}</td>
                    <td className={dtx}>
                      {s(row.status) === "settled" ? (
                        "—"
                      ) : (
                        <Button
                          variant="ghost"
                          disabled={busy}
                          onClick={() => exec("settle_sauda", { id: s(row.id), weight: settleWt || n(row.pendingWt) })}
                        >
                          Settle
                        </Button>
                      )}
                    </td>
                  </DenseRow>
                ))}
              </DenseTable>
            )}
          </Panel>
          <Panel title="Book sauda">
            <div className="space-y-3">
              <Field label="Party">
                <Select value={saudaParty} onChange={(e) => setSaudaParty(e.target.value)}>
                  <option value="">Choose party</option>
                  {parties.map((party) => (
                    <option key={s(party.id)} value={s(party.id)}>
                      {s(party.name)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Side">
                <Select value={saudaSide} onChange={(e) => setSaudaSide(e.target.value)}>
                  <option value="buy">Buy</option>
                  <option value="sell">Sell</option>
                </Select>
              </Field>
              <Field label="Metal">
                <Select value={saudaMetal} onChange={(e) => setSaudaMetal(e.target.value)}>
                  <option value="gold">Gold</option>
                  <option value="silver">Silver</option>
                </Select>
              </Field>
              <Field label="Weight">
                <Input type="number" step="0.001" value={saudaWt} onChange={(e) => setSaudaWt(Number(e.target.value))} />
              </Field>
              <Field label="Tunch">
                <Input type="number" step="0.01" value={saudaTunch} onChange={(e) => setSaudaTunch(Number(e.target.value))} />
              </Field>
              <Field label="Rate per fine gram">
                <Input type="number" step="0.01" value={saudaRate} onChange={(e) => setSaudaRate(Number(e.target.value))} />
              </Field>
              <p className="text-sm">
                Fine {num(saudaFine, 3)} g · Amount {inr(Math.round(saudaFine * saudaRate * 100) / 100)}
              </p>
              <Button
                disabled={busy || !saudaParty}
                onClick={() =>
                  exec("save_sauda", {
                    partyId: saudaParty,
                    side: saudaSide,
                    metal: saudaMetal,
                    weight: saudaWt,
                    tunch: saudaTunch,
                    rate: saudaRate,
                  })
                }
              >
                Book sauda
              </Button>
              <Field label="Settle weight">
                <Input type="number" step="0.001" value={settleWt} onChange={(e) => setSettleWt(Number(e.target.value))} placeholder="Blank settles the pending weight" />
              </Field>
            </div>
          </Panel>
        </div>
      )}

      {tab === "bullion" && (
        <div className="min-w-0 space-y-4">
        <Tabs
          tabs={[
            { id: "trade", label: "Purchase and sale" },
            { id: "naam", label: "Naam jama" },
            { id: "names", label: "Bullion names" },
            { id: "rates", label: "MCX rates" },
            { id: "sauda", label: "Party sauda" },
            { id: "clearing", label: "Clearing" },
            { id: "standings", label: "Standings" },
            { id: "badla", label: "Badla" },
            { id: "bhav", label: "Daily bhav" },
          ]}
          value={bullView}
          onChange={setBullView}
        />
        {bullView === "trade" && (
        <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <Panel title="Bullion purchase and sale">
            {bullion.length === 0 ? (
              <Empty>No bullion entries yet.</Empty>
            ) : (
              <DenseTable headers={["No", "Side", "Party", "Metal", "Gross", "Net", "Tunch", "Fine", "Rate", "Amount", "Lot"]}>
                {bullion.map((row) => (
                  <DenseRow key={s(row.id)}>
                    <td className={dtd}>{s(row.number)}</td>
                    <td className={dtx}>{s(row.side)}</td>
                    <td className={dtx}>
                      <Link className="text-[var(--accent)]" href="/app/accounts">
                        {s(row.partyName)}
                      </Link>
                    </td>
                    <td className={dtx}>{s(row.metal)}</td>
                    <td className={dtd}>{num(n(row.grossWt), 3)}</td>
                    <td className={dtd}>{num(n(row.netWt), 3)}</td>
                    <td className={dtd}>{num(n(row.tunch), 2)}</td>
                    <td className={dtd}>{num(n(row.fineWt), 3)}</td>
                    <td className={dtd}>{num(n(row.rate), 2)}</td>
                    <td className={dtd}>{inr(n(row.amount))}</td>
                    <td className={dtx}>
                      <Link className="text-[var(--accent)]" href="/app/material">
                        {s(lots.find((lot) => s(lot.id) === s(row.lotId))?.code) || "Lot"}
                      </Link>
                    </td>
                  </DenseRow>
                ))}
              </DenseTable>
            )}
          </Panel>
          <Panel title="Post bullion">
            <div className="space-y-3">
              <Field label="Side">
                <Select value={bullSide} onChange={(e) => setBullSide(e.target.value)}>
                  <option value="purchase">Purchase</option>
                  <option value="sale">Sale</option>
                </Select>
              </Field>
              <Field label="Party">
                <Select value={bullParty} onChange={(e) => setBullParty(e.target.value)}>
                  <option value="">Choose party</option>
                  {parties.map((party) => (
                    <option key={s(party.id)} value={s(party.id)}>
                      {s(party.name)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Metal">
                <Select value={bullMetal} onChange={(e) => setBullMetal(e.target.value)}>
                  <option value="gold">Gold</option>
                  <option value="silver">Silver</option>
                  {bullionNames.map((row) => (
                    <option key={s(row.id)} value={s(row.name)}>{s(row.name)}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Material lot">
                <Select value={bullLot} onChange={(e) => setBullLot(e.target.value)}>
                  <option value="">Match metal lot</option>
                  {lots
                    .filter((lot) => s(lot.type) === "metal")
                    .map((lot) => (
                      <option key={s(lot.id)} value={s(lot.id)}>
                        {s(lot.code)} · {s(lot.name)} · {num(n(lot.weight), 3)} g
                      </option>
                    ))}
                </Select>
              </Field>
              <Field label="Gross weight">
                <Input type="number" step="0.001" value={bullGross} onChange={(e) => setBullGross(Number(e.target.value))} />
              </Field>
              <Field label="Less weight">
                <Input type="number" step="0.001" value={bullLess} onChange={(e) => setBullLess(Number(e.target.value))} />
              </Field>
              <Field label="Tunch">
                <Input type="number" step="0.01" value={bullTunch} onChange={(e) => setBullTunch(Number(e.target.value))} />
              </Field>
              <Field label="Rate per fine gram">
                <Input type="number" step="0.01" value={bullRate} onChange={(e) => setBullRate(Number(e.target.value))} />
              </Field>
              <p className="text-sm">
                Fine {num(previewFine, 3)} g · Amount {inr(Math.round(previewFine * bullRate * 100) / 100)}
              </p>
              <Button
                disabled={busy || !bullParty}
                onClick={() =>
                  exec("post_bullion", {
                    side: bullSide,
                    partyId: bullParty,
                    metal: bullMetal,
                    lotId: bullLot,
                    grossWt: bullGross,
                    lessWt: bullLess,
                    tunch: bullTunch,
                    rate: bullRate,
                  })
                }
              >
                Post bullion
              </Button>
            </div>
          </Panel>
        </div>
        )}
        {bullView === "naam" && (
          <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
            <Panel title="Naam and jama">
              {naamJamas.length === 0 ? <Empty>No naam or jama yet. Naam increases the party fine. Jama reduces it.</Empty> : (
                <DenseTable headers={["No", "Party", "Side", "Metal", "Weight", "Tunch", "Fine", "Date"]}>
                  {naamJamas.map((row) => (
                    <DenseRow key={s(row.id)}>
                      <td className={dtd}>{s(row.number)}</td>
                      <td className={dtx}>{s(row.partyName)}</td>
                      <td className={dtx}>{s(row.side)}</td>
                      <td className={dtx}>{s(row.metal)}</td>
                      <td className={dtd}>{num(n(row.weight), 3)}</td>
                      <td className={dtd}>{num(n(row.tunch), 2)}</td>
                      <td className={dtd}>{num(n(row.fineWt), 3)}</td>
                      <td className={dtd}>{s(row.date)}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
              )}
            </Panel>
            <Panel title="Post naam or jama">
              <div className="space-y-3">
                <Field label="Party">
                  <Select value={njParty} onChange={(e) => setNjParty(e.target.value)}>
                    <option value="">Choose party</option>
                    {parties.map((party) => <option key={s(party.id)} value={s(party.id)}>{s(party.name)}</option>)}
                  </Select>
                </Field>
                <Field label="Side">
                  <Select value={njSide} onChange={(e) => setNjSide(e.target.value)}>
                    <option value="naam">Naam</option>
                    <option value="jama">Jama</option>
                  </Select>
                </Field>
                <Field label="Metal">
                  <Select value={njMetal} onChange={(e) => setNjMetal(e.target.value)}>
                    <option value="gold">Gold</option>
                    <option value="silver">Silver</option>
                    {bullionNames.map((row) => <option key={s(row.id)} value={s(row.name)}>{s(row.name)}</option>)}
                  </Select>
                </Field>
                <Field label="Weight"><Input type="number" step="0.001" value={njWeight} onChange={(e) => setNjWeight(Number(e.target.value))} /></Field>
                <Field label="Tunch"><Input type="number" step="0.01" value={njTunch} onChange={(e) => setNjTunch(Number(e.target.value))} /></Field>
                <p className="text-sm">Fine {num(fineOf(njWeight, njTunch), 3)} g</p>
                <Button disabled={busy || !njParty} onClick={() => exec("post_naam_jama", { partyId: njParty, side: njSide, metal: njMetal, weight: njWeight, tunch: njTunch, date: todayISO() }, "Naam jama saved")}>Save naam jama</Button>
              </div>
            </Panel>
          </div>
        )}
        {bullView === "names" && (
          <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
            <Panel title="Bullion names">
              {bullionNames.length === 0 ? <Empty>No bullion name yet. Save the names used on bullion and MCX.</Empty> : (
                <DenseTable headers={["Name", "Metal"]}>
                  {bullionNames.map((row) => (
                    <DenseRow key={s(row.id)}>
                      <td className={dtx}>{s(row.name)}</td>
                      <td className={dtx}>{s(row.metal)}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
              )}
            </Panel>
            <Panel title="Save bullion name">
              <div className="space-y-3">
                <Field label="Name"><Input value={bullName} onChange={(e) => setBullName(e.target.value)} /></Field>
                <Field label="Metal">
                  <Select value={bullNameMetal} onChange={(e) => setBullNameMetal(e.target.value)}>
                    <option value="gold">Gold</option>
                    <option value="silver">Silver</option>
                  </Select>
                </Field>
                <Button disabled={busy || !bullName} onClick={() => exec("save_bullion_name", { name: bullName, metal: bullNameMetal }, "Bullion name saved")}>Save name</Button>
              </div>
            </Panel>
          </div>
        )}
        {bullView === "rates" && (
          <Panel title="MCX rates">
            <p className="mb-3 text-sm text-[var(--muted)]">Standings use these rates for open party sauda. Saved gold {num(n(store?.settings?.mcxGoldRate), 2)} · silver {num(n(store?.settings?.mcxSilverRate), 2)}.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Gold rate"><Input type="number" step="0.01" value={mcxGold} onChange={(e) => setMcxGold(Number(e.target.value))} /></Field>
              <Field label="Silver rate"><Input type="number" step="0.01" value={mcxSilver} onChange={(e) => setMcxSilver(Number(e.target.value))} /></Field>
            </div>
            <Button className="mt-3" disabled={busy} onClick={() => exec("save_mcx_rates", { gold: mcxGold, silver: mcxSilver }, "MCX rates saved")}>Save MCX rates</Button>
          </Panel>
        )}
        {bullView === "sauda" && (
          <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
            <Panel title="Party sauda">
              {mcxSaudas.length === 0 ? <Empty>No MCX party sauda yet.</Empty> : (
                <DenseTable headers={["No", "Party", "Side", "Metal", "Qty", "Rate", "Status", "Date"]}>
                  {mcxSaudas.map((row) => (
                    <DenseRow key={s(row.id)}>
                      <td className={dtd}>{s(row.number)}</td>
                      <td className={dtx}>{s(row.partyName)}</td>
                      <td className={dtx}>{s(row.side)}</td>
                      <td className={dtx}>{s(row.metal)}</td>
                      <td className={dtd}>{num(n(row.qty), 3)}</td>
                      <td className={dtd}>{num(n(row.rate), 2)}</td>
                      <td className={dtx}>{s(row.status)}</td>
                      <td className={dtd}>{s(row.date)}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
              )}
            </Panel>
            <Panel title="Book party sauda">
              <div className="space-y-3">
                <Field label="Party">
                  <Select value={mxParty} onChange={(e) => setMxParty(e.target.value)}>
                    <option value="">Choose party</option>
                    {parties.map((party) => <option key={s(party.id)} value={s(party.id)}>{s(party.name)}</option>)}
                  </Select>
                </Field>
                <Field label="Side">
                  <Select value={mxSide} onChange={(e) => setMxSide(e.target.value)}>
                    <option value="buy">Buy</option>
                    <option value="sell">Sell</option>
                  </Select>
                </Field>
                <Field label="Metal">
                  <Select value={mxMetal} onChange={(e) => setMxMetal(e.target.value)}>
                    <option value="gold">Gold</option>
                    <option value="silver">Silver</option>
                    {bullionNames.map((row) => <option key={s(row.id)} value={s(row.name)}>{s(row.name)}</option>)}
                  </Select>
                </Field>
                <Field label="Quantity"><Input type="number" step="0.001" value={mxQty} onChange={(e) => setMxQty(Number(e.target.value))} /></Field>
                <Field label="Rate"><Input type="number" step="0.01" value={mxRate} onChange={(e) => setMxRate(Number(e.target.value))} /></Field>
                <Button disabled={busy || !mxParty} onClick={() => exec("save_mcx_sauda", { partyId: mxParty, side: mxSide, metal: mxMetal, qty: mxQty, rate: mxRate, date: todayISO() }, "Party sauda saved")}>Save party sauda</Button>
              </div>
            </Panel>
          </div>
        )}
        {bullView === "clearing" && (
          <div className="grid min-w-0 gap-4 xl:grid-cols-2">
            <Panel title="Open clearing">
              {mcxSaudas.filter((row) => s(row.status) === "open").length === 0 ? <Empty>No open party sauda to clear.</Empty> : (
                <DenseTable headers={["No", "Party", "Side", "Qty", "Rate"]} compact>
                  {mcxSaudas.filter((row) => s(row.status) === "open").map((row) => (
                    <DenseRow key={s(row.id)}>
                      <td className={dtd}>{s(row.number)}</td>
                      <td className={dtx}>{s(row.partyName)}</td>
                      <td className={dtx}>{s(row.side)}</td>
                      <td className={dtd}>{num(n(row.qty), 3)}</td>
                      <td className={dtd}>{num(n(row.rate), 2)}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
              )}
              <div className="mt-3 space-y-3">
                <Field label="Open sauda">
                  <Select value={mxClearId} onChange={(e) => setMxClearId(e.target.value)}>
                    <option value="">Choose sauda</option>
                    {mcxSaudas.filter((row) => s(row.status) === "open").map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.number)} · {s(row.partyName)}</option>)}
                  </Select>
                </Field>
                <Field label="Clearing rate"><Input type="number" step="0.01" value={mxClearRate} onChange={(e) => setMxClearRate(Number(e.target.value))} /></Field>
                <Button disabled={busy || !mxClearId} onClick={() => exec("clear_mcx_sauda", { id: mxClearId, clearRate: mxClearRate, date: todayISO() }, "Sauda cleared")}>Clear sauda</Button>
              </div>
            </Panel>
            <Panel title="Clearings">
              {mcxClearings.length === 0 ? <Empty>No clearing yet.</Empty> : (
                <DenseTable headers={["Sauda", "Rate", "Difference", "Date", ""]} compact>
                  {mcxClearings.map((row) => (
                    <DenseRow key={s(row.id)}>
                      <td className={dtd}>{s(row.saudaNo)}</td>
                      <td className={dtd}>{num(n(row.clearRate), 2)}</td>
                      <td className={dtd}>{num(n(row.difference), 2)}</td>
                      <td className={dtd}>{s(row.date)}</td>
                      <td className={dtx}><Button variant="ghost" disabled={busy} onClick={() => exec("delete_mcx_clearing", { id: s(row.id) }, "Clearing deleted")}>Delete</Button></td>
                    </DenseRow>
                  ))}
                </DenseTable>
              )}
              <Field label="Clearing to delete">
                <Select value={mxDeleteId} onChange={(e) => setMxDeleteId(e.target.value)}>
                  <option value="">Choose clearing</option>
                  {mcxClearings.map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.saudaNo)}</option>)}
                </Select>
              </Field>
              <Button className="mt-3" variant="ghost" disabled={busy || !mxDeleteId} onClick={() => exec("delete_mcx_clearing", { id: mxDeleteId }, "Clearing deleted")}>Delete clearing</Button>
            </Panel>
          </div>
        )}
        {bullView === "standings" && (
          <Panel title="MCX standings and hisab">
            <div className="mb-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
              <Field label="Party for hisab print">
                <Select value={hisabParty} onChange={(e) => setHisabParty(e.target.value)}>
                  <option value="">All parties</option>
                  {parties.map((party) => <option key={s(party.id)} value={s(party.id)}>{s(party.name)}</option>)}
                </Select>
              </Field>
              <div className="flex items-end">
                <Button
                  variant="ghost"
                  onClick={() => {
                    const gold = n(store?.settings?.mcxGoldRate);
                    const silver = n(store?.settings?.mcxSilverRate);
                    const rows = mcxSaudas.filter((row) => !hisabParty || s(row.partyId) === hisabParty);
                    const body = rows.map((row) => {
                      const mark = s(row.metal).toLowerCase().includes("silver") ? silver : gold;
                      const diff = s(row.status) === "open" && mark > 0 ? (mark - n(row.rate)) * n(row.qty) * (s(row.side) === "buy" ? 1 : -1) : 0;
                      return `<tr><td>${s(row.number)}</td><td>${s(row.partyName)}</td><td>${s(row.side)}</td><td>${s(row.metal)}</td><td>${num(n(row.qty), 3)}</td><td>${num(n(row.rate), 2)}</td><td>${s(row.status)}</td><td>${num(diff, 2)}</td></tr>`;
                    }).join("");
                    printHtml("MCX hisab", `<h1>MCX hisab</h1><p class="meta">Gold ${num(gold, 2)} · Silver ${num(silver, 2)}</p><table><thead><tr><th>No</th><th>Party</th><th>Side</th><th>Metal</th><th>Qty</th><th>Rate</th><th>Status</th><th>Standing</th></tr></thead><tbody>${body || "<tr><td colspan='8'>No party sauda</td></tr>"}</tbody></table>`);
                  }}
                >
                  Print hisab
                </Button>
              </div>
            </div>
            {mcxSaudas.length === 0 ? <Empty>No party sauda yet. Standings appear after a party sauda is saved.</Empty> : (
              <DenseTable headers={["Party", "Open qty", "Standing"]}>
                {Object.values(mcxSaudas.filter((row) => s(row.status) === "open").reduce<Record<string, { party: string; qty: number; standing: number }>>((acc, row) => {
                  const key = s(row.partyId);
                  const mark = s(row.metal).toLowerCase().includes("silver") ? n(store?.settings?.mcxSilverRate) : n(store?.settings?.mcxGoldRate);
                  const standing = mark > 0 ? (mark - n(row.rate)) * n(row.qty) * (s(row.side) === "buy" ? 1 : -1) : 0;
                  const cur = acc[key] || { party: s(row.partyName), qty: 0, standing: 0 };
                  cur.qty += n(row.qty);
                  cur.standing += standing;
                  acc[key] = cur;
                  return acc;
                }, {})).map((row) => (
                  <DenseRow key={row.party}>
                    <td className={dtx}>{row.party}</td>
                    <td className={dtd}>{num(row.qty, 3)}</td>
                    <td className={dtd}>{num(row.standing, 2)}</td>
                  </DenseRow>
                ))}
              </DenseTable>
            )}
          </Panel>
        )}
        {bullView === "bhav" && <StockBhavDesk store={store} busy={busy} exec={exec} />}
        {bullView === "badla" && (
          <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
            <Panel title="Badla register">
              {badlas.length === 0 ? <Empty>No badla yet. Save a badla, then settle it at the closing rate.</Empty> : (
                <DenseTable headers={["No", "Party", "Metal", "Weight", "Rate", "Settle", "Difference", "Status"]}>
                  {badlas.map((row) => (
                    <DenseRow key={s(row.id)}>
                      <td className={dtd}>{s(row.number)}</td>
                      <td className={dtx}>{s(row.partyName)}</td>
                      <td className={dtx}>{s(row.metal)}</td>
                      <td className={dtd}>{num(n(row.weight), 3)}</td>
                      <td className={dtd}>{num(n(row.rate), 2)}</td>
                      <td className={dtd}>{n(row.settleRate) ? num(n(row.settleRate), 2) : "—"}</td>
                      <td className={dtd}>{num(n(row.difference), 2)}</td>
                      <td className={dtx}>{s(row.status)}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
              )}
            </Panel>
            <Panel title="Save or settle badla">
              <div className="space-y-3">
                <Field label="Party">
                  <Select value={bdParty} onChange={(e) => setBdParty(e.target.value)}>
                    <option value="">Market</option>
                    {parties.map((party) => <option key={s(party.id)} value={s(party.name)}>{s(party.name)}</option>)}
                  </Select>
                </Field>
                <Field label="Metal">
                  <Select value={bdMetal} onChange={(e) => setBdMetal(e.target.value)}>
                    <option value="gold">Gold</option>
                    <option value="silver">Silver</option>
                  </Select>
                </Field>
                <Field label="Weight"><Input type="number" step="0.001" value={bdWeight} onChange={(e) => setBdWeight(Number(e.target.value))} /></Field>
                <Field label="Rate"><Input type="number" step="0.01" value={bdRate} onChange={(e) => setBdRate(Number(e.target.value))} /></Field>
                <Button disabled={busy} onClick={() => exec("save_badla", { partyName: bdParty || "Market", metal: bdMetal, weight: bdWeight, rate: bdRate, date: todayISO() }, "Badla saved")}>Save badla</Button>
                <Field label="Open badla">
                  <Select value={bdId} onChange={(e) => setBdId(e.target.value)}>
                    <option value="">Choose badla</option>
                    {badlas.filter((row) => s(row.status) === "open").map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.number)}</option>)}
                  </Select>
                </Field>
                <Field label="Settle rate"><Input type="number" step="0.01" value={bdSettle} onChange={(e) => setBdSettle(Number(e.target.value))} /></Field>
                <Button variant="ghost" disabled={busy || !bdId} onClick={() => exec("settle_badla", { id: bdId, settleRate: bdSettle }, "Badla settled")}>Settle badla</Button>
              </div>
            </Panel>
          </div>
        )}
        </div>
      )}

      {tab === "views" && (
        <div className="min-w-0 space-y-4">
        <div className="grid gap-4">
          <Panel title="Stock and tag views">
            <p className="mb-3 text-sm text-[var(--muted)]">{viewTable.note}</p>
            <div className="mb-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              <Field label="View">
                <Select value={viewId} onChange={(e) => setViewId(e.target.value as StockViewId)}>
                  {STOCK_VIEWS.map((view) => (
                    <option key={view.id} value={view.id}>
                      {view.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Weight from">
                <Input type="number" step="0.001" value={weightFrom} onChange={(e) => setWeightFrom(Number(e.target.value))} />
              </Field>
              <Field label="Weight to">
                <Input type="number" step="0.001" value={weightTo} onChange={(e) => setWeightTo(Number(e.target.value))} />
              </Field>
              <Field label="Minimum age days">
                <Input type="number" value={minAge} onChange={(e) => setMinAge(Number(e.target.value))} />
              </Field>
            </div>
            {viewTable.rows.length === 0 ? (
              <Empty>No rows in this view yet.</Empty>
            ) : (
              <DenseTable headers={viewTable.headers}>
                {viewTable.rows.map((row, index) => (
                  <DenseRow
                    key={`${viewId}-${index}`}
                    selected={viewId === "modify" && tags.find((tag) => s(tag.tagNo) === row[0])?.id === modifyId}
                    onClick={
                      viewId === "modify"
                        ? () => {
                            const tag = tags.find((item) => s(item.tagNo) === row[0]);
                            if (!tag) return;
                            setModifyId(s(tag.id));
                            setModifyGross(n(tag.grossWt));
                            setModifyNet(n(tag.netWt));
                            setModifyTunch(n(tag.tunch));
                            setModifyExtra(n(tag.extraWt));
                            setModifyStamp(s(tag.stamp));
                          }
                        : undefined
                    }
                  >
                    {row.map((cell, cellIndex) => (
                      <td key={`${index}-${cellIndex}`} className={cellIndex >= 4 ? dtd : dtx}>
                        {cell}
                      </td>
                    ))}
                  </DenseRow>
                ))}
              </DenseTable>
            )}
          </Panel>

          {viewId === "calculator" && (
            <Panel title="Tag calculator">
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
                <Field label="Gross">
                  <Input type="number" step="0.001" value={calcGross} onChange={(e) => setCalcGross(Number(e.target.value))} />
                </Field>
                <Field label="Less">
                  <Input type="number" step="0.001" value={calcLess} onChange={(e) => setCalcLess(Number(e.target.value))} />
                </Field>
                <Field label="Tunch">
                  <Input type="number" step="0.01" value={calcTunch} onChange={(e) => setCalcTunch(Number(e.target.value))} />
                </Field>
                <Field label="Rate per fine gram">
                  <Input type="number" step="0.01" value={calcRate} onChange={(e) => setCalcRate(Number(e.target.value))} />
                </Field>
                <Field label="Labour">
                  <Input type="number" step="0.01" value={calcLabour} onChange={(e) => setCalcLabour(Number(e.target.value))} />
                </Field>
              </div>
              <p className="mt-3 text-sm">
                Net {num(calc.net, 3)} g · Fine {num(calc.fine, 3)} g · Metal {inr(calc.metal)} · Amount {inr(calc.amount)}
              </p>
            </Panel>
          )}

          {viewId === "modify" && (
            <Panel title="Modify tag">
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
                <Field label="Tag">
                  <Select
                    value={modifyId}
                    onChange={(e) => {
                      const tag = tags.find((item) => s(item.id) === e.target.value);
                      setModifyId(e.target.value);
                      if (!tag) return;
                      setModifyGross(n(tag.grossWt));
                      setModifyNet(n(tag.netWt));
                      setModifyTunch(n(tag.tunch));
                      setModifyExtra(n(tag.extraWt));
                      setModifyStamp(s(tag.stamp));
                    }}
                  >
                    <option value="">Choose tag</option>
                    {inHandTags.map((tag) => (
                      <option key={s(tag.id)} value={s(tag.id)}>
                        {s(tag.tagNo)} · {num(n(tag.netWt), 3)} g
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Gross">
                  <Input type="number" step="0.001" value={modifyGross} onChange={(e) => setModifyGross(Number(e.target.value))} />
                </Field>
                <Field label="Net">
                  <Input type="number" step="0.001" value={modifyNet} onChange={(e) => setModifyNet(Number(e.target.value))} />
                </Field>
                <Field label="Tunch">
                  <Input type="number" step="0.01" value={modifyTunch} onChange={(e) => setModifyTunch(Number(e.target.value))} />
                </Field>
                <Field label="Extra weight">
                  <Input type="number" step="0.001" value={modifyExtra} onChange={(e) => setModifyExtra(Number(e.target.value))} />
                </Field>
                <Field label="Stamp">
                  <Input value={modifyStamp} onChange={(e) => setModifyStamp(e.target.value)} />
                </Field>
              </div>
              <Button
                className="mt-3"
                disabled={busy || !modifyId}
                onClick={() =>
                  exec(
                    "modify_stock_tag",
                    { id: modifyId, grossWt: modifyGross, netWt: modifyNet, tunch: modifyTunch, extraWt: modifyExtra, stamp: modifyStamp },
                    "Tag modified",
                  )
                }
              >
                Save tag
              </Button>
            </Panel>
          )}

          {viewId === "dayClose" && (
            <Panel title="Close tag day">
              <div className="grid gap-2 sm:grid-cols-2">
                <Field label="Date">
                  <Input type="date" value={closeDate} onChange={(e) => setCloseDate(e.target.value)} />
                </Field>
              </div>
              <Button className="mt-3" disabled={busy} onClick={() => exec("close_tag_day", { date: closeDate }, "Tag day closed")}>
                Close tag day
              </Button>
            </Panel>
          )}

          {viewId === "tagCodeRates" && (
            <Panel title="Tag code rate">
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
                <Field label="Party">
                  <Select value={rateParty} onChange={(e) => setRateParty(e.target.value)}>
                    <option value="">Choose party</option>
                    {parties.map((party) => (
                      <option key={s(party.id)} value={s(party.name)}>
                        {s(party.name)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Tag code">
                  <Input value={rateTagCode} onChange={(e) => setRateTagCode(e.target.value)} />
                </Field>
                <Field label="Item">
                  <Input value={rateItem} onChange={(e) => setRateItem(e.target.value)} />
                </Field>
                <Field label="Rate">
                  <Input type="number" step="0.01" value={rateAmount} onChange={(e) => setRateAmount(Number(e.target.value))} />
                </Field>
                <Field label="Labour">
                  <Input type="number" step="0.01" value={rateLabour} onChange={(e) => setRateLabour(Number(e.target.value))} />
                </Field>
              </div>
              <Button
                className="mt-3"
                disabled={busy || !rateParty || !rateTagCode}
                onClick={() =>
                  exec(
                    "save_party_rate",
                    { partyName: rateParty, tagCode: rateTagCode, itemName: rateItem, rate: rateAmount, labour: rateLabour, scope: "tag" },
                    "Tag code rate saved",
                  )
                }
              >
                Save tag code rate
              </Button>
            </Panel>
          )}
        </div>
          <StockWorkDesk store={store} busy={busy} exec={exec} />
        </div>
      )}

      {tab === "box" && (
        <div className="grid gap-4 xl:grid-cols-2">
          <Panel title="Box tag in">
            <div className="grid gap-2 sm:grid-cols-2">
              <Field label="Box number">
                <Input value={boxNo} onChange={(e) => setBoxNo(e.target.value)} />
              </Field>
              <Field label="Tag">
                <Select value={boxTagId} onChange={(e) => setBoxTagId(e.target.value)}>
                  <option value="">Choose tag</option>
                  {inHandTags
                    .filter((tag) => !s(tag.boxNo))
                    .map((tag) => (
                      <option key={s(tag.id)} value={s(tag.id)}>
                        {s(tag.tagNo)} · {num(n(tag.netWt), 3)} g
                      </option>
                    ))}
                </Select>
              </Field>
              <Field label="Site">
                <Select value={boxSite} onChange={(e) => setBoxSite(e.target.value)}>
                  <option value="">Tag site</option>
                  {sites.map((site) => (
                    <option key={s(site.id)} value={s(site.name)}>
                      {s(site.name)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Note">
                <Input value={boxNote} onChange={(e) => setBoxNote(e.target.value)} />
              </Field>
            </div>
            <Button
              className="mt-3"
              disabled={busy || !boxNo || !boxTagId}
              onClick={() =>
                exec("box_tag_in", { boxNo, tagId: boxTagId, site: boxSite, note: boxNote }, "Tag put in box").then((ok) => {
                  if (!ok) return;
                  setBoxTagId("");
                  setBoxOutTagId("");
                })
              }
            >
              Put tag in box
            </Button>
          </Panel>
          <Panel title="Box tag out">
            <div className="grid gap-2 sm:grid-cols-2">
              <Field label="Boxed tag">
                <Select
                  value={boxOutTagId}
                  onChange={(e) => {
                    setBoxOutTagId(e.target.value);
                    const tag = tags.find((item) => s(item.id) === e.target.value);
                    if (tag) setBoxNo(s(tag.boxNo));
                  }}
                >
                  <option value="">Choose boxed tag</option>
                  {boxedTags.map((tag) => (
                    <option key={s(tag.id)} value={s(tag.id)}>
                      {s(tag.tagNo)} · {s(tag.boxNo)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Box number">
                <Input value={boxNo} onChange={(e) => setBoxNo(e.target.value)} />
              </Field>
            </div>
            <Button
              className="mt-3"
              disabled={busy || !boxNo || !boxedTags.some((tag) => s(tag.id) === boxOutTagId && s(tag.boxNo) === boxNo)}
              onClick={() =>
                exec("box_tag_out", { boxNo, tagId: boxOutTagId, site: boxSite, note: boxNote }, "Tag taken out of box").then((ok) => {
                  if (!ok) return;
                  setBoxOutTagId("");
                  setBoxTagId("");
                })
              }
            >
              Take tag out
            </Button>
            <div className="mt-3">
              {boxMoves.length === 0 ? (
                <Empty>No box moves yet.</Empty>
              ) : (
                <DenseTable headers={["No", "Box", "Tag", "Side", "Site", "Date"]}>
                  {boxMoves.map((row) => (
                    <DenseRow key={s(row.id)}>
                      <td className={dtd}>{s(row.number)}</td>
                      <td className={dtx}>{s(row.boxNo)}</td>
                      <td className={dtx}>{s(row.tagNo)}</td>
                      <td className={dtx}>{s(row.side)}</td>
                      <td className={dtx}>{s(row.site) || "—"}</td>
                      <td className={dtd}>{s(row.date)}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
              )}
            </div>
          </Panel>
        </div>
      )}

      {tab === "diamond" && (
        <div className="min-w-0 space-y-4">
        <div className="grid gap-4 xl:grid-cols-2">
          <Panel title="Clarity rates">
            <div className="grid gap-2 sm:grid-cols-2">
              <Field label="Clarity">
                <Input list={MASTER_LIST_IDS.stoneClarity} value={clarity} onChange={(e) => setClarity(e.target.value)} />
              </Field>
              <Field label="Colour">
                <Input list={MASTER_LIST_IDS.stoneColor} value={clarityColour} onChange={(e) => setClarityColour(e.target.value)} />
              </Field>
              <Field label="Size">
                <Input list={MASTER_LIST_IDS.stoneSize} value={claritySize} onChange={(e) => setClaritySize(e.target.value)} />
              </Field>
              <Field label="Shape">
                <Input list={MASTER_LIST_IDS.stoneShape} value={clarityShape} onChange={(e) => setClarityShape(e.target.value)} />
              </Field>
              <Field label="Rate">
                <Input type="number" step="0.01" value={clarityRate} onChange={(e) => setClarityRate(Number(e.target.value))} />
              </Field>
            </div>
            <Button
              className="mt-3"
              disabled={busy}
              onClick={() =>
                exec("save_clarity_rate", { clarity, colour: clarityColour, size: claritySize, shape: clarityShape, rate: clarityRate }, "Clarity rate saved")
              }
            >
              Save clarity rate
            </Button>
            <div className="mt-3">
              {clarityRates.length === 0 ? (
                <Empty>No clarity rates yet.</Empty>
              ) : (
                <DenseTable headers={["Clarity", "Colour", "Size", "Shape", "Rate"]}>
                  {clarityRates.map((row) => (
                    <DenseRow key={s(row.id)}>
                      <td className={dtx}>{s(row.clarity)}</td>
                      <td className={dtx}>{s(row.colour) || "—"}</td>
                      <td className={dtx}>{s(row.size) || "—"}</td>
                      <td className={dtx}>{s(row.shape) || "—"}</td>
                      <td className={dtd}>{num(n(row.rate), 2)}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
              )}
            </div>
          </Panel>
          <Panel title="Rapaport rates">
            <div className="grid gap-2 sm:grid-cols-2">
              <Field label="Shape">
                <Input list={MASTER_LIST_IDS.stoneShape} value={rapShape} onChange={(e) => setRapShape(e.target.value)} />
              </Field>
              <Field label="Colour">
                <Input list={MASTER_LIST_IDS.stoneColor} value={rapColour} onChange={(e) => setRapColour(e.target.value)} />
              </Field>
              <Field label="Clarity">
                <Input list={MASTER_LIST_IDS.stoneClarity} value={rapClarity} onChange={(e) => setRapClarity(e.target.value)} />
              </Field>
              <Field label="Size from">
                <Input type="number" step="0.001" value={rapFrom} onChange={(e) => setRapFrom(Number(e.target.value))} />
              </Field>
              <Field label="Size to">
                <Input type="number" step="0.001" value={rapTo} onChange={(e) => setRapTo(Number(e.target.value))} />
              </Field>
              <Field label="Rate">
                <Input type="number" step="0.01" value={rapRate} onChange={(e) => setRapRate(Number(e.target.value))} />
              </Field>
            </div>
            <Button
              className="mt-3"
              disabled={busy}
              onClick={() =>
                exec(
                  "save_rapaport_rate",
                  { shape: rapShape, colour: rapColour, clarity: rapClarity, sizeFrom: rapFrom, sizeTo: rapTo, rate: rapRate },
                  "Rapaport rate saved",
                )
              }
            >
              Save Rapaport rate
            </Button>
            <div className="mt-3">
              {rapaportRates.length === 0 ? (
                <Empty>No Rapaport rates yet.</Empty>
              ) : (
                <DenseTable headers={["Shape", "Colour", "Clarity", "From", "To", "Rate"]}>
                  {rapaportRates.map((row) => (
                    <DenseRow key={s(row.id)}>
                      <td className={dtx}>{s(row.shape)}</td>
                      <td className={dtx}>{s(row.colour)}</td>
                      <td className={dtx}>{s(row.clarity)}</td>
                      <td className={dtd}>{num(n(row.sizeFrom), 3)}</td>
                      <td className={dtd}>{num(n(row.sizeTo), 3)}</td>
                      <td className={dtd}>{num(n(row.rate), 2)}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
              )}
            </div>
          </Panel>
          <Panel title="Label print setting">
            <div className="grid gap-2 sm:grid-cols-2">
              <Field label="Shop line">
                <Input value={labelLine} onChange={(e) => setLabelLine(e.target.value)} />
              </Field>
              <Field label="Copies">
                <Input type="number" value={labelCopies} onChange={(e) => setLabelCopies(Number(e.target.value))} />
              </Field>
              <Field label="Show barcode">
                <Select value={labelBarcode} onChange={(e) => setLabelBarcode(e.target.value)}>
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                </Select>
              </Field>
              <Field label="Show hallmark">
                <Select value={labelHallmark} onChange={(e) => setLabelHallmark(e.target.value)}>
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                </Select>
              </Field>
            </div>
            <Button
              className="mt-3"
              disabled={busy}
              onClick={() =>
                exec(
                  "save_label_print",
                  { shopLine: labelLine, copies: labelCopies, showBarcode: labelBarcode === "yes", showHallmark: labelHallmark === "yes" },
                  "Label print setting saved",
                )
              }
            >
              Save label setting
            </Button>
          </Panel>
          <Panel title="Daily in and out">
            <p className="mb-3 text-sm text-[var(--muted)]">Posts through the material Stock ledger, so the lot, its register and the minus-stock rules all stay in step.</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <Field label="Material lot">
                <Select value={dailyItem} onChange={(e) => setDailyItem(e.target.value)}>
                  <option value="">Choose lot</option>
                  {lots.filter((l) => !s(l.mergedInto)).map((l) => (
                    <option key={s(l.id)} value={s(l.id)}>
                      {s(l.code)} · {s(l.name)} ({num(n(l.weight), 3)} {s(l.unit)})
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Kind">
                <Select value={dailyKind} onChange={(e) => setDailyKind(e.target.value)}>
                  <option value="in">In</option>
                  <option value="out">Out</option>
                </Select>
              </Field>
              <Field label={`Weight${dailyItem ? ` (${s(lots.find((l) => s(l.id) === dailyItem)?.unit, "g")})` : ""}`}>
                <Input type="number" step="0.001" min={0} value={dailyWt} onChange={(e) => setDailyWt(Number(e.target.value))} />
              </Field>
              <Field label="Pieces">
                <Input type="number" step="1" min={0} value={dailyQty} onChange={(e) => setDailyQty(Number(e.target.value))} />
              </Field>
              <Field label="Note">
                <Input value={dailyNote} onChange={(e) => setDailyNote(e.target.value)} />
              </Field>
            </div>
            <Button
              className="mt-3"
              disabled={busy || !dailyItem || !(dailyWt > 0 || dailyQty > 0)}
              onClick={() => exec("post_daily_stock_move", { lotId: dailyItem, kind: dailyKind, netWt: dailyWt, qty: dailyQty, note: dailyNote }, "Daily stock posted")}
            >
              Post daily move
            </Button>
            <div className="mt-3">
              {dailyMoves.length === 0 ? (
                <Empty>No daily moves yet.</Empty>
              ) : (
                <DenseTable headers={["No", "Lot", "Kind", "Weight", "Pcs", "Date"]}>
                  {dailyMoves.map((row) => (
                    <DenseRow key={s(row.id)}>
                      <td className={dtd}>{s(row.number)}</td>
                      <td className={dtx}>{s(row.itemName)}</td>
                      <td className={dtx}>{s(row.kind)}</td>
                      <td className={dtd}>{num(n(row.netWt), 3)}</td>
                      <td className={dtd}>{n(row.qty) || "—"}</td>
                      <td className={dtd}>{s(row.date)}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
              )}
            </div>
          </Panel>
        </div>
          <StockDiamondDesk store={store} busy={busy} exec={exec} />
        </div>
      )}
    </div>
  );
}

export default function StockPage() {
  return (
    <Suspense fallback={<Empty>Loading stock…</Empty>}>
      <StockPageInner />
    </Suspense>
  );
}
