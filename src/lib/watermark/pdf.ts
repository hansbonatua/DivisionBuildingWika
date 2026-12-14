import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";

// Client-safe PDF watermark.
//
// This module imports ONLY pdf-lib: no node:fs, no node:path, no database and
// no storage SDK. The same function therefore runs on the server (Berkas
// download) and in the browser (preview overlay fallback).
//
// The watermark text is a parameter, not a hard-coded NIP, so other modules can
// stamp their own label (for example "NIP: 198001" or "RAHASIA").

const WATERMARK_GRAY = rgb(0.5, 0.5, 0.5);
const WATERMARK_ANGLE = Math.PI / 4;
const WATERMARK_MIN_SIZE = 36;
const WATERMARK_MAX_SIZE = 64;
const WATERMARK_SIZE_RATIO = 0.08;
const WATERMARK_OPACITY = 0.3;

/**
 * Standard PDF fonts use WinAnsi. Replacing unsupported code points avoids
 * pdf-lib throwing on emoji/control characters while preserving Latin text.
 */
export function pdfSafeText(value: string): string {
  return value
    .replace(/\s+/g, " ")
    .replace(/[^\x20-\x7e\xa0-\xff]/g, "?")
    .trim();
}

/**
 * Adds a centered diagonal watermark to every page of a PDF.
 *
 * The result is returned in memory; nothing is persisted. An empty or
 * whitespace-only text is rejected so a page can never be stamped blank.
 */
export async function applyWatermark(
  pdfBytes: Uint8Array,
  text: string,
): Promise<Uint8Array> {
  const normalizedText = pdfSafeText(text);
  if (!normalizedText) {
    throw new Error("Watermark text is required");
  }

  const doc = await PDFDocument.load(pdfBytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);

  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    const size = Math.max(
      WATERMARK_MIN_SIZE,
      Math.min(
        WATERMARK_MAX_SIZE,
        Math.min(width, height) * WATERMARK_SIZE_RATIO,
      ),
    );
    const textWidth = font.widthOfTextAtSize(normalizedText, size);
    const textHeight = font.heightAtSize(size);
    const cosine = Math.cos(WATERMARK_ANGLE);
    const sine = Math.sin(WATERMARK_ANGLE);
    const centerX = width / 2;
    const centerY = height / 2;

    // drawText() rotates around the text origin, not its center. Shift the
    // origin so the rotated text's center lands on the page center.
    const x = centerX - (textWidth / 2) * cosine + (textHeight / 2) * sine;
    const y = centerY - (textWidth / 2) * sine - (textHeight / 2) * cosine;

    page.drawText(normalizedText, {
      x,
      y,
      size,
      font,
      color: WATERMARK_GRAY,
      opacity: WATERMARK_OPACITY,
      rotate: degrees(45),
    });
  }

  return doc.save({ useObjectStreams: true });
}
