export type MasterProjectStatus = "finish" | "on_progress";

export const DEFAULT_MASTER_PROJECT_STATUS: MasterProjectStatus = "finish";

export const MASTER_PROJECT_STATUS_OPTIONS: {
  value: MasterProjectStatus;
  label: string;
}[] = [
  { value: "finish", label: "Finish" },
  { value: "on_progress", label: "On progress" },
];

const UNKNOWN_LABEL = "\u2014";

export function isMasterProjectStatus(
  value: unknown,
): value is MasterProjectStatus {
  return value === "finish" || value === "on_progress";
}

export function statusLabel(status: string): string {
  if (status === "finish") return "Finish";
  if (status === "on_progress") return "On progress";
  return UNKNOWN_LABEL;
}

export function statusBadgeClass(status: string): string {
  if (status === "finish") {
    return "rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700";
  }
  if (status === "on_progress") {
    return "rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700";
  }
  return "rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-600";
}
