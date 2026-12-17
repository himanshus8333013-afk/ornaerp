import type { PipelineStage } from "./types";

export const PIPELINE_STAGES: { id: PipelineStage; label: string; short: string; color: string }[] = [
  { id: "cad_wax", label: "CAD & 3D Wax", short: "CAD", color: "#6B8F71" },
  { id: "tree_casting", label: "Tree Casting", short: "CAST", color: "#8B7355" },
  { id: "filing", label: "Filing & Assembly", short: "FILE", color: "#A67C52" },
  { id: "diamond_setting", label: "Diamond Setting", short: "DIA", color: "#4A6FA5" },
  { id: "polish_rhodium", label: "Polish & Rhodium", short: "POL", color: "#C4A35A" },
  { id: "qc_hallmark", label: "QC & Hallmark", short: "QC", color: "#8B2E2E" },
  { id: "vault_inward", label: "Vault Inward", short: "VAULT", color: "#1B5E35" },
];

export function nextStage(current: PipelineStage): PipelineStage | null {
  const i = PIPELINE_STAGES.findIndex((s) => s.id === current);
  if (i < 0 || i >= PIPELINE_STAGES.length - 1) return null;
  return PIPELINE_STAGES[i + 1].id;
}

export function stageLabel(id: string): string {
  return PIPELINE_STAGES.find((s) => s.id === id)?.label || id;
}

/** Map department name → default pipeline stage */
export function stageFromDeptName(name: string): PipelineStage {
  const n = name.toUpperCase();
  if (n.includes("CAD") || n.includes("CAM")) return "cad_wax";
  if (n.includes("CAST")) return "tree_casting";
  if (n.includes("PRE POL") || n.includes("FILE")) return "filing";
  if (n.includes("DIA") || n.includes("SET")) return "diamond_setting";
  if (n.includes("POL")) return "polish_rhodium";
  if (n.includes("QC") || n.includes("HALL")) return "qc_hallmark";
  if (n.includes("VAULT")) return "vault_inward";
  return "cad_wax";
}

export const DEFAULT_QC_CHECKLIST = [
  "Dimensions vs style",
  "Stone setting secure",
  "Finish / polish",
  "Hallmark / stamp",
  "Weight tolerance",
  "Packaging ready",
];
