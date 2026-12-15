// Shared client-side types for Project Archive. API payloads are validated
// before they reach React state, like the other dashboard modules.

export type ProjectArchiveItem = {
  id: string;
  name: string;
  year: number;
  drive_url: string;
  thumbnail_url: string | null;
  created_at: string;
  updated_at: string;
};

export type ProjectArchiveListResponse = {
  data: ProjectArchiveItem[];
  meta: {
    total: number;
    page: number;
    page_size: number;
    available_years: number[];
  };
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

export function isProjectArchiveYear(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 2000 &&
    value <= 2100
  );
}

export function isProjectArchiveItem(
  value: unknown,
): value is ProjectArchiveItem {
  if (!isRecord(value)) return false;
  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.name) &&
    isProjectArchiveYear(value.year) &&
    typeof value.drive_url === "string" &&
    value.drive_url.trim() !== "" &&
    (value.thumbnail_url === null || typeof value.thumbnail_url === "string") &&
    typeof value.created_at === "string" &&
    typeof value.updated_at === "string"
  );
}
