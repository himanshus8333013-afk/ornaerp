"use client";

import { useMemo, useState } from "react";
import type { MaterialLot, OpeningStock, StoreData } from "@/lib/types";
import { normalizeMainMasters } from "@/lib/main-masters";
import { describeLot, isMetalRaw } from "@/lib/material-stock";
import { todayISO } from "@/lib/money";
import { Badge, Button, Field, Input, Panel, Select } from "@/components/ui";
import { DenseRow, DenseTable, dtd, dtx, num } from "@/components/mfg-desk";

type Exec = (action: string, payload: Record<string, unknown>, okText?: string) => unknown;
type Kind = Exclude<OpeningStock["kind"], "job">;

const KINDS: { id: Kind; label: string; hint: string }[] = [
  { id: "metal", label: "Metal (into a lot)", hint: "Metal held on day one. Goes into the chosen Material lot through the Stock ledger." },
  { id: "diamond", label: "Diamond / stone (into a lot)", hint: "Diamonds and stones held on day one. Goes into the chosen lot in its own unit." },
  { id: "tagged", label: "Tagged piece", hint: "A finished piece with a tag. A new tag is created in stock." },
  { id: "loose", label: "Loose (untagged) goods", hint: "Finished goods not yet tagged. Recorded for reports." },
  { id: "approval", label: "Out on approval", hint: "Our goods a party was holding on approval on day one." },
  { id: "account", label: "Party metal balance", hint: "Fine metal an account party owed us on day one. Added to the party's fine balance." },
];

const blankNum = (v: string) => (v.trim() === "" ? undefined : Number(v));

export function OpeningStockPanel({ store, busy, exec }: { store: StoreData; busy: boolean; exec: Exec }) {
  const mm = useMemo(() => normalizeMainMasters(store.mainMasters), [store.mainMasters]);
  const sites = store.sites || [];
  const parties = store.accountParties || [];
  const openings = (store.openingStocks || []).filter((row) => row.kind !== "job");
  const lots = store.materialLots || [];

  const [kind, setKind] = useState<Kind>("metal");
  const [lotId, setLotId] = useState("");
  const [name, setName] = useState("");
  const [gross, setGross] = useState("");
  const [net, setNet] = useState("");
  const [qty, setQty] = useState("");
  const [tunch, setTunch] = useState("");
  const [stamp, setStamp] = useState("");
  const [site, setSite] = useState("");
  const [party, setParty] = useState("");
  const [metal, setMetal] = useState<"gold" | "silver">("gold");
  const [date, setDate] = useState(todayISO());

  const lotChoices = lots.filter((l) => {
    if (l.mergedInto || !l.rawMaterialId) return false;
    const raw = describeLot(mm, l).raw;
    return raw ? (kind === "metal") === isMetalRaw(raw) : false;
  });
  const lot = lotChoices.find((l) => l.id === lotId);
  const lotInfo = lot ? describeLot(mm, lot) : undefined;
  const lotLabel = (l: MaterialLot) => {
    const d = describeLot(mm, l);
    const details = [d.quality?.code, d.shape?.name, d.size?.name, d.color?.name].filter(Boolean).join(" ");
    return `${l.code} · ${d.raw?.name || l.name}${details ? ` ${details}` : ""} · now ${num(l.weight)} ${l.unit}`;
  };

  const intoLot = kind === "metal" || kind === "diamond";
  const netN = blankNum(net) ?? 0;
  const grossN = blankNum(gross) ?? 0;
  const qtyN = blankNum(qty) ?? 0;
  const tunchN = blankNum(tunch) ?? 0;

  const blocker = (() => {
    if ([net, gross, qty, tunch].some((v) => v.trim() !== "" && (!Number.isFinite(Number(v)) || Number(v) < 0))) return "Weights, pieces, and tunch must be 0 or more.";
    if (!Number.isInteger(qtyN)) return "Pieces must be a whole number.";
    if (tunchN > 100) return "Tunch must be 100 or less.";
    if (grossN && netN > grossN + 0.0005) return "Net cannot be more than gross.";
    if (date > todayISO()) return "Opening stock cannot be dated in the future.";
    if (intoLot) {
      if (!lot) return lotChoices.length ? "Choose the lot this stock goes into." : `No ${kind === "metal" ? "metal" : "diamond / stone"} lot yet. Create one on Material lots first.`;
      if (netN <= 0 && qtyN <= 0) return `Enter the ${lot.unit} or pieces.`;
      if (kind === "metal" && !tunchN && lotInfo?.purityPct === undefined) return "Enter the tunch, or set a quality on the lot.";
      return "";
    }
    if (kind === "account") {
      if (!party) return "Choose the account party.";
      if (netN <= 0) return "Enter the metal weight.";
      if (tunchN <= 0) return "Enter the tunch.";
      return "";
    }
    if (!name.trim()) return "Enter the item name.";
    if (kind === "tagged" && netN <= 0) return "A tagged piece needs a net weight.";
    if (kind === "approval" && !party.trim()) return "Enter the party holding the goods.";
    if (kind !== "tagged" && netN <= 0 && qtyN <= 0) return "Enter the weight or pieces.";
    return "";
  })();

  const reset = () => {
    setName(""); setGross(""); setNet(""); setQty(""); setTunch(""); setStamp(""); setParty(""); setLotId("");
  };

  const post = async () => {
    if (blocker) return;
    const payload: Record<string, unknown> = { kind, date, name, grossWt: blankNum(gross), netWt: blankNum(net), qty: blankNum(qty), tunch: blankNum(tunch), stamp, site };
    if (intoLot) payload.lotId = lotId;
    if (kind === "account") Object.assign(payload, { partyId: party, metal });
    if (kind === "approval") payload.partyName = party;
    const done = await exec("post_opening_stock", payload, "Opening stock saved");
    if (done) reset();
  };

  const remove = async (row: OpeningStock) => {
    const effect = row.lotId ? "The stock it added is taken back out of the lot." : row.tagId ? "Its tag is removed." : row.kind === "account" && row.partyId ? "The party's fine balance is reduced again." : "";
    if (!window.confirm(`Delete this opening entry (${row.name})? ${effect}`)) return;
    await exec("delete_opening_stock", { id: row.id }, "Opening entry deleted");
  };

  const lotCode = (id?: string) => lots.find((l) => l.id === id)?.code;
  const current = KINDS.find((k) => k.id === kind)!;

  return (
    <Panel title="Opening stock" subtitle={current.hint}>
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="Kind">
          <Select value={kind} onChange={(e) => { setKind(e.target.value as Kind); setLotId(""); setParty(""); }}>
            {KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
          </Select>
        </Field>
        <Field label="Date"><Input type="date" max={todayISO()} value={date} onChange={(e) => setDate(e.target.value)} /></Field>

        {intoLot ? (
          <div className="sm:col-span-2">
            <Field label="Lot">
              <Select value={lotId} onChange={(e) => setLotId(e.target.value)}>
                <option value="">Choose lot</option>
                {lotChoices.map((l) => <option key={l.id} value={l.id}>{lotLabel(l)}</option>)}
              </Select>
            </Field>
          </div>
        ) : null}

        {kind === "account" ? (
          <>
            <Field label="Account party">
              <Select value={party} onChange={(e) => setParty(e.target.value)}>
                <option value="">Choose party</option>
                {parties.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </Select>
            </Field>
            <Field label="Metal">
              <Select value={metal} onChange={(e) => setMetal(e.target.value as "gold" | "silver")}>
                <option value="gold">Gold</option>
                <option value="silver">Silver</option>
              </Select>
            </Field>
          </>
        ) : null}

        {!intoLot && kind !== "account" ? <Field label="Item name"><Input value={name} onChange={(e) => setName(e.target.value)} /></Field> : null}
        {kind === "approval" ? (
          <Field label="Party holding it">
            <Input list="opening-parties" value={party} onChange={(e) => setParty(e.target.value)} />
            <datalist id="opening-parties">{parties.map((x) => <option key={x.id} value={x.name} />)}</datalist>
          </Field>
        ) : null}

        {kind === "tagged" || kind === "loose" || kind === "approval" ? (
          <Field label="Gross (g)"><Input type="number" inputMode="decimal" step="0.001" min={0} value={gross} onChange={(e) => setGross(e.target.value)} /></Field>
        ) : null}
        <Field label={intoLot && lot ? `Weight (${lot.unit})` : "Net (g)"}>
          <Input type="number" inputMode="decimal" step="0.001" min={0} disabled={Boolean(lotInfo?.raw && !lotInfo.raw.fields.weight)} value={net} onChange={(e) => setNet(e.target.value)} />
        </Field>
        {kind !== "account" && kind !== "tagged" && kind !== "metal" ? (
          <Field label="Pieces">
            <Input type="number" inputMode="numeric" step="1" min={0} disabled={Boolean(lotInfo?.raw && !lotInfo.raw.fields.pieces)} value={qty} onChange={(e) => setQty(e.target.value)} />
          </Field>
        ) : null}
        {kind !== "diamond" ? (
          <Field label="Tunch %">
            <Input type="number" inputMode="decimal" step="0.01" min={0} max={100} value={tunch} placeholder={kind === "metal" && lotInfo?.purityPct !== undefined ? `${lotInfo.purityPct} from lot quality` : ""} onChange={(e) => setTunch(e.target.value)} />
          </Field>
        ) : null}
        {kind === "tagged" || kind === "loose" ? <Field label="Stamp"><Input value={stamp} onChange={(e) => setStamp(e.target.value)} placeholder="22K" /></Field> : null}
        {kind === "tagged" || kind === "loose" || kind === "approval" ? (
          <Field label="Site">
            <Select value={site} onChange={(e) => setSite(e.target.value)}>
              <option value="">Default site</option>
              {sites.map((x) => <option key={x.id} value={x.name}>{x.name}</option>)}
            </Select>
          </Field>
        ) : null}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button type="button" disabled={busy || Boolean(blocker)} onClick={post}>Post opening</Button>
        {blocker ? <span className="text-sm text-[var(--muted)]">{blocker}</span> : null}
      </div>
      <p className="mt-2 text-sm text-[var(--muted)]">Job-wise opening is on Production masters, Job opening.</p>
      <div className="mt-3">
        <DenseTable headers={["Date", "Kind", "Name", "Into", "Net", "Pcs", "Fine", "Party", ""]}>
          {openings.map((row) => (
            <DenseRow key={row.id}>
              <td className={dtx}>{row.date}</td>
              <td className={dtx}>{KINDS.find((k) => k.id === row.kind)?.label.replace(/ \(.*\)$/, "") || row.kind}</td>
              <td className={dtx}>{row.name}</td>
              <td className={dtx}>{row.lotId ? <Badge>{lotCode(row.lotId) || "lot"}</Badge> : row.tagId ? <Badge>Tag</Badge> : row.site || "—"}</td>
              <td className={dtd}>{num(row.netWt, 3)}</td>
              <td className={dtd}>{row.qty ? num(row.qty, 0) : "—"}</td>
              <td className={dtd}>{num(row.fineWt, 3)}</td>
              <td className={dtx}>{row.partyName || "—"}</td>
              <td className={dtx}><Button type="button" variant="quiet" disabled={busy} onClick={() => remove(row)}>Delete</Button></td>
            </DenseRow>
          ))}
        </DenseTable>
      </div>
    </Panel>
  );
}
