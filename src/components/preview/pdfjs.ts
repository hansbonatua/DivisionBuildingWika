"use client";

// Shared pdf.js loader for the preview module.
//
// The worker and the standard font files are served from /public/pdfjs, the
// same assets the Berkas viewer uses. Keeping the loader here means the preview
// components do not depend on the Berkas module.

const PDFJS_WORKER_SRC = "/pdfjs/pdf.worker.min.mjs";
export const PDFJS_STANDARD_FONT_DATA_URL = "/pdfjs/standard_fonts/";

type PdfjsModule = typeof import("pdfjs-dist");

let pdfjsPromise: Promise<PdfjsModule> | null = null;

export function loadPdfjs(): Promise<PdfjsModule> {
  pdfjsPromise ??= import("pdfjs-dist").then((pdfjs) => {
    pdfjs.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_SRC;
    return pdfjs;
  });
  return pdfjsPromise;
}
