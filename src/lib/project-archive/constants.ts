// Domain constants for Project Archive.
// Pure and dependency-free so Zod, the API and the database CHECK constraints
// (kept in sync manually, as in the other modules) share the same bounds.

export const PROJECT_ARCHIVE_PAGE_SIZE = 24;
export const ARCHIVE_MIN_YEAR = 2000;
export const ARCHIVE_MAX_YEAR = 2100;
