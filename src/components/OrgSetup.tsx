"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Buildings, Check, Plus, Storefront, Trash, TreeStructure, UsersThree, type Icon } from "@phosphor-icons/react";
import { list, s } from "@/lib/ext";
import type { Department, Role, StoreData } from "@/lib/types";
import { Badge, Button, Field, Input, Panel, PasswordInput, Select } from "@/components/ui";
import { Notice } from "@/components/desk";
import { DenseRow, DenseTable, dtx } from "@/components/mfg-desk";
import { AuthLayout } from "@/components/AuthLayout";

type Exec = (action: string, payload: Record<string, unknown>, okText?: string) => Promise<unknown>;

const STEPS: { id: "company" | "branch" | "departments" | "members"; label: string; text: string; icon: Icon }[] = [
  { id: "company", label: "Organisation", text: "Name, GSTIN, address, and financial year", icon: Buildings },
  { id: "branch", label: "Branch", text: "Your first showroom or workshop", icon: Storefront },
  { id: "departments", label: "Departments", text: "Where bags move on the floor", icon: TreeStructure },
  { id: "members", label: "Members", text: "Owner first, then each person", icon: UsersThree },
];

type StepId = (typeof STEPS)[number]["id"];

const SUGGESTED: { name: string; kind: Department["kind"]; sequence: number }[] = [
  { name: "CENTRAL", kind: "central", sequence: 0 },
  { name: "CAD", kind: "process", sequence: 1 },
  { name: "CAM", kind: "process", sequence: 2 },
  { name: "FILING", kind: "process", sequence: 3 },
  { name: "QC", kind: "process", sequence: 4 },
  { name: "VAULT", kind: "vault", sequence: 5 },
];

const ROLES: { id: Role; label: string }[] = [
  { id: "owner", label: "Owner" },
  { id: "manager", label: "Manager" },
  { id: "cashier", label: "Cashier" },
  { id: "karigar", label: "Floor member" },
  { id: "viewer", label: "Viewer" },
];

const ROLE_LABEL = Object.fromEntries(ROLES.map((role) => [role.id, role.label])) as Record<string, string>;

function stepOf(store: StoreData): StepId {
  const step = store.settings?.orgSetupStep || store.setup?.step || "company";
  return STEPS.some((item) => item.id === step) ? (step as StepId) : "company";
}

function departmentRows(setup: StoreData["setup"]) {
  const rows = (setup?.departments || []).map((dept, index) => ({
    id: String(dept.id || ""),
    name: dept.name,
    code: String(dept.code || dept.name.slice(0, 6)),
    sequence: Number(dept.sequence ?? index),
    kind: dept.kind || "process",
    headName: String(dept.headName || ""),
    active: dept.active !== false,
  }));
  for (const spec of SUGGESTED) {
    if (rows.some((row) => row.name.toUpperCase() === spec.name)) continue;
    rows.push({
      id: "",
      name: spec.name,
      code: spec.name.slice(0, 6),
      sequence: spec.sequence,
      kind: spec.kind || "process",
      headName: "",
      active: true,
    });
  }
  return rows.sort((a, b) => a.sequence - b.sequence);
}

function SetupSteps({ step, reached, onPick }: { step: StepId; reached: number; onPick: (id: StepId) => void }) {
  const index = STEPS.findIndex((item) => item.id === step);
  return (
    <div className="max-w-sm">
      <h2 className="text-[30px] font-semibold leading-[1.15] tracking-[-0.03em]">Set up your organisation</h2>
      <p className="mt-3 text-[15px] leading-relaxed text-white/60">Four short steps. You can come back and change any of them later.</p>
      <ol className="mt-10 space-y-1.5">
        {STEPS.map((item, i) => {
          const done = i < index || i < reached;
          const active = item.id === step;
          const open = i <= Math.max(index, reached);
          return (
            <li key={item.id}>
              <button
                type="button"
                disabled={!open}
                onClick={() => onPick(item.id)}
                aria-current={active ? "step" : undefined}
                className={`flex w-full items-center gap-3.5 rounded-xl px-3 py-2.5 text-left transition-colors duration-150 ${
                  active ? "bg-white/[0.09] ring-1 ring-white/15" : open ? "hover:bg-white/[0.05]" : "cursor-default opacity-55"
                }`}
              >
                <span
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-semibold ${
                    active ? "bg-[var(--gold)] text-[var(--sidebar)]" : done ? "bg-[#5fd0c9]/15 text-[#5fd0c9] ring-1 ring-[#5fd0c9]/40" : "bg-white/[0.06] text-white/60 ring-1 ring-white/15"
                  }`}
                >
                  {done && !active ? <Check size={16} weight="bold" aria-hidden /> : i + 1}
                </span>
                <span className="min-w-0">
                  <span className={`block text-[14.5px] font-medium ${active ? "text-white" : "text-white/85"}`}>{item.label}</span>
                  <span className="block truncate text-[12.5px] text-white/50">{item.text}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function OrgSetup({
  store,
  busy,
  exec,
  msg,
}: {
  store: StoreData;
  busy: boolean;
  exec: Exec;
  msg: { tone: "ok" | "err"; text: string } | null;
}) {
  const router = useRouter();
  const setup = store.setup;
  const [step, setStep] = useState<StepId>(stepOf(store));
  const [reached, setReached] = useState(() => STEPS.findIndex((item) => item.id === stepOf(store)));
  const [company, setCompany] = useState({
    name: setup?.company.name || "",
    gstin: setup?.company.gstin || "",
    address: setup?.company.address || "",
    phone: setup?.company.phone || "",
    pan: setup?.company.pan || "",
    companyEmail: setup?.company.companyEmail || "",
    stateName: setup?.company.stateName || "",
    edition: setup?.company.edition || "manufacturing",
    fyFrom: setup?.company.fyFrom || "2026-04-01",
    fyTo: setup?.company.fyTo || "2027-03-31",
  });
  const [branch, setBranch] = useState({
    name: setup?.branches[0]?.name || "Main branch",
    city: setup?.branches[0]?.city || "",
    phone: setup?.branches[0]?.phone || "",
  });
  const [departments, setDepartments] = useState(departmentRows(setup));
  const [member, setMember] = useState({
    name: "",
    email: "",
    password: "",
    confirm: "",
    role: (list(store, "users").length ? "manager" : "owner") as Role,
    branchId: "",
    departmentId: "",
  });

  const users = list(store, "users");
  const branches = list(store, "branches");
  const liveDepartments = list(store, "departments");
  const hasOwner = users.some((user) => s(user.role) === "owner");

  const stepIndex = STEPS.findIndex((item) => item.id === step);
  const meta = STEPS[stepIndex];

  const go = (next: StepId) => {
    setStep(next);
    setReached((r) => Math.max(r, STEPS.findIndex((item) => item.id === next)));
  };

  const saveCompany = async () => {
    const next = await exec("org_save_company", company, "Organisation saved");
    if (next) go("branch");
  };
  const saveBranch = async () => {
    const next = await exec("org_save_branch", branch, "Branch saved");
    if (next) go("departments");
  };
  const saveDepartments = async () => {
    const next = (await exec("org_save_departments", { departments }, "Departments saved")) as StoreData | null;
    if (!next) return;
    if (next.setup?.departments) setDepartments(departmentRows(next.setup));
    go("members");
  };
  const addMember = async () => {
    const next = await exec("org_add_member", { ...member, branchId: member.branchId || s(branches[0]?.id) }, hasOwner ? "Member added" : "Owner added");
    if (next) setMember({ name: "", email: "", password: "", confirm: "", role: "manager", branchId: "", departmentId: "" });
  };
  const finish = async () => {
    const next = await exec("org_finish_setup", {}, "Organisation is ready");
    if (next) router.push("/app");
  };

  const setDept = (index: number, patch: Partial<(typeof departments)[number]>) =>
    setDepartments(departments.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const back = stepIndex > 0 ? STEPS[stepIndex - 1].id : null;

  return (
    <AuthLayout wide aside={<SetupSteps step={step} reached={reached} onPick={go} />}>
      <div key={step} className="animate-rise">
        <ol className="mb-6 flex gap-1.5 lg:hidden" aria-label="Setup progress">
          {STEPS.map((item, i) => (
            <li key={item.id} className={`h-1.5 flex-1 rounded-full ${i <= stepIndex ? "bg-[var(--accent)]" : "bg-[var(--mist-strong)]"}`}>
              <span className="sr-only">{item.label}</span>
            </li>
          ))}
        </ol>
        <p className="text-[13px] font-medium text-[var(--accent-deep)]">
          Step {stepIndex + 1} of {STEPS.length}
        </p>
        <h1 className="mt-1 text-[28px] font-semibold leading-tight tracking-[-0.03em] text-[var(--ink)]">{meta.label}</h1>
        <p className="mt-1.5 text-[15px] text-[var(--muted)]">
          {step === "company"
            ? "These details print on bills and reports."
            : step === "branch"
              ? "Add your first showroom or workshop. More branches can come later."
              : step === "departments"
                ? "Bags move through these departments in order. Keep one Central department."
                : hasOwner
                  ? "Add each person who signs in. Every member gets their own email and password."
                  : "Create the owner first. That email and password open the shop."}
        </p>

        <div className="mt-7">
          {step === "company" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Organisation name">
                  <Input value={company.name} onChange={(e) => setCompany({ ...company, name: e.target.value })} className="h-10" />
                </Field>
              </div>
              <Field label="Work type">
                <Select value={company.edition} onChange={(e) => setCompany({ ...company, edition: e.target.value })} className="h-10">
                  <option value="manufacturing">Manufacturing</option>
                  <option value="retail">Retail</option>
                  <option value="wholesale">Wholesale</option>
                  <option value="girvi">Girvi</option>
                </Select>
              </Field>
              <Field label="State">
                <Input value={company.stateName} onChange={(e) => setCompany({ ...company, stateName: e.target.value })} placeholder="Maharashtra" className="h-10" />
              </Field>
              <Field label="GSTIN">
                <Input value={company.gstin} onChange={(e) => setCompany({ ...company, gstin: e.target.value.toUpperCase() })} placeholder="27ABCDE1234F1Z5" className="h-10 uppercase" />
              </Field>
              <Field label="PAN">
                <Input value={company.pan} onChange={(e) => setCompany({ ...company, pan: e.target.value.toUpperCase() })} placeholder="ABCDE1234F" className="h-10 uppercase" />
              </Field>
              <Field label="Email">
                <Input type="email" value={company.companyEmail} onChange={(e) => setCompany({ ...company, companyEmail: e.target.value })} className="h-10" />
              </Field>
              <Field label="Phone">
                <Input type="tel" value={company.phone} onChange={(e) => setCompany({ ...company, phone: e.target.value })} className="h-10" />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Address">
                  <Input value={company.address} onChange={(e) => setCompany({ ...company, address: e.target.value })} className="h-10" />
                </Field>
              </div>
              <Field label="Financial year from">
                <Input type="date" value={company.fyFrom} onChange={(e) => setCompany({ ...company, fyFrom: e.target.value })} className="h-10" />
              </Field>
              <Field label="Financial year to">
                <Input type="date" value={company.fyTo} onChange={(e) => setCompany({ ...company, fyTo: e.target.value })} className="h-10" />
              </Field>
            </div>
          ) : null}

          {step === "branch" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Branch name">
                  <Input value={branch.name} onChange={(e) => setBranch({ ...branch, name: e.target.value })} className="h-10" />
                </Field>
              </div>
              <Field label="City">
                <Input value={branch.city} onChange={(e) => setBranch({ ...branch, city: e.target.value })} className="h-10" />
              </Field>
              <Field label="Phone">
                <Input type="tel" value={branch.phone} onChange={(e) => setBranch({ ...branch, phone: e.target.value })} className="h-10" />
              </Field>
            </div>
          ) : null}

          {step === "departments" ? (
            <div>
              <div className="overflow-hidden rounded-2xl border border-[var(--line)]">
                <div className="hidden grid-cols-[minmax(0,1.3fr)_minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1.2fr)_36px] gap-3 border-b border-[var(--line)] bg-[#f7f9fb] px-4 py-2.5 text-[12.5px] font-medium text-[var(--muted)] sm:grid">
                  <span>Name</span>
                  <span>Code</span>
                  <span>Kind</span>
                  <span>Head</span>
                  <span className="sr-only">Remove</span>
                </div>
                <ul className="divide-y divide-[var(--mist-strong)]">
                  {departments.map((dept, index) => (
                    <li key={`${dept.id || "new"}-${index}`} className="grid grid-cols-2 gap-3 px-4 py-3 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1.2fr)_36px] sm:items-center">
                      <Input aria-label="Department name" value={dept.name} onChange={(e) => setDept(index, { name: e.target.value })} placeholder="Name" />
                      <Input aria-label="Department code" value={dept.code} onChange={(e) => setDept(index, { code: e.target.value })} placeholder="Code" />
                      <Select aria-label="Department kind" value={dept.kind || "process"} onChange={(e) => setDept(index, { kind: e.target.value as Department["kind"] })}>
                        <option value="central">Central</option>
                        <option value="process">Process</option>
                        <option value="vault">Vault</option>
                      </Select>
                      <Input aria-label="Department head" value={dept.headName} onChange={(e) => setDept(index, { headName: e.target.value })} placeholder="Head (optional)" />
                      <button
                        type="button"
                        disabled={Boolean(dept.id)}
                        onClick={() => setDepartments(departments.filter((_, i) => i !== index))}
                        aria-label={`Remove ${dept.name || "department"}`}
                        title={dept.id ? "Saved departments stay. Mark them inactive on the Departments desk." : "Remove"}
                        className="grid h-9 w-9 place-items-center justify-self-end rounded-lg text-[var(--muted)] hover:bg-[var(--bad-bg)] hover:text-[var(--bad)] disabled:invisible"
                      >
                        <Trash size={16} aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="mt-3"
                disabled={busy}
                onClick={() => setDepartments([...departments, { id: "", name: "", code: "", sequence: departments.length, kind: "process", headName: "", active: true }])}
              >
                <Plus size={14} weight="bold" aria-hidden />
                Add department
              </Button>
            </div>
          ) : null}

          {step === "members" ? (
            <div className="space-y-6">
              <div className="grid gap-4 rounded-2xl border border-[var(--line)] p-5 sm:grid-cols-2">
                <Field label="Name">
                  <Input value={member.name} onChange={(e) => setMember({ ...member, name: e.target.value })} className="h-10" />
                </Field>
                <Field label="Email">
                  <Input type="email" value={member.email} onChange={(e) => setMember({ ...member, email: e.target.value })} className="h-10" />
                </Field>
                <Field label="Password">
                  <PasswordInput value={member.password} onChange={(v) => setMember({ ...member, password: v })} autoComplete="new-password" className="h-10" />
                </Field>
                <Field label="Confirm password">
                  <PasswordInput value={member.confirm} onChange={(v) => setMember({ ...member, confirm: v })} autoComplete="new-password" className="h-10" />
                </Field>
                <Field label="Login type">
                  <Select value={hasOwner ? member.role : "owner"} onChange={(e) => setMember({ ...member, role: e.target.value as Role })} className="h-10">
                    {ROLES.filter((role) => (hasOwner ? role.id !== "owner" || users.filter((user) => s(user.role) === "owner").length === 0 : role.id === "owner")).map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Branch">
                  <Select value={member.branchId || s(branches[0]?.id)} onChange={(e) => setMember({ ...member, branchId: e.target.value })} className="h-10">
                    {branches.map((row) => (
                      <option key={s(row.id)} value={s(row.id)}>
                        {s(row.name)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Department">
                    <Select value={member.departmentId} onChange={(e) => setMember({ ...member, departmentId: e.target.value })} className="h-10">
                      <option value="">No department</option>
                      {liveDepartments.map((row) => (
                        <option key={s(row.id)} value={s(row.id)}>
                          {s(row.name)}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
                <div className="sm:col-span-2">
                  <Button variant={hasOwner ? "ghost" : "primary"} disabled={busy || !member.name || !member.email || !member.password} onClick={() => void addMember()}>
                    <Plus size={14} weight="bold" aria-hidden />
                    {hasOwner ? "Add member" : "Add owner"}
                  </Button>
                </div>
              </div>

              {users.length ? (
                <div>
                  <h3 className="text-sm font-semibold text-[var(--ink)]">Added so far</h3>
                  <ul className="mt-2 divide-y divide-[var(--mist-strong)] rounded-2xl border border-[var(--line)]">
                    {users.map((user) => (
                      <li key={s(user.id)} className="flex items-center gap-3 px-4 py-3">
                        <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--mist)] text-[13px] font-semibold text-[var(--ink-soft)]">
                          {s(user.name, "?").slice(0, 1).toUpperCase()}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-[var(--ink)]">{s(user.name)}</span>
                          <span className="block truncate text-xs text-[var(--muted)]">{s(user.email)}</span>
                        </span>
                        <Badge tone={s(user.role) === "owner" ? "warn" : "default"}>{ROLE_LABEL[s(user.role)] || s(user.role)}</Badge>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        <Notice msg={msg} />

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-5">
          {back ? (
            <Button variant="quiet" disabled={busy} onClick={() => setStep(back)}>
              <ArrowLeft size={15} aria-hidden />
              Back
            </Button>
          ) : (
            <span />
          )}
          {step === "company" ? (
            <Button size="lg" disabled={busy || !company.name} onClick={() => void saveCompany()}>
              {busy ? "Saving…" : "Save and continue"}
              <ArrowRight size={16} aria-hidden />
            </Button>
          ) : step === "branch" ? (
            <Button size="lg" disabled={busy || !branch.name} onClick={() => void saveBranch()}>
              {busy ? "Saving…" : "Save and continue"}
              <ArrowRight size={16} aria-hidden />
            </Button>
          ) : step === "departments" ? (
            <Button size="lg" disabled={busy} onClick={() => void saveDepartments()}>
              {busy ? "Saving…" : "Save and continue"}
              <ArrowRight size={16} aria-hidden />
            </Button>
          ) : (
            <Button size="lg" variant="gold" disabled={busy || !hasOwner} onClick={() => void finish()} title={hasOwner ? undefined : "Add the owner first"}>
              <Check size={16} weight="bold" aria-hidden />
              Finish setup
            </Button>
          )}
        </div>
      </div>
    </AuthLayout>
  );
}

export function OrgMembers({
  store,
  busy,
  exec,
}: {
  store: StoreData;
  busy: boolean;
  exec: Exec;
}) {
  const users = list(store, "users");
  const branches = list(store, "branches");
  const departments = list(store, "departments");
  const current = users.find((user) => s(user.id) === s(store.settings?.currentUserId));
  const owner = s(current?.role) === "owner" || (Array.isArray(current?.permissions) && current.permissions.includes("*"));
  const [member, setMember] = useState({
    name: "",
    email: "",
    password: "",
    confirm: "",
    role: "cashier" as Role,
    branchId: "",
    departmentId: "",
  });
  const [editId, setEditId] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [confirmName, setConfirmName] = useState("");
  const deptName = useMemo(() => new Map(departments.map((dept) => [s(dept.id), s(dept.name)])), [departments]);

  if (!owner) return null;

  const editing = users.find((user) => s(user.id) === editId);

  return (
    <Panel title="Organisation members" subtitle="Each member signs in with their own email and password. Click a member to reset the password or make them inactive." className="mt-4">
      <div className="grid gap-5 xl:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
        <div className="space-y-3 rounded-xl border border-[var(--line)] bg-[#fafbfc] p-4">
          <h3 className="text-sm font-semibold text-[var(--ink)]">Add a member</h3>
          <Field label="Name"><Input value={member.name} onChange={(e) => setMember({ ...member, name: e.target.value })} /></Field>
          <Field label="Email"><Input type="email" value={member.email} onChange={(e) => setMember({ ...member, email: e.target.value })} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Password"><PasswordInput value={member.password} onChange={(v) => setMember({ ...member, password: v })} autoComplete="new-password" className="h-9" /></Field>
            <Field label="Confirm password"><PasswordInput value={member.confirm} onChange={(v) => setMember({ ...member, confirm: v })} autoComplete="new-password" className="h-9" /></Field>
          </div>
          <Field label="Login type">
            <Select value={member.role} onChange={(e) => setMember({ ...member, role: e.target.value as Role })}>
              {ROLES.map((role) => <option key={role.id} value={role.id}>{role.label}</option>)}
            </Select>
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Branch">
              <Select value={member.branchId || s(branches[0]?.id)} onChange={(e) => setMember({ ...member, branchId: e.target.value })}>
                {branches.map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.name)}</option>)}
              </Select>
            </Field>
            <Field label="Department">
              <Select value={member.departmentId} onChange={(e) => setMember({ ...member, departmentId: e.target.value })}>
                <option value="">No department</option>
                {departments.map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.name)}</option>)}
              </Select>
            </Field>
          </div>
          <Button
            disabled={busy || !member.name || !member.email}
            onClick={() => void exec("org_add_member", { ...member, branchId: member.branchId || s(branches[0]?.id) }, "Member added")}
          >
            <Plus size={14} weight="bold" aria-hidden />
            Add member
          </Button>
        </div>

        <div className="min-w-0 space-y-3">
          <DenseTable headers={["Name", "Email", "Login type", "Department", "Password", "Status"]}>
            {users.map((user) => (
              <DenseRow key={s(user.id)} selected={editId === s(user.id)} onClick={() => setEditId(s(user.id))}>
                <td className={dtx}>{s(user.name)}</td>
                <td className={dtx}>{s(user.email)}</td>
                <td className={dtx}>{ROLE_LABEL[s(user.role)] || s(user.role)}</td>
                <td className={dtx}>{deptName.get(s(user.departmentId)) || "None"}</td>
                <td className={dtx}>{(user as { hasPassword?: boolean }).hasPassword ? "Set" : "Not set"}</td>
                <td className={dtx}>{user.active === false ? <Badge tone="bad">Inactive</Badge> : <Badge tone="good">Active</Badge>}</td>
              </DenseRow>
            ))}
          </DenseTable>
          {editing ? (
            <div className="grid gap-3 rounded-xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-4 sm:grid-cols-[1fr_auto_auto] sm:items-end">
              <Field label={`New password for ${s(editing.name)}`}>
                <PasswordInput value={editPassword} onChange={setEditPassword} autoComplete="new-password" className="h-9 bg-white" />
              </Field>
              <Button disabled={busy || !editPassword} onClick={() => void exec("org_update_member", { id: editId, password: editPassword }, "Password saved")}>Save password</Button>
              <Button variant="ghost" disabled={busy} onClick={() => void exec("org_update_member", { id: editId, active: editing.active === false }, "Member updated")}>
                {editing.active === false ? "Make active" : "Make inactive"}
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      <details className="group mt-5 rounded-xl border border-[var(--line)]">
        <summary className="cursor-pointer select-none rounded-xl px-4 py-3 text-sm font-medium text-[var(--bad)] hover:bg-[var(--bad-bg)]/50">Start a blank organisation</summary>
        <div className="px-4 pb-4">
          <p className="text-sm text-[var(--ink-soft)]">Use this only when this shop should begin again from company, branch, departments, and members.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
            <Field label="Type the current organisation name"><Input value={confirmName} onChange={(e) => setConfirmName(e.target.value)} /></Field>
            <Button variant="danger" disabled={busy || !confirmName} onClick={() => void exec("org_start_blank", { confirmName }, "Blank organisation started")}>
              Start blank organisation
            </Button>
          </div>
        </div>
      </details>
    </Panel>
  );
}
