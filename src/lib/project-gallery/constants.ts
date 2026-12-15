// Domain constants for Project Gallery.
// Pure and dependency-free so Zod, the API and the database CHECK constraints
// (kept in sync manually, as in the other modules) share the same bounds.
// No pagination: the list always returns every matching row.

export const GALLERY_NAME_MAX = 200;
export const GALLERY_LINK_MAX = 2000;
