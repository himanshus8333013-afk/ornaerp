"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useStore } from "@/lib/client";
import { list, n, s, useDo } from "@/lib/ext";
import { Badge, Button, Empty, Field, Input, PageHeader, Panel, Select, Stat } from "@/components/ui";
import { Notice } from "@/components/desk";
import { DenseRow, DenseTable, dtx } from "@/components/mfg-desk";
import { DeskGuide } from "@/components/DeskGuide";
import { Tabs } from "@/components/desk";
import { OwnerTools } from "@/components/OwnerTools";
import { OrgMembers, OrgSetup } from "@/components/OrgSetup";
import { StartGate } from "@/components/StartGate";
import { useRouter } from "next/navigation";

function LoginPageInner() {
  const params = useSearchParams();
  const router = useRouter();
  const { store, loading, error, run } = useStore();
  const { msg, busy, exec } = useDo(run);
  const [tab, setTab] = useState<"session" | "owner">("session");

  useEffect(() => {
    if (params.get("tab") === "owner") setTab("owner");
  }, [params]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [seriesKind, setSeriesKind] = useState("sale");
  const [seriesPrefix, setSeriesPrefix] = useState("GS");
  const [seriesNext, setSeriesNext] = useState(1);
  const [rightsUser, setRightsUser] = useState("");
  const [rights, setRights] = useState("");
  const [rightsPassword, setRightsPassword] = useState("");
  const switches = (store?.settings?.featureSwitches || {}) as Record<string, boolean>;
  const switchRows = [
    ["smsReady", "SMS when an order or repair is ready"],
    ["smsBalance", "SMS the party balance with a bill"],
    ["smsReminder", "Payment reminder SMS"],
    ["smsBirthday", "Birthday and anniversary SMS"],
    ["partyRates", "Use saved party rates on a bill"],
    ["splitTagAtSale", "Allow a tag split at sale"],
    ["advanceMetalRate", "Book a metal rate in advance"],
    ["supplierOrder", "Track supplier order pendency"],
    ["agentCommission", "Post agent commission at billing"],
    ["warnBlankCharges", "Stop a bill when labour, making, and wastage are blank"],
    ["dailyBillFromOne", "Start sale bill numbers from 1 each day"],
    ["randomTag", "Generate tag numbers at random"],
    ["saleVerify", "Sale verification report"],
    ["categoryCounter", "Category stock by counter"],
    ["creditNeedsPhone", "Block credit when the party has no phone"],
    ["emailBackup", "Email the backup"],
    ["emailLedger", "Email party ledgers and bills"],
    ["deletedReport", "Report of deleted and modified entries"],
    ["oneDayFeeding", "Keep one-day feeding separate"],
  ] as const;

  if (loading) return <div aria-busy="true" className="min-h-[60vh]" />;
  if (error || !store) return <Empty>{error || "Failed"}</Empty>;

  const loginRequired = Boolean((store as { loginRequired?: boolean }).loginRequired);
  const entryRequired = Boolean(store.entryRequired || loginRequired);
  const setupNeeded = Boolean(store.setupNeeded || store.settings?.orgSetupComplete === false);
  const users = list(store, "users");
  const currentId = s(store.settings?.currentUserId);
  const current = users.find((u) => u.id === currentId);
  const signedIn = Boolean(currentId && current);

  if (store.superAdmin) {
    return (
      <div className="min-w-0">
        <PageHeader title="Login" subtitle="Super admin signs out from this desk. Organisation approval stays on Dashboard." />
        <Notice msg={msg} />
        <Button
          variant="ghost"
          disabled={busy}
          onClick={async () => {
            const next = await exec("logout", {}, "Signed out");
            if (next) router.replace("/app/login");
          }}
        >
          Sign out
        </Button>
      </div>
    );
  }

  if (entryRequired && !signedIn) {
    return <StartGate busy={busy} exec={exec} msg={msg} />;
  }

  if (setupNeeded) {
    return <OrgSetup store={store} busy={busy} exec={exec} msg={msg} />;
  }
  const series = list(store, "voucherSeries");
  const settings = store.settings;

  return (
    <div className="min-w-0">
      <PageHeader title="Login" subtitle="Members sign in with email and password. Rights follow that member." />
      <DeskGuide desk="login" />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Members" value={String(users.length)} />
        <Stat label="Signed in" value={s(current?.name, "Sign in")} hint={s(current?.email)} />
        <Stat label="Role" value={s(current?.role, "None")} />
      </div>
      <Notice msg={msg} />
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="ghost" disabled={busy} onClick={() => exec("logout", {}, "Signed out")}>Sign out</Button>
      </div>
      <OrgMembers store={store} busy={busy} exec={exec} />
      {loginRequired ? null : (
      <div className="mt-4">
        <Tabs
          tabs={[
            { id: "session", label: "Session and rights" },
            { id: "owner", label: "Owner tools" },
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>
      )}

      {loginRequired ? null : tab === "owner" ? <OwnerTools store={store} busy={busy} exec={exec} /> : null}

      {loginRequired ? null : tab === "session" ? (
      <>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Switch user">
          <div className="grid gap-3">
            <Field label="Pick user">
              <Select value={email || s(current?.email)} onChange={(e) => setEmail(e.target.value)}>
                {users.map((u) => (
                  <option key={s(u.id)} value={s(u.email)}>
                    {s(u.name)} · {s(u.email)} ({s(u.role)})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Or type email">
              <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@…" />
            </Field>
            <Field label="Password">
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Only if a password is set" />
            </Field>
            <Button
              type="button"
              disabled={busy}
              onClick={() => exec("login_demo", { email: email || s(current?.email), password }, `Signed in as ${email || s(current?.email)}`)}
            >
              Sign in
            </Button>
          </div>
        </Panel>
        <Panel title="Directory">
          <DenseTable headers={["Name", "Email", "Role", "Status"]}>
            {users.map((u) => (
              <DenseRow key={s(u.id)} selected={s(u.id) === currentId}>
                <td className={dtx}>{s(u.name)}</td>
                <td className={dtx}>{s(u.email)}</td>
                <td className={dtx}>{s(u.role)}</td>
                <td className={dtx}>
                  {s(u.id) === currentId ? <Badge tone="good">Active session</Badge> : <Badge>Idle</Badge>}
                </td>
              </DenseRow>
            ))}
          </DenseTable>
        </Panel>
      </div>
      <Panel title="Feature switches" className="mt-4">
        <p className="mb-3 text-sm text-[var(--muted)]">These switches belong to Login. Billing reads party rates, agent commission, credit, and charge switches when a bill is posted.</p>
        <div className="grid gap-2 md:grid-cols-2">
          {switchRows.map(([key, label]) => (
            <label key={key} className="flex items-start gap-2 text-sm text-[var(--ink)]">
              <input
                type="checkbox"
                className="mt-1"
                checked={Boolean(switches[key])}
                disabled={busy}
                onChange={(event) => exec("save_feature_switches", { switches: { ...switches, [key]: event.target.checked } }, "Feature switch saved")}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </Panel>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Panel title="Voucher series">
          <div className="grid gap-2 sm:grid-cols-3">
            <Field label="Series">
              <Select value={seriesKind} onChange={(e) => {
                const kind = e.target.value;
                const row = series.find((item) => s(item.kind) === kind);
                setSeriesKind(kind);
                setSeriesPrefix(s(row?.prefix, seriesPrefix));
                setSeriesNext(n(row?.nextNo) || 1);
              }}>
                {series.map((row) => <option key={s(row.id)} value={s(row.kind)}>{s(row.kind)}</option>)}
              </Select>
            </Field>
            <Field label="Prefix"><Input value={seriesPrefix} onChange={(e) => setSeriesPrefix(e.target.value)} /></Field>
            <Field label="Next number"><Input type="number" value={seriesNext} onChange={(e) => setSeriesNext(Number(e.target.value))} /></Field>
          </div>
          <Button className="mt-3" disabled={busy} onClick={() => exec("save_voucher_series", { kind: seriesKind, prefix: seriesPrefix, nextNo: seriesNext }, "Series saved")}>Save series</Button>
          <div className="mt-3">
            <DenseTable headers={["Kind", "Prefix", "Next"]}>
              {series.map((row) => (
                <DenseRow key={s(row.id)} onClick={() => { setSeriesKind(s(row.kind)); setSeriesPrefix(s(row.prefix)); setSeriesNext(n(row.nextNo) || 1); }}>
                  <td className={dtx}>{s(row.kind)}</td>
                  <td className={dtx}>{s(row.prefix)}</td>
                  <td className={dtx}>{n(row.nextNo)}</td>
                </DenseRow>
              ))}
            </DenseTable>
          </div>
        </Panel>
        <Panel title="Users and rights">
          <div className="grid gap-2 sm:grid-cols-2">
            <Field label="User">
              <Select value={rightsUser} onChange={(e) => {
                const id = e.target.value;
                const row = users.find((u) => s(u.id) === id);
                setRightsUser(id);
                setRights(Array.isArray(row?.permissions) ? row.permissions.map(String).join(", ") : "");
              }}>
                <option value="">Choose user</option>
                {users.map((u) => <option key={s(u.id)} value={s(u.id)}>{s(u.name)} · {s(u.role)}</option>)}
              </Select>
            </Field>
            <Field label="Rights"><Input value={rights} onChange={(e) => setRights(e.target.value)} /></Field>
            <Field label="Password"><Input type="password" value={rightsPassword} onChange={(e) => setRightsPassword(e.target.value)} /></Field>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button disabled={busy || !rightsUser} onClick={() => exec("save_user_rights", { id: rightsUser, permissions: rights.split(",").map((x) => x.trim()).filter(Boolean), password: rightsPassword }, "Rights saved")}>Save rights</Button>
            <Button variant="ghost" disabled={busy} onClick={() => exec("set_enforce_rights", { enforceRights: !settings.enforceRights }, "Rights setting saved")}>{settings.enforceRights ? "Rights are enforced" : "Turn rights on"}</Button>
          </div>
          <div className="mt-3">
            <DenseTable headers={["User", "Role", "Rights", "Active"]}>
              {users.map((u) => (
                <DenseRow key={`rights-${s(u.id)}`}>
                  <td className={dtx}>{s(u.name)}</td>
                  <td className={dtx}>{s(u.role)}</td>
                  <td className={dtx}>{(Array.isArray(u.permissions) ? u.permissions : []).join(", ")}</td>
                  <td className={dtx}>{u.active === false ? "No" : "Yes"}</td>
                </DenseRow>
              ))}
            </DenseTable>
          </div>
        </Panel>
      </div>
      <Panel title="Reset local demo" className="mt-4">
        <p className="text-sm text-[var(--muted)]">This replaces the local file with the starting demo data. Use it only when you want a fresh copy.</p>
        <Button className="mt-3" variant="ghost" disabled={busy} onClick={() => exec("reset", {}, "Demo data reset")}>
          Reset demo data
        </Button>
      </Panel>
      </>
      ) : null}
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<Empty>Loading…</Empty>}>
      <LoginPageInner />
    </Suspense>
  );
}
