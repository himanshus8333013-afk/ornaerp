"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Input, PageHeader, Panel } from "@/components/ui";
import { Notice } from "@/components/desk";

type Exec = (action: string, payload: Record<string, unknown>, okText?: string) => Promise<unknown>;

export function StartGate({
  busy,
  exec,
  msg,
}: {
  busy: boolean;
  exec: Exec;
  msg: { tone: "ok" | "err"; text: string } | null;
}) {
  const router = useRouter();
  const [choice, setChoice] = useState<"create" | "signin" | null>(null);
  const [pending, setPending] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [orgName, setOrgName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [confirm, setConfirm] = useState("");

  const signIn = async () => {
    const next = await exec("login_demo", { email, password }, `Signed in as ${email}`);
    if (next) router.push("/app");
  };

  const requestOrg = async () => {
    const next = await exec(
      "org_request",
      { orgName, ownerName, ownerEmail: email, password, confirm },
      "Organisation request sent",
    );
    if (next) {
      setPending(true);
      setPassword("");
      setConfirm("");
    }
  };

  return (
    <div className="min-w-0">
      <PageHeader
        title="OrnaERP"
        subtitle="Sign in to an approved organisation, or request a new organisation."
      />
      <Notice msg={msg} />

      {!choice ? (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Panel title="Create organisation">
            <p className="text-sm text-[var(--muted)]">
              Request a new shop. Super admin approval comes before sign-in and setup.
            </p>
            <Button className="mt-4" type="button" onClick={() => setChoice("create")}>
              Create organisation
            </Button>
          </Panel>
          <Panel title="Sign in">
            <p className="text-sm text-[var(--muted)]">
              Members and super admin use the same sign-in. The dashboard follows that role.
            </p>
            <Button className="mt-4" type="button" variant="ghost" onClick={() => setChoice("signin")}>
              Sign in
            </Button>
          </Panel>
        </div>
      ) : null}

      {choice === "signin" ? (
        <Panel title="Sign in" className="mt-4">
          <div className="grid max-w-md gap-3">
            <Field label="Email">
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
            </Field>
            <Field label="Password">
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button type="button" disabled={busy || !email} onClick={() => void signIn()}>
                Sign in
              </Button>
              <Button type="button" variant="ghost" disabled={busy} onClick={() => setChoice(null)}>
                Back
              </Button>
            </div>
          </div>
        </Panel>
      ) : null}

      {choice === "create" ? (
        <Panel title={pending ? "Waiting for approval" : "Create organisation"} className="mt-4">
          {pending ? (
            <p className="text-sm text-[var(--ink)]">
              The request is with super admin. After approval, sign in with this owner email and finish organisation setup.
            </p>
          ) : (
            <div className="grid max-w-md gap-3">
              <Field label="Organisation name">
                <Input value={orgName} onChange={(e) => setOrgName(e.target.value)} />
              </Field>
              <Field label="Owner name">
                <Input value={ownerName} onChange={(e) => setOwnerName(e.target.value)} />
              </Field>
              <Field label="Owner email">
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
              </Field>
              <Field label="Password">
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
              </Field>
              <Field label="Confirm password">
                <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
              </Field>
              <div className="flex flex-wrap gap-2">
                <Button type="button" disabled={busy || !orgName || !ownerName || !email || !password} onClick={() => void requestOrg()}>
                  Send request
                </Button>
                <Button type="button" variant="ghost" disabled={busy} onClick={() => setChoice(null)}>
                  Back
                </Button>
              </div>
            </div>
          )}
          {pending ? (
            <Button className="mt-4" type="button" variant="ghost" onClick={() => { setPending(false); setChoice("signin"); }}>
              Go to sign in
            </Button>
          ) : null}
        </Panel>
      ) : null}
    </div>
  );
}
