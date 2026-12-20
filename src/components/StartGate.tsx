"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle } from "@phosphor-icons/react";
import { Button, Field, Input, PasswordInput } from "@/components/ui";
import { Notice } from "@/components/desk";
import { AuthLayout } from "@/components/AuthLayout";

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
  const [mode, setMode] = useState<"signin" | "create">("signin");
  const [pending, setPending] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [orgName, setOrgName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [confirm, setConfirm] = useState("");

  const signIn = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || !email) return;
    const next = await exec("login_demo", { email, password }, `Signed in as ${email}`);
    if (next) router.push("/app");
  };

  const requestOrg = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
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

  const switchTo = (next: "signin" | "create") => {
    setMode(next);
    setPending(false);
    setPassword("");
    setConfirm("");
  };

  const mismatch = mode === "create" && confirm.length > 0 && confirm !== password;
  const short = mode === "create" && password.length > 0 && password.length < 8;

  return (
    <AuthLayout>
      <div className="animate-rise">
        <div role="tablist" aria-label="Choose an option" className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--mist)] p-1 ring-1 ring-inset ring-[var(--line)]">
          {(
            [
              ["signin", "Sign in"],
              ["create", "Create organisation"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              onClick={() => switchTo(id)}
              className={`h-9 rounded-lg text-sm font-medium transition-[background-color,color,box-shadow] duration-150 ${
                mode === id ? "bg-white text-[var(--ink)] shadow-[0_1px_2px_rgba(15,36,56,0.12)]" : "text-[var(--muted)] hover:text-[var(--ink)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === "signin" ? (
          <form className="mt-8" onSubmit={(e) => void signIn(e)} noValidate>
            <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.03em] text-[var(--ink)]">Welcome back</h1>
            <p className="mt-2 text-[15px] text-[var(--muted)]">Sign in with the email and password your owner created for you.</p>

            <div className="mt-7 space-y-4">
              <Field label="Email">
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="username"
                  autoFocus
                  placeholder="you@yourshop.in"
                  className="h-11"
                />
              </Field>
              <Field label="Password">
                <PasswordInput value={password} onChange={setPassword} autoComplete="current-password" />
              </Field>
            </div>

            <Notice msg={msg} />

            <Button type="submit" size="lg" className="mt-6 w-full" disabled={busy || !email}>
              {busy ? "Signing in…" : "Sign in"}
            </Button>

            <p className="mt-6 text-center text-sm text-[var(--muted)]">
              New shop?{" "}
              <button type="button" onClick={() => switchTo("create")} className="font-medium text-[var(--accent-deep)] hover:underline">
                Create an organisation
              </button>
            </p>
          </form>
        ) : pending ? (
          <div className="mt-8">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[var(--ok-bg)] text-[var(--ok)]">
              <CheckCircle size={26} weight="fill" aria-hidden />
            </span>
            <h1 className="mt-5 text-[28px] font-semibold leading-tight tracking-[-0.03em] text-[var(--ink)]">Request sent</h1>
            <p className="mt-2 text-[15px] leading-relaxed text-[var(--muted)]">
              <span className="font-medium text-[var(--ink)]">{orgName}</span> is waiting for super admin approval.
            </p>
            <ol className="mt-6 space-y-3 rounded-2xl border border-[var(--line)] bg-[#fafbfc] p-4 text-sm text-[var(--ink-soft)]">
              <li className="flex gap-3">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white text-[11px] font-semibold ring-1 ring-[var(--line)]">1</span>
                Super admin reviews and approves the request.
              </li>
              <li className="flex gap-3">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white text-[11px] font-semibold ring-1 ring-[var(--line)]">2</span>
                <span>
                  Sign in with <span className="font-medium text-[var(--ink)]">{email}</span> and your password.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white text-[11px] font-semibold ring-1 ring-[var(--line)]">3</span>
                Finish setup: company, branch, departments, and members.
              </li>
            </ol>
            <Button size="lg" variant="ghost" className="mt-6 w-full" onClick={() => switchTo("signin")}>
              Back to sign in
            </Button>
          </div>
        ) : (
          <form className="mt-8" onSubmit={(e) => void requestOrg(e)} noValidate>
            <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.03em] text-[var(--ink)]">Create your organisation</h1>
            <p className="mt-2 text-[15px] text-[var(--muted)]">Super admin approves each new shop. You can sign in once it is approved.</p>

            <div className="mt-7 space-y-4">
              <Field label="Organisation name">
                <Input value={orgName} onChange={(e) => setOrgName(e.target.value)} autoFocus placeholder="Shree Jewels Pvt Ltd" className="h-11" />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Owner name">
                  <Input value={ownerName} onChange={(e) => setOwnerName(e.target.value)} autoComplete="name" className="h-11" />
                </Field>
                <Field label="Owner email">
                  <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" className="h-11" />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Password" hint={short ? <span className="text-[var(--bad)]">Use at least 8 characters.</span> : "At least 8 characters."}>
                  <PasswordInput value={password} onChange={setPassword} autoComplete="new-password" />
                </Field>
                <Field label="Confirm password" hint={mismatch ? <span className="text-[var(--bad)]">Passwords do not match.</span> : undefined}>
                  <PasswordInput value={confirm} onChange={setConfirm} autoComplete="new-password" />
                </Field>
              </div>
            </div>

            <Notice msg={msg} />

            <Button
              type="submit"
              size="lg"
              className="mt-6 w-full"
              disabled={busy || !orgName || !ownerName || !email || password.length < 8 || confirm !== password}
            >
              {busy ? "Sending request…" : "Send request"}
            </Button>

            <p className="mt-6 text-center text-sm text-[var(--muted)]">
              Already approved?{" "}
              <button type="button" onClick={() => switchTo("signin")} className="font-medium text-[var(--accent-deep)] hover:underline">
                Sign in
              </button>
            </p>
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
