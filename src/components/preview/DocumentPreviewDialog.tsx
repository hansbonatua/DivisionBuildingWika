"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { PDFDocumentLoadingTask, PDFDocumentProxy } from "pdfjs-dist";
import ImagePageView from "./ImagePageView";
import OfficePageView from "./OfficePageView";
import PdfPageView from "./PdfPageView";
import WatermarkOverlay from "./WatermarkOverlay";
import { loadPdfjs, PDFJS_STANDARD_FONT_DATA_URL } from "./pdfjs";

// Generic, module-agnostic document preview dialog.
//
// The caller supplies an authenticated stream URL (for example
// `/api/regulation/document/<id>/file?preview=1`) and the watermark text. This
// component never builds an API path itself, so Berkas, Regulation and Template
// & Form can reuse it without touching their own routes.

export type PreviewFileType =
  | "pdf"
  | "image"
  | "word"
  | "excel"
  | "ppt"
  | "unsupported";

type DocumentPreviewDialogProps = {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  fileUrl: string;
  fileType: PreviewFileType;
  watermarkText: string;
};

const LOAD_ERROR_FALLBACK =
  "Gagal memuat dokumen. Periksa koneksi lalu coba lagi.";

function loadErrorMessage(status: number): string {
  if (status === 401) return "Sesi Anda berakhir. Silakan masuk kembali.";
  if (status === 403) return "Anda tidak memiliki akses ke dokumen ini.";
  if (status === 404) return "Dokumen tidak ditemukan.";
  return LOAD_ERROR_FALLBACK;
}

/**
 * Loads the PDF once and renders one page at a time. It is mounted only while
 * the dialog is open, so closing the dialog discards the document and the
 * worker task.
 */
function PdfPreview({
  fileUrl,
  viewerRef,
}: {
  fileUrl: string;
  viewerRef: React.RefObject<HTMLDivElement | null>;
}) {
  const loadingTaskRef = useRef<PDFDocumentLoadingTask | null>(null);
  const [pdfDocument, setPdfDocument] = useState<PDFDocumentProxy | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadDocument(): Promise<void> {
      try {
        const response = await fetch(fileUrl, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(loadErrorMessage(response.status));
        }
        const bytes = await response.arrayBuffer();
        const pdfjs = await loadPdfjs();
        const loadingTask = pdfjs.getDocument({
          data: new Uint8Array(bytes),
          standardFontDataUrl: PDFJS_STANDARD_FONT_DATA_URL,
          wasmUrl: "/pdfjs/wasm/",
          iccUrl: "/pdfjs/iccs/",
        });
        loadingTaskRef.current = loadingTask;
        const loaded = await loadingTask.promise;
        if (!active) {
          await loadingTask.destroy();
          return;
        }
        setPdfDocument(loaded);
      } catch (loadError) {
        if (!active || controller.signal.aborted) return;
        setError(
          loadError instanceof Error ? loadError.message : LOAD_ERROR_FALLBACK,
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadDocument();
    return () => {
      active = false;
      controller.abort();
      void loadingTaskRef.current?.destroy();
      loadingTaskRef.current = null;
    };
  }, [fileUrl]);

  function goToPage(nextPage: number): void {
    if (!pdfDocument) return;
    const next = Math.min(Math.max(1, nextPage), pdfDocument.numPages);
    setCurrentPage(next);
    viewerRef.current?.scrollTo({ top: 0, behavior: "auto" });
  }

  if (loading) {
    return (
      <div className="flex h-full min-h-64 flex-col items-center justify-center gap-3 text-xs font-semibold text-primary/60">
        <span className="h-7 w-7 animate-spin rounded-full border-2 border-secondary/30 border-t-secondary" />
        Memuat dokumen...
      </div>
    );
  }

  if (error || !pdfDocument) {
    return (
      <div className="mx-auto mt-12 max-w-md rounded-xl border border-red-200 bg-white p-5 text-center">
        <p className="text-sm font-bold text-red-700">
          Dokumen tidak dapat ditampilkan
        </p>
        <p className="mt-1 text-xs leading-relaxed text-primary/60">
          {error ?? LOAD_ERROR_FALLBACK}
        </p>
      </div>
    );
  }

  const activePage = Math.min(currentPage, pdfDocument.numPages);

  return (
    <div className="space-y-4">
      <div className="mx-auto flex max-w-[960px] items-center justify-between gap-3 rounded-xl border border-outline bg-white px-3 py-2 shadow-sm">
        <button
          type="button"
          onClick={() => goToPage(activePage - 1)}
          disabled={activePage <= 1}
          aria-label="Halaman sebelumnya"
          className="rounded-lg border border-outline bg-white px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Sebelumnya
        </button>
        <span aria-live="polite" className="text-xs font-semibold text-primary/70">
          Halaman {activePage} dari {pdfDocument.numPages}
        </span>
        <button
          type="button"
          onClick={() => goToPage(activePage + 1)}
          disabled={activePage >= pdfDocument.numPages}
          aria-label="Halaman berikutnya"
          className="rounded-lg border border-outline bg-white px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Berikutnya
        </button>
      </div>
      <PdfPageView
        key={activePage}
        document={pdfDocument}
        pageNumber={activePage}
      />
    </div>
  );
}

export default function DocumentPreviewDialog({
  isOpen,
  onClose,
  title,
  fileUrl,
  fileType,
  watermarkText,
}: DocumentPreviewDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const viewerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const previousFocus =
      window.document.activeElement instanceof HTMLElement
        ? window.document.activeElement
        : null;
    const previousOverflow = window.document.body.style.overflow;
    window.document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      window.document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    }
    window.document.addEventListener("keydown", handleKeyDown);
    return () => window.document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  function handleTab(event: React.KeyboardEvent<HTMLDivElement>): void {
    if (event.key !== "Tab") return;
    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
    );
    if (!focusable || focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && window.document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && window.document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={handleTab}
        className="flex h-[100dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:h-[92dvh] sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-outline bg-background/70 px-5 py-4">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wide text-secondary">
              Pratinjau Dokumen · View Only
            </p>
            <h2
              id={titleId}
              className="mt-1 truncate text-lg font-bold text-primary"
            >
              {title}
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau"
            className="rounded-lg p-2 text-primary/50 transition-colors hover:bg-white hover:text-primary"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        <div className="relative min-h-0 flex-1">
          <div
            ref={viewerRef}
            className="h-full overflow-y-auto bg-slate-100 px-3 py-4 sm:px-6"
          >
            {fileType === "pdf" ? (
              <PdfPreview fileUrl={fileUrl} viewerRef={viewerRef} />
            ) : fileType === "image" ? (
              <div className="flex min-h-full items-center justify-center">
                <ImagePageView fileUrl={fileUrl} alt={title} />
              </div>
            ) : fileType === "unsupported" ? (
              <div className="mx-auto mt-12 max-w-md rounded-xl border border-outline bg-white p-5 text-center">
                <p className="text-sm font-bold text-primary">
                  Preview tidak tersedia
                </p>
                <p className="mt-1 text-xs leading-relaxed text-primary/60">
                  Preview tidak didukung untuk format ini, silakan unduh.
                </p>
              </div>
            ) : (
              <OfficePageView
                key={`${fileType}:${fileUrl}`}
                fileUrl={fileUrl}
                fileType={fileType}
              />
            )}
          </div>
          <WatermarkOverlay text={watermarkText} />
        </div>

        <div className="border-t border-outline bg-white px-5 py-3 text-center text-[11px] font-medium text-primary/50">
          Dokumen ini hanya dapat dilihat dan sudah diberi watermark.
        </div>
      </div>
    </div>
  );
}
