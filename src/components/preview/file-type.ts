import type { PreviewFileType } from "./DocumentPreviewDialog";

// Shared mapping from a stored file name to the preview mode of
// DocumentPreviewDialog. Legacy .doc and archives stay "unsupported" so the
// dialog shows the download message instead of a failed parse.

export function previewFileTypeFromFileName(
  fileName: string | null | undefined,
): PreviewFileType {
  if (typeof fileName !== "string") return "unsupported";
  const trimmed = fileName.trim().toLowerCase();
  const lastDot = trimmed.lastIndexOf(".");
  const extension = lastDot > 0 ? trimmed.slice(lastDot) : "";
  switch (extension) {
    case ".pdf":
      return "pdf";
    case ".png":
    case ".jpg":
    case ".jpeg":
    case ".webp":
    case ".gif":
      return "image";
    case ".docx":
      return "word";
    case ".xls":
    case ".xlsx":
      return "excel";
    case ".ppt":
    case ".pptx":
      return "ppt";
    default:
      return "unsupported";
  }
}

/** Watermark label sent to the overlay. Falls back to a dash without a NIP. */
export function previewWatermarkText(nip: string): string {
  const trimmed = nip.trim();
  return trimmed ? `NIP: ${trimmed}` : "NIP: -";
}
