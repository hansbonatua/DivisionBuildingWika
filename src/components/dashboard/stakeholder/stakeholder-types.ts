// Shared client-side types for Stakeholder. API payloads are validated before
// they reach React state, like the other dashboard modules.

import type { StakeholderType } from "@/lib/stakeholder/constants";

export type StakeholderItem = {
  id: string;
  name: string;
  type: string;
  contact_person: string;
  portfolio_url: string;
  created_at: string;
  updated_at: string;
};

export type StakeholderListResponse = {
  data: StakeholderItem[];
  meta: {
    total: number;
    page: number;
    page_size: number;
  };
};

export const STAKEHOLDER_TYPE_BADGE_CLASS: Record<StakeholderType, string> = {
  "Tenaga Ahli": "border-sky-200 bg-sky-50 text-sky-700",
  Konsultan: "border-emerald-200 bg-emerald-50 text-emerald-700",
  "BIM Modeller": "border-violet-200 bg-violet-50 text-violet-700",
};

const STAKEHOLDER_TYPE_BADGE_FALLBACK =
  "border-slate-200 bg-slate-50 text-slate-700";

export function stakeholderTypeBadgeClass(type: string): string {
  return type in STAKEHOLDER_TYPE_BADGE_CLASS
    ? STAKEHOLDER_TYPE_BADGE_CLASS[type as StakeholderType]
    : STAKEHOLDER_TYPE_BADGE_FALLBACK;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

export function isStakeholderItem(value: unknown): value is StakeholderItem {
  if (!isRecord(value)) return false;
  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.name) &&
    isNonEmptyString(value.type) &&
    typeof value.contact_person === "string" &&
    value.contact_person.trim() !== "" &&
    typeof value.portfolio_url === "string" &&
    value.portfolio_url.trim() !== "" &&
    typeof value.created_at === "string" &&
    typeof value.updated_at === "string"
  );
}
