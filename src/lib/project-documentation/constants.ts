// Project Documentation (PDOC) fixed week slots.
//
// Five weeks are application constants, not a database master table. The
// database stores one explicit URL/audit pair per slot, so this array is the
// single source of truth for iteration order in the UI, validation and PDF.
export const PDOC_WEEKS = [1, 2, 3, 4, 5] as const;

// Project status values used by the PDOC project-status filter and DTOs.
// Mirrors the master_projects.status CHECK constraint without importing UI code.
export const PROJECT_DOCUMENTATION_PROJECT_STATUSES = [
  "finish",
  "on_progress",
] as const;

export type ProjectDocumentationProjectStatus =
  (typeof PROJECT_DOCUMENTATION_PROJECT_STATUSES)[number];

export function isProjectDocumentationProjectStatus(
  value: string,
): value is ProjectDocumentationProjectStatus {
  return (
    PROJECT_DOCUMENTATION_PROJECT_STATUSES as readonly string[]
  ).includes(value);
}
