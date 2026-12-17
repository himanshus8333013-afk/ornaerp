"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { DeskGuide } from "@/components/DeskGuide";
import { useStore } from "@/lib/client";
import { list, n, s, useDo } from "@/lib/ext";
import { todayISO, uid } from "@/lib/money";
import { Badge, Button, Empty, Field, Input, PageHeader, Panel, Select, Stat, Textarea } from "@/components/ui";
import { Notice, Tabs } from "@/components/desk";
import { DenseRow, DenseTable, dtd, dtx, num, sumField } from "@/components/mfg-desk";
type Tab = "ledger" | "issue" | "wage" | "rp";

const TABS: { id: Tab; label: string }[] = [
  { id: "ledger", label: "Metal hisab" },
  { id: "issue", label: "Issue / return" },
  { id: "rp", label: "Outstanding link" },
  { id: "wage", label: "Wage recovery" },
];

function AccountInner() {
  const params = useSearchParams();
  const initial = (params.get("tab") as Tab) || "ledger";
  const { store, loading, error, run } = useStore();
  const { msg, busy, exec } = useDo(run);
  const [tab, setTab] = useState<Tab>(TABS.some((t) => t.id === initial) ? initial : "ledger");

  useEffect(() => {
    const t = params.get("tab") as Tab | null;
    if (t && TABS.some((x) => x.id === t)) setTab(t);
  }, [params]);

  const [type, setType] = useState<"issue" | "return" | "receipt" | "payment" | "adjustment">("issue");
  const [party, setParty] = useState("");
  const [metal, setMetal] = useState("G14K");
  const [gross, setGross] = useState(10);
  const [pure, setPure] = useState(5.85);
  const [amount, setAmount] = useState(0);
  const [bagId, setBagId] = useState("");
  const [empId, setEmpId] = useState("");
  const [note, setNote] = useState("");
  const [lossGrams, setLossGrams] = useState(1);
  const [lossPure, setLossPure] = useState(0.6);

  if (loading) return <Empty>Loading…</Empty>;
  if (error || !store) return <Empty>{error || "Failed"}</Empty>;

  const vouchers = list(store, "metalVouchers");
  const bags = list(store, "bags");
  const employees = list(store, "mfgEmployees");
  const karigar = list(store, "karigarMetalLedger");
  const issued = sumField(vouchers.filter((v) => s(v.type) === "issue"), (v) => n(v.pureWt));
  const returned = sumField(vouchers.filter((v) => s(v.type) === "return"), (v) => n(v.pureWt));
  const wageAdj = vouchers.filter((v) => s(v.type) === "adjustment" && s(v.note).toLowerCase().includes("wage"));

  const postVoucher = async () => {
    const bag = bags.find((b) => b.id === bagId);
    const emp = employees.find((e) => e.id === empId);
    await exec(
      "metal_voucher",
      {
        voucher: {
          id: uid("mv"),
          number: "",
          type,
          partyName: party || emp?.name || bag?.clientName || "Party",
          partyId: empId || undefined,
          metal,
          grossWt: gross,
          pureWt: pure,
          amount,
          bagId: bagId || undefined,
          bagNo: bag ? s(bag.bagNo) : undefined,
          employeeId: empId || undefined,
          note,
          at: new Date().toISOString(),
          userId: "",
          userName: "",
        },
      },
      "Voucher posted",
    );
    setNote("");
  };

  const postWageLoss = async () => {
    const emp = employees.find((e) => e.id === empId);
    if (!emp) return;
    await exec(
      "karigar_metal",
      {
        entry: {
          id: uid("km"),
          employeeId: emp.id,
          employeeName: emp.name,
          bagId: bagId || undefined,
          bagNo: bags.find((b) => b.id === bagId)?.bagNo,
          kind: "loss",
          metal,
          grams: lossGrams,
          pureGrams: lossPure,
          at: todayISO(),
          note: note || "Manual loss / wage recovery trigger",
        },
      },
      "Loss posted (auto wage recovery if > 0.5g pure)",
    );
  };

  return (
    <div>
      <PageHeader title="Metal hisab" subtitle="Metal voucher and karigar loss. Outstanding and wage collection stay on Accounts." />
      <DeskGuide desk="hisab" />
      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Vouchers" value={String(vouchers.length)} />
        <Stat label="Issued pure" value={num(issued)} />
        <Stat label="Returned pure" value={num(returned)} />
        <Stat label="Wage recoveries" value={String(wageAdj.length)} />
      </div>
      <div className="mt-5"><Tabs tabs={TABS} value={tab} onChange={setTab} /></div>
      <Notice msg={msg} />

      {tab === "ledger" || tab === "issue" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Post metal voucher">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Type">
                <Select value={type} onChange={(e) => setType(e.target.value as typeof type)}>
                  <option value="issue">Issue</option>
                  <option value="return">Return</option>
                  <option value="receipt">Receipt</option>
                  <option value="payment">Payment</option>
                  <option value="adjustment">Adjustment</option>
                </Select>
              </Field>
              <Field label="Party"><Input value={party} onChange={(e) => setParty(e.target.value)} /></Field>
              <Field label="Metal"><Input value={metal} onChange={(e) => setMetal(e.target.value)} /></Field>
              <Field label="Gross wt"><Input type="number" step="0.001" value={gross} onChange={(e) => setGross(Number(e.target.value))} /></Field>
              <Field label="Pure wt"><Input type="number" step="0.001" value={pure} onChange={(e) => setPure(Number(e.target.value))} /></Field>
              <Field label="Amount"><Input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} /></Field>
              <Field label="Bag">
                <Select value={bagId} onChange={(e) => setBagId(e.target.value)}>
                  <option value="">—</option>
                  {bags.slice(0, 50).map((b) => <option key={s(b.id)} value={s(b.id)}>{s(b.bagNo)}</option>)}
                </Select>
              </Field>
              <Field label="Employee">
                <Select value={empId} onChange={(e) => setEmpId(e.target.value)}>
                  <option value="">—</option>
                  {employees.map((e) => <option key={s(e.id)} value={s(e.id)}>{s(e.name)}</option>)}
                </Select>
              </Field>
              <Field label="Note"><Textarea rows={1} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
            </div>
            <Button type="button" className="mt-3" disabled={busy} onClick={postVoucher}>Post voucher</Button>
          </Panel>
          <DenseTable headers={["No", "Type", "Party", "Metal", "Gross", "Pure", "Amount", "Bag", "Note", "When"]}>
            {vouchers.map((v) => (
              <DenseRow key={s(v.id)}>
                <td className={dtx}>{s(v.number)}</td>
                <td className={dtx}><Badge>{s(v.type)}</Badge></td>
                <td className={dtx}>{s(v.partyName)}</td>
                <td className={dtx}>{s(v.metal)}</td>
                <td className={dtd}>{num(v.grossWt)}</td>
                <td className={dtd}>{num(v.pureWt)}</td>
                <td className={dtd}>{num(v.amount, 0)}</td>
                <td className={dtx}>{s(v.bagNo) || "—"}</td>
                <td className={dtx}>{s(v.note)}</td>
                <td className={dtd}>{v.at ? new Date(s(v.at)).toLocaleString("en-IN") : "—"}</td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
      ) : null}

      {tab === "rp" ? (
        <Panel title="Outstanding is on Accounts" className="mt-4">
          <p className="text-sm text-[var(--muted)]">
            Party amount and fine are listed once, on Accounts, Outstanding. Positive due means the party owes the shop.
          </p>
          <Link href="/app/accounts" className="mt-3 inline-block text-sm text-[var(--accent-deep)] underline-offset-2 hover:underline">
            Open outstanding
          </Link>
        </Panel>
      ) : null}

      {tab === "wage" ? (
        <div className="mt-4 space-y-4">
          <Panel title="Post karigar loss (triggers wage recovery if pure &gt; 0.5g)">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Employee">
                <Select value={empId} onChange={(e) => setEmpId(e.target.value)}>
                  <option value="">Select</option>
                  {employees.map((e) => <option key={s(e.id)} value={s(e.id)}>{s(e.name)}</option>)}
                </Select>
              </Field>
              <Field label="Bag">
                <Select value={bagId} onChange={(e) => setBagId(e.target.value)}>
                  <option value="">—</option>
                  {bags.slice(0, 40).map((b) => <option key={s(b.id)} value={s(b.id)}>{s(b.bagNo)}</option>)}
                </Select>
              </Field>
              <Field label="Metal"><Input value={metal} onChange={(e) => setMetal(e.target.value)} /></Field>
              <Field label="Loss grams"><Input type="number" step="0.001" value={lossGrams} onChange={(e) => setLossGrams(Number(e.target.value))} /></Field>
              <Field label="Pure grams"><Input type="number" step="0.001" value={lossPure} onChange={(e) => setLossPure(Number(e.target.value))} /></Field>
              <Field label="Note"><Input value={note} onChange={(e) => setNote(e.target.value)} /></Field>
            </div>
            <Button type="button" className="mt-3" disabled={busy || !empId} onClick={postWageLoss}>Post loss / recover</Button>
          </Panel>
          <DenseTable headers={["When", "Employee", "Kind", "Metal", "Grams", "Pure", "Note"]}>
            {karigar.slice(0, 40).map((k) => (
              <DenseRow key={s(k.id)}>
                <td className={dtd}>{s(k.at)}</td>
                <td className={dtx}>{s(k.employeeName)}</td>
                <td className={dtx}><Badge tone={s(k.kind) === "loss" ? "bad" : "default"}>{s(k.kind)}</Badge></td>
                <td className={dtx}>{s(k.metal)}</td>
                <td className={dtd}>{num(k.grams)}</td>
                <td className={dtd}>{num(k.pureGrams)}</td>
                <td className={dtx}>{s(k.note)}</td>
              </DenseRow>
            ))}
          </DenseTable>
          <Panel title="Wage recovery vouchers">
            <DenseTable headers={["No", "Party", "Pure", "Amount", "Note"]}>
              {wageAdj.map((v) => (
                <DenseRow key={s(v.id)}>
                  <td className={dtx}>{s(v.number)}</td>
                  <td className={dtx}>{s(v.partyName)}</td>
                  <td className={dtd}>{num(v.pureWt)}</td>
                  <td className={dtd}>{num(v.amount, 0)}</td>
                  <td className={dtx}>{s(v.note)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          </Panel>
        </div>
      ) : null}
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<Empty>Loading account…</Empty>}>
      <AccountInner />
    </Suspense>
  );
}
