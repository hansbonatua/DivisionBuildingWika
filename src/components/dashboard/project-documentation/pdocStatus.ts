import type { ProjectDocumentationProjectStatus } from "@/lib/project-documentation/constants";

// Local PDOC project-status helpers. Kept separate from the Master Project UI
// helpers so the PDOC module stays self-contained.

export type PdocStatusFilterValue = "" | ProjectDocumentationProjectStatus;

export const PDOC_STATUS_FILTER_OPTIONS: {
  value: PdocStatusFilterValue;
  label: string;
}[] = [
  { value: "", label: "Semua status" },
  { value: "finish", label: "Finish" },
  { value: "on_progress", label: "On progress" },
];

const UNKNOWN_LABEL = "\u2014";

export function pdocStatusLabel(status: string): string {
  if (status === "finish") return "Finish";
  if (status === "on_progress") return "On progress";
  return UNKNOWN_LABEL;
}

export function pdocStatusBadgeClass(status: string): string {
  if (status === "finish") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (status === "on_progress") {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }
  return "border-slate-200 bg-slate-50 text-slate-600";
}
