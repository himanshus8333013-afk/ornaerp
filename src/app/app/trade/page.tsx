"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useStore } from "@/lib/client";
import { list, n, s, useDo } from "@/lib/ext";
import { inr } from "@/lib/money";
import { Badge, Button, Empty, Field, Input, PageHeader, Panel, Select, Stat } from "@/components/ui";
import { Notice, Tabs } from "@/components/desk";
import { DenseRow, DenseTable, dtd, dtx, num } from "@/components/mfg-desk";
import { DeskGuide } from "@/components/DeskGuide";
import { RepairDesk } from "@/components/TradeDesk";

type Tab = "orders" | "workbook" | "weborders" | "members" | "wholesale" | "retail" | "repair" | "links";

const TABS: { id: Tab; label: string }[] = [
  { id: "orders", label: "Customer orders" },
  { id: "workbook", label: "Work book" },
  { id: "weborders", label: "Web orders" },
  { id: "members", label: "Members" },
  { id: "wholesale", label: "Wholesale" },
  { id: "retail", label: "Retail sale" },
  { id: "repair", label: "Repair" },
  { id: "links", label: "Connections" },
];

function fineOf(net: number, tunch: number) {
  return Math.round(((Math.max(0, net) * Math.max(0, tunch)) / 100 + Number.EPSILON) * 1000) / 1000;
}

function TradePageInner() {
  const params = useSearchParams();
  const { store, loading, error, run } = useStore();
  const { msg, busy, exec } = useDo(run);
  const [tab, setTab] = useState<Tab>("orders");

  useEffect(() => {
    const next = params.get("tab") as Tab | null;
    if (next && TABS.some((item) => item.id === next)) setTab(next);
  }, [params]);
  const [q, setQ] = useState("");

  const [memberName, setMemberName] = useState("");
  const [memberPhone, setMemberPhone] = useState("");
  const [memberKind, setMemberKind] = useState("customer");
  const [memberCity, setMemberCity] = useState("");
  const [memberParty, setMemberParty] = useState("");

  const [orderMember, setOrderMember] = useState("");
  const [orderStyle, setOrderStyle] = useState("");
  const [orderQty, setOrderQty] = useState(1);
  const [orderMetal, setOrderMetal] = useState("gold");
  const [orderGross, setOrderGross] = useState(10);
  const [orderNet, setOrderNet] = useState(9.2);
  const [orderTunch, setOrderTunch] = useState(91.6);
  const [orderAdvance, setOrderAdvance] = useState(0);
  const [orderAmount, setOrderAmount] = useState(0);
  const [orderDue, setOrderDue] = useState("");
  const [orderNote, setOrderNote] = useState("");
  const [orderWeb, setOrderWeb] = useState(false);
  const [orderSundry, setOrderSundry] = useState("");

  const [wsMember, setWsMember] = useState("");
  const [wsSide, setWsSide] = useState("issue");
  const [wsMetal, setWsMetal] = useState("gold");
  const [wsLot, setWsLot] = useState("");
  const [wsGross, setWsGross] = useState(10);
  const [wsLess, setWsLess] = useState(0);
  const [wsTunch, setWsTunch] = useState(91.6);
  const [wsRate, setWsRate] = useState(0);

  const [saleMember, setSaleMember] = useState("");
  const [salePiece, setSalePiece] = useState("");
  const [saleAmount, setSaleAmount] = useState(0);
  const [saleReceived, setSaleReceived] = useState(0);

  const members = list(store, "tradeMembers");
  const orders = list(store, "customerOrders");
  const moves = list(store, "wholesaleMoves");
  const sales = list(store, "retailSales");
  const parties = list(store, "accountParties");
  const designs = list(store, "stockDesigns");
  const styles = list(store, "styleMasters");
  const lots = list(store, "materialLots");
  const pieces = list(store, "jewelryPieces");
  const bags = list(store, "bags");
  const tags = list(store, "stockTags");
  const pos = list(store, "purchaseOrders");
  const sundries = list(store, "billSundries");

  const needle = q.trim().toLowerCase();
  const styleChoices = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of designs) map.set(s(d.styleNo) || s(d.code), `${s(d.code)} · ${s(d.name)}`);
    for (const st of styles) if (!map.has(s(st.styleNo))) map.set(s(st.styleNo), `${s(st.styleNo)} · ${s(st.name)}`);
    return [...map.entries()];
  }, [designs, styles]);

  const shownOrders = orders.filter((o) => !needle || `${s(o.orderNo)} ${s(o.memberName)} ${s(o.styleNo)} ${s(o.poNo)} ${s(o.note)} ${s(o.source)}`.toLowerCase().includes(needle));
  const workOrders = shownOrders.filter((o) => s(o.status) !== "cancelled");
  const webOrders = shownOrders.filter((o) => s(o.source) === "web");
  const stockPieces = pieces.filter((p) => s(p.status) === "stock");
  const openOrders = orders.filter((o) => s(o.status) !== "delivered" && s(o.status) !== "cancelled").length;
  const wholesaleFine = moves.reduce((sum, m) => sum + (s(m.side) === "issue" ? n(m.fineWt) : -n(m.fineWt)), 0);
  const retailDue = sales.filter((row) => s(row.status) === "sold").reduce((sum, row) => sum + (n(row.amount) - n(row.received)), 0);

  if (loading) return <Empty>Loading trade…</Empty>;
  if (error || !store) return <Empty>{error || "Failed"}</Empty>;

  return (
    <div className="min-w-0">
      <PageHeader
        title="Customer trade"
        subtitle="Members, customer orders, wholesale, and retail. Manufacturing orders are on Product order."
      />
      <DeskGuide desk="trade" />
      <Notice msg={msg} />
      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Members" value={String(members.length)} />
        <Stat label="Open orders" value={String(openOrders)} />
        <Stat label="Wholesale fine out" value={`${num(wholesaleFine, 3)} g`} />
        <Stat label="Retail unpaid" value={inr(retailDue)} hint={`${stockPieces.length} pieces in stock`} />
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs tabs={TABS} value={tab} onChange={setTab} />
        <Input className="sm:max-w-xs" placeholder="Search order, member, style" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {tab === "orders" && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <Panel title="Customer orders">
            {shownOrders.length === 0 ? (
              <Empty>No customer orders yet.</Empty>
            ) : (
              <DenseTable
                headers={["Order", "Member", "Style", "Qty", "Fine", "Advance", "PO", "Bags", "Status", "Next"]}
                compact
              >
                {shownOrders.map((order) => {
                  const bagNos = bags.filter((b) => (Array.isArray(order.bagIds) ? order.bagIds : []).includes(s(b.id))).map((b) => s(b.bagNo));
                  return (
                    <DenseRow key={s(order.id)}>
                      <td className={dtd}>{s(order.orderNo)}</td>
                      <td className={dtx}>{s(order.memberName)}</td>
                      <td className={dtx}>
                        <Link className="text-[var(--accent)]" href="/app/stock">
                          {s(order.designCode) || s(order.styleNo)}
                        </Link>
                      </td>
                      <td className={dtd}>{n(order.qty)}</td>
                      <td className={dtd}>{num(n(order.fineWt), 3)}</td>
                      <td className={dtd}>{inr(n(order.advance))}</td>
                      <td className={dtx}>
                        {s(order.poNo) ? (
                          <Link className="text-[var(--accent)]" href="/app/po-orders">
                            {s(order.poNo)}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className={dtx}>
                        {bagNos.length ? (
                          <Link className="text-[var(--accent)]" href="/app/bags">
                            {bagNos.join(", ")}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className={dtx}>
                        <Badge tone={s(order.status) === "cancelled" ? "bad" : s(order.status) === "delivered" ? "good" : "default"}>
                          {s(order.status).replace("_", " ")}
                        </Badge>
                      </td>
                      <td className={dtx}>
                        <div className="flex flex-wrap gap-1">
                          {!s(order.poId) && s(order.status) !== "cancelled" ? (
                            <Button variant="ghost" disabled={busy} onClick={() => exec("order_to_po", { id: s(order.id) })}>
                              Make PO
                            </Button>
                          ) : null}
                          {s(order.poId) && !(Array.isArray(order.bagIds) && order.bagIds.length) && s(order.status) !== "cancelled" ? (
                            <Button variant="ghost" disabled={busy} onClick={() => exec("generate_order_bags", { id: s(order.id) })}>
                              Make bags
                            </Button>
                          ) : null}
                          {s(order.status) === "in_production" ? (
                            <Button variant="ghost" disabled={busy} onClick={() => exec("set_order_status", { id: s(order.id), status: "ready" })}>
                              Ready
                            </Button>
                          ) : null}
                          {s(order.status) === "ready" ? (
                            <Button variant="ghost" disabled={busy} onClick={() => exec("set_order_status", { id: s(order.id), status: "delivered" })}>
                              Deliver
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
          <Panel title="New customer order">
            <div className="space-y-3">
              <Field label="Member">
                <Select value={orderMember} onChange={(e) => setOrderMember(e.target.value)}>
                  <option value="">Choose member</option>
                  {members.map((m) => (
                    <option key={s(m.id)} value={s(m.id)}>
                      {s(m.name)} · {s(m.kind)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Style">
                <Select value={orderStyle} onChange={(e) => setOrderStyle(e.target.value)}>
                  <option value="">Choose style</option>
                  {styleChoices.map(([styleNo, label]) => (
                    <option key={styleNo} value={styleNo}>
                      {label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Quantity">
                <Input type="number" value={orderQty} onChange={(e) => setOrderQty(Number(e.target.value))} />
              </Field>
              <Field label="Metal">
                <Select value={orderMetal} onChange={(e) => setOrderMetal(e.target.value)}>
                  <option value="gold">Gold</option>
                  <option value="silver">Silver</option>
                </Select>
              </Field>
              <Field label="Gross weight">
                <Input type="number" step="0.001" value={orderGross} onChange={(e) => setOrderGross(Number(e.target.value))} />
              </Field>
              <Field label="Net weight">
                <Input type="number" step="0.001" value={orderNet} onChange={(e) => setOrderNet(Number(e.target.value))} />
              </Field>
              <Field label="Tunch">
                <Input type="number" step="0.01" value={orderTunch} onChange={(e) => setOrderTunch(Number(e.target.value))} />
              </Field>
              <Field label="Amount">
                <Input type="number" step="0.01" value={orderAmount} onChange={(e) => setOrderAmount(Number(e.target.value))} />
              </Field>
              <Field label="Advance">
                <Input type="number" step="0.01" value={orderAdvance} onChange={(e) => setOrderAdvance(Number(e.target.value))} />
              </Field>
              <Field label="Due date">
                <Input type="date" value={orderDue} onChange={(e) => setOrderDue(e.target.value)} />
              </Field>
              <Field label="Note">
                <Input value={orderNote} onChange={(e) => setOrderNote(e.target.value)} />
              </Field>
              <Field label="Order sundry">
                <Select value={orderSundry} onChange={(e) => setOrderSundry(e.target.value)}>
                  <option value="">No sundry</option>
                  {sundries.filter((row) => row.active !== false && (!s(row.appliesTo) || s(row.appliesTo) === "order")).map((row) => (
                    <option key={s(row.id)} value={s(row.id)}>{s(row.name)}</option>
                  ))}
                </Select>
              </Field>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={orderWeb} onChange={(e) => setOrderWeb(e.target.checked)} />
                Web order
              </label>
              <p className="text-sm">Fine {num(fineOf(orderNet, orderTunch), 3)} g</p>
              <Button
                disabled={busy || !orderMember || !orderStyle}
                onClick={() =>
                  exec("save_customer_order", {
                    memberId: orderMember,
                    styleNo: orderStyle,
                    qty: orderQty,
                    metal: orderMetal,
                    grossWt: orderGross,
                    netWt: orderNet,
                    tunch: orderTunch,
                    amount: orderAmount,
                    advance: orderAdvance,
                    dueDate: orderDue,
                    note: orderNote,
                    source: orderWeb ? "web" : "shop",
                    sundryId: orderSundry,
                  })
                }
              >
                Save order
              </Button>
            </div>
          </Panel>
        </div>
      )}

      {tab === "members" && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <Panel title="Members">
            {members.length === 0 ? (
              <Empty>No members yet.</Empty>
            ) : (
              <DenseTable headers={["Code", "Name", "Kind", "Phone", "City", "Party", "Status"]} compact>
                {members
                  .filter((m) => !needle || `${s(m.name)} ${s(m.phone)} ${s(m.code)} ${s(m.partyName)}`.toLowerCase().includes(needle))
                  .map((m) => (
                    <DenseRow key={s(m.id)}>
                      <td className={dtd}>{s(m.code)}</td>
                      <td className={dtx}>{s(m.name)}</td>
                      <td className={dtx}>{s(m.kind)}</td>
                      <td className={dtx}>{s(m.phone) || "—"}</td>
                      <td className={dtx}>{s(m.city) || "—"}</td>
                      <td className={dtx}>
                        <Link className="text-[var(--accent)]" href="/app/accounts">
                          {s(m.partyName)}
                        </Link>
                      </td>
                      <td className={dtx}>{m.active === false ? "Inactive" : "Active"}</td>
                    </DenseRow>
                  ))}
              </DenseTable>
            )}
          </Panel>
          <Panel title="Save member">
            <div className="space-y-3">
              <Field label="Name">
                <Input value={memberName} onChange={(e) => setMemberName(e.target.value)} />
              </Field>
              <Field label="Phone">
                <Input value={memberPhone} onChange={(e) => setMemberPhone(e.target.value)} />
              </Field>
              <Field label="Kind">
                <Select value={memberKind} onChange={(e) => setMemberKind(e.target.value)}>
                  <option value="customer">Customer</option>
                  <option value="wholesaler">Wholesaler</option>
                  <option value="retail">Retail</option>
                </Select>
              </Field>
              <Field label="City">
                <Input value={memberCity} onChange={(e) => setMemberCity(e.target.value)} />
              </Field>
              <Field label="Account party">
                <Select value={memberParty} onChange={(e) => setMemberParty(e.target.value)}>
                  <option value="">Create party from name</option>
                  {parties.map((party) => (
                    <option key={s(party.id)} value={s(party.id)}>
                      {s(party.name)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Button
                disabled={busy || !memberName}
                onClick={() =>
                  exec("save_trade_member", {
                    name: memberName,
                    phone: memberPhone,
                    kind: memberKind,
                    city: memberCity,
                    partyId: memberParty,
                  })
                }
              >
                Save member
              </Button>
            </div>
          </Panel>
        </div>
      )}

      {tab === "wholesale" && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <Panel title="Wholesale issue and receive">
            {moves.length === 0 ? (
              <Empty>No wholesale movements yet.</Empty>
            ) : (
              <DenseTable headers={["No", "Side", "Member", "Metal", "Gross", "Net", "Tunch", "Fine", "Amount", "Lot"]} compact>
                {moves.map((row) => (
                  <DenseRow key={s(row.id)}>
                    <td className={dtd}>{s(row.number)}</td>
                    <td className={dtx}>{s(row.side)}</td>
                    <td className={dtx}>
                      <Link className="text-[var(--accent)]" href="/app/accounts">
                        {s(row.memberName)}
                      </Link>
                    </td>
                    <td className={dtx}>{s(row.metal)}</td>
                    <td className={dtd}>{num(n(row.grossWt), 3)}</td>
                    <td className={dtd}>{num(n(row.netWt), 3)}</td>
                    <td className={dtd}>{num(n(row.tunch), 2)}</td>
                    <td className={dtd}>{num(n(row.fineWt), 3)}</td>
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
          <Panel title="Post wholesale">
            <div className="space-y-3">
              <Field label="Member">
                <Select value={wsMember} onChange={(e) => setWsMember(e.target.value)}>
                  <option value="">Choose member</option>
                  {members.map((m) => (
                    <option key={s(m.id)} value={s(m.id)}>
                      {s(m.name)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Side">
                <Select value={wsSide} onChange={(e) => setWsSide(e.target.value)}>
                  <option value="issue">Issue</option>
                  <option value="receive">Receive</option>
                </Select>
              </Field>
              <Field label="Metal">
                <Select value={wsMetal} onChange={(e) => setWsMetal(e.target.value)}>
                  <option value="gold">Gold</option>
                  <option value="silver">Silver</option>
                </Select>
              </Field>
              <Field label="Material lot">
                <Select value={wsLot} onChange={(e) => setWsLot(e.target.value)}>
                  <option value="">First metal lot</option>
                  {lots
                    .filter((lot) => s(lot.type) === "metal")
                    .map((lot) => (
                      <option key={s(lot.id)} value={s(lot.id)}>
                        {s(lot.code)} · {num(n(lot.weight), 3)} g
                      </option>
                    ))}
                </Select>
              </Field>
              <Field label="Gross weight">
                <Input type="number" step="0.001" value={wsGross} onChange={(e) => setWsGross(Number(e.target.value))} />
              </Field>
              <Field label="Less weight">
                <Input type="number" step="0.001" value={wsLess} onChange={(e) => setWsLess(Number(e.target.value))} />
              </Field>
              <Field label="Tunch">
                <Input type="number" step="0.01" value={wsTunch} onChange={(e) => setWsTunch(Number(e.target.value))} />
              </Field>
              <Field label="Rate per fine gram">
                <Input type="number" step="0.01" value={wsRate} onChange={(e) => setWsRate(Number(e.target.value))} />
              </Field>
              <p className="text-sm">
                Fine {num(fineOf(wsGross - wsLess, wsTunch), 3)} g · Amount {inr(Math.round(fineOf(wsGross - wsLess, wsTunch) * wsRate * 100) / 100)}
              </p>
              <Button
                disabled={busy || !wsMember}
                onClick={() =>
                  exec("post_wholesale", {
                    memberId: wsMember,
                    side: wsSide,
                    metal: wsMetal,
                    lotId: wsLot,
                    grossWt: wsGross,
                    lessWt: wsLess,
                    tunch: wsTunch,
                    rate: wsRate,
                  })
                }
              >
                Post wholesale
              </Button>
            </div>
          </Panel>
        </div>
      )}

      {tab === "retail" && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <Panel title="Retail sales">
            {sales.length === 0 ? (
              <Empty>No retail sales yet.</Empty>
            ) : (
              <DenseTable headers={["No", "Member", "Tag", "Style", "Bag", "Fine", "Amount", "Received", "Status", "Return"]} compact>
                {sales.map((row) => (
                  <DenseRow key={s(row.id)}>
                    <td className={dtd}>{s(row.number)}</td>
                    <td className={dtx}>{s(row.memberName)}</td>
                    <td className={dtx}>
                      <Link className="text-[var(--accent)]" href="/app/stock">
                        {s(row.tagNo)}
                      </Link>
                    </td>
                    <td className={dtx}>{s(row.styleNo)}</td>
                    <td className={dtx}>
                      {s(row.bagNo) ? (
                        <Link className="text-[var(--accent)]" href="/app/bags">
                          {s(row.bagNo)}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className={dtd}>{num(n(row.fineWt), 3)}</td>
                    <td className={dtd}>{inr(n(row.amount))}</td>
                    <td className={dtd}>{inr(n(row.received))}</td>
                    <td className={dtx}>{s(row.status)}</td>
                    <td className={dtx}>
                      {s(row.status) === "sold" ? (
                        <Button variant="ghost" disabled={busy} onClick={() => exec("return_retail_sale", { id: s(row.id) })}>
                          Return
                        </Button>
                      ) : (
                        "—"
                      )}
                    </td>
                  </DenseRow>
                ))}
              </DenseTable>
            )}
          </Panel>
          <Panel title="Sell finished stock">
            <div className="space-y-3">
              <Field label="Member">
                <Select value={saleMember} onChange={(e) => setSaleMember(e.target.value)}>
                  <option value="">Choose member</option>
                  {members.map((m) => (
                    <option key={s(m.id)} value={s(m.id)}>
                      {s(m.name)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Finished piece">
                <Select
                  value={salePiece}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSalePiece(id);
                    const piece = pieces.find((p) => s(p.id) === id);
                    if (piece) setSaleAmount(n(piece.amount));
                  }}
                >
                  <option value="">Choose piece</option>
                  {stockPieces.map((piece) => (
                    <option key={s(piece.id)} value={s(piece.id)}>
                      {s(piece.tagNo)} · {s(piece.styleNo)} · {num(n(piece.grossWt), 3)} g
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Amount">
                <Input type="number" step="0.01" value={saleAmount} onChange={(e) => setSaleAmount(Number(e.target.value))} />
              </Field>
              <Field label="Received now">
                <Input type="number" step="0.01" value={saleReceived} onChange={(e) => setSaleReceived(Number(e.target.value))} />
              </Field>
              <p className="text-xs text-[var(--muted)]">
                Unpaid amount stays on the member party. The matching tag is marked sold.
                {salePiece
                  ? ` Tag stock: ${s(tags.find((t) => s(t.tagNo) === s(pieces.find((p) => s(p.id) === salePiece)?.tagNo))?.status) || "no tag"}`
                  : ""}
              </p>
              <Button
                disabled={busy || !saleMember || !salePiece}
                onClick={() =>
                  exec("post_retail_sale", {
                    memberId: saleMember,
                    pieceId: salePiece,
                    amount: saleAmount,
                    received: saleReceived,
                  })
                }
              >
                Post sale
              </Button>
              <p className="text-xs text-[var(--muted)]">
                <Link className="text-[var(--accent)]" href="/app/jewelry">
                  Open jewelry stock
                </Link>
              </p>
            </div>
          </Panel>
        </div>
      )}

      {tab === "workbook" && (
        <Panel title="Work book">
          {workOrders.length === 0 ? (
            <Empty>No open customer work yet.</Empty>
          ) : (
            <DenseTable headers={["Order", "Member", "Style", "Qty", "Due", "Amount", "Advance", "Status", "Note"]} compact>
              {workOrders.map((order) => (
                <DenseRow key={s(order.id)}>
                  <td className={dtd}>{s(order.orderNo)}</td>
                  <td className={dtx}>{s(order.memberName)}</td>
                  <td className={dtx}>{s(order.styleNo)}</td>
                  <td className={dtd}>{num(n(order.qty), 0)}</td>
                  <td className={dtd}>{s(order.dueDate)}</td>
                  <td className={dtd}>{inr(n(order.amount))}</td>
                  <td className={dtd}>{inr(n(order.advance))}</td>
                  <td className={dtx}>{s(order.status)}</td>
                  <td className={dtx}>{s(order.note) || "—"}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}
        </Panel>
      )}

      {tab === "weborders" && (
        <Panel title="Web order register">
          {webOrders.length === 0 ? (
            <Empty>No web order yet. Tick Web order when saving a customer order.</Empty>
          ) : (
            <DenseTable headers={["Order", "Member", "Style", "Due", "Amount", "Status", "Note"]} compact>
              {webOrders.map((order) => (
                <DenseRow key={s(order.id)}>
                  <td className={dtd}>{s(order.orderNo)}</td>
                  <td className={dtx}>{s(order.memberName)}</td>
                  <td className={dtx}>{s(order.styleNo)}</td>
                  <td className={dtd}>{s(order.dueDate)}</td>
                  <td className={dtd}>{inr(n(order.amount))}</td>
                  <td className={dtx}>{s(order.status)}</td>
                  <td className={dtx}>{s(order.note) || "—"}</td>
                </DenseRow>
              ))}
            </DenseTable>
          )}
        </Panel>
      )}

      {tab === "repair" && <RepairDesk store={store} busy={busy} exec={exec} />}

      {tab === "links" && (
        <Panel title="Order connections">
          {orders.length === 0 ? (
            <Empty>Save a customer order to see its product order, bags, and member party.</Empty>
          ) : (
            <DenseTable headers={["Order", "Member", "Party", "Design", "Product order", "Bags", "PO status"]} compact>
              {orders.map((order) => {
                const po = pos.find((row) => s(row.id) === s(order.poId));
                const bagNos = bags.filter((b) => (Array.isArray(order.bagIds) ? order.bagIds : []).includes(s(b.id))).map((b) => s(b.bagNo));
                const member = members.find((m) => s(m.id) === s(order.memberId));
                return (
                  <DenseRow key={s(order.id)}>
                    <td className={dtd}>{s(order.orderNo)}</td>
                    <td className={dtx}>{s(order.memberName)}</td>
                    <td className={dtx}>
                      <Link className="text-[var(--accent)]" href="/app/accounts">
                        {s(member?.partyName) || s(order.memberName)}
                      </Link>
                    </td>
                    <td className={dtx}>{s(order.designCode)}</td>
                    <td className={dtx}>{s(order.poNo) || "—"}</td>
                    <td className={dtx}>{bagNos.join(", ") || "—"}</td>
                    <td className={dtx}>{s(po?.status) || "—"}</td>
                  </DenseRow>
                );
              })}
            </DenseTable>
          )}
        </Panel>
      )}
    </div>
  );
}

export default function TradePage() {
  return (
    <Suspense fallback={<Empty>Loading trade…</Empty>}>
      <TradePageInner />
    </Suspense>
  );
}
