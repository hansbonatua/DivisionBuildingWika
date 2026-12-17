// Domain constants for Stakeholder.
// Pure and dependency-free so Zod, the API and the database CHECK constraints
// (kept in sync manually, as in the other modules) share the same bounds.

export const STAKEHOLDER_PAGE_SIZE = 10;

export const STAKEHOLDER_TYPES = [
  "Tenaga Ahli",
  "Konsultan",
  "BIM Modeller",
] as const;

export type StakeholderType = (typeof STAKEHOLDER_TYPES)[number];

export const STAKEHOLDER_CATEGORIES = [
  "Struktur",
  "MEP",
  "Arsitektur",
  "Geotech",
  "Other",
] as const;

export type StakeholderCategory = (typeof STAKEHOLDER_CATEGORIES)[number];
