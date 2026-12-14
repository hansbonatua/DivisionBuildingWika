"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";

// Renders one PDF page into a canvas at a capped device pixel ratio.
// The parent owns the document; this component only paints a single page.

const MAX_CSS_WIDTH = 960;
const MAX_PIXEL_RATIO = 2;

export default function PdfPageView({
  document,
  pageNumber,
}: {
  document: PDFDocumentProxy;
  pageNumber: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;

    async function renderPage(): Promise<void> {
      try {
        const page = await document.getPage(pageNumber);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const cssWidth = Math.min(MAX_CSS_WIDTH, baseViewport.width);
        const viewport = page.getViewport({
          scale: cssWidth / baseViewport.width,
        });
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
        canvas.width = Math.floor(viewport.width * ratio);
        canvas.height = Math.floor(viewport.height * ratio);
        canvas.style.aspectRatio = `${viewport.width} / ${viewport.height}`;

        const task = page.render({
          canvas,
          viewport,
          transform: ratio !== 1 ? [ratio, 0, 0, ratio, 0, 0] : undefined,
        });
        renderTask = task;
        await task.promise;
        page.cleanup();
      } catch {
        if (!cancelled) setFailed(true);
      }
    }

    void renderPage();
    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [document, pageNumber]);

  if (failed) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-10 text-center text-xs font-semibold text-red-700">
        Halaman {pageNumber} gagal ditampilkan.
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-label={`Halaman ${pageNumber}`}
      className="mx-auto block h-auto w-full max-w-[960px] rounded-lg border border-slate-200 bg-white shadow-sm"
    />
  );
}
