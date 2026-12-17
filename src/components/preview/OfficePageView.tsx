"use client";

import { useEffect, useRef, useState } from "react";
import type { Presentation } from "@web-ppt/core";

// Office preview adapter.
//
// Every parser is loaded with a dynamic import inside the effect, so the first
// page load never pays for docx-preview, SheetJS or Web-PPT. The file is fetched
// once as bytes and parsed in the browser; nothing is uploaded.
//
// A 5 MB ceiling keeps a large deck or workbook from freezing the tab.

const MAX_PREVIEW_BYTES = 50 * 1024 * 1024;

const TOO_LARGE_MESSAGE =
  "File terlalu besar untuk di-preview, silakan unduh.";
const UNSUPPORTED_MESSAGE =
  "Preview tidak didukung untuk format ini, silakan unduh.";
const CORRUPT_MESSAGE =
  "File tidak dapat dibaca. File mungkin rusak atau dilindungi kata sandi.";
const LOAD_ERROR_MESSAGE =
  "Gagal memuat file. Periksa koneksi lalu coba lagi.";

export type OfficeFileType = "word" | "excel" | "ppt";

type PreviewStatus = "loading" | "ready" | "too-large" | "unsupported" | "error";

function isZipArchive(bytes: Uint8Array): boolean {
  // .docx is a ZIP container; the legacy .doc is a CFB file and cannot be
  // parsed by docx-preview.
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    (bytes[2] === 0x03 || bytes[2] === 0x05 || bytes[2] === 0x07)
  );
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function loadErrorMessage(status: number): string {
  if (status === 401) return "Sesi Anda berakhir. Silakan masuk kembali.";
  if (status === 403) return "Anda tidak memiliki akses ke dokumen ini.";
  if (status === 404) return "Dokumen tidak ditemukan.";
  return LOAD_ERROR_MESSAGE;
}

function StatusCard({
  title,
  message,
  loading = false,
}: {
  title: string;
  message: string;
  loading?: boolean;
}) {
  return (
    <div className="mx-auto mt-12 max-w-md rounded-xl border border-outline bg-white p-5 text-center">
      {loading ? (
        <span className="mx-auto mb-3 block h-7 w-7 animate-spin rounded-full border-2 border-secondary/30 border-t-secondary" />
      ) : null}
      <p className="text-sm font-bold text-primary">{title}</p>
      <p className="mt-1 text-xs leading-relaxed text-primary/60">{message}</p>
    </div>
  );
}

export default function OfficePageView({
  fileUrl,
  fileType,
}: {
  fileUrl: string;
  fileType: OfficeFileType;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const presentationRef = useRef<Presentation | null>(null);
  const [status, setStatus] = useState<PreviewStatus>("loading");
  const [message, setMessage] = useState<string>(LOAD_ERROR_MESSAGE);
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const container = containerRef.current;

    async function renderOfficeFile(): Promise<void> {
      try {
        const response = await fetch(fileUrl, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(loadErrorMessage(response.status));
        }

        const declaredSize = Number(response.headers.get("content-length"));
        if (Number.isFinite(declaredSize) && declaredSize > MAX_PREVIEW_BYTES) {
          if (!cancelled) setStatus("too-large");
          return;
        }

        const bytes = new Uint8Array(await response.arrayBuffer());
        if (cancelled) return;
        if (bytes.byteLength > MAX_PREVIEW_BYTES) {
          setStatus("too-large");
          return;
        }

        if (fileType === "word") {
          if (!isZipArchive(bytes)) {
            setStatus("unsupported");
            return;
          }
          const { renderAsync } = await import("docx-preview");
          if (cancelled || !container) return;
          container.replaceChildren();
          await renderAsync(bytes, container, undefined, {
            inWrapper: true,
            breakPages: true,
            useBase64URL: true,
            ignoreWidth: false,
            ignoreHeight: false,
            className: "docx-preview",
          });
          if (!cancelled) setStatus("ready");
          return;
        }

        if (fileType === "excel") {
          const XLSX = await import("xlsx");
          const workbook = XLSX.read(bytes, { type: "array" });
          const sections = workbook.SheetNames.map((name) => {
            const sheet = workbook.Sheets[name];
            if (!sheet) return "";
            return [
              `<section class="mb-6">`,
              `<h3 class="mb-2 text-xs font-bold uppercase tracking-wide text-primary/60">${escapeHtml(name)}</h3>`,
              XLSX.utils.sheet_to_html(sheet),
              `</section>`,
            ].join("");
          });
          if (cancelled) return;
          setHtml(sections.join(""));
          setStatus("ready");
          return;
        }

        const { parse, renderSlideToSvg } = await import("@web-ppt/core");
        const presentation = await parse(bytes);
        if (cancelled) {
          presentation.dispose?.();
          return;
        }
        presentationRef.current = presentation;
        const slide = presentation.slides[0];
        if (!slide) {
          setMessage("Presentasi tidak memiliki slide.");
          setStatus("error");
          return;
        }
        setHtml(renderSlideToSvg(presentation, slide));
        setStatus("ready");
      } catch (error) {
        if (cancelled || controller.signal.aborted) return;
        const name = error instanceof Error ? error.name : "";
        setMessage(
          name === "PasswordRequiredError" || name === "WrongPasswordError"
            ? "File dilindungi kata sandi dan tidak dapat di-preview."
            : error instanceof Error && error.message === LOAD_ERROR_MESSAGE
              ? LOAD_ERROR_MESSAGE
              : CORRUPT_MESSAGE,
        );
        setStatus("error");
      }
    }

    void renderOfficeFile();
    return () => {
      cancelled = true;
      controller.abort();
      presentationRef.current?.dispose?.();
      presentationRef.current = null;
      container?.replaceChildren();
    };
  }, [fileUrl, fileType]);

  return (
    <div className="mx-auto w-full max-w-[960px]">
      {status === "loading" ? (
        <StatusCard
          title="Memuat dokumen..."
          message="Menyiapkan pratinjau di perangkat Anda."
          loading
        />
      ) : null}
      {status === "too-large" ? (
        <StatusCard
          title="File terlalu besar"
          message={`${TOO_LARGE_MESSAGE} Batas pratinjau adalah 50 MB.`}
        />
      ) : null}
      {status === "unsupported" ? (
        <StatusCard title="Preview tidak tersedia" message={UNSUPPORTED_MESSAGE} />
      ) : null}
      {status === "error" ? (
        <StatusCard title="Dokumen tidak dapat ditampilkan" message={message} />
      ) : null}

      <div
        ref={containerRef}
        className={status === "ready" ? "overflow-x-auto" : "hidden"}
      />

      {html ? (
        <div
          className="overflow-x-auto rounded-lg border border-slate-200 bg-white p-3 [&_svg]:h-auto [&_svg]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-slate-300 [&_td]:px-2 [&_td]:py-1 [&_td]:text-xs [&_th]:border [&_th]:border-slate-300 [&_th]:bg-slate-100 [&_th]:px-2 [&_th]:py-1 [&_th]:text-xs"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : null}
    </div>
  );
}
