"use client";

import { useState } from "react";
import { useStore } from "@/lib/client";
import { list, n, s, useDo } from "@/lib/ext";
import { inr } from "@/lib/money";
import { DEFAULT_QC_CHECKLIST, PIPELINE_STAGES, nextStage, stageLabel } from "@/lib/pipeline";
import type { PipelineStage } from "@/lib/types";
import { Badge, Button, Empty, Field, PageHeader, Panel, Select, Textarea } from "@/components/ui";
import { Notice } from "@/components/desk";
import { num } from "@/components/mfg-desk";
import { DeskGuide } from "@/components/DeskGuide";

export default function PipelinePage() {
  const { store, loading, error, run } = useStore();
  const { msg, busy, exec } = useDo(run);
  const [selectedId, setSelectedId] = useState("");
  const [qcNotes, setQcNotes] = useState("");
  const [qcResult, setQcResult] = useState<"pass" | "fail" | "rework" | "pending">("pass");
  const [qcStage, setQcStage] = useState<PipelineStage>("qc_hallmark");
  const [dragBagId, setDragBagId] = useState("");

  if (loading) return <Empty>Loading pipeline…</Empty>;
  if (error || !store) return <Empty>{error || "Failed"}</Empty>;

  const bags = list(store, "bags").filter((b) => s(b.status) !== "cancelled");
  const selected = bags.find((b) => b.id === selectedId);
  const qc = list(store, "qcCheckpoints");

  const advance = async (bagId: string, toStage?: PipelineStage) => {
    await exec("advance_pipeline", { bagId, toStage }, toStage ? `Moved to ${stageLabel(toStage)}` : "Stage advanced");
  };

  const runQc = async () => {
    if (!selectedId) return;
    await exec(
      "record_qc",
      {
        bagId: selectedId,
        result: qcResult,
        notes: qcNotes,
        stage: qcStage,
        checklist: DEFAULT_QC_CHECKLIST.map((item) => ({
          item,
          ok: qcResult === "pass" ? true : item.includes("Finish") ? false : true,
        })),
      },
      qcResult === "pass" ? "QC passed → vault" : "QC recorded",
    );
  };

  const onDropStage = async (stageId: PipelineStage) => {
    if (!dragBagId || busy) return;
    await advance(dragBagId, stageId);
    setDragBagId("");
  };

  return (
    <div>
      <PageHeader
        title="Pipeline board"
        subtitle="Stage picture only. Department weight and loss are booked on Bags."
      />
      <DeskGuide desk="pipeline" />
      <Notice msg={msg} />
      <p className="mb-2 text-xs text-[var(--muted)]">Drag a bag card onto another column to move its pipeline stage.</p>

      <div className="mt-2 flex gap-2 overflow-x-auto pb-2">
        {PIPELINE_STAGES.map((st) => (
          <div
            key={st.id}
            className="min-w-[200px] flex-1 rounded-xl border border-[var(--line)] bg-[var(--panel)]"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              onDropStage(st.id);
            }}
          >
            <div className="flex items-center justify-between border-b border-[var(--line)] px-3 py-2">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: st.color }} />
                <span className="text-xs font-semibold uppercase tracking-wide">{st.short}</span>
              </div>
              <Badge>{bags.filter((b) => s(b.pipelineStage) === st.id).length}</Badge>
            </div>
            <div className="max-h-[520px] space-y-2 overflow-y-auto p-2">
              {bags
                .filter((b) => s(b.pipelineStage) === st.id)
                .map((b) => (
                  <button
                    key={s(b.id)}
                    type="button"
                    draggable
                    onDragStart={() => setDragBagId(s(b.id))}
                    onDragEnd={() => setDragBagId("")}
                    onClick={() => {
                      setSelectedId(s(b.id));
                      setQcStage((s(b.pipelineStage) as PipelineStage) || "qc_hallmark");
                    }}
                    className={`w-full cursor-grab rounded-lg border p-2 text-left text-xs transition active:cursor-grabbing ${
                      selectedId === b.id ? "border-[var(--gold)] bg-[var(--gold)]/10" : "border-[var(--line)] bg-white hover:border-[var(--gold)]/60"
                    } ${dragBagId === b.id ? "opacity-50" : ""}`}
                  >
                    <div className="font-semibold">{s(b.bagNo)} · {s(b.styleNo)}</div>
                    <div className="mt-0.5 text-[var(--muted)]">{s(b.clientName)}</div>
                    <div className="mt-1 flex justify-between tabular-nums">
                      <span>{num(b.grossWt)} g</span>
                      <span>{n(b.diaPcs)} pcs</span>
                    </div>
                    <div className="mt-1 text-[10px] text-[var(--muted)]">{inr(n(b.estimatedCost))}</div>
                    {b.repairing ? <Badge tone="bad">Repair</Badge> : null}
                  </button>
                ))}
              {!bags.some((b) => s(b.pipelineStage) === st.id) ? (
                <p className="px-1 py-4 text-center text-[10px] text-[var(--muted)]">Drop here</p>
              ) : null}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title={selected ? `Bag ${s(selected.bagNo)}` : "Select a bag"}>
          {!selected ? (
            <Empty>Click or drag a bag card on the kanban.</Empty>
          ) : (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <div><span className="text-[var(--muted)]">Style</span><div className="font-medium">{s(selected.styleNo)}</div></div>
                <div><span className="text-[var(--muted)]">Stage</span><div className="font-medium">{stageLabel(s(selected.pipelineStage))}</div></div>
                <div><span className="text-[var(--muted)]">Gross / Pure</span><div className="font-medium tabular-nums">{num(selected.grossWt)} / {num(selected.pureWt)}</div></div>
                <div><span className="text-[var(--muted)]">Est. cost</span><div className="font-medium">{inr(n(selected.estimatedCost))}</div></div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  disabled={busy || !nextStage(s(selected.pipelineStage) as PipelineStage)}
                  onClick={() => advance(s(selected.id))}
                >
                  Advance
                  {nextStage(s(selected.pipelineStage) as PipelineStage)
                    ? ` → ${stageLabel(nextStage(s(selected.pipelineStage) as PipelineStage)!)}`
                    : " (complete)"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={busy || Boolean(selected.bomIssuedAt)}
                  onClick={() => exec("issue_bom_to_bag", { bagId: s(selected.id) }, "BOM issued")}
                >
                  {selected.bomIssuedAt ? "BOM already issued" : "Issue BOM"}
                </Button>
              </div>
            </div>
          )}
        </Panel>

        <Panel title="Stage QC checkpoint">
          <div className="grid gap-3">
            <Field label="QC stage">
              <Select value={qcStage} onChange={(e) => setQcStage(e.target.value as PipelineStage)}>
                {PIPELINE_STAGES.map((st) => (
                  <option key={st.id} value={st.id}>{st.label}</option>
                ))}
              </Select>
            </Field>
            <Field label="Result">
              <Select value={qcResult} onChange={(e) => setQcResult(e.target.value as typeof qcResult)}>
                <option value="pass">Pass</option>
                <option value="fail">Fail</option>
                <option value="rework">Rework</option>
                <option value="pending">Pending</option>
              </Select>
            </Field>
            <Field label="Notes">
              <Textarea rows={2} value={qcNotes} onChange={(e) => setQcNotes(e.target.value)} />
            </Field>
            <Button type="button" disabled={busy || !selectedId} onClick={runQc}>
              Record stage QC
            </Button>
          </div>
          <div className="mt-4 space-y-2">
            {qc.slice(0, 8).map((q) => (
              <div key={s(q.id)} className="rounded-lg border border-[var(--line)] px-3 py-2 text-xs">
                <div className="flex justify-between">
                  <span className="font-medium">Bag {s(q.bagNo)} · {stageLabel(s(q.stage))}</span>
                  <Badge tone={s(q.result) === "pass" ? "good" : s(q.result) === "fail" ? "bad" : "warn"}>{s(q.result)}</Badge>
                </div>
                <p className="mt-1 text-[var(--muted)]">{s(q.notes) || "—"}</p>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
