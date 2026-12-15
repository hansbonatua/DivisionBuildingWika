// Pure Google Drive URL helpers for Project Archive. No I/O, no network.

const GOOGLE_DRIVE_HOSTS = new Set(["drive.google.com", "docs.google.com"]);
const DRIVE_FILE_ID_RE = /^[A-Za-z0-9_-]+$/;
const DRIVE_PATH_RE =
  /^\/(?:file|document|spreadsheets|presentation)\/d\/([A-Za-z0-9_-]+)(?:\/|$)/;

/** True only for https URLs on drive.google.com or docs.google.com. */
export function isGoogleDriveUrl(url: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  return (
    parsed.protocol === "https:" &&
    GOOGLE_DRIVE_HOSTS.has(parsed.hostname.toLowerCase())
  );
}

/**
 * Extracts the Drive file id from the supported URL shapes:
 *   /file/d/<ID>/..., /document/d/<ID>/..., /spreadsheets/d/<ID>/...,
 *   /presentation/d/<ID>/..., and /open?id=<ID>.
 */
export function extractDriveFileId(url: string): string | null {
  if (!isGoogleDriveUrl(url)) {
    return null;
  }
  const parsed = new URL(url);

  const pathMatch = parsed.pathname.match(DRIVE_PATH_RE);
  if (pathMatch?.[1]) {
    return pathMatch[1];
  }

  if (parsed.pathname === "/open") {
    const id = parsed.searchParams.get("id");
    if (id && DRIVE_FILE_ID_RE.test(id)) {
      return id;
    }
  }

  return null;
}

/** Builds the thumbnail URL for a Drive file id. */
export function buildDriveThumbnailUrl(fileId: string): string {
  return `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w800`;
}
