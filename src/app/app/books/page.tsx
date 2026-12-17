"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { DeskGuide } from "@/components/DeskGuide";
import { useStore } from "@/lib/client";
import { list, n, s, useDo } from "@/lib/ext";
import { inr, todayISO } from "@/lib/money";
import { girviInterestConfigured, kittyBonus } from "@/lib/books";
import { Button, Empty, Field, Input, PageHeader, Panel, Select, Stat } from "@/components/ui";
import { Notice, Tabs } from "@/components/desk";
import { DenseRow, DenseTable, dtd, dtx, num } from "@/components/mfg-desk";
import { BooksBillDesk, BooksCloseDesk, BooksGirviDesk, BooksKittyDesk } from "@/components/BooksDesk";
import type { GirviPledge } from "@/lib/types";

type Tab = "gst" | "vouchers" | "catalogue" | "girvi" | "kitty" | "day" | "stock" | "fine" | "links";

const TABS: { id: Tab; label: string }[] = [
  { id: "gst", label: "GST" },
  { id: "vouchers", label: "Billing vouchers" },
  { id: "catalogue", label: "Catalogue" },
  { id: "girvi", label: "Girvi" },
  { id: "kitty", label: "Kitty" },
  { id: "day", label: "Day book" },
  { id: "stock", label: "Stock book" },
  { id: "fine", label: "Fine book" },
  { id: "links", label: "Connections" },
];

function fineOf(net: number, tunch: number) {
  return Math.round(((Math.max(0, net) * Math.max(0, tunch)) / 100 + Number.EPSILON) * 1000) / 1000;
}

function inRange(date: string, from: string, to: string) {
  const day = date.slice(0, 10);
  if (from && day < from) return false;
  if (to && day > to) return false;
  return true;
}

function BooksPageInner() {
  const params = useSearchParams();
  const { store, loading, error, run } = useStore();
  const { msg, busy, exec, setMsg } = useDo(run);
  const [tab, setTab] = useState<Tab>("gst");

  useEffect(() => {
    const next = params.get("tab") as Tab | null;
    if (next && TABS.some((item) => item.id === next)) setTab(next);
  }, [params]);
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const [gstKind, setGstKind] = useState("sale");
  const [gstMember, setGstMember] = useState("");
  const [gstParty, setGstParty] = useState("");
  const [gstPlace, setGstPlace] = useState("intra");
  const [gstDesc, setGstDesc] = useState("Gold jewellery");
  const [gstHsn, setGstHsn] = useState("7113");
  const [gstQty, setGstQty] = useState(1);
  const [gstGross, setGstGross] = useState(10);
  const [gstNet, setGstNet] = useState(9.2);
  const [gstTunch, setGstTunch] = useState(91.6);
  const [gstTaxable, setGstTaxable] = useState(10000);
  const [gstRate, setGstRate] = useState(3);
  const [gstPaid, setGstPaid] = useState(0);
  const [gstPiece, setGstPiece] = useState("");
  const [gstSale, setGstSale] = useState("");
  const [gstLot, setGstLot] = useState("");
  const [gstSalesman, setGstSalesman] = useState("");
  const [gstCouponCode, setGstCouponCode] = useState("");
  const [gstCoupon, setGstCoupon] = useState(0);
  const [gstPayMode, setGstPayMode] = useState("cash");
  const [gstOnlineRef, setGstOnlineRef] = useState("");
  const [gstNarration, setGstNarration] = useState("");
  const [gstSundry, setGstSundry] = useState("");
  const [gstCommission, setGstCommission] = useState(0);
  const [gstItem, setGstItem] = useState("");
  const [gstGroup, setGstGroup] = useState("");
  const [gstStamp, setGstStamp] = useState("");
  const [gstLabour, setGstLabour] = useState(0);
  const [gstPolish, setGstPolish] = useState(0);
  const [gstMaking, setGstMaking] = useState(0);
  const [gstWastage, setGstWastage] = useState(0);
  const [gstDiscount, setGstDiscount] = useState(0);
  const [billKind, setBillKind] = useState("naam");
  const [billParty, setBillParty] = useState("");
  const [billAmount, setBillAmount] = useState(0);
  const [billSauda, setBillSauda] = useState("");
  const [billNarration, setBillNarration] = useState("");
  const [expenseHead, setExpenseHead] = useState("");
  const [expenseAmount, setExpenseAmount] = useState(0);
  const [expenseBook, setExpenseBook] = useState("cash");
  const [expenseParty, setExpenseParty] = useState("");
  const [expenseSundry, setExpenseSundry] = useState("");
  const [catGroup, setCatGroup] = useState("");
  const [catItemGroup, setCatItemGroup] = useState("");
  const [catDesign, setCatDesign] = useState("");
  const [catTitle, setCatTitle] = useState("");
  const [catPrice, setCatPrice] = useState(0);

  const [gvMember, setGvMember] = useState("");
  const [gvDesc, setGvDesc] = useState("");
  const [gvMetal, setGvMetal] = useState("gold");
  const [gvGross, setGvGross] = useState(12);
  const [gvLess, setGvLess] = useState(1);
  const [gvTunch, setGvTunch] = useState(91.6);
  const [gvValue, setGvValue] = useState(60000);
  const [gvPrincipal, setGvPrincipal] = useState(40000);
  const [gvRate, setGvRate] = useState(1.5);
  const [gvMonths, setGvMonths] = useState(6);
  const [gvTag, setGvTag] = useState("");
  const [gvPay, setGvPay] = useState<Record<string, number>>({});
  const [gvAuction, setGvAuction] = useState<Record<string, number>>({});
  const [gvView, setGvView] = useState("pledges");
  const [gvPc, setGvPc] = useState("");
  const [gvRemark, setGvRemark] = useState("");
  const [gvVillage, setGvVillage] = useState("");
  const [openMember, setOpenMember] = useState("");
  const [openItem, setOpenItem] = useState("Opening girvi");
  const [openMetal, setOpenMetal] = useState("gold");
  const [openGross, setOpenGross] = useState(10);
  const [openTunch, setOpenTunch] = useState(91.6);
  const [openPrincipal, setOpenPrincipal] = useState(25000);
  const [openId, setOpenId] = useState("");
  const [openAmount, setOpenAmount] = useState(1000);
  const [multiIds, setMultiIds] = useState<string[]>([]);
  const [multiAmount, setMultiAmount] = useState(1000);
  const [transferId, setTransferId] = useState("");
  const [transferTo, setTransferTo] = useState("");
  const [transferOpening, setTransferOpening] = useState("no");
  const [transferReceipt, setTransferReceipt] = useState(500);
  const [remarkText, setRemarkText] = useState("");
  const [itemName, setItemName] = useState("");
  const [itemMetal, setItemMetal] = useState("gold");
  const [itemPc, setItemPc] = useState("");
  const [villageName, setVillageName] = useState("");
  const [villageCity, setVillageCity] = useState("");
  const [cfgRate, setCfgRate] = useState(1.5);
  const [cfgMonths, setCfgMonths] = useState(6);
  const [cfgCalendar, setCfgCalendar] = useState("english");
  const [importGirvi, setImportGirvi] = useState("");
  const [importHindi, setImportHindi] = useState("");
  const [cardMember, setCardMember] = useState("");
  const [cardId, setCardId] = useState("");
  const [cardPoints, setCardPoints] = useState(10);

  const [planName, setPlanName] = useState("");
  const [planMonths, setPlanMonths] = useState(11);
  const [planAmount, setPlanAmount] = useState(5000);
  const [planBonusMonths, setPlanBonusMonths] = useState(1);
  const [planBonusPct, setPlanBonusPct] = useState(0);
  const [ktMember, setKtMember] = useState("");
  const [ktPlan, setKtPlan] = useState("");

  const members = list(store, "tradeMembers");
  const parties = list(store, "accountParties");
  const docs = list(store, "gstDocs");
  const pledges = list(store, "girviPledges");
  const moves = list(store, "girviMovements");
  const plans = list(store, "kittyPlans");
  const accounts = list(store, "kittyAccounts");
  const installments = list(store, "kittyInstallments");
  const villages = list(store, "girviVillages");
  const girviItems = list(store, "girviItems");
  const girviRemarks = list(store, "girviRemarks").filter((row) => row.active !== false);
  const transfers = list(store, "girviTransfers");
  const hindiDates = list(store, "hindiDates");
  const series = list(store, "voucherSeries");
  const cards = list(store, "memberCards");
  const pieces = list(store, "jewelryPieces");
  const sales = list(store, "retailSales");
  const lots = list(store, "materialLots");
  const tags = list(store, "stockTags");
  const vouchers = list(store, "accountVouchers");
  const materialTxns = list(store, "materialTxns");
  const jewelryTxns = list(store, "jewelryTxns");
  const wholesale = list(store, "wholesaleMoves");
  const bullion = list(store, "bullionEntries");
  const sundries = list(store, "billSundries");
  const billingVouchers = list(store, "billingVouchers");
  const saudas = list(store, "pendingSaudas");
  const catalogueGroups = list(store, "catalogueGroups");
  const catalogueItems = list(store, "catalogueItems");
  const expenses = list(store, "expenseVouchers");
  const switches = (store?.settings?.featureSwitches || {}) as Record<string, boolean>;

  const needle = q.trim().toLowerCase();
  const hit = (text: string) => !needle || text.toLowerCase().includes(needle);

  const gstPreview = useMemo(() => {
    const taxable = Math.max(0, gstTaxable - Math.max(0, gstCoupon));
    const tax = Math.round(taxable * gstRate) / 100;
    const cgst = gstPlace === "intra" ? Math.round((tax / 2) * 100) / 100 : 0;
    const sgst = gstPlace === "intra" ? Math.round((tax - cgst) * 100) / 100 : 0;
    const igst = gstPlace === "inter" ? Math.round(tax * 100) / 100 : 0;
    const raw = Math.round((taxable + cgst + sgst + igst) * 100) / 100;
    return { tax, cgst, sgst, igst, total: Math.round(raw), fine: fineOf(gstNet, gstTunch) };
  }, [gstTaxable, gstCoupon, gstRate, gstPlace, gstNet, gstTunch]);

  const postedGst = docs.filter((d) => s(d.status) === "posted");
  const outputTax = postedGst.filter((d) => s(d.kind) === "sale").reduce((sum, d) => sum + n(d.cgst) + n(d.sgst) + n(d.igst), 0);
  const inputTax = postedGst.filter((d) => s(d.kind) === "purchase").reduce((sum, d) => sum + n(d.cgst) + n(d.sgst) + n(d.igst), 0);
  const openGirvi = pledges.filter((g) => s(g.status) === "pledged");
  const girviPrincipal = openGirvi.reduce((sum, g) => sum + n(g.principalOpen), 0);
  const activeKitty = accounts.filter((a) => s(a.status) === "active").length;

  const dayRows = useMemo(() => {
    const rows = vouchers
      .filter((v) => s(v.book) === "cash" || s(v.book) === "bank")
      .filter((v) => inRange(s(v.at), from, to))
      .filter((v) => hit(`${s(v.number)} ${s(v.partyName)} ${s(v.note)} ${s(v.source)}`))
      .map((v) => ({
        id: s(v.id),
        date: s(v.at).slice(0, 10),
        number: s(v.number),
        book: s(v.book),
        party: s(v.partyName),
        source: s(v.source) || s(v.kind),
        note: s(v.note),
        debit: s(v.kind) === "payment" || (s(v.kind) === "contra" && s(v.side) === "credit") ? n(v.amount) : 0,
        credit: s(v.kind) === "receipt" || (s(v.kind) === "contra" && s(v.side) === "debit") ? n(v.amount) : 0,
        at: s(v.at),
      }))
      .sort((a, b) => a.date.localeCompare(b.date) || a.number.localeCompare(b.number, undefined, { numeric: true }));
    let cash = 0;
    return rows.map((row) => {
      if (row.book === "cash") cash = Math.round((cash + row.credit - row.debit) * 100) / 100;
      return { ...row, cash };
    });
  }, [vouchers, from, to, needle]);

  const stockRows = useMemo(() => {
    type Row = { id: string; date: string; source: string; ref: string; item: string; inward: number; outward: number };
    const rows: Row[] = [];
    for (const t of materialTxns) {
      const lot = lots.find((l) => s(l.id) === s(t.lotId));
      const inward = s(t.kind) === "in" ? n(t.weight) : 0;
      const outward = s(t.kind) === "out" ? n(t.weight) : 0;
      if (!inward && !outward) continue;
      rows.push({
        id: s(t.id),
        date: s(t.at).slice(0, 10),
        source: "Material",
        ref: s(lot?.code) || s(t.lotId),
        item: s(t.note) || s(lot?.name),
        inward,
        outward,
      });
    }
    for (const t of jewelryTxns) {
      const kind = s(t.kind);
      const outward = kind === "sale" || kind === "memo" ? n(t.grossWt) : 0;
      const inward = kind === "inward" || kind === "sale_return" || kind === "memo_return" ? n(t.grossWt) : 0;
      rows.push({
        id: s(t.id),
        date: s(t.at).slice(0, 10),
        source: "Jewelry",
        ref: s(t.tagNo),
        item: `${kind} · ${s(t.partyName)}`,
        inward,
        outward,
      });
    }
    for (const g of pledges) {
      rows.push({
        id: s(g.id),
        date: s(g.startDate),
        source: "Girvi",
        ref: s(g.number),
        item: `${s(g.description)} · ${s(g.memberName)}`,
        inward: n(g.netWt),
        outward: s(g.status) === "redeemed" ? n(g.netWt) : 0,
      });
    }
    return rows
      .filter((r) => inRange(r.date, from, to) && hit(`${r.source} ${r.ref} ${r.item}`))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [materialTxns, jewelryTxns, pledges, lots, from, to, needle]);

  const fineRows = useMemo(() => {
    type Row = { id: string; date: string; source: string; ref: string; party: string; goldIn: number; goldOut: number; silverIn: number; silverOut: number };
    const rows: Row[] = [];
    for (const v of vouchers.filter((x) => s(x.book) === "metal")) {
      const issue = s(v.kind) === "metal_issue";
      rows.push({
        id: s(v.id),
        date: s(v.at).slice(0, 10),
        source: "Metal voucher",
        ref: s(v.number),
        party: s(v.partyName),
        goldIn: issue ? 0 : n(v.fineGold),
        goldOut: issue ? n(v.fineGold) : 0,
        silverIn: issue ? 0 : n(v.fineSilver),
        silverOut: issue ? n(v.fineSilver) : 0,
      });
    }
    for (const m of wholesale) {
      const silver = s(m.metal).toLowerCase().includes("silver");
      const issue = s(m.side) === "issue";
      rows.push({
        id: s(m.id),
        date: s(m.at).slice(0, 10),
        source: "Wholesale",
        ref: s(m.number),
        party: s(m.memberName),
        goldIn: !silver && !issue ? n(m.fineWt) : 0,
        goldOut: !silver && issue ? n(m.fineWt) : 0,
        silverIn: silver && !issue ? n(m.fineWt) : 0,
        silverOut: silver && issue ? n(m.fineWt) : 0,
      });
    }
    for (const b of bullion) {
      const silver = s(b.metal).toLowerCase().includes("silver");
      const sale = s(b.side) === "sale";
      rows.push({
        id: s(b.id),
        date: s(b.at).slice(0, 10),
        source: "Bullion",
        ref: s(b.number),
        party: s(b.partyName),
        goldIn: !silver && !sale ? n(b.fineWt) : 0,
        goldOut: !silver && sale ? n(b.fineWt) : 0,
        silverIn: silver && !sale ? n(b.fineWt) : 0,
        silverOut: silver && sale ? n(b.fineWt) : 0,
      });
    }
    for (const d of postedGst) {
      const sale = s(d.kind) === "sale";
      rows.push({
        id: s(d.id),
        date: s(d.date),
        source: "GST",
        ref: s(d.number),
        party: s(d.partyName),
        goldIn: sale ? 0 : n(d.fineWt),
        goldOut: sale ? n(d.fineWt) : 0,
        silverIn: 0,
        silverOut: 0,
      });
    }
    for (const g of pledges) {
      const silver = s(g.metal) === "silver";
      rows.push({
        id: `${s(g.id)}-in`,
        date: s(g.startDate),
        source: "Girvi",
        ref: s(g.number),
        party: s(g.memberName),
        goldIn: silver ? 0 : n(g.fineWt),
        goldOut: 0,
        silverIn: silver ? n(g.fineWt) : 0,
        silverOut: 0,
      });
      if (s(g.status) === "redeemed") {
        rows.push({
          id: `${s(g.id)}-out`,
          date: s(g.startDate),
          source: "Girvi",
          ref: s(g.number),
          party: s(g.memberName),
          goldIn: 0,
          goldOut: silver ? 0 : n(g.fineWt),
          silverIn: 0,
          silverOut: silver ? n(g.fineWt) : 0,
        });
      }
    }
    const sorted = rows
      .filter((r) => inRange(r.date, from, to) && hit(`${r.source} ${r.ref} ${r.party}`))
      .sort((a, b) => a.date.localeCompare(b.date));
    let gold = 0;
    let silver = 0;
    return sorted.map((row) => {
      gold = Math.round((gold + row.goldIn - row.goldOut) * 1000) / 1000;
      silver = Math.round((silver + row.silverIn - row.silverOut) * 1000) / 1000;
      return { ...row, gold, silver };
    });
  }, [vouchers, wholesale, bullion, postedGst, pledges, from, to, needle]);

  if (loading) return <Empty>Loading books…</Empty>;
  if (error || !store) return <Empty>{error || "Failed"}</Empty>;

  const shownDocs = docs.filter((d) => hit(`${s(d.number)} ${s(d.partyName)} ${s(d.memberName)} ${s(d.description)} ${s(d.tagNo)} ${s(d.salesman)} ${s(d.payMode)} ${s(d.narration)}`));
  const saleSundries = sundries.filter((row) => row.active !== false && (!s(row.appliesTo) || s(row.appliesTo) === gstKind));
  const partyForRate = parties.find((p) => s(p.id) === gstParty) || parties.find((p) => s(p.name) === s(members.find((m) => s(m.id) === gstMember)?.name));
  const matchedRate = switches.partyRates
    ? list(store, "partyRates").find((row) => {
        const named = s(row.partyName).toLowerCase();
        if (named && named !== "all parties" && named !== s(partyForRate?.name).toLowerCase()) return false;
        if (s(row.itemName) && gstItem && s(row.itemName).toLowerCase() !== gstItem.toLowerCase()) return false;
        if (s(row.groupName) && gstGroup && s(row.groupName).toLowerCase() !== gstGroup.toLowerCase()) return false;
        if (s(row.stamp) && gstStamp && s(row.stamp).toLowerCase() !== gstStamp.toLowerCase()) return false;
        return true;
      })
    : undefined;
  const shownPledges = pledges.filter((g) => hit(`${s(g.number)} ${s(g.memberName)} ${s(g.description)} ${s(g.tagNo)}`));
  const shownKitty = accounts.filter((a) => hit(`${s(a.number)} ${s(a.memberName)} ${s(a.planName)}`));
  const stockPieces = pieces.filter((p) => s(p.status) === "stock" || s(p.status) === "sold");
  const openSales = sales.filter((row) => s(row.status) === "sold" && !docs.some((d) => s(d.retailSaleId) === s(row.id) && s(d.status) === "posted"));
  const stockTags = tags.filter((t) => s(t.status) === "in_stock");

  return (
    <div className="min-w-0">
      <PageHeader
        title="GST, girvi, books"
        subtitle="Tax documents, cash sale, returns, pledges, kitty, and the day, stock, and fine books."
      />
      <DeskGuide desk="books" />
      <Notice msg={msg} />
      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Output tax" value={inr(outputTax)} hint={`${postedGst.filter((d) => s(d.kind) === "sale").length} sales`} />
        <Stat label="Input tax" value={inr(inputTax)} hint={`Net tax ${inr(outputTax - inputTax)}`} />
        <Stat label="Girvi principal open" value={inr(girviPrincipal)} hint={`${openGirvi.length} pledges`} />
        <Stat label="Active kitty" value={String(activeKitty)} hint={`${accounts.length} accounts`} />
      </div>

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs tabs={TABS} value={tab} onChange={setTab} />
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input className="sm:max-w-xs" placeholder="Search document, member, tag" value={q} onChange={(e) => setQ(e.target.value)} />
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
        </div>
      </div>

      <p className="mb-4 text-sm text-[var(--muted)]">
        <Link className="text-[var(--accent)]" href="/app/trade">Orders and members</Link>
        {" · "}
        <Link className="text-[var(--accent)]" href="/app/accounts">Accounts</Link>
        {" · "}
        <Link className="text-[var(--accent)]" href="/app/stock">Tags</Link>
        {" · "}
        <Link className="text-[var(--accent)]" href="/app/jewelry">Jewelry stock</Link>
        {" · "}
        <Link className="text-[var(--accent)]" href="/app/material">Material lots</Link>
      </p>

      {tab === "gst" && (
        <div className="min-w-0 space-y-4">
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <Panel title="GST sale and purchase">
            {shownDocs.length === 0 ? (
              <Empty>No GST documents yet. Post a sale or purchase to write tax, party balance, and cash.</Empty>
            ) : (
              <DenseTable headers={["No", "Kind", "Party", "Salesman", "Pay", "Taxable", "CGST", "SGST", "IGST", "Total", "Paid", "Fine", "Delivered", "Status", ""]} compact>
                {shownDocs.map((doc) => (
                  <DenseRow key={s(doc.id)}>
                    <td className={dtd}>{s(doc.number)}</td>
                    <td className={dtx}>{s(doc.kind)}</td>
                    <td className={dtx}>
                      <Link className="text-[var(--accent)]" href="/app/accounts">{s(doc.partyName)}</Link>
                    </td>
                    <td className={dtx}>{s(doc.salesman) || "—"}</td>
                    <td className={dtx}>{s(doc.payMode) === "online" ? `Online ${s(doc.onlineRef)}` : "Cash"}</td>
                    <td className={dtd}>{inr(n(doc.taxable))}</td>
                    <td className={dtd}>{inr(n(doc.cgst))}</td>
                    <td className={dtd}>{inr(n(doc.sgst))}</td>
                    <td className={dtd}>{inr(n(doc.igst))}</td>
                    <td className={dtd}>{inr(n(doc.grandTotal))}</td>
                    <td className={dtd}>{inr(n(doc.paid))}</td>
                    <td className={dtd}>{num(n(doc.fineWt), 3)}</td>
                    <td className={dtx}>{doc.delivered ? "Yes" : "No"}</td>
                    <td className={dtx}>{s(doc.status)}</td>
                    <td className={dtx}>
                      <div className="flex flex-wrap gap-1">
                        {s(doc.status) === "posted" && s(doc.kind) === "sale" && !doc.delivered ? (
                          <Button variant="ghost" disabled={busy} onClick={() => exec("mark_gst_delivered", { id: s(doc.id) }, "Sale delivered")}>
                            Deliver
                          </Button>
                        ) : null}
                        {s(doc.status) === "posted" ? (
                          <Button variant="ghost" disabled={busy} onClick={() => exec("cancel_gst_doc", { id: s(doc.id) })}>
                            Cancel
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </DenseRow>
                ))}
              </DenseTable>
            )}
          </Panel>
          <Panel title="Post GST document">
            <div className="space-y-3">
              <Field label="Kind">
                <Select value={gstKind} onChange={(e) => setGstKind(e.target.value)}>
                  <option value="sale">Sale</option>
                  <option value="purchase">Purchase</option>
                </Select>
              </Field>
              <Field label="Member">
                <Select value={gstMember} onChange={(e) => setGstMember(e.target.value)}>
                  <option value="">Choose member</option>
                  {members.map((m) => (
                    <option key={s(m.id)} value={s(m.id)}>{s(m.name)}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Or account party">
                <Select value={gstParty} onChange={(e) => setGstParty(e.target.value)}>
                  <option value="">Use member party</option>
                  {parties.map((p) => (
                    <option key={s(p.id)} value={s(p.id)}>{s(p.name)}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Place of supply">
                <Select value={gstPlace} onChange={(e) => setGstPlace(e.target.value)}>
                  <option value="intra">Same state · CGST + SGST</option>
                  <option value="inter">Other state · IGST</option>
                </Select>
              </Field>
              <Field label="Description">
                <Input value={gstDesc} onChange={(e) => setGstDesc(e.target.value)} />
              </Field>
              <Field label="HSN">
                <Input value={gstHsn} onChange={(e) => setGstHsn(e.target.value)} />
              </Field>
              <Field label="Quantity">
                <Input type="number" value={gstQty} onChange={(e) => setGstQty(Number(e.target.value))} />
              </Field>
              <Field label="Gross weight">
                <Input type="number" step="0.001" value={gstGross} onChange={(e) => setGstGross(Number(e.target.value))} />
              </Field>
              <Field label="Net weight">
                <Input type="number" step="0.001" value={gstNet} onChange={(e) => setGstNet(Number(e.target.value))} />
              </Field>
              <Field label="Tunch">
                <Input type="number" step="0.01" value={gstTunch} onChange={(e) => setGstTunch(Number(e.target.value))} />
              </Field>
              <Field label="Taxable amount">
                <Input type="number" step="0.01" value={gstTaxable} onChange={(e) => setGstTaxable(Number(e.target.value))} />
              </Field>
              <Field label="GST rate %">
                <Input type="number" step="0.01" value={gstRate} onChange={(e) => setGstRate(Number(e.target.value))} />
              </Field>
              <Field label="Paid now">
                <Input type="number" step="0.01" value={gstPaid} onChange={(e) => setGstPaid(Number(e.target.value))} />
              </Field>
              <Field label="Item">
                <Input value={gstItem} onChange={(e) => setGstItem(e.target.value)} />
              </Field>
              <Field label="Item group">
                <Input value={gstGroup} onChange={(e) => setGstGroup(e.target.value)} />
              </Field>
              <Field label="Stamp">
                <Input value={gstStamp} onChange={(e) => setGstStamp(e.target.value)} />
              </Field>
              <Field label="Labour"><Input type="number" step="0.01" value={gstLabour} onChange={(e) => setGstLabour(Number(e.target.value))} /></Field>
              <Field label="Polish"><Input type="number" step="0.01" value={gstPolish} onChange={(e) => setGstPolish(Number(e.target.value))} /></Field>
              <Field label="Making"><Input type="number" step="0.01" value={gstMaking} onChange={(e) => setGstMaking(Number(e.target.value))} /></Field>
              <Field label="Wastage %"><Input type="number" step="0.01" value={gstWastage} onChange={(e) => setGstWastage(Number(e.target.value))} /></Field>
              <Field label="Discount"><Input type="number" step="0.01" value={gstDiscount} onChange={(e) => setGstDiscount(Number(e.target.value))} /></Field>
              <Field label="Bill sundry">
                <Select value={gstSundry} onChange={(e) => setGstSundry(e.target.value)}>
                  <option value="">No sundry</option>
                  {saleSundries.map((row) => (
                    <option key={s(row.id)} value={s(row.id)}>{s(row.name)} · {s(row.kind)}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Salesman">
                <Input value={gstSalesman} onChange={(e) => setGstSalesman(e.target.value)} />
              </Field>
              <Field label="Commission">
                <Input type="number" step="0.01" value={gstCommission} onChange={(e) => setGstCommission(Number(e.target.value))} />
              </Field>
              <Field label="Coupon code">
                <Input value={gstCouponCode} onChange={(e) => setGstCouponCode(e.target.value)} />
              </Field>
              <Field label="Coupon amount">
                <Input type="number" step="0.01" value={gstCoupon} onChange={(e) => setGstCoupon(Number(e.target.value))} />
              </Field>
              <Field label="Payment">
                <Select value={gstPayMode} onChange={(e) => setGstPayMode(e.target.value)}>
                  <option value="cash">Cash</option>
                  <option value="online">Online</option>
                </Select>
              </Field>
              {gstPayMode === "online" ? (
                <Field label="Online reference">
                  <Input value={gstOnlineRef} onChange={(e) => setGstOnlineRef(e.target.value)} />
                </Field>
              ) : null}
              <Field label="Narration">
                <Input value={gstNarration} onChange={(e) => setGstNarration(e.target.value)} />
              </Field>
              {gstKind === "sale" ? (
                <>
                  <Field label="Finished piece">
                    <Select value={gstPiece} onChange={(e) => setGstPiece(e.target.value)}>
                      <option value="">No piece</option>
                      {stockPieces.map((p) => (
                        <option key={s(p.id)} value={s(p.id)}>{s(p.tagNo)} · {s(p.status)}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Retail sale">
                    <Select value={gstSale} onChange={(e) => setGstSale(e.target.value)}>
                      <option value="">No retail sale</option>
                      {openSales.map((row) => (
                        <option key={s(row.id)} value={s(row.id)}>{s(row.number)} · {s(row.memberName)}</option>
                      ))}
                    </Select>
                  </Field>
                </>
              ) : (
                <Field label="Add weight to lot">
                  <Select value={gstLot} onChange={(e) => setGstLot(e.target.value)}>
                    <option value="">Do not change a lot</option>
                    {lots.filter((l) => s(l.type) === "metal").map((l) => (
                      <option key={s(l.id)} value={s(l.id)}>{s(l.code)} · {num(n(l.weight), 1)} g</option>
                    ))}
                  </Select>
                </Field>
              )}
              <p className="text-sm">
                Fine {num(gstPreview.fine, 3)} g · CGST {inr(gstPreview.cgst)} · SGST {inr(gstPreview.sgst)} · IGST {inr(gstPreview.igst)} · Total {inr(gstPreview.total)}
                {matchedRate ? ` · Party rate ${inr(n(matchedRate.rate))} · labour ${inr(n(matchedRate.labour))}` : switches.partyRates ? " · No saved party rate matched" : ""}
              </p>
              <Button
                disabled={busy || (!gstMember && !gstParty)}
                onClick={() =>
                  exec("post_gst_doc", {
                    kind: gstKind,
                    memberId: gstMember,
                    partyId: gstMember ? "" : gstParty,
                    place: gstPlace,
                    description: gstDesc,
                    hsn: gstHsn,
                    qty: gstQty,
                    grossWt: gstGross,
                    netWt: gstNet,
                    tunch: gstTunch,
                    taxable: gstTaxable,
                    gstRate: gstRate,
                    paid: gstPaid,
                    pieceId: gstKind === "sale" ? gstPiece : "",
                    retailSaleId: gstKind === "sale" ? gstSale : "",
                    lotId: gstKind === "purchase" ? gstLot : "",
                    itemName: gstItem,
                    groupName: gstGroup,
                    stamp: gstStamp,
                    sundryId: gstSundry,
                    salesman: gstSalesman,
                    commission: gstCommission,
                    couponCode: gstCouponCode,
                    couponAmount: gstCoupon,
                    payMode: gstPayMode,
                    onlineRef: gstOnlineRef,
                    narration: gstNarration,
                    labour: gstLabour,
                    polish: gstPolish,
                    making: gstMaking,
                    wastagePercent: gstWastage,
                    discount: gstDiscount,
                  })
                }
              >
                Post GST document
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={!gstMember}
                onClick={() => {
                  const previous = docs.find((doc) => s(doc.kind) === gstKind && s(doc.status) === "posted" && s(doc.memberId) === gstMember);
                  if (!previous) {
                    setMsg({ tone: "err", text: "This member has no earlier bill of this kind." });
                    return;
                  }
                  setGstTaxable(n(previous.taxable));
                  setGstLabour(n(previous.labour));
                  setGstPolish(n(previous.polish));
                  setGstMaking(n(previous.making));
                  if (previous.wastagePercent != null) setGstWastage(n(previous.wastagePercent));
                  setGstDiscount(n(previous.discount));
                  setGstGross(n(previous.grossWt));
                  setGstNet(n(previous.netWt));
                  setGstPaid(n(previous.paid));
                  setGstStamp(s(previous.stamp, gstStamp));
                  setGstItem(s(previous.itemName, gstItem));
                  setMsg({ tone: "ok", text: `Loaded ${s(previous.number)}` });
                }}
              >
                Use previous bill
              </Button>
            </div>
          </Panel>
        </div>
          <BooksBillDesk store={store} busy={busy} exec={exec} />
        </div>
      )}

      {tab === "vouchers" && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-4">
            <Panel title="Commission, naam, jama, and capital vouchers">
              {billingVouchers.length === 0 ? (
                <Empty>No billing vouchers yet. Naam increases what the party owes. Jama, commission, depreciation, and capital interest reduce it.</Empty>
              ) : (
                <DenseTable headers={["No", "Kind", "Party", "Amount", "Sauda", "Narration", "Date"]} compact>
                  {billingVouchers.map((row) => (
                    <DenseRow key={s(row.id)}>
                      <td className={dtd}>{s(row.number)}</td>
                      <td className={dtx}>{s(row.kind).replace(/_/g, " ")}</td>
                      <td className={dtx}>{s(row.partyName)}</td>
                      <td className={dtd}>{inr(n(row.amount))}</td>
                      <td className={dtx}>{s(row.saudaNo) || "—"}</td>
                      <td className={dtx}>{s(row.narration) || "—"}</td>
                      <td className={dtd}>{s(row.date)}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
              )}
            </Panel>
            <Panel title="Expense vouchers">
              {expenses.length === 0 ? (
                <Empty>No expense posted yet.</Empty>
              ) : (
                <DenseTable headers={["No", "Head", "Book", "Amount", "Party", "Date"]} compact>
                  {expenses.map((row) => (
                    <DenseRow key={s(row.id)}>
                      <td className={dtd}>{s(row.number)}</td>
                      <td className={dtx}>{s(row.head)}</td>
                      <td className={dtx}>{s(row.book)}</td>
                      <td className={dtd}>{inr(n(row.amount))}</td>
                      <td className={dtx}>{s(row.partyName) || "—"}</td>
                      <td className={dtd}>{s(row.date)}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
              )}
            </Panel>
          </div>
          <div className="space-y-4">
            <Panel title="Post billing voucher">
              <div className="space-y-3">
                <Field label="Kind">
                  <Select value={billKind} onChange={(e) => setBillKind(e.target.value)}>
                    <option value="commission">Commission</option>
                    <option value="naam">Naam</option>
                    <option value="naam_sauda">Naam against sauda</option>
                    <option value="jama">Jama</option>
                    <option value="jama_sauda">Jama against sauda</option>
                    <option value="depreciation">Depreciation</option>
                    <option value="society">Society</option>
                    <option value="capital_interest">Capital interest</option>
                  </Select>
                </Field>
                <Field label="Party">
                  <Select value={billParty} onChange={(e) => setBillParty(e.target.value)}>
                    <option value="">Choose party</option>
                    {parties.map((p) => (
                      <option key={s(p.id)} value={s(p.id)}>{s(p.name)}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Amount">
                  <Input type="number" step="0.01" value={billAmount} onChange={(e) => setBillAmount(Number(e.target.value))} />
                </Field>
                {billKind === "naam_sauda" || billKind === "jama_sauda" ? (
                  <Field label="Sauda">
                    <Select value={billSauda} onChange={(e) => setBillSauda(e.target.value)}>
                      <option value="">Choose sauda</option>
                      {saudas.map((row) => (
                        <option key={s(row.id)} value={s(row.id)}>{s(row.number)} · {s(row.partyName)}</option>
                      ))}
                    </Select>
                  </Field>
                ) : null}
                <Field label="Narration">
                  <Input value={billNarration} onChange={(e) => setBillNarration(e.target.value)} />
                </Field>
                <Button
                  disabled={busy || !billParty || !(billAmount > 0)}
                  onClick={() =>
                    exec("post_billing_voucher", {
                      kind: billKind,
                      partyId: billParty,
                      amount: billAmount,
                      saudaId: billSauda,
                      narration: billNarration,
                      date: todayISO(),
                    }, "Billing voucher posted")
                  }
                >
                  Post voucher
                </Button>
              </div>
            </Panel>
            <Panel title="Expense with sundry">
              <div className="space-y-3">
                <Field label="Head">
                  <Input value={expenseHead} onChange={(e) => setExpenseHead(e.target.value)} />
                </Field>
                <Field label="Amount">
                  <Input type="number" step="0.01" value={expenseAmount} onChange={(e) => setExpenseAmount(Number(e.target.value))} />
                </Field>
                <Field label="Book">
                  <Select value={expenseBook} onChange={(e) => setExpenseBook(e.target.value)}>
                    <option value="cash">Cash</option>
                    <option value="bank">Bank</option>
                  </Select>
                </Field>
                <Field label="Party">
                  <Input value={expenseParty} onChange={(e) => setExpenseParty(e.target.value)} />
                </Field>
                <Field label="Expense sundry">
                  <Select value={expenseSundry} onChange={(e) => setExpenseSundry(e.target.value)}>
                    <option value="">No sundry</option>
                    {sundries.filter((row) => row.active !== false && (!s(row.appliesTo) || s(row.appliesTo) === "expense")).map((row) => (
                      <option key={s(row.id)} value={s(row.id)}>{s(row.name)}</option>
                    ))}
                  </Select>
                </Field>
                <Button
                  disabled={busy || !expenseHead.trim() || !(expenseAmount > 0)}
                  onClick={() =>
                    exec("post_expense", {
                      head: expenseHead,
                      amount: expenseAmount,
                      book: expenseBook,
                      partyName: expenseParty,
                      sundryId: expenseSundry,
                      date: todayISO(),
                    }, "Expense posted")
                  }
                >
                  Post expense
                </Button>
              </div>
            </Panel>
          </div>
        </div>
      )}

      {tab === "catalogue" && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <Panel title="E-catalogue">
            {catalogueItems.length === 0 ? (
              <Empty>No catalogue item yet. Save a group, then add a design.</Empty>
            ) : (
              <DenseTable headers={["Group", "Design", "Title", "Price"]} compact>
                {catalogueItems.filter((row) => hit(`${s(row.groupName)} ${s(row.designCode)} ${s(row.title)}`)).map((row) => (
                  <DenseRow key={s(row.id)}>
                    <td className={dtx}>{s(row.groupName)}</td>
                    <td className={dtx}>{s(row.designCode) || "—"}</td>
                    <td className={dtx}>{s(row.title)}</td>
                    <td className={dtd}>{inr(n(row.price))}</td>
                  </DenseRow>
                ))}
              </DenseTable>
            )}
          </Panel>
          <div className="space-y-4">
            <Panel title="Catalogue group">
              <div className="space-y-3">
                <Field label="Group name">
                  <Input value={catGroup} onChange={(e) => setCatGroup(e.target.value)} />
                </Field>
                <Button disabled={busy || !catGroup.trim()} onClick={() => exec("save_catalogue_group", { name: catGroup }, "Catalogue group saved")}>
                  Save group
                </Button>
              </div>
              {catalogueGroups.length ? (
                <p className="mt-3 text-sm text-[var(--muted)]">{catalogueGroups.map((row) => s(row.name)).join(" · ")}</p>
              ) : null}
            </Panel>
            <Panel title="Catalogue item">
              <div className="space-y-3">
                <Field label="Group">
                  <Select value={catItemGroup} onChange={(e) => setCatItemGroup(e.target.value)}>
                    <option value="">Choose group</option>
                    {catalogueGroups.map((row) => (
                      <option key={s(row.id)} value={s(row.id)}>{s(row.name)}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Design code">
                  <Input value={catDesign} onChange={(e) => setCatDesign(e.target.value)} />
                </Field>
                <Field label="Title">
                  <Input value={catTitle} onChange={(e) => setCatTitle(e.target.value)} />
                </Field>
                <Field label="Price">
                  <Input type="number" step="0.01" value={catPrice} onChange={(e) => setCatPrice(Number(e.target.value))} />
                </Field>
                <Button
                  disabled={busy || !catItemGroup || !catTitle.trim()}
                  onClick={() => exec("save_catalogue_item", { groupId: catItemGroup, designCode: catDesign, title: catTitle, price: catPrice }, "Catalogue item saved")}
                >
                  Save item
                </Button>
              </div>
            </Panel>
          </div>
        </div>
      )}

      {tab === "girvi" && (
        <div className="min-w-0 space-y-4">
        <Tabs
          tabs={[
            { id: "pledges", label: "Pledges" },
            { id: "opening", label: "Opening" },
            { id: "transfer", label: "Transfer" },
            { id: "masters", label: "Masters" },
            { id: "hindi", label: "Hindi dates" },
            { id: "loss", label: "Loss" },
          ]}
          value={gvView}
          onChange={setGvView}
        />
        {gvView === "pledges" && (
        <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <Panel title="Pledged ornaments">
            {shownPledges.length === 0 ? (
              <Empty>No pledges yet. A pledge holds the ornament, pays principal, and starts monthly interest.</Empty>
            ) : (
              <DenseTable headers={["No", "Member", "Item", "Net", "Fine", "Open", "Interest", "Due", "Status", "Pay"]} compact>
                {shownPledges.map((g) => {
                  const interest = store ? girviInterestConfigured(store, g as unknown as GirviPledge, todayISO()) : 0;
                  const due = Math.round((n(g.principalOpen) + interest) * 100) / 100;
                  return (
                    <DenseRow key={s(g.id)}>
                      <td className={dtd}>{s(g.number)}</td>
                      <td className={dtx}>
                        <Link className="text-[var(--accent)]" href="/app/trade">{s(g.memberName)}</Link>
                      </td>
                      <td className={dtx}>{s(g.description)}{s(g.tagNo) ? ` · ${s(g.tagNo)}` : ""}</td>
                      <td className={dtd}>{num(n(g.netWt), 3)}</td>
                      <td className={dtd}>{num(n(g.fineWt), 3)}</td>
                      <td className={dtd}>{inr(n(g.principalOpen))}</td>
                      <td className={dtd}>{inr(interest)}</td>
                      <td className={dtd}>{s(g.status) === "pledged" ? inr(due) : "—"}</td>
                      <td className={dtx}>{s(g.status)}</td>
                      <td className={dtx}>
                        {s(g.status) === "pledged" ? (
                          <div className="flex flex-wrap items-center gap-1">
                            <Input
                              className="w-24"
                              type="number"
                              step="0.01"
                              value={gvPay[s(g.id)] ?? ""}
                              onChange={(e) => setGvPay((prev) => ({ ...prev, [s(g.id)]: Number(e.target.value) }))}
                              aria-label={`Payment for ${s(g.number)}`}
                            />
                            <Button variant="ghost" disabled={busy} onClick={() => exec("pay_girvi", { id: s(g.id), amount: gvPay[s(g.id)] || 0 })}>
                              Pay
                            </Button>
                            <Button variant="ghost" disabled={busy} onClick={() => exec("redeem_girvi", { id: s(g.id), amount: due })}>
                              Redeem
                            </Button>
                            <Input
                              className="w-24"
                              type="number"
                              step="0.01"
                              value={gvAuction[s(g.id)] ?? ""}
                              onChange={(e) => setGvAuction((prev) => ({ ...prev, [s(g.id)]: Number(e.target.value) }))}
                              aria-label={`Auction proceeds for ${s(g.number)}`}
                            />
                            <Button variant="ghost" disabled={busy} onClick={() => exec("auction_girvi", { id: s(g.id), amount: gvAuction[s(g.id)] || 0 })}>
                              Auction
                            </Button>
                          </div>
                        ) : null}
                      </td>
                    </DenseRow>
                  );
                })}
              </DenseTable>
            )}
            {moves.length > 0 ? (
              <div className="mt-4">
                <DenseTable headers={["Pledge", "Kind", "Amount", "Interest", "Principal", "Date", "Note"]} compact>
                  {moves.slice(0, 12).map((m) => (
                    <DenseRow key={s(m.id)}>
                      <td className={dtd}>{s(m.number)}</td>
                      <td className={dtx}>{s(m.kind)}</td>
                      <td className={dtd}>{inr(n(m.amount))}</td>
                      <td className={dtd}>{inr(n(m.interestPart))}</td>
                      <td className={dtd}>{inr(n(m.principalPart))}</td>
                      <td className={dtd}>{s(m.date)}</td>
                      <td className={dtx}>{s(m.note)}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
              </div>
            ) : null}
          </Panel>
          <Panel title="New pledge">
            <div className="space-y-3">
              <Field label="Member">
                <Select value={gvMember} onChange={(e) => setGvMember(e.target.value)}>
                  <option value="">Choose member</option>
                  {members.map((m) => (
                    <option key={s(m.id)} value={s(m.id)}>{s(m.name)}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Item">
                <Input value={gvDesc} onChange={(e) => setGvDesc(e.target.value)} />
              </Field>
              <Field label="Metal">
                <Select value={gvMetal} onChange={(e) => setGvMetal(e.target.value)}>
                  <option value="gold">Gold</option>
                  <option value="silver">Silver</option>
                </Select>
              </Field>
              <Field label="Gross weight">
                <Input type="number" step="0.001" value={gvGross} onChange={(e) => setGvGross(Number(e.target.value))} />
              </Field>
              <Field label="Less weight">
                <Input type="number" step="0.001" value={gvLess} onChange={(e) => setGvLess(Number(e.target.value))} />
              </Field>
              <Field label="Tunch">
                <Input type="number" step="0.01" value={gvTunch} onChange={(e) => setGvTunch(Number(e.target.value))} />
              </Field>
              <Field label="Estimated value">
                <Input type="number" step="0.01" value={gvValue} onChange={(e) => setGvValue(Number(e.target.value))} />
              </Field>
              <Field label="Principal">
                <Input type="number" step="0.01" value={gvPrincipal} onChange={(e) => setGvPrincipal(Number(e.target.value))} />
              </Field>
              <Field label="Monthly interest %">
                <Input type="number" step="0.01" value={gvRate} onChange={(e) => setGvRate(Number(e.target.value))} />
              </Field>
              <Field label="Term months">
                <Input type="number" value={gvMonths} onChange={(e) => setGvMonths(Number(e.target.value))} />
              </Field>
              <Field label="Piece detail">
                <Input value={gvPc} onChange={(e) => setGvPc(e.target.value)} />
              </Field>
              <Field label="Remark">
                <Select value={gvRemark} onChange={(e) => setGvRemark(e.target.value)}>
                  <option value="">No remark</option>
                  {girviRemarks.map((row) => (
                    <option key={s(row.id)} value={s(row.text)}>{s(row.text)}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Village">
                <Select value={gvVillage} onChange={(e) => setGvVillage(e.target.value)}>
                  <option value="">No village</option>
                  {villages.map((row) => (
                    <option key={s(row.id)} value={s(row.name)}>{s(row.name)}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Hold tag">
                <Select value={gvTag} onChange={(e) => setGvTag(e.target.value)}>
                  <option value="">No tag</option>
                  {stockTags.map((t) => (
                    <option key={s(t.id)} value={s(t.id)}>{s(t.tagNo)} · {num(n(t.netWt), 3)} g</option>
                  ))}
                </Select>
              </Field>
              <p className="text-sm">
                Net {num(Math.max(0, gvGross - gvLess), 3)} g · Fine {num(fineOf(Math.max(0, gvGross - gvLess), gvTunch), 3)} g · First month interest {inr((gvPrincipal * gvRate) / 100)}
              </p>
              <Button
                disabled={busy || !gvMember || !gvDesc}
                onClick={() =>
                  exec("pledge_girvi", {
                    memberId: gvMember,
                    description: gvDesc,
                    metal: gvMetal,
                    grossWt: gvGross,
                    lessWt: gvLess,
                    tunch: gvTunch,
                    estimatedValue: gvValue,
                    principal: gvPrincipal,
                    rateMonthly: gvRate,
                    months: gvMonths,
                    tagId: gvTag,
                    pcDetail: gvPc,
                    remark: gvRemark,
                    village: gvVillage,
                    itemName: gvDesc,
                  })
                }
              >
                Save pledge
              </Button>
            </div>
          </Panel>
        </div>
        )}
        {gvView === "opening" && (
          <div className="grid min-w-0 gap-4 xl:grid-cols-2">
            <Panel title="Opening girvi">
              <div className="space-y-3">
                <Field label="Member">
                  <Select value={openMember} onChange={(e) => setOpenMember(e.target.value)}>
                    <option value="">Choose member</option>
                    {members.map((m) => <option key={s(m.id)} value={s(m.id)}>{s(m.name)}</option>)}
                  </Select>
                </Field>
                <Field label="Item"><Input value={openItem} onChange={(e) => setOpenItem(e.target.value)} /></Field>
                <Field label="Metal">
                  <Select value={openMetal} onChange={(e) => setOpenMetal(e.target.value)}>
                    <option value="gold">Gold</option>
                    <option value="silver">Silver</option>
                  </Select>
                </Field>
                <Field label="Gross weight"><Input type="number" step="0.001" value={openGross} onChange={(e) => setOpenGross(Number(e.target.value))} /></Field>
                <Field label="Tunch"><Input type="number" step="0.01" value={openTunch} onChange={(e) => setOpenTunch(Number(e.target.value))} /></Field>
                <Field label="Principal"><Input type="number" step="0.01" value={openPrincipal} onChange={(e) => setOpenPrincipal(Number(e.target.value))} /></Field>
                <Button disabled={busy || !openMember} onClick={() => exec("open_girvi", { memberId: openMember, description: openItem, metal: openMetal, grossWt: openGross, tunch: openTunch, principal: openPrincipal, date: todayISO() }, "Opening girvi saved")}>Save opening girvi</Button>
              </div>
            </Panel>
            <Panel title="Opening amount receipt">
              <div className="space-y-3">
                <Field label="Opening pledge">
                  <Select value={openId} onChange={(e) => setOpenId(e.target.value)}>
                    <option value="">Choose opening pledge</option>
                    {pledges.filter((g) => g.opening && s(g.status) === "pledged").map((g) => <option key={s(g.id)} value={s(g.id)}>{s(g.number)} · {s(g.memberName)}</option>)}
                  </Select>
                </Field>
                <Field label="Amount already received"><Input type="number" step="0.01" value={openAmount} onChange={(e) => setOpenAmount(Number(e.target.value))} /></Field>
                <Button disabled={busy || !openId} onClick={() => exec("opening_girvi_amount", { id: openId, amount: openAmount, date: todayISO() }, "Opening amount receipt saved")}>Save opening amount</Button>
              </div>
            </Panel>
            <Panel title="Multiple receipt">
              <p className="mb-2 text-sm text-[var(--muted)]">Choose two or more open pledges of one member. The amount clears interest first, then principal.</p>
              <div className="mb-3 flex flex-wrap gap-2">
                {pledges.filter((g) => s(g.status) === "pledged").map((g) => (
                  <label key={s(g.id)} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={multiIds.includes(s(g.id))}
                      onChange={(e) => setMultiIds((prev) => e.target.checked ? [...prev, s(g.id)] : prev.filter((id) => id !== s(g.id)))}
                    />
                    {s(g.number)} · {s(g.memberName)}
                  </label>
                ))}
              </div>
              <Field label="Amount"><Input type="number" step="0.01" value={multiAmount} onChange={(e) => setMultiAmount(Number(e.target.value))} /></Field>
              <Button className="mt-3" disabled={busy || multiIds.length < 2} onClick={() => exec("pay_girvi_multiple", { ids: multiIds, amount: multiAmount, date: todayISO() }, "Multiple receipt saved")}>Save multiple receipt</Button>
            </Panel>
            <Panel title="Import opening girvi">
              <p className="mb-2 text-sm text-[var(--muted)]">One row: member, item, metal, gross, less, tunch, principal, rate, months, date, piece detail, remark.</p>
              <textarea className="min-h-28 w-full rounded-md border border-[var(--line)] bg-white px-3 py-2 text-sm" value={importGirvi} onChange={(e) => setImportGirvi(e.target.value)} aria-label="Opening girvi rows" />
              <Button className="mt-3" disabled={busy || !importGirvi.trim()} onClick={() => exec("import_opening_girvi", { lines: importGirvi }, "Opening girvi imported")}>Import opening girvi</Button>
            </Panel>
          </div>
        )}
        {gvView === "transfer" && (
          <div className="grid min-w-0 gap-4 xl:grid-cols-2">
            <Panel title="Transfer girvi">
              <div className="space-y-3">
                <Field label="Pledge">
                  <Select value={transferId} onChange={(e) => setTransferId(e.target.value)}>
                    <option value="">Choose pledge</option>
                    {pledges.filter((g) => s(g.status) === "pledged" || s(g.status) === "transferred").map((g) => <option key={s(g.id)} value={s(g.id)}>{s(g.number)} · {s(g.status)} · {s(g.memberName)}</option>)}
                  </Select>
                </Field>
                <Field label="Transfer to"><Input value={transferTo} onChange={(e) => setTransferTo(e.target.value)} /></Field>
                <Field label="Opening transfer">
                  <Select value={transferOpening} onChange={(e) => setTransferOpening(e.target.value)}>
                    <option value="no">No</option>
                    <option value="yes">Yes</option>
                  </Select>
                </Field>
                <div className="flex flex-wrap gap-2">
                  <Button disabled={busy || !transferId || !transferTo} onClick={() => exec("transfer_girvi", { id: transferId, toName: transferTo, opening: transferOpening === "yes", date: todayISO() }, "Girvi transferred")}>Transfer</Button>
                  <Button variant="ghost" disabled={busy || !transferId} onClick={() => exec("return_girvi_transfer", { id: transferId, date: todayISO() }, "Transfer returned")}>Return transfer</Button>
                </div>
              </div>
            </Panel>
            <Panel title="Opening transfer receipt">
              <div className="space-y-3">
                <Field label="Opening transferred pledge">
                  <Select value={transferId} onChange={(e) => setTransferId(e.target.value)}>
                    <option value="">Choose pledge</option>
                    {pledges.filter((g) => s(g.status) === "transferred" && g.openingTransfer).map((g) => <option key={s(g.id)} value={s(g.id)}>{s(g.number)} · {s(g.transferredTo)}</option>)}
                  </Select>
                </Field>
                <Field label="Amount"><Input type="number" step="0.01" value={transferReceipt} onChange={(e) => setTransferReceipt(Number(e.target.value))} /></Field>
                <Button disabled={busy || !transferId} onClick={() => exec("opening_girvi_transfer_receipt", { id: transferId, amount: transferReceipt, date: todayISO() }, "Opening transfer receipt saved")}>Save transfer receipt</Button>
              </div>
            </Panel>
            <Panel title="Transfer register">
              {transfers.length === 0 ? <Empty>No girvi transfer yet.</Empty> : (
                <DenseTable headers={["No", "Pledge", "To", "Kind", "Date"]} compact>
                  {transfers.map((row) => (
                    <DenseRow key={s(row.id)}>
                      <td className={dtd}>{s(row.number)}</td>
                      <td className={dtd}>{s(row.pledgeNo)}</td>
                      <td className={dtx}>{s(row.toName) || "—"}</td>
                      <td className={dtx}>{s(row.kind)}</td>
                      <td className={dtd}>{s(row.date)}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
              )}
            </Panel>
          </div>
        )}
        {gvView === "masters" && (
          <div className="grid min-w-0 gap-4 xl:grid-cols-2">
            <Panel title="Girvi configuration">
              <div className="space-y-3">
                <Field label="Default monthly interest %"><Input type="number" step="0.01" value={cfgRate} onChange={(e) => setCfgRate(Number(e.target.value))} /></Field>
                <Field label="Default term months"><Input type="number" value={cfgMonths} onChange={(e) => setCfgMonths(Number(e.target.value))} /></Field>
                <Field label="Calendar">
                  <Select value={cfgCalendar} onChange={(e) => setCfgCalendar(e.target.value)}>
                    <option value="english">English</option>
                    <option value="hindi">Hindi</option>
                    <option value="both">Both</option>
                  </Select>
                </Field>
                <Button disabled={busy} onClick={() => exec("save_girvi_config", { rateMonthly: cfgRate, months: cfgMonths, calendar: cfgCalendar }, "Girvi configuration saved")}>Save configuration</Button>
                <p className="text-sm text-[var(--muted)]">Receipt, return, and transfer numbers come from the series on Login.</p>
                <DenseTable headers={["Series", "Prefix", "Next"]} compact>
                  {series.filter((row) => ["girvi", "girvi_return", "girvi_transfer", "girvi_transfer_return"].includes(s(row.kind))).map((row) => (
                    <DenseRow key={s(row.id)}>
                      <td className={dtx}>{s(row.kind)}</td>
                      <td className={dtd}>{s(row.prefix)}</td>
                      <td className={dtd}>{s(row.nextNo)}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
                <Link className="text-sm text-[var(--accent)]" href="/app/login">Change series on Login</Link>
              </div>
            </Panel>
            <Panel title="Piece details and remarks">
              <div className="space-y-3">
                <Field label="Item name"><Input value={itemName} onChange={(e) => setItemName(e.target.value)} /></Field>
                <Field label="Metal">
                  <Select value={itemMetal} onChange={(e) => setItemMetal(e.target.value)}>
                    <option value="gold">Gold</option>
                    <option value="silver">Silver</option>
                  </Select>
                </Field>
                <Field label="Piece detail"><Input value={itemPc} onChange={(e) => setItemPc(e.target.value)} /></Field>
                <Button disabled={busy || !itemName} onClick={() => exec("save_girvi_item", { name: itemName, metal: itemMetal, pcDetail: itemPc }, "Girvi item saved")}>Save piece detail</Button>
                <Field label="Remark"><Input value={remarkText} onChange={(e) => setRemarkText(e.target.value)} /></Field>
                <Button disabled={busy || !remarkText} onClick={() => exec("save_girvi_remark", { text: remarkText }, "Girvi remark saved")}>Save remark</Button>
                <Field label="Village"><Input value={villageName} onChange={(e) => setVillageName(e.target.value)} /></Field>
                <Field label="City"><Input value={villageCity} onChange={(e) => setVillageCity(e.target.value)} /></Field>
                <Button disabled={busy || !villageName} onClick={() => exec("save_girvi_village", { name: villageName, city: villageCity }, "Village saved")}>Save village</Button>
              </div>
              <div className="mt-4">
                <BooksGirviDesk store={store} busy={busy} exec={exec} view="place" />
              </div>
              <div className="mt-4 space-y-3">
                {girviItems.length === 0 ? <Empty>No piece detail yet.</Empty> : (
                  <DenseTable headers={["Item", "Metal", "Piece detail"]} compact>
                    {girviItems.map((row) => (
                      <DenseRow key={s(row.id)}>
                        <td className={dtx}>{s(row.name)}</td>
                        <td className={dtx}>{s(row.metal)}</td>
                        <td className={dtx}>{s(row.pcDetail) || "—"}</td>
                      </DenseRow>
                    ))}
                  </DenseTable>
                )}
                {girviRemarks.length === 0 ? <Empty>No girvi remark yet.</Empty> : (
                  <DenseTable headers={["Remark", ""]} compact>
                    {girviRemarks.map((row) => (
                      <DenseRow key={s(row.id)}>
                        <td className={dtx}>{s(row.text)}</td>
                        <td className={dtx}><Button variant="ghost" disabled={busy} onClick={() => exec("delete_girvi_remark", { id: s(row.id) }, "Remark removed")}>Remove</Button></td>
                      </DenseRow>
                    ))}
                  </DenseTable>
                )}
              </div>
            </Panel>
          </div>
        )}
        {gvView === "hindi" && (
          <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
            <Panel title="Hindi calendar">
              {hindiDates.length === 0 ? <Empty>No Hindi date imported yet. Paste English date and Hindi date, one row each.</Empty> : (
                <DenseTable headers={["English date", "Hindi date"]} compact>
                  {hindiDates.map((row) => (
                    <DenseRow key={s(row.id)}>
                      <td className={dtd}>{s(row.englishDate)}</td>
                      <td className={dtx}>{s(row.hindiDate)}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
              )}
            </Panel>
            <Panel title="Import Hindi dates">
              <p className="mb-2 text-sm text-[var(--muted)]">One row: YYYY-MM-DD, Hindi date.</p>
              <textarea className="min-h-28 w-full rounded-md border border-[var(--line)] bg-white px-3 py-2 text-sm" value={importHindi} onChange={(e) => setImportHindi(e.target.value)} aria-label="Hindi date rows" />
              <Button className="mt-3" disabled={busy || !importHindi.trim()} onClick={() => exec("import_hindi_calendar", { lines: importHindi }, "Hindi dates imported")}>Import Hindi dates</Button>
            </Panel>
            <BooksGirviDesk store={store} busy={busy} exec={exec} view="hindi" />
          </div>
        )}
        {gvView === "loss" && <BooksGirviDesk store={store} busy={busy} exec={exec} view="loss" />}
        </div>
      )}

      {tab === "kitty" && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-4">
            <Panel title="Kitty accounts">
              {shownKitty.length === 0 ? (
                <Empty>No kitty accounts yet. Open a plan for a member, then collect each installment.</Empty>
              ) : (
                <DenseTable headers={["No", "Member", "Plan", "Paid", "Amount", "Bonus", "Next due", "Status", ""]} compact>
                  {shownKitty.map((a) => {
                    const plan = plans.find((p) => s(p.id) === s(a.planId));
                    return (
                      <DenseRow key={s(a.id)}>
                        <td className={dtd}>{s(a.number)}</td>
                        <td className={dtx}>
                          <Link className="text-[var(--accent)]" href="/app/trade">{s(a.memberName)}</Link>
                        </td>
                        <td className={dtx}>{s(a.planName)}</td>
                        <td className={dtd}>{n(a.paidInstallments)} / {n(plan?.months)}</td>
                        <td className={dtd}>{inr(n(a.paidAmount))}</td>
                        <td className={dtd}>{inr(n(a.bonusAmount))}</td>
                        <td className={dtd}>{s(a.nextDueDate)}</td>
                        <td className={dtx}>{s(a.status)}</td>
                        <td className={dtx}>
                          <div className="flex flex-wrap gap-1">
                            {s(a.status) === "active" ? (
                              <Button variant="ghost" disabled={busy} onClick={() => exec("pay_kitty", { id: s(a.id), amount: n(plan?.monthlyAmount) })}>
                                Collect
                              </Button>
                            ) : null}
                            {s(a.status) === "active" || s(a.status) === "matured" ? (
                              <Button variant="ghost" disabled={busy} onClick={() => exec("close_kitty", { id: s(a.id) })}>
                                Close
                              </Button>
                            ) : null}
                            {s(a.status) === "active" ? (
                              <Button variant="ghost" disabled={busy} onClick={() => exec("default_kitty", { id: s(a.id) })}>
                                Default
                              </Button>
                            ) : null}
                          </div>
                        </td>
                      </DenseRow>
                    );
                  })}
                </DenseTable>
              )}
            </Panel>
            <Panel title="Plans">
              <DenseTable headers={["Plan", "Months", "Monthly", "Bonus months", "Bonus %", "Maturity credit", "Status"]} compact>
                {plans.map((plan) => (
                  <DenseRow key={s(plan.id)}>
                    <td className={dtx}>{s(plan.name)}</td>
                    <td className={dtd}>{n(plan.months)}</td>
                    <td className={dtd}>{inr(n(plan.monthlyAmount))}</td>
                    <td className={dtd}>{n(plan.bonusMonths)}</td>
                    <td className={dtd}>{n(plan.bonusPercent)}</td>
                    <td className={dtd}>{inr(kittyBonus(n(plan.monthlyAmount), n(plan.months), n(plan.bonusMonths), n(plan.bonusPercent)))}</td>
                    <td className={dtx}>{plan.active === false ? "Inactive" : "Active"}</td>
                  </DenseRow>
                ))}
              </DenseTable>
            </Panel>
            {installments.length > 0 ? (
              <Panel title="Installments">
                <DenseTable headers={["Account", "Kind", "Amount", "Date", "Note"]} compact>
                  {installments.slice(0, 16).map((row) => (
                    <DenseRow key={s(row.id)}>
                      <td className={dtd}>{s(row.number)}</td>
                      <td className={dtx}>{s(row.kind)}</td>
                      <td className={dtd}>{inr(n(row.amount))}</td>
                      <td className={dtd}>{s(row.date)}</td>
                      <td className={dtx}>{s(row.note)}</td>
                    </DenseRow>
                  ))}
                </DenseTable>
              </Panel>
            ) : null}
          </div>
          <div className="space-y-4">
            <Panel title="Open kitty">
              <div className="space-y-3">
                <Field label="Member">
                  <Select value={ktMember} onChange={(e) => setKtMember(e.target.value)}>
                    <option value="">Choose member</option>
                    {members.map((m) => (
                      <option key={s(m.id)} value={s(m.id)}>{s(m.name)}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Plan">
                  <Select value={ktPlan} onChange={(e) => setKtPlan(e.target.value)}>
                    <option value="">Choose plan</option>
                    {plans.filter((p) => p.active !== false).map((p) => (
                      <option key={s(p.id)} value={s(p.id)}>{s(p.name)}</option>
                    ))}
                  </Select>
                </Field>
                <Button disabled={busy || !ktMember || !ktPlan} onClick={() => exec("open_kitty", { memberId: ktMember, planId: ktPlan })}>
                  Open kitty
                </Button>
              </div>
            </Panel>
            <Panel title="Member card points">
              <div className="space-y-3">
                <Field label="Member">
                  <Select value={cardMember} onChange={(e) => setCardMember(e.target.value)}>
                    <option value="">Choose member</option>
                    {members.map((m) => <option key={s(m.id)} value={s(m.id)}>{s(m.name)}</option>)}
                  </Select>
                </Field>
                <Button disabled={busy || !cardMember} onClick={() => exec("save_member_card", { memberId: cardMember }, "Card issued")}>Issue card</Button>
                <Field label="Card">
                  <Select value={cardId} onChange={(e) => setCardId(e.target.value)}>
                    <option value="">Choose card</option>
                    {cards.filter((row) => row.active !== false).map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.cardNo)} · {s(row.memberName)} · {s(row.points)}</option>)}
                  </Select>
                </Field>
                <Field label="Points"><Input type="number" value={cardPoints} onChange={(e) => setCardPoints(Number(e.target.value))} /></Field>
                <Button disabled={busy || !cardId} onClick={() => exec("add_member_points", { id: cardId, points: cardPoints }, "Points saved")}>Add points</Button>
                {cards.length === 0 ? <Empty>No member card yet. Issue a card, then add points.</Empty> : (
                  <DenseTable headers={["Card", "Member", "Points"]} compact>
                    {cards.map((row) => (
                      <DenseRow key={s(row.id)}>
                        <td className={dtd}>{s(row.cardNo)}</td>
                        <td className={dtx}>{s(row.memberName)}</td>
                        <td className={dtd}>{s(row.points)}</td>
                      </DenseRow>
                    ))}
                  </DenseTable>
                )}
              </div>
            </Panel>
            <Panel title="Save plan">
              <div className="space-y-3">
                <Field label="Name">
                  <Input value={planName} onChange={(e) => setPlanName(e.target.value)} />
                </Field>
                <Field label="Months">
                  <Input type="number" value={planMonths} onChange={(e) => setPlanMonths(Number(e.target.value))} />
                </Field>
                <Field label="Monthly amount">
                  <Input type="number" step="0.01" value={planAmount} onChange={(e) => setPlanAmount(Number(e.target.value))} />
                </Field>
                <Field label="Bonus months">
                  <Input type="number" step="0.01" value={planBonusMonths} onChange={(e) => setPlanBonusMonths(Number(e.target.value))} />
                </Field>
                <Field label="Bonus percent">
                  <Input type="number" step="0.01" value={planBonusPct} onChange={(e) => setPlanBonusPct(Number(e.target.value))} />
                </Field>
                <Button
                  disabled={busy || !planName}
                  onClick={() =>
                    exec("save_kitty_plan", {
                      name: planName,
                      months: planMonths,
                      monthlyAmount: planAmount,
                      bonusMonths: planBonusMonths,
                      bonusPercent: planBonusPct,
                    })
                  }
                >
                  Save plan
                </Button>
              </div>
            </Panel>
            <BooksKittyDesk store={store} busy={busy} exec={exec} />
          </div>
        </div>
      )}

      {tab === "day" && (
        <div className="min-w-0 space-y-4">
        <Panel title="Day book">
          {dayRows.length === 0 ? (
            <Empty>No cash or bank entries in this date range.</Empty>
          ) : (
            <DenseTable headers={["Date", "No", "Book", "Party", "Source", "Note", "Out", "In", "Cash"]} compact>
              {dayRows.map((row) => (
                <DenseRow key={row.id}>
                  <td className={dtd}>{row.date}</td>
                  <td className={dtd}>{row.number}</td>
                  <td className={dtx}>{row.book}</td>
                  <td className={dtx}>{row.party}</td>
                  <td className={dtx}>{row.source}</td>
                  <td className={dtx}>{row.note}</td>
                  <td className={dtd}>{row.debit ? inr(row.debit) : "—"}</td>
                  <td className={dtd}>{row.credit ? inr(row.credit) : "—"}</td>
                  <td className={dtd}>{row.book === "cash" ? inr(row.cash) : "—"}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}
        </Panel>
          <BooksCloseDesk store={store} busy={busy} exec={exec} />
        </div>
      )}

      {tab === "stock" && (
        <Panel title="Stock book">
          {stockRows.length === 0 ? (
            <Empty>No stock movements in this date range.</Empty>
          ) : (
            <DenseTable headers={["Date", "Source", "Ref", "Item", "In", "Out"]} compact>
              {stockRows.map((row) => (
                <DenseRow key={row.id}>
                  <td className={dtd}>{row.date}</td>
                  <td className={dtx}>{row.source}</td>
                  <td className={dtd}>{row.ref}</td>
                  <td className={dtx}>{row.item}</td>
                  <td className={dtd}>{row.inward ? num(row.inward, 3) : "—"}</td>
                  <td className={dtd}>{row.outward ? num(row.outward, 3) : "—"}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}
        </Panel>
      )}

      {tab === "fine" && (
        <Panel title="Fine book">
          {fineRows.length === 0 ? (
            <Empty>No fine movements in this date range.</Empty>
          ) : (
            <DenseTable headers={["Date", "Source", "Ref", "Party", "Gold in", "Gold out", "Gold balance", "Silver balance"]} compact>
              {fineRows.map((row) => (
                <DenseRow key={row.id}>
                  <td className={dtd}>{row.date}</td>
                  <td className={dtx}>{row.source}</td>
                  <td className={dtd}>{row.ref}</td>
                  <td className={dtx}>{row.party}</td>
                  <td className={dtd}>{row.goldIn ? num(row.goldIn, 3) : "—"}</td>
                  <td className={dtd}>{row.goldOut ? num(row.goldOut, 3) : "—"}</td>
                  <td className={dtd}>{num(row.gold, 3)}</td>
                  <td className={dtd}>{num(row.silver, 3)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}
        </Panel>
      )}

      {tab === "links" && (
        <Panel title="Connections">
          <DenseTable headers={["Document", "Member", "Party", "Link", "Status"]} compact>
            {docs.map((d) => (
              <DenseRow key={s(d.id)}>
                <td className={dtd}>{s(d.number)}</td>
                <td className={dtx}>{s(d.memberName) || "—"}</td>
                <td className={dtx}>{s(d.partyName)}</td>
                <td className={dtx}>
                  {s(d.tagNo) ? (
                    <Link className="text-[var(--accent)]" href="/app/stock">{s(d.tagNo)}</Link>
                  ) : s(d.lotId) ? (
                    <Link className="text-[var(--accent)]" href="/app/material">{s(lots.find((l) => s(l.id) === s(d.lotId))?.code) || "Lot"}</Link>
                  ) : s(d.retailSaleId) ? (
                    <Link className="text-[var(--accent)]" href="/app/trade">{s(sales.find((x) => s(x.id) === s(d.retailSaleId))?.number) || "Retail sale"}</Link>
                  ) : (
                    "Party balance"
                  )}
                </td>
                <td className={dtx}>{s(d.status)}</td>
              </DenseRow>
            ))}
            {pledges.map((g) => (
              <DenseRow key={s(g.id)}>
                <td className={dtd}>{s(g.number)}</td>
                <td className={dtx}>{s(g.memberName)}</td>
                <td className={dtx}>{s(parties.find((p) => s(p.id) === s(g.partyId))?.name) || s(g.memberName)}</td>
                <td className={dtx}>
                  {s(g.tagNo) ? <Link className="text-[var(--accent)]" href="/app/stock">{s(g.tagNo)}</Link> : s(g.description)}
                </td>
                <td className={dtx}>{s(g.status)}</td>
              </DenseRow>
            ))}
            {accounts.map((a) => (
              <DenseRow key={s(a.id)}>
                <td className={dtd}>{s(a.number)}</td>
                <td className={dtx}>{s(a.memberName)}</td>
                <td className={dtx}>{s(parties.find((p) => s(p.id) === s(a.partyId))?.name) || s(a.memberName)}</td>
                <td className={dtx}>{s(a.planName)}</td>
                <td className={dtx}>{s(a.status)}</td>
              </DenseRow>
            ))}
          </DenseTable>
          {docs.length + pledges.length + accounts.length === 0 ? <Empty>Connections appear after a GST document, pledge, or kitty is saved.</Empty> : null}
        </Panel>
      )}
    </div>
  );
}

export default function BooksPage() {
  return (
    <Suspense fallback={<Empty>Loading books…</Empty>}>
      <BooksPageInner />
    </Suspense>
  );
}
