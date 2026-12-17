// Shared client-side types for Stakeholder. API payloads are validated before
// they reach React state, like the other dashboard modules.

import type {
  StakeholderCategory,
  StakeholderType,
} from "@/lib/stakeholder/constants";

export type StakeholderItem = {
  id: string;
  name: string;
  type: string;
  contact_person: string;
  portfolio_url: string;
  kategori: string | null;
  kategori_lain: string | null;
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

export const STAKEHOLDER_CATEGORY_BADGE_CLASS: Record<
  StakeholderCategory,
  string
> = {
  Struktur: "border-indigo-200 bg-indigo-50 text-indigo-700",
  MEP: "border-amber-200 bg-amber-50 text-amber-700",
  Arsitektur: "border-rose-200 bg-rose-50 text-rose-700",
  Geotech: "border-teal-200 bg-teal-50 text-teal-700",
  Other: "border-slate-200 bg-slate-50 text-slate-700",
};

const STAKEHOLDER_CATEGORY_BADGE_FALLBACK =
  "border-slate-200 bg-slate-50 text-slate-700";

export function stakeholderCategoryBadgeClass(
  kategori: string | null | undefined,
): string {
  return kategori &&
    Object.prototype.hasOwnProperty.call(
      STAKEHOLDER_CATEGORY_BADGE_CLASS,
      kategori,
    )
    ? STAKEHOLDER_CATEGORY_BADGE_CLASS[kategori as StakeholderCategory]
    : STAKEHOLDER_CATEGORY_BADGE_FALLBACK;
}

/**
 * Text shown in the table Kategori column. `Other` shows its custom value;
 * legacy rows without a kategori show an em dash.
 */
export function stakeholderCategoryDisplay(
  item: Pick<StakeholderItem, "kategori" | "kategori_lain">,
): string {
  if (!item.kategori) {
    return "—";
  }
  if (item.kategori === "Other") {
    return item.kategori_lain?.trim() || "—";
  }
  return item.kategori;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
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
    isNullableString(value.kategori) &&
    isNullableString(value.kategori_lain) &&
    typeof value.created_at === "string" &&
    typeof value.updated_at === "string"
  );
}
