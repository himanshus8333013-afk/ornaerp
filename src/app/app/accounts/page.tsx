"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useStore } from "@/lib/client";
import { DeskGuide } from "@/components/DeskGuide";
import { list, n, s, useDo } from "@/lib/ext";
import { inr } from "@/lib/money";
import { Badge, Button, Empty, Field, Input, PageHeader, Panel, Select, Stat } from "@/components/ui";
import { Notice, Tabs } from "@/components/desk";
import { DenseRow, DenseTable, dtd, dtx, num } from "@/components/mfg-desk";
import { BankDesk } from "@/components/BankDesk";
import { AccountOutstandingDesk, AccountSetupDesk, BankReconcileDesk } from "@/components/AccountDesk";

type Tab = "outstanding" | "ledger" | "cash" | "bank" | "journal" | "metal" | "wage" | "parties" | "rates" | "limits" | "interest" | "cheques" | "setup";

const TABS: { id: Tab; label: string }[] = [
  { id: "outstanding", label: "Outstanding" },
  { id: "ledger", label: "Party ledger" },
  { id: "cash", label: "Cash / bank" },
  { id: "bank", label: "Bank" },
  { id: "journal", label: "Journal" },
  { id: "metal", label: "Metal vouchers" },
  { id: "wage", label: "Wage recovery" },
  { id: "parties", label: "Parties" },
  { id: "rates", label: "Party rates" },
  { id: "limits", label: "Limit book" },
  { id: "interest", label: "Interest" },
  { id: "cheques", label: "Cheque book" },
  { id: "setup", label: "Account setup" },
];

function daysBetween(from: string, to: string) {
  const start = Date.parse(`${from.slice(0, 10)}T00:00:00`);
  const end = Date.parse(`${to.slice(0, 10)}T00:00:00`);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 0;
  return Math.floor((end - start) / 86400000);
}

function bookTotal(vouchers: ReturnType<typeof list>, book: string) {
  return vouchers
    .filter((v) => s(v.book) === book)
    .reduce((sum, v) => {
      const kind = s(v.kind);
      const side = s(v.side);
      if (kind === "receipt" || (kind === "contra" && side === "debit")) return sum + n(v.amount);
      if (kind === "payment" || (kind === "contra" && side === "credit")) return sum - n(v.amount);
      return sum;
    }, 0);
}

function AccountsPageInner() {
  const params = useSearchParams();
  const { store, loading, error, run } = useStore();
  const { msg, busy, exec } = useDo(run);
  const [tab, setTab] = useState<Tab>("outstanding");

  useEffect(() => {
    const next = params.get("tab") as Tab | null;
    if (next && TABS.some((item) => item.id === next)) setTab(next);
  }, [params]);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [onlyDue, setOnlyDue] = useState(true);
  const [partyId, setPartyId] = useState("");
  const [name, setName] = useState("");
  const [partyCategory, setPartyCategory] = useState("SUNDRY DEBTORS");
  const [mobile, setMobile] = useState("");
  const [openAmount, setOpenAmount] = useState(0);
  const [openGold, setOpenGold] = useState(0);
  const [openSilver, setOpenSilver] = useState(0);
  const [editPartyId, setEditPartyId] = useState("");
  const [mergePartyId, setMergePartyId] = useState("");
  const [book, setBook] = useState<"cash" | "bank">("cash");
  const [cashKind, setCashKind] = useState<"receipt" | "payment" | "contra">("receipt");
  const [amount, setAmount] = useState(0);
  const [note, setNote] = useState("");
  const [side, setSide] = useState<"debit" | "credit">("debit");
  const [contraId, setContraId] = useState("");
  const [metalKind, setMetalKind] = useState<"metal_issue" | "metal_receive">("metal_issue");
  const [metal, setMetal] = useState("gold");
  const [grossWt, setGrossWt] = useState(10);
  const [lessWt, setLessWt] = useState(0);
  const [tunch, setTunch] = useState(91.6);
  const [bagId, setBagId] = useState("");
  const [wageId, setWageId] = useState("");
  const [recoverAmt, setRecoverAmt] = useState(0);
  const [cut, setCut] = useState("open");
  const [cityFilter, setCityFilter] = useState("");
  const [partyCity, setPartyCity] = useState("");
  const [partyLocation, setPartyLocation] = useState("");
  const [partyGroup, setPartyGroup] = useState("");
  const [partyStaff, setPartyStaff] = useState(false);
  const [staffCategory, setStaffCategory] = useState("");
  const [monthlyTarget, setMonthlyTarget] = useState(0);
  const [rateScope, setRateScope] = useState("party");
  const [rateParty, setRateParty] = useState("");
  const [rateItem, setRateItem] = useState("");
  const [rateGroup, setRateGroup] = useState("");
  const [rateStamp, setRateStamp] = useState("");
  const [rateAccountGroup, setRateAccountGroup] = useState("");
  const [rateType, setRateType] = useState("");
  const [rateTag, setRateTag] = useState("");
  const [rateSize, setRateSize] = useState("");
  const [partyRate, setPartyRate] = useState(0);
  const [rateLabour, setRateLabour] = useState(0);
  const [rateWastage, setRateWastage] = useState(0);
  const [limitParty, setLimitParty] = useState("");
  const [creditLimit, setCreditLimit] = useState(0);
  const [creditDays, setCreditDays] = useState(0);
  const [interestParty, setInterestParty] = useState("");
  const [interestOn, setInterestOn] = useState("amount");
  const [interestDays, setInterestDays] = useState(30);
  const [interestRate, setInterestRate] = useState(12);
  const [interestMetal, setInterestMetal] = useState("gold");
  const [rateAmount, setRateAmount] = useState(0);
  const [rateGold, setRateGold] = useState(0);
  const [rateSilver, setRateSilver] = useState(0);
  const [chequeParty, setChequeParty] = useState("");
  const [chequeNo, setChequeNo] = useState("");
  const [chequeAmount, setChequeAmount] = useState(0);
  const [chequeKind, setChequeKind] = useState("receipt");
  const [chequeDate, setChequeDate] = useState("");
  const [chequePdc, setChequePdc] = useState(false);
  const [stampName, setStampName] = useState("");
  const [stampParty, setStampParty] = useState("");

  const parties = list(store, "accountParties");
  const vouchers = list(store, "accountVouchers");
  const wages = list(store, "wageRecoveries");
  const bags = list(store, "bags");
  const gstDocs = list(store, "gstDocs");
  const partyRates = list(store, "partyRates");
  const cheques = list(store, "cheques");
  const interests = list(store, "interestPosts");
  const stamps = list(store, "stamps");
  const stampAccounts = list(store, "stampAccounts");

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return parties.filter((p) => {
      if (category && s(p.category) !== category) return false;
      if (needle && !`${s(p.name)} ${s(p.mobile)} ${s(p.category)}`.toLowerCase().includes(needle)) return false;
      if (cityFilter && s(p.city).toLowerCase() !== cityFilter.toLowerCase()) return false;
      if (cut === "debtors" && !(n(p.amountDue) > 0)) return false;
      if (cut === "creditors" && !(n(p.amountDue) < 0)) return false;
      if (cut === "gold" && Math.abs(n(p.fineGold)) < 0.0005) return false;
      if (cut === "silver" && Math.abs(n(p.fineSilver)) < 0.0005) return false;
      if (cut === "overdue") {
        const days = n(p.creditDays);
        const overdue = gstDocs.some((doc) => s(doc.partyId) === s(p.id) && s(doc.status) === "posted" && n(doc.unpaid) > 0.009 && days > 0 && daysBetween(s(doc.date), new Date().toISOString()) > days);
        if (!overdue) return false;
      }
      if ((cut === "open" || onlyDue) && cut !== "balances" && Math.abs(n(p.amountDue)) < 0.009 && Math.abs(n(p.fineGold)) < 0.0005 && Math.abs(n(p.fineSilver)) < 0.0005) {
        return false;
      }
      return true;
    });
  }, [parties, q, category, onlyDue, cut, cityFilter, gstDocs]);

  if (loading) return <Empty>Loading accounts…</Empty>;
  if (error || !store) return <Empty>{error || "Accounts could not be loaded"}</Empty>;

  const receivable = parties.filter((p) => n(p.amountDue) > 0).reduce((sum, p) => sum + n(p.amountDue), 0);
  const payable = parties.filter((p) => n(p.amountDue) < 0).reduce((sum, p) => sum + Math.abs(n(p.amountDue)), 0);
  const goldDue = parties.reduce((sum, p) => sum + n(p.fineGold), 0);
  const silverDue = parties.reduce((sum, p) => sum + n(p.fineSilver), 0);
  const openWage = wages.filter((w) => s(w.status) !== "recovered").reduce((sum, w) => sum + (n(w.amount) - n(w.recovered)), 0);
  const selected = parties.find((p) => s(p.id) === partyId) || filtered[0];
  const ledger = vouchers.filter((v) => s(v.partyId) === s(selected?.id) || s(v.contraPartyId) === s(selected?.id));
  const linked = vouchers.filter((v) => s(v.bagNo) || s(v.jobNo));

  const partySelect = (
    <Field label="Party">
      <Select value={partyId || s(selected?.id)} onChange={(e) => setPartyId(e.target.value)}>
        <option value="">Select party</option>
        {parties.filter((p) => p.active !== false).map((p) => (
          <option key={s(p.id)} value={s(p.id)}>{s(p.name)}</option>
        ))}
      </Select>
    </Field>
  );

  return (
    <div className="min-w-0">
      <PageHeader
        title="Accounts"
        subtitle="Outstanding, party ledger, cash, bank connection, journal, metal voucher, wage recovery, rates, limits, interest, and cheques."
      />
      <DeskGuide desk="accounts" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Receivable" value={inr(receivable)} hint="Parties who owe amount" />
        <Stat label="Payable" value={inr(payable)} hint="Amount we owe" />
        <Stat label="Fine gold due" value={`${num(goldDue)} g`} hint="Positive means parties owe fine" />
        <Stat label="Fine silver due" value={`${num(silverDue)} g`} />
        <Stat label="Cash book" value={inr(bookTotal(vouchers, "cash"))} />
        <Stat label="Bank book" value={inr(bookTotal(vouchers, "bank"))} />
        <Stat label="Open wage recovery" value={inr(openWage)} />
        <Stat label="Linked movements" value={String(linked.length)} hint="Bag, job, and metal posts" />
      </div>

      <div className="mt-5">
        <Tabs tabs={TABS} value={tab} onChange={setTab} />
      </div>
      <Notice msg={msg} />

      {tab === "outstanding" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Outstanding by party">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Search">
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Party or mobile" />
              </Field>
              <Field label="Category">
                <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="">All categories</option>
                  <option>SUNDRY DEBTORS</option>
                  <option>SUNDRY CREDITORS</option>
                  <option>JOBWORKER</option>
                  <option>RETAIL</option>
                  <option>KARIGAR</option>
                </Select>
              </Field>
              <Field label="Cut">
                <Select value={cut} onChange={(e) => setCut(e.target.value)}>
                  <option value="open">Open balances</option>
                  <option value="balances">Account balances</option>
                  <option value="debtors">Receivable</option>
                  <option value="creditors">Payable</option>
                  <option value="gold">Fine gold</option>
                  <option value="silver">Fine silver</option>
                  <option value="overdue">Past credit days</option>
                </Select>
              </Field>
              <Field label="City">
                <Input value={cityFilter} onChange={(e) => setCityFilter(e.target.value)} placeholder="All cities" />
              </Field>
              <label className="flex items-end gap-2 pb-2 text-sm">
                <input type="checkbox" checked={onlyDue} onChange={(e) => setOnlyDue(e.target.checked)} />
                Hide zero balances
              </label>
            </div>
          </Panel>
          {filtered.length === 0 ? (
            <Empty>No party matches this outstanding filter.</Empty>
          ) : (
            <DenseTable headers={["Party", "Category", "City", "Group", "Due amount", "Due fine gold", "Due fine silver", "Limit left", "Mobile"]} compact>
              {filtered.map((p) => (
                <DenseRow key={s(p.id)}>
                  <td className={dtx}>
                    <button
                      type="button"
                      className="text-left font-medium text-[var(--accent-deep)] underline-offset-2 hover:underline"
                      onClick={() => {
                        setPartyId(s(p.id));
                        setTab("ledger");
                      }}
                    >
                      {s(p.name)}
                    </button>
                  </td>
                  <td className={dtx}>{s(p.category)}</td>
                  <td className={dtx}>{s(p.city) || "—"}</td>
                  <td className={dtx}>{s(p.accountGroup) || "—"}</td>
                  <td className={dtd}>{inr(n(p.amountDue))}</td>
                  <td className={dtd}>{num(p.fineGold)}</td>
                  <td className={dtd}>{num(p.fineSilver)}</td>
                  <td className={dtd}>{n(p.creditLimit) > 0 ? inr(n(p.creditLimit) - Math.max(0, n(p.amountDue))) : "—"}</td>
                  <td className={dtx}>{s(p.mobile) || "—"}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}
          <AccountOutstandingDesk store={store} />
          <Panel title="Receivable and payable from bag, job, and metal movements">
            {linked.length === 0 ? (
              <Empty>Metal issue, job issue, job receive, and bag movement will appear here.</Empty>
            ) : (
              <DenseTable headers={["No", "When", "Party", "Source", "Bag", "Job", "Fine gold", "Fine silver", "Note"]} compact>
                {linked.slice(0, 40).map((v) => (
                  <DenseRow key={s(v.id)}>
                    <td className={dtx}>{s(v.number)}</td>
                    <td className={dtd}>{v.at ? new Date(s(v.at)).toLocaleString("en-IN") : "—"}</td>
                    <td className={dtx}>{s(v.partyName)}</td>
                    <td className={dtx}>{s(v.source)}</td>
                    <td className={dtx}>{s(v.bagNo) || "—"}</td>
                    <td className={dtx}>{s(v.jobNo) || "—"}</td>
                    <td className={dtd}>{num(v.fineGold)}</td>
                    <td className={dtd}>{num(v.fineSilver)}</td>
                    <td className={dtx}>{s(v.note)}</td>
                  </DenseRow>
                ))}
              </DenseTable>
            )}
          </Panel>
        </div>
      ) : null}

      {tab === "ledger" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Party ledger">
            <div className="grid gap-3 md:grid-cols-3">{partySelect}</div>
            {selected ? (
              <p className="mt-3 text-sm text-[var(--muted)]">
                {s(selected.name)} · amount {inr(n(selected.amountDue))} · fine gold {num(selected.fineGold)} g · fine silver {num(selected.fineSilver)} g
              </p>
            ) : (
              <Empty>Add a party to open a ledger.</Empty>
            )}
          </Panel>
          {ledger.length === 0 ? (
            <Empty>No voucher is posted for this party yet.</Empty>
          ) : (
            <DenseTable headers={["No", "Book", "Kind", "Amount", "Fine gold", "Fine silver", "Bag", "Job", "Note", "When"]} compact>
              {ledger.map((v) => (
                <DenseRow key={s(v.id)}>
                  <td className={dtx}>{s(v.number)}</td>
                  <td className={dtx}>{s(v.book)}</td>
                  <td className={dtx}><Badge>{s(v.kind)}</Badge></td>
                  <td className={dtd}>{inr(n(v.amount))}</td>
                  <td className={dtd}>{num(v.fineGold)}</td>
                  <td className={dtd}>{num(v.fineSilver)}</td>
                  <td className={dtx}>{s(v.bagNo) || "—"}</td>
                  <td className={dtx}>{s(v.jobNo) || "—"}</td>
                  <td className={dtx}>{s(v.note)}</td>
                  <td className={dtd}>{v.at ? new Date(s(v.at)).toLocaleString("en-IN") : "—"}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}
        </div>
      ) : null}

      {tab === "bank" ? (
        <div className="mt-4 space-y-4">
          <BankDesk store={store} busy={busy} exec={exec} />
          <BankReconcileDesk store={store} busy={busy} exec={exec} />
        </div>
      ) : null}

      {tab === "cash" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Cash and bank voucher">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Book">
                <Select value={book} onChange={(e) => setBook(e.target.value as "cash" | "bank")}>
                  <option value="cash">Cash</option>
                  <option value="bank">Bank</option>
                </Select>
              </Field>
              <Field label="Kind">
                <Select value={cashKind} onChange={(e) => setCashKind(e.target.value as typeof cashKind)}>
                  <option value="receipt">Receipt</option>
                  <option value="payment">Payment</option>
                  <option value="contra">Contra to the other book</option>
                </Select>
              </Field>
              {cashKind === "contra" ? null : partySelect}
              <Field label="Amount">
                <Input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
              </Field>
              <Field label="Note">
                <Input value={note} onChange={(e) => setNote(e.target.value)} />
              </Field>
            </div>
            <Button
              type="button"
              className="mt-3"
              disabled={busy || (cashKind !== "contra" && !(partyId || selected))}
              onClick={() =>
                exec(
                  "post_account_voucher",
                  { book, kind: cashKind, partyId: partyId || s(selected?.id), amount, note },
                  cashKind === "contra" ? "Contra posted" : "Cash or bank voucher posted",
                )
              }
            >
              Post voucher
            </Button>
          </Panel>
          <DenseTable headers={["No", "Book", "Kind", "Party", "Amount", "Note", "When"]} compact>
            {vouchers.filter((v) => s(v.book) === "cash" || s(v.book) === "bank").map((v) => (
              <DenseRow key={s(v.id)}>
                <td className={dtx}>{s(v.number)}</td>
                <td className={dtx}>{s(v.book)}</td>
                <td className={dtx}>{s(v.kind)}</td>
                <td className={dtx}>{s(v.partyName)}</td>
                <td className={dtd}>{inr(n(v.amount))}</td>
                <td className={dtx}>{s(v.note)}</td>
                <td className={dtd}>{v.at ? new Date(s(v.at)).toLocaleString("en-IN") : "—"}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      ) : null}

      {tab === "journal" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Journal voucher">
            <div className="grid gap-3 md:grid-cols-3">
              {partySelect}
              <Field label="Side">
                <Select value={side} onChange={(e) => setSide(e.target.value as "debit" | "credit")}>
                  <option value="debit">Debit</option>
                  <option value="credit">Credit</option>
                </Select>
              </Field>
              <Field label="Contra party">
                <Select value={contraId} onChange={(e) => setContraId(e.target.value)}>
                  <option value="">None</option>
                  {parties.map((p) => (
                    <option key={s(p.id)} value={s(p.id)}>{s(p.name)}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Amount">
                <Input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
              </Field>
              <Field label="Note">
                <Input value={note} onChange={(e) => setNote(e.target.value)} />
              </Field>
            </div>
            <Button
              type="button"
              className="mt-3"
              disabled={busy || !(partyId || selected)}
              onClick={() =>
                exec(
                  "post_account_voucher",
                  { book: "journal", kind: "journal", partyId: partyId || s(selected?.id), contraPartyId: contraId, side, amount, note },
                  "Journal posted",
                )
              }
            >
              Post journal
            </Button>
          </Panel>
          <DenseTable headers={["No", "Party", "Contra", "Side", "Amount", "Note", "When"]} compact>
            {vouchers.filter((v) => s(v.book) === "journal").map((v) => (
              <DenseRow key={s(v.id)}>
                <td className={dtx}>{s(v.number)}</td>
                <td className={dtx}>{s(v.partyName)}</td>
                <td className={dtx}>{s(v.contraPartyName) || "—"}</td>
                <td className={dtx}>{s(v.side)}</td>
                <td className={dtd}>{inr(n(v.amount))}</td>
                <td className={dtx}>{s(v.note)}</td>
                <td className={dtd}>{v.at ? new Date(s(v.at)).toLocaleString("en-IN") : "—"}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      ) : null}

      {tab === "metal" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Metal voucher">
            <div className="grid gap-3 md:grid-cols-3">
              {partySelect}
              <Field label="Kind">
                <Select value={metalKind} onChange={(e) => setMetalKind(e.target.value as typeof metalKind)}>
                  <option value="metal_issue">Issue</option>
                  <option value="metal_receive">Receive</option>
                </Select>
              </Field>
              <Field label="Metal">
                <Select value={metal} onChange={(e) => setMetal(e.target.value)}>
                  <option value="gold">Gold</option>
                  <option value="silver">Silver</option>
                </Select>
              </Field>
              <Field label="Gross wt">
                <Input type="number" step="0.001" value={grossWt} onChange={(e) => setGrossWt(Number(e.target.value))} />
              </Field>
              <Field label="Less wt">
                <Input type="number" step="0.001" value={lessWt} onChange={(e) => setLessWt(Number(e.target.value))} />
              </Field>
              <Field label="Tunch">
                <Input type="number" step="0.01" value={tunch} onChange={(e) => setTunch(Number(e.target.value))} />
              </Field>
              <Field label="Amount">
                <Input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
              </Field>
              <Field label="Bag">
                <Select value={bagId} onChange={(e) => setBagId(e.target.value)}>
                  <option value="">No bag</option>
                  {bags.map((b) => (
                    <option key={s(b.id)} value={s(b.id)}>{s(b.bagNo)}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Note">
                <Input value={note} onChange={(e) => setNote(e.target.value)} />
              </Field>
            </div>
            <p className="mt-2 text-sm text-[var(--muted)]">Fine = (gross − less) × tunch / 100.</p>
            <Button
              type="button"
              className="mt-3"
              disabled={busy || !(partyId || selected)}
              onClick={() =>
                exec(
                  "post_account_voucher",
                  {
                    book: "metal",
                    kind: metalKind,
                    partyId: partyId || s(selected?.id),
                    metal,
                    grossWt,
                    lessWt,
                    tunch,
                    amount,
                    bagId,
                    note,
                  },
                  "Metal voucher posted",
                )
              }
            >
              Post metal voucher
            </Button>
          </Panel>
          <DenseTable headers={["No", "Kind", "Party", "Metal", "Gross", "Tunch", "Fine gold", "Fine silver", "Bag", "Job", "Source"]} compact>
            {vouchers.filter((v) => s(v.book) === "metal").map((v) => (
              <DenseRow key={s(v.id)}>
                <td className={dtx}>{s(v.number)}</td>
                <td className={dtx}>{s(v.kind)}</td>
                <td className={dtx}>{s(v.partyName)}</td>
                <td className={dtx}>{s(v.metal)}</td>
                <td className={dtd}>{num(v.grossWt)}</td>
                <td className={dtd}>{num(v.tunch)}</td>
                <td className={dtd}>{num(v.fineGold)}</td>
                <td className={dtd}>{num(v.fineSilver)}</td>
                <td className={dtx}>{s(v.bagNo) || "—"}</td>
                <td className={dtx}>{s(v.jobNo) || "—"}</td>
                <td className={dtx}>{s(v.source)}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      ) : null}

      {tab === "wage" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Recover wage from karigar hisab">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Open recovery">
                <Select value={wageId} onChange={(e) => setWageId(e.target.value)}>
                  <option value="">Select recovery</option>
                  {wages.filter((w) => s(w.status) !== "recovered").map((w) => (
                    <option key={s(w.id)} value={s(w.id)}>
                      {s(w.jobNo)} · {s(w.karigarName)} · {inr(n(w.amount) - n(w.recovered))}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Amount">
                <Input type="number" value={recoverAmt} onChange={(e) => setRecoverAmt(Number(e.target.value))} />
              </Field>
              <Field label="Book">
                <Select value={book} onChange={(e) => setBook(e.target.value as "cash" | "bank")}>
                  <option value="cash">Cash</option>
                  <option value="bank">Bank</option>
                </Select>
              </Field>
            </div>
            <Button
              type="button"
              className="mt-3"
              disabled={busy || !wageId}
              onClick={() => exec("recover_wage", { id: wageId, amount: recoverAmt, book }, "Wage recovery posted")}
            >
              Recover wage
            </Button>
          </Panel>
          {wages.length === 0 ? (
            <Empty>Excess loss on job receive or hisab close creates a wage recovery.</Empty>
          ) : (
            <DenseTable headers={["Job", "Karigar", "Bag", "Allowed", "Actual", "Excess g", "Excess fine", "Amount", "Recovered", "Status"]} compact>
              {wages.map((w) => (
                <DenseRow key={s(w.id)}>
                  <td className={dtx}>{s(w.jobNo)}</td>
                  <td className={dtx}>{s(w.karigarName)}</td>
                  <td className={dtx}>{s(w.bagNo) || "—"}</td>
                  <td className={dtd}>{num(w.allowedLossWt)}</td>
                  <td className={dtd}>{num(w.actualLossWt)}</td>
                  <td className={dtd}>{num(w.excessWt)}</td>
                  <td className={dtd}>{num(w.excessFine)}</td>
                  <td className={dtd}>{inr(n(w.amount))}</td>
                  <td className={dtd}>{inr(n(w.recovered))}</td>
                  <td className={dtx}>
                    <Badge tone={s(w.status) === "recovered" ? "good" : s(w.status) === "partial" ? "warn" : "bad"}>{s(w.status)}</Badge>
                  </td>
                </DenseRow>
              ))}
            </DenseTable>
          )}
        </div>
      ) : null}

      {tab === "parties" ? (
        <div className="mt-4 space-y-4">
          <Panel title="New party">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Name">
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </Field>
              <Field label="Category">
                <Select value={partyCategory} onChange={(e) => setPartyCategory(e.target.value)}>
                  <option>SUNDRY DEBTORS</option>
                  <option>SUNDRY CREDITORS</option>
                  <option>JOBWORKER</option>
                  <option>RETAIL</option>
                  <option>KARIGAR</option>
                </Select>
              </Field>
              <Field label="Mobile">
                <Input value={mobile} onChange={(e) => setMobile(e.target.value)} />
              </Field>
              <Field label="City">
                <Input value={partyCity} onChange={(e) => setPartyCity(e.target.value)} />
              </Field>
              <Field label="Location">
                <Input value={partyLocation} onChange={(e) => setPartyLocation(e.target.value)} />
              </Field>
              <Field label="Account group">
                <Input value={partyGroup} onChange={(e) => setPartyGroup(e.target.value)} />
              </Field>
              <Field label="Staff category">
                <Input value={staffCategory} onChange={(e) => setStaffCategory(e.target.value)} />
              </Field>
              <Field label="Monthly target">
                <Input type="number" value={monthlyTarget} onChange={(e) => setMonthlyTarget(Number(e.target.value))} />
              </Field>
              <label className="flex items-end gap-2 pb-2 text-sm">
                <input type="checkbox" checked={partyStaff} onChange={(e) => setPartyStaff(e.target.checked)} />
                Staff party
              </label>
              <Field label="Opening amount">
                <Input type="number" value={openAmount} onChange={(e) => setOpenAmount(Number(e.target.value))} />
              </Field>
              <Field label="Opening fine gold">
                <Input type="number" step="0.001" value={openGold} onChange={(e) => setOpenGold(Number(e.target.value))} />
              </Field>
              <Field label="Opening fine silver">
                <Input type="number" step="0.001" value={openSilver} onChange={(e) => setOpenSilver(Number(e.target.value))} />
              </Field>
            </div>
            <Button
              type="button"
              className="mt-3"
              disabled={busy || !name.trim()}
              onClick={() =>
                exec(
                  "save_account_party",
                  { id: editPartyId || undefined, name, category: partyCategory, mobile, amountDue: openAmount, fineGold: openGold, fineSilver: openSilver, city: partyCity, location: partyLocation, accountGroup: partyGroup, staff: partyStaff, staffCategory, monthlyTarget },
                  editPartyId ? "Party updated" : "Party saved",
                )
              }
            >
              {editPartyId ? "Update party" : "Save party"}
            </Button>
            <div className="mt-3 grid gap-2 md:grid-cols-3">
              <Field label="Merge selected party into">
                <Select value={mergePartyId} onChange={(e) => setMergePartyId(e.target.value)}>
                  <option value="">Keep this party</option>
                  {parties.map((p) => <option key={s(p.id)} value={s(p.id)}>{s(p.name)}</option>)}
                </Select>
              </Field>
              <div className="flex items-end gap-2">
                <Button type="button" variant="ghost" disabled={busy || !editPartyId || !mergePartyId} onClick={() => exec("merge_account_party", { fromId: editPartyId, intoId: mergePartyId }, "Parties merged")}>
                  Merge party
                </Button>
                <Button type="button" variant="ghost" disabled={busy || !editPartyId} onClick={() => exec("save_account_party", { id: editPartyId, name, category: partyCategory, mobile, active: false }, "Party made inactive")}>
                  Make inactive
                </Button>
              </div>
            </div>
          </Panel>
          <DenseTable headers={["Party", "Category", "City", "Staff", "Amount", "Fine gold", "Fine silver", "Status"]} compact>
            {parties.map((p) => (
              <DenseRow key={s(p.id)} selected={s(p.id) === editPartyId} onClick={() => { setEditPartyId(s(p.id)); setName(s(p.name)); setPartyCategory(s(p.category, "SUNDRY DEBTORS")); setMobile(s(p.mobile)); setPartyCity(s(p.city)); setPartyLocation(s(p.location)); setPartyGroup(s(p.accountGroup)); setPartyStaff(p.staff === true); setStaffCategory(s(p.staffCategory)); setMonthlyTarget(n(p.monthlyTarget)); }}>
                <td className={dtx}>{s(p.name)}</td>
                <td className={dtx}>{s(p.category)}</td>
                <td className={dtx}>{s(p.city) || "—"}</td>
                <td className={dtx}>{p.staff ? s(p.staffCategory) || "Staff" : "—"}</td>
                <td className={dtd}>{inr(n(p.amountDue))}</td>
                <td className={dtd}>{num(p.fineGold)}</td>
                <td className={dtd}>{num(p.fineSilver)}</td>
                <td className={dtx}>{p.active === false ? "Inactive" : "Active"}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      ) : null}

      {tab === "rates" ? (
        <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
          <Panel title="Save party rate">
            <div className="space-y-3">
              <Field label="Cut">
                <Select value={rateScope} onChange={(e) => setRateScope(e.target.value)}>
                  <option value="party">Party wise</option>
                  <option value="group">Item group wise</option>
                  <option value="item">Item wise</option>
                  <option value="stamp">Stamp wise</option>
                  <option value="accountGroup">Account group</option>
                  <option value="diamondLabour">Diamond labour and wastage</option>
                  <option value="diamondSize">Diamond size</option>
                  <option value="type">Type wise</option>
                  <option value="diamondItem">Diamond item</option>
                  <option value="groupStamp">Item group and stamp</option>
                </Select>
              </Field>
              <Field label="Party">
                <Input value={rateParty} onChange={(e) => setRateParty(e.target.value)} placeholder={rateScope === "party" ? "Party name" : "Blank means all parties"} />
              </Field>
              <Field label="Item"><Input value={rateItem} onChange={(e) => setRateItem(e.target.value)} /></Field>
              <Field label="Item group"><Input value={rateGroup} onChange={(e) => setRateGroup(e.target.value)} /></Field>
              <Field label="Stamp"><Input value={rateStamp} onChange={(e) => setRateStamp(e.target.value)} /></Field>
              <Field label="Account group"><Input value={rateAccountGroup} onChange={(e) => setRateAccountGroup(e.target.value)} /></Field>
              <Field label="Rate type"><Input value={rateType} onChange={(e) => setRateType(e.target.value)} /></Field>
              <Field label="Tag code"><Input value={rateTag} onChange={(e) => setRateTag(e.target.value)} /></Field>
              <Field label="Diamond size"><Input value={rateSize} onChange={(e) => setRateSize(e.target.value)} /></Field>
              <Field label="Rate"><Input type="number" step="0.01" value={partyRate} onChange={(e) => setPartyRate(Number(e.target.value))} /></Field>
              <Field label="Labour"><Input type="number" step="0.01" value={rateLabour} onChange={(e) => setRateLabour(Number(e.target.value))} /></Field>
              <Field label="Wastage %"><Input type="number" step="0.01" value={rateWastage} onChange={(e) => setRateWastage(Number(e.target.value))} /></Field>
              <Button
                disabled={busy || !(partyRate > 0) || (rateScope === "party" && !rateParty.trim())}
                onClick={() =>
                  exec("save_party_rate", {
                    scope: rateScope,
                    partyName: rateParty,
                    itemName: rateItem,
                    groupName: rateGroup,
                    stamp: rateStamp,
                    accountGroup: rateAccountGroup,
                    rateType,
                    tagCode: rateTag,
                    diamondSize: rateSize,
                    rate: partyRate,
                    labour: rateLabour,
                    wastage: rateWastage,
                  }, "Party rate saved")
                }
              >
                Save rate
              </Button>
            </div>
          </Panel>
          <Panel title="Saved rates">
            {partyRates.filter((row) => rateScope === "party" || s(row.scope, "party") === rateScope || rateScope === "party").length === 0 ? (
              <Empty>No party rate saved for this cut.</Empty>
            ) : (
              <DenseTable headers={["Cut", "Party", "Item", "Group", "Stamp", "Rate", "Labour", "Wastage"]} compact>
                {partyRates.filter((row) => rateScope === "party" || s(row.scope, "party") === rateScope).map((row) => (
                  <DenseRow key={s(row.id)}>
                    <td className={dtx}>{s(row.scope, "party")}</td>
                    <td className={dtx}>{s(row.partyName)}</td>
                    <td className={dtx}>{s(row.itemName) || "—"}</td>
                    <td className={dtx}>{s(row.groupName) || "—"}</td>
                    <td className={dtx}>{s(row.stamp) || "—"}</td>
                    <td className={dtd}>{inr(n(row.rate))}</td>
                    <td className={dtd}>{inr(n(row.labour))}</td>
                    <td className={dtd}>{num(n(row.wastage), 2)}</td>
                  </DenseRow>
                ))}
              </DenseTable>
            )}
          </Panel>
        </div>
      ) : null}

      {tab === "limits" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Credit limit">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Party">
                <Select value={limitParty} onChange={(e) => setLimitParty(e.target.value)}>
                  <option value="">Choose party</option>
                  {parties.map((p) => (
                    <option key={s(p.id)} value={s(p.id)}>{s(p.name)}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Credit limit"><Input type="number" value={creditLimit} onChange={(e) => setCreditLimit(Number(e.target.value))} /></Field>
              <Field label="Credit days"><Input type="number" value={creditDays} onChange={(e) => setCreditDays(Number(e.target.value))} /></Field>
            </div>
            <Button className="mt-3" disabled={busy || !limitParty} onClick={() => exec("set_credit_limit", { partyId: limitParty, creditLimit, creditDays }, "Credit limit saved")}>
              Save limit
            </Button>
          </Panel>
          <DenseTable headers={["Party", "Due", "Limit", "Left", "Days"]} compact>
            {parties.map((p) => (
              <DenseRow key={s(p.id)}>
                <td className={dtx}>{s(p.name)}</td>
                <td className={dtd}>{inr(n(p.amountDue))}</td>
                <td className={dtd}>{n(p.creditLimit) > 0 ? inr(n(p.creditLimit)) : "—"}</td>
                <td className={dtd}>{n(p.creditLimit) > 0 ? inr(n(p.creditLimit) - Math.max(0, n(p.amountDue))) : "—"}</td>
                <td className={dtd}>{n(p.creditDays) || "—"}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      ) : null}

      {tab === "interest" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Interest calculator">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Party">
                <Select value={interestParty} onChange={(e) => setInterestParty(e.target.value)}>
                  <option value="">Choose party</option>
                  {parties.map((p) => (
                    <option key={s(p.id)} value={s(p.id)}>{s(p.name)}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Charge on">
                <Select value={interestOn} onChange={(e) => setInterestOn(e.target.value)}>
                  <option value="amount">Amount</option>
                  <option value="gold">Gold</option>
                  <option value="silver">Silver</option>
                  <option value="combined">Amount and metal</option>
                </Select>
              </Field>
              <Field label="Metal for combined">
                <Select value={interestMetal} onChange={(e) => setInterestMetal(e.target.value)}>
                  <option value="gold">Gold</option>
                  <option value="silver">Silver</option>
                </Select>
              </Field>
              <Field label="Days"><Input type="number" value={interestDays} onChange={(e) => setInterestDays(Number(e.target.value))} /></Field>
              <Field label="Rate %"><Input type="number" value={interestRate} onChange={(e) => setInterestRate(Number(e.target.value))} /></Field>
            </div>
            {(() => {
              const party = parties.find((p) => s(p.id) === interestParty);
              const base = !party ? 0 : interestOn === "gold" ? n(party.fineGold) : interestOn === "silver" ? n(party.fineSilver) : n(party.amountDue);
              const amountPreview = Math.round((Math.abs(n(party?.amountDue)) * interestRate * interestDays) / 365) / 100;
              const metalBase = !party ? 0 : interestMetal === "silver" ? n(party.fineSilver) : n(party.fineGold);
              const metalPreview = Math.round((Math.abs(interestOn === "combined" ? metalBase : base) * interestRate * interestDays) / 36.5) / 1000;
              const preview = interestOn === "amount" ? inr(amountPreview) : interestOn === "combined" ? `${inr(amountPreview)} and ${num(metalPreview, 3)} g` : `${num(metalPreview, 3)} g`;
              return <p className="mt-3 text-sm">Preview {preview}. Amount uses rupees. Metal uses grams.</p>;
            })()}
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                disabled={busy || !interestParty}
                onClick={() =>
                  interestOn === "combined"
                    ? exec("post_interest_combined", { partyId: interestParty, days: interestDays, rate: interestRate, metal: interestMetal }, "Amount and metal interest posted")
                    : exec("post_account_interest", { partyId: interestParty, on: interestOn, days: interestDays, rate: interestRate }, "Interest posted")
                }
              >
                Post interest
              </Button>
            </div>
          </Panel>
          <Panel title="Default interest rates">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Amount %"><Input type="number" value={rateAmount} onChange={(e) => setRateAmount(Number(e.target.value))} /></Field>
              <Field label="Gold %"><Input type="number" value={rateGold} onChange={(e) => setRateGold(Number(e.target.value))} /></Field>
              <Field label="Silver %"><Input type="number" value={rateSilver} onChange={(e) => setRateSilver(Number(e.target.value))} /></Field>
            </div>
            <Button className="mt-3" disabled={busy} onClick={() => exec("set_interest_rates", { interestRateAmount: rateAmount, interestRateGold: rateGold, interestRateSilver: rateSilver }, "Interest rates saved")}>
              Save rates
            </Button>
          </Panel>
          <DenseTable headers={["Party", "On", "Base", "Rate", "Days", "Interest", "Date"]} compact>
            {interests
              .filter((row) => interestOn === "combined" || interestOn === "amount" ? true : s(row.on) === interestOn)
              .filter((row) => interestOn !== "amount" || s(row.on) === "amount")
              .map((row) => (
                <DenseRow key={s(row.id)}>
                  <td className={dtx}>{s(row.partyName)}</td>
                  <td className={dtx}>{s(row.on)}</td>
                  <td className={dtd}>{num(n(row.base), 3)}</td>
                  <td className={dtd}>{num(n(row.rate), 2)}</td>
                  <td className={dtd}>{num(n(row.days), 0)}</td>
                  <td className={dtd}>{num(n(row.interest), 3)}</td>
                  <td className={dtd}>{s(row.date)}</td>
                </DenseRow>
              ))}
          </DenseTable>
        </div>
      ) : null}

      {tab === "cheques" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Cheque book">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Party">
                <Select value={chequeParty} onChange={(e) => setChequeParty(e.target.value)}>
                  <option value="">Choose party</option>
                  {parties.map((p) => (
                    <option key={s(p.id)} value={s(p.id)}>{s(p.name)}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Cheque number"><Input value={chequeNo} onChange={(e) => setChequeNo(e.target.value)} /></Field>
              <Field label="Amount"><Input type="number" value={chequeAmount} onChange={(e) => setChequeAmount(Number(e.target.value))} /></Field>
              <Field label="Kind">
                <Select value={chequeKind} onChange={(e) => setChequeKind(e.target.value)}>
                  <option value="receipt">Receipt</option>
                  <option value="payment">Payment</option>
                </Select>
              </Field>
              <Field label="Cheque date"><Input type="date" value={chequeDate} onChange={(e) => setChequeDate(e.target.value)} /></Field>
              <label className="flex items-end gap-2 pb-2 text-sm">
                <input type="checkbox" checked={chequePdc} onChange={(e) => setChequePdc(e.target.checked)} />
                Post-dated
              </label>
            </div>
            <Button
              className="mt-3"
              disabled={busy || !chequeParty || !chequeNo.trim() || !(chequeAmount > 0)}
              onClick={() => exec("save_cheque", { partyId: chequeParty, chequeNo, amount: chequeAmount, kind: chequeKind, chequeDate, pdc: chequePdc }, "Cheque saved")}
            >
              Save cheque
            </Button>
          </Panel>
          {cheques.length === 0 ? (
            <Empty>No cheque in the book yet.</Empty>
          ) : (
            <DenseTable headers={["No", "Cheque", "Party", "Kind", "Amount", "Date", "Status", ""]} compact>
              {cheques.map((row) => (
                <DenseRow key={s(row.id)}>
                  <td className={dtd}>{s(row.number)}</td>
                  <td className={dtx}>{s(row.chequeNo)}</td>
                  <td className={dtx}>{s(row.partyName)}</td>
                  <td className={dtx}>{s(row.kind)}</td>
                  <td className={dtd}>{inr(n(row.amount))}</td>
                  <td className={dtd}>{s(row.chequeDate)}</td>
                  <td className={dtx}>{s(row.status)}{row.pdc ? " · PDC" : ""}</td>
                  <td className={dtx}>
                    {s(row.status) === "pending" ? (
                      <div className="flex flex-wrap gap-1">
                        <Button variant="ghost" disabled={busy} onClick={() => exec("clear_cheque", { id: s(row.id) }, "Cheque cleared")}>Clear</Button>
                        <Button variant="ghost" disabled={busy} onClick={() => exec("bounce_cheque", { id: s(row.id) }, "Cheque bounced")}>Bounce</Button>
                      </div>
                    ) : null}
                  </td>
                </DenseRow>
              ))}
            </DenseTable>
          )}
        </div>
      ) : null}

      {tab === "setup" ? (
        <div className="mt-4 space-y-4">
          <AccountSetupDesk store={store} busy={busy} exec={exec} />
          <Panel title="Stamp account">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Stamp">
                <Select value={stampName} onChange={(e) => setStampName(e.target.value)}>
                  <option value="">Choose stamp</option>
                  {stamps.map((row) => (
                    <option key={s(row.id)} value={s(row.name)}>{s(row.name)}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Account">
                <Select value={stampParty} onChange={(e) => setStampParty(e.target.value)}>
                  <option value="">Choose party</option>
                  {parties.map((p) => (
                    <option key={s(p.id)} value={s(p.id)}>{s(p.name)}</option>
                  ))}
                </Select>
              </Field>
            </div>
            <Button className="mt-3" disabled={busy || !stampName || !stampParty} onClick={() => exec("save_stamp_account", { stamp: stampName, partyId: stampParty }, "Stamp account saved")}>
              Save stamp account
            </Button>
            <div className="mt-3">
              <DenseTable headers={["Stamp", "Account"]} compact>
                {stampAccounts.map((row) => (
                  <DenseRow key={s(row.id)}>
                    <td className={dtx}>{s(row.stamp)}</td>
                    <td className={dtx}>{s(row.partyName)}</td>
                  </DenseRow>
                ))}
              </DenseTable>
            </div>
          </Panel>
          <Panel title="Staff, location, and monthly target">
            <DenseTable headers={["Party", "City", "Location", "Staff category", "Monthly target"]} compact>
              {parties.filter((p) => p.staff === true || s(p.city) || s(p.location) || n(p.monthlyTarget) > 0).map((p) => (
                <DenseRow key={s(p.id)}>
                  <td className={dtx}>{s(p.name)}</td>
                  <td className={dtx}>{s(p.city) || "—"}</td>
                  <td className={dtx}>{s(p.location) || "—"}</td>
                  <td className={dtx}>{s(p.staffCategory) || (p.staff ? "Staff" : "—")}</td>
                  <td className={dtd}>{n(p.monthlyTarget) > 0 ? inr(n(p.monthlyTarget)) : "—"}</td>
                </DenseRow>
              ))}
            </DenseTable>
            {parties.every((p) => p.staff !== true && !s(p.city) && !s(p.location) && !(n(p.monthlyTarget) > 0)) ? (
              <Empty>Save city, location, staff, or monthly target on a party.</Empty>
            ) : null}
          </Panel>
        </div>
      ) : null}
    </div>
  );
}

export default function AccountsPage() {
  return (
    <Suspense fallback={<Empty>Loading accounts…</Empty>}>
      <AccountsPageInner />
    </Suspense>
  );
}
