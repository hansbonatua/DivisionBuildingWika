// Shared client-side types for Project Gallery. API payloads are validated
// before they reach React state, like the other dashboard modules.

export type ProjectGalleryItem = {
  id: string;
  name: string;
  link: string;
  created_at: string;
  updated_at: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

export function isProjectGalleryItem(
  value: unknown,
): value is ProjectGalleryItem {
  if (!isRecord(value)) return false;
  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.name) &&
    isNonEmptyString(value.link) &&
    typeof value.created_at === "string" &&
    typeof value.updated_at === "string"
  );
}
