"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { list, s } from "@/lib/ext";
import type { Department, Role, StoreData } from "@/lib/types";
import { Badge, Button, Field, Input, PageHeader, Panel, Select } from "@/components/ui";
import { Notice } from "@/components/desk";
import { DenseRow, DenseTable, dtx } from "@/components/mfg-desk";

type Exec = (action: string, payload: Record<string, unknown>, okText?: string) => Promise<unknown>;

const STEPS = [
  { id: "company", label: "Organisation" },
  { id: "branch", label: "Branch" },
  { id: "departments", label: "Departments" },
  { id: "members", label: "Members" },
] as const;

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

function stepOf(store: StoreData) {
  const step = store.settings?.orgSetupStep || store.setup?.step || "company";
  return STEPS.some((item) => item.id === step) ? (step as (typeof STEPS)[number]["id"]) : "company";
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
  const [step, setStep] = useState<(typeof STEPS)[number]["id"]>(stepOf(store));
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

  const saveCompany = async () => {
    const next = await exec("org_save_company", company, "Organisation saved");
    if (next) setStep("branch");
  };
  const saveBranch = async () => {
    const next = await exec("org_save_branch", branch, "Branch saved");
    if (next) setStep("departments");
  };
  const saveDepartments = async () => {
    const next = await exec("org_save_departments", { departments }, "Departments saved");
    if (next) setStep("members");
  };
  const addMember = async () => {
    const next = await exec(
      "org_add_member",
      {
        ...member,
        branchId: member.branchId || s(branches[0]?.id),
      },
      hasOwner ? "Member added" : "Owner added",
    );
    if (next) {
      setMember({
        name: "",
        email: "",
        password: "",
        confirm: "",
        role: "manager",
        branchId: "",
        departmentId: "",
      });
    }
  };
  const finish = async () => {
    const next = await exec("org_finish_setup", {}, "Organisation is ready");
    if (next) router.push("/app");
  };

  return (
    <div className="min-w-0">
      <PageHeader
        title="Set up the organisation"
        subtitle="Company, branch, departments, and members come before any shop work."
      />
      <Notice msg={msg} />
      <ol className="mt-4 grid gap-2 sm:grid-cols-4">
        {STEPS.map((item, index) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => setStep(item.id)}
              className={`w-full rounded-lg border px-3 py-3 text-left text-sm ${
                item.id === step
                  ? "border-[var(--accent)] bg-white text-[var(--ink)]"
                  : "border-[var(--line)] bg-[var(--mist)] text-[var(--muted)]"
              }`}
            >
              <span className="block text-xs">{index + 1}</span>
              <span className="font-medium text-[var(--ink)]">{item.label}</span>
            </button>
          </li>
        ))}
      </ol>

      {step === "company" ? (
        <Panel title="Organisation" className="mt-4">
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Organisation name"><Input value={company.name} onChange={(e) => setCompany({ ...company, name: e.target.value })} /></Field>
            <Field label="GSTIN"><Input value={company.gstin} onChange={(e) => setCompany({ ...company, gstin: e.target.value })} /></Field>
            <Field label="PAN"><Input value={company.pan} onChange={(e) => setCompany({ ...company, pan: e.target.value })} /></Field>
            <Field label="Email"><Input value={company.companyEmail} onChange={(e) => setCompany({ ...company, companyEmail: e.target.value })} /></Field>
            <Field label="Phone"><Input value={company.phone} onChange={(e) => setCompany({ ...company, phone: e.target.value })} /></Field>
            <Field label="State"><Input value={company.stateName} onChange={(e) => setCompany({ ...company, stateName: e.target.value })} /></Field>
            <Field label="Address"><Input value={company.address} onChange={(e) => setCompany({ ...company, address: e.target.value })} /></Field>
            <Field label="Work type">
              <Select value={company.edition} onChange={(e) => setCompany({ ...company, edition: e.target.value })}>
                <option value="manufacturing">Manufacturing</option>
                <option value="retail">Retail</option>
                <option value="wholesale">Wholesale</option>
                <option value="girvi">Girvi</option>
              </Select>
            </Field>
            <Field label="Year from"><Input type="date" value={company.fyFrom} onChange={(e) => setCompany({ ...company, fyFrom: e.target.value })} /></Field>
            <Field label="Year to"><Input type="date" value={company.fyTo} onChange={(e) => setCompany({ ...company, fyTo: e.target.value })} /></Field>
          </div>
          <Button className="mt-4" disabled={busy} onClick={() => void saveCompany()}>Save and continue</Button>
        </Panel>
      ) : null}

      {step === "branch" ? (
        <Panel title="Branch" className="mt-4">
          <div className="grid gap-3 md:grid-cols-3">
            <Field label="Branch name"><Input value={branch.name} onChange={(e) => setBranch({ ...branch, name: e.target.value })} /></Field>
            <Field label="City"><Input value={branch.city} onChange={(e) => setBranch({ ...branch, city: e.target.value })} /></Field>
            <Field label="Phone"><Input value={branch.phone} onChange={(e) => setBranch({ ...branch, phone: e.target.value })} /></Field>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="ghost" disabled={busy} onClick={() => setStep("company")}>Back</Button>
            <Button disabled={busy} onClick={() => void saveBranch()}>Save and continue</Button>
          </div>
        </Panel>
      ) : null}

      {step === "departments" ? (
        <Panel title="Departments" className="mt-4">
          <p className="mb-3 text-sm text-[var(--muted)]">Bags move through these departments. Keep one Central department.</p>
          <div className="grid gap-3">
            {departments.map((dept, index) => (
              <div key={`${dept.name}-${index}`} className="grid gap-2 rounded-lg border border-[var(--line)] p-3 md:grid-cols-4">
                <Field label="Name"><Input value={dept.name} onChange={(e) => setDepartments(departments.map((row, i) => i === index ? { ...row, name: e.target.value } : row))} /></Field>
                <Field label="Code"><Input value={dept.code} onChange={(e) => setDepartments(departments.map((row, i) => i === index ? { ...row, code: e.target.value } : row))} /></Field>
                <Field label="Kind">
                  <Select value={dept.kind || "process"} onChange={(e) => setDepartments(departments.map((row, i) => i === index ? { ...row, kind: e.target.value } : row))}>
                    <option value="central">Central</option>
                    <option value="process">Process</option>
                    <option value="vault">Vault</option>
                  </Select>
                </Field>
                <Field label="Head"><Input value={dept.headName} onChange={(e) => setDepartments(departments.map((row, i) => i === index ? { ...row, headName: e.target.value } : row))} /></Field>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => setDepartments([...departments, { id: "", name: "", code: "", sequence: departments.length, kind: "process", headName: "", active: true }])}
            >
              Add department
            </Button>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="ghost" disabled={busy} onClick={() => setStep("branch")}>Back</Button>
            <Button disabled={busy} onClick={() => void saveDepartments()}>Save and continue</Button>
          </div>
        </Panel>
      ) : null}

      {step === "members" ? (
        <Panel title="Members" className="mt-4">
          <p className="mb-3 text-sm text-[var(--muted)]">
            {hasOwner ? "Add each person with an email and a password." : "Create the owner first. That email and password open the shop."}
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Name"><Input value={member.name} onChange={(e) => setMember({ ...member, name: e.target.value })} /></Field>
            <Field label="Email"><Input type="email" value={member.email} onChange={(e) => setMember({ ...member, email: e.target.value })} /></Field>
            <Field label="Password"><Input type="password" value={member.password} onChange={(e) => setMember({ ...member, password: e.target.value })} /></Field>
            <Field label="Confirm password"><Input type="password" value={member.confirm} onChange={(e) => setMember({ ...member, confirm: e.target.value })} /></Field>
            <Field label="Login type">
              <Select value={hasOwner ? member.role : "owner"} onChange={(e) => setMember({ ...member, role: e.target.value as Role })}>
                {ROLES.filter((role) => (hasOwner ? role.id !== "owner" || users.filter((user) => s(user.role) === "owner").length === 0 : role.id === "owner")).map((role) => (
                  <option key={role.id} value={role.id}>{role.label}</option>
                ))}
              </Select>
            </Field>
            <Field label="Branch">
              <Select value={member.branchId || s(branches[0]?.id)} onChange={(e) => setMember({ ...member, branchId: e.target.value })}>
                {branches.map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.name)}</option>)}
              </Select>
            </Field>
            <Field label="Department">
              <Select value={member.departmentId} onChange={(e) => setMember({ ...member, departmentId: e.target.value })}>
                <option value="">No department</option>
                {liveDepartments.map((row) => <option key={s(row.id)} value={s(row.id)}>{s(row.name)}</option>)}
              </Select>
            </Field>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="ghost" disabled={busy} onClick={() => setStep("departments")}>Back</Button>
            <Button disabled={busy} onClick={() => void addMember()}>{hasOwner ? "Add member" : "Add owner"}</Button>
            <Button variant="gold" disabled={busy || !hasOwner} onClick={() => void finish()}>Finish setup</Button>
          </div>
          <div className="mt-4">
            <DenseTable headers={["Name", "Email", "Login type", "Department"]}>
              {users.map((user) => (
                <DenseRow key={s(user.id)}>
                  <td className={dtx}>{s(user.name)}</td>
                  <td className={dtx}>{s(user.email)}</td>
                  <td className={dtx}>{s(user.role)}</td>
                  <td className={dtx}>{s(liveDepartments.find((dept) => s(dept.id) === s(user.departmentId))?.name, "None")}</td>
                </DenseRow>
              ))}
            </DenseTable>
          </div>
        </Panel>
      ) : null}

      <p className="mt-3 text-sm text-[var(--muted)]">Step {stepIndex + 1} of {STEPS.length}</p>
    </div>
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

  return (
    <Panel title="Organisation members" className="mt-4">
      <p className="mb-3 text-sm text-[var(--muted)]">Each member signs in with their own email and password. Departments stay on the Departments desk after setup.</p>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Name"><Input value={member.name} onChange={(e) => setMember({ ...member, name: e.target.value })} /></Field>
        <Field label="Email"><Input type="email" value={member.email} onChange={(e) => setMember({ ...member, email: e.target.value })} /></Field>
        <Field label="Password"><Input type="password" value={member.password} onChange={(e) => setMember({ ...member, password: e.target.value })} /></Field>
        <Field label="Confirm password"><Input type="password" value={member.confirm} onChange={(e) => setMember({ ...member, confirm: e.target.value })} /></Field>
        <Field label="Login type">
          <Select value={member.role} onChange={(e) => setMember({ ...member, role: e.target.value as Role })}>
            {ROLES.map((role) => <option key={role.id} value={role.id}>{role.label}</option>)}
          </Select>
        </Field>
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
        className="mt-3"
        disabled={busy}
        onClick={() => void exec("org_add_member", { ...member, branchId: member.branchId || s(branches[0]?.id) }, "Member added")}
      >
        Add member
      </Button>
      <div className="mt-4">
        <DenseTable headers={["Name", "Email", "Login type", "Department", "Password", "Status"]}>
          {users.map((user) => (
            <DenseRow key={s(user.id)} selected={editId === s(user.id)} onClick={() => setEditId(s(user.id))}>
              <td className={dtx}>{s(user.name)}</td>
              <td className={dtx}>{s(user.email)}</td>
              <td className={dtx}>{s(user.role)}</td>
              <td className={dtx}>{deptName.get(s(user.departmentId)) || "None"}</td>
              <td className={dtx}>{(user as { hasPassword?: boolean }).hasPassword ? "Set" : "Not set"}</td>
              <td className={dtx}>{user.active === false ? <Badge tone="bad">Inactive</Badge> : <Badge tone="good">Active</Badge>}</td>
            </DenseRow>
          ))}
        </DenseTable>
      </div>
      {editId ? (
        <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          <Field label="New password"><Input type="password" value={editPassword} onChange={(e) => setEditPassword(e.target.value)} /></Field>
          <Button className="self-end" disabled={busy || !editPassword} onClick={() => void exec("org_update_member", { id: editId, password: editPassword }, "Password saved")}>Save password</Button>
          <Button className="self-end" variant="ghost" disabled={busy} onClick={() => void exec("org_update_member", { id: editId, active: users.find((user) => s(user.id) === editId)?.active === false }, "Member updated")}>
            {users.find((user) => s(user.id) === editId)?.active === false ? "Make active" : "Make inactive"}
          </Button>
        </div>
      ) : null}
      <div className="mt-5 border-t border-[var(--mist)] pt-4">
        <p className="text-sm text-[var(--ink)]">Start a blank organisation only when this shop should begin again from company, branch, departments, and members.</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_auto]">
          <Field label="Type the current organisation name"><Input value={confirmName} onChange={(e) => setConfirmName(e.target.value)} /></Field>
          <Button className="self-end" variant="danger" disabled={busy || !confirmName} onClick={() => void exec("org_start_blank", { confirmName }, "Blank organisation started")}>
            Start blank organisation
          </Button>
        </div>
      </div>
    </Panel>
  );
}
