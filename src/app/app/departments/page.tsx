"use client";

import { useState } from "react";
import { useStore } from "@/lib/client";
import { list, n, s, useDo } from "@/lib/ext";
import { uid } from "@/lib/money";
import { canManageDepartments } from "@/lib/ghat";
import type { Department, GhatBag, User } from "@/lib/types";
import { Badge, Button, Empty, Field, Input, PageHeader, Panel, Select, Stat } from "@/components/ui";
import { Notice } from "@/components/desk";
import { DeskGuide } from "@/components/DeskGuide";
import { DenseRow, DenseTable, dtd, dtx } from "@/components/mfg-desk";

const blank = {
  id: "",
  name: "",
  code: "",
  sequence: "",
  kind: "process" as Department["kind"],
  headName: "",
  note: "",
  active: true,
};

export default function DepartmentsPage() {
  const { store, loading, error, run } = useStore();
  const { msg, busy, exec } = useDo(run);
  const [form, setForm] = useState(blank);
  const [showOff, setShowOff] = useState(true);

  if (loading) return <Empty>Loading departments…</Empty>;
  if (error || !store) return <Empty>{error || "Failed"}</Empty>;

  const users = list(store, "users") as unknown as User[];
  const current = users.find((u) => u.id === s(store.settings?.currentUserId)) || users[0];
  const admin = canManageDepartments(current?.role);
  const departments = (list(store, "departments") as unknown as Department[]).slice().sort((a, b) => a.sequence - b.sequence);
  const bags = list(store, "ghatBags") as unknown as GhatBag[];
  const shown = departments.filter((d) => showOff || d.active !== false);

  const edit = (d: Department) => {
    setForm({
      id: d.id,
      name: d.name,
      code: d.code || "",
      sequence: String(d.sequence),
      kind: d.kind || "process",
      headName: d.headName || "",
      note: d.note || "",
      active: d.active !== false,
    });
  };

  const save = async () => {
    await exec(
      "upsert_department",
      {
        department: {
          id: form.id || uid("dep"),
          name: form.name,
          code: form.code,
          sequence: form.sequence === "" ? departments.length + 1 : Number(form.sequence),
          kind: form.kind,
          headName: form.headName,
          note: form.note,
          active: form.active,
        },
      },
      form.id ? "Department updated" : "Department created",
    );
    setForm(blank);
  };

  return (
    <div className="animate-rise">
      <PageHeader title="Departments" subtitle="Floor departments that bags move through." />
      <DeskGuide desk="departments" />
      <Notice msg={msg} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Departments" value={String(departments.length)} />
        <Stat label="Active" value={String(departments.filter((d) => d.active !== false).length)} />
        <Stat label="Signed in" value={s(current?.name, "—")} hint={admin ? "Can create departments" : "View only"} />
      </div>

      {admin ? (
        <Panel title={form.id ? "Edit department" : "Create department"} className="mt-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Name">
              <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Rhodium" />
            </Field>
            <Field label="Code">
              <Input value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} placeholder="Optional" />
            </Field>
            <Field label="Sequence">
              <Input type="number" value={form.sequence} onChange={(e) => setForm((f) => ({ ...f, sequence: e.target.value }))} />
            </Field>
            <Field label="Type">
              <Select value={form.kind || "process"} onChange={(e) => setForm((f) => ({ ...f, kind: e.target.value as Department["kind"] }))}>
                <option value="process">Process</option>
                <option value="vault">Vault</option>
                <option value="central">Central</option>
              </Select>
            </Field>
            <Field label="Head">
              <Input value={form.headName} onChange={(e) => setForm((f) => ({ ...f, headName: e.target.value }))} />
            </Field>
            <Field label="Note">
              <Input value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} />
            </Field>
            <Field label="Status">
              <Select value={form.active ? "on" : "off"} onChange={(e) => setForm((f) => ({ ...f, active: e.target.value === "on" }))}>
                <option value="on">Active</option>
                <option value="off">Inactive</option>
              </Select>
            </Field>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="button" disabled={busy || form.name.trim().length < 2} onClick={() => void save()}>
              {form.id ? "Save department" : "Create department"}
            </Button>
            {form.id ? (
              <Button type="button" variant="ghost" onClick={() => setForm(blank)}>
                Clear
              </Button>
            ) : null}
          </div>
        </Panel>
      ) : (
        <p className="mt-4 text-sm text-[var(--muted)]">Only owner or manager can create departments. Switch user on Login desk.</p>
      )}

      <Panel
        title="Department list"
        className="mt-4"
        action={
          <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
            <input type="checkbox" checked={showOff} onChange={(e) => setShowOff(e.target.checked)} />
            Show inactive
          </label>
        }
      >
        <DenseTable headers={["Seq", "Name", "Code", "Type", "Head", "Bags here", "Status", ""]}>
          {shown.map((d) => {
            const here = bags.filter((b) => b.departmentId === d.id && b.status === "active").length;
            return (
              <DenseRow key={d.id}>
                <td className={dtd}>{n(d.sequence)}</td>
                <td className={dtx}>{d.name}</td>
                <td className={dtx}>{d.code || "—"}</td>
                <td className={dtx}>{d.kind || "process"}</td>
                <td className={dtx}>{d.headName || "—"}</td>
                <td className={dtd}>{here}</td>
                <td className={dtx}>{d.active === false ? <Badge>Inactive</Badge> : <Badge tone="good">Active</Badge>}</td>
                <td className={dtx}>
                  {admin ? (
                    <div className="flex gap-1">
                      <Button type="button" variant="ghost" className="!px-2 !py-1 text-xs" onClick={() => edit(d)}>
                        Edit
                      </Button>
                      {d.kind !== "central" ? (
                        <Button
                          type="button"
                          variant="ghost"
                          className="!px-2 !py-1 text-xs"
                          disabled={busy}
                          onClick={() => exec("delete_department", { id: d.id }, "Department removed or deactivated")}
                        >
                          Remove
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </td>
              </DenseRow>
            );
          })}
        </DenseTable>
      </Panel>
    </div>
  );
}
