"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { canManageTemplateForm } from "@/lib/template-form/access";
import { templateFormFileKind } from "@/lib/template-form/file-meta";
import DocumentPreviewDialog from "@/components/preview/DocumentPreviewDialog";
import {
  previewFileTypeFromFileName,
  previewWatermarkText,
} from "@/components/preview/file-type";
import TemplateFormFileBadge from "./TemplateFormFileBadge";

type TemplateFormApiItem = {
  id: string;
  name: string;
  sourceType?: string | null;
  fileUrl: string | null;
  fileName?: string | null;
  fileMimeType?: string | null;
  fileSizeBytes?: number | null;
  uploaderPic?: { id?: string; name?: string } | null;
};

const EMPTY_VALUE = "\u2014";

const headerCell =
  "whitespace-nowrap border-b border-outline bg-background px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wide text-primary/60";

const bodyCell =
  "border-b border-outline/50 px-4 py-3 align-top text-xs text-primary/80";

const skeletonRows = ["first", "second", "third", "fourth"];

function safeHttpUrl(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }
  const trimmed = value.trim();
  try {
    const url = new URL(trimmed);
    return url.protocol === "http:" || url.protocol === "https:" ? trimmed : null;
  } catch {
    return null;
  }
}

function displayText(value: string | null | undefined): string {
  return typeof value === "string" && value.trim() !== "" ? value : EMPTY_VALUE;
}

function TableSkeleton() {
  return (
    <>
      {skeletonRows.map((row) => (
        <tr key={row} className="border-b border-outline/40">
          <td className="px-4 py-4">
            <div className="h-3 w-6 animate-pulse rounded bg-slate-100" />
          </td>
          <td className="px-4 py-4">
            <div className="h-3 w-48 animate-pulse rounded bg-slate-100" />
          </td>
          <td className="px-4 py-4">
            <div className="h-3 w-28 animate-pulse rounded bg-slate-100" />
          </td>
          <td className="px-4 py-4">
            <div className="h-3 w-36 animate-pulse rounded bg-slate-100" />
          </td>
          <td className="px-4 py-4">
            <div className="ml-auto h-3 w-24 animate-pulse rounded bg-slate-100" />
          </td>
        </tr>
      ))}
    </>
  );
}

export default function TemplateFormTable({
  currentUserRole,
  nip,
}: {
  currentUserRole: string;
  nip: string;
}) {
  const [rows, setRows] = useState<TemplateFormApiItem[]>([]);
  const [previewItem, setPreviewItem] = useState<TemplateFormApiItem | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [q, setQ] = useState("");
  const canManage = canManageTemplateForm(currentUserRole);
  const hasSearch = q !== "" || searchInput !== "";

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQ(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadRows(): Promise<void> {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (q) params.set("q", q);
        const query = params.toString();
        const url = query
          ? `/api/template-form?${query}`
          : "/api/template-form";
        const response = await fetch(url, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (response.status === 401 || response.status === 403) {
          throw new Error("UNAUTHORIZED");
        }
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const body = (await response.json()) as { data?: unknown };
        if (!Array.isArray(body.data)) {
          throw new Error("INVALID_RESPONSE");
        }
        if (active) {
          setRows(body.data as TemplateFormApiItem[]);
        }
      } catch (err) {
        if (!active || controller.signal.aborted) {
          return;
        }
        setError(
          err instanceof Error && err.message === "UNAUTHORIZED"
            ? "Anda tidak memiliki akses ke Template & Form."
            : "Gagal memuat Template & Form.",
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadRows();

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadToken, q]);

  async function handleDelete(item: TemplateFormApiItem): Promise<void> {
    if (deletingId !== null) {
      return;
    }
    const confirmed = window.confirm(
      `Hapus "${item.name}"? Tindakan ini tidak dapat dibatalkan.`,
    );
    if (!confirmed) {
      return;
    }

    setDeleteError(null);
    setDeletingId(item.id);
    try {
      const response = await fetch(`/api/template-form/${item.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        let message = "Gagal menghapus Template & Form.";
        if (response.status === 404) {
          message = "Template & Form tidak ditemukan.";
        } else if (response.status === 401 || response.status === 403) {
          message =
            "Anda tidak memiliki akses untuk menghapus Template & Form.";
        } else if (response.status === 400 || response.status === 409) {
          const body = (await response.json().catch(() => null)) as {
            error?: { message?: string };
          } | null;
          if (body?.error?.message) {
            message = body.error.message;
          }
        }
        throw new Error(message);
      }
      setReloadToken((value) => value + 1);
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Gagal menghapus Template & Form.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-outline pb-4 lg:flex-row lg:items-center">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <span className="rounded border border-blue-200 bg-blue-100 px-2 py-0.5 text-[11px] font-bold uppercase text-secondary">
              Core Enterprise
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-primary">
            Template &amp; Form
          </h1>
          <p className="max-w-3xl text-base text-primary/70">
            Daftar template dan form yang digunakan pada WIBEX Building Division.
          </p>
        </div>
        {canManage ? (
          <Link
            href="/dashboard/template-form/new"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-xs font-bold text-white shadow-md transition-all duration-150 hover:bg-secondary"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h14" />
              <path d="M12 5v14" />
            </svg>
            <span>Tambah Template/Form</span>
          </Link>
        ) : null}
      </div>

      {deleteError ? (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700"
        >
          {deleteError}
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-outline bg-surface p-8 text-center shadow-sm"
        >
          <p className="text-sm font-bold text-primary">{error}</p>
          <p className="mt-1 text-xs text-primary/60">
            Periksa koneksi lalu coba kembali.
          </p>
          <button
            type="button"
            onClick={() => setReloadToken((value) => value + 1)}
            className="mt-4 rounded-lg bg-primary px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-secondary"
          >
            Coba Lagi
          </button>
        </div>
      ) : (
        <section
          aria-label="Daftar Template & Form"
          aria-busy={loading}
          className="overflow-hidden rounded-lg border border-outline bg-surface shadow-sm"
        >
          <div className="flex flex-col gap-1 border-b border-outline px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-bold text-primary">
                Daftar Template &amp; Form
              </h2>
              <p className="mt-0.5 text-xs text-primary/50">
                Template dan form yang dapat diakses oleh seluruh tim.
              </p>
            </div>
            {!loading ? (
              <span className="text-xs font-semibold text-primary/60">
                {rows.length} template/form
              </span>
            ) : null}
          </div>

          <div className="border-b border-outline p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="min-w-0 flex-1">
                <label
                  htmlFor="templateFormSearch"
                  className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-primary/50"
                >
                  Cari Nama
                </label>
                <div className="relative">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.3-4.3" />
                  </svg>
                  <input
                    id="templateFormSearch"
                    type="text"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    placeholder="Cari nama template/form..."
                    aria-label="Cari nama template atau form"
                    className="h-10 w-full rounded-lg border border-outline/60 bg-white pl-9 pr-3.5 text-xs font-semibold text-primary placeholder:text-primary/40 focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/20"
                  />
                </div>
              </div>
              {hasSearch ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setQ("");
                  }}
                  className="h-10 shrink-0 rounded-lg border border-outline bg-white px-4 text-xs font-bold text-primary transition-colors hover:bg-background"
                >
                  Reset
                </button>
              ) : null}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse text-xs">
              <thead>
                <tr>
                  <th scope="col" className={`${headerCell} w-16`}>
                    No
                  </th>
                  <th scope="col" className={headerCell}>
                    Nama Template / Form
                  </th>
                  <th scope="col" className={headerCell}>
                    File Template / Form
                  </th>
                  <th scope="col" className={headerCell}>
                    Pengupload PIC
                  </th>
                  <th scope="col" className={`${headerCell} text-right`}>
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <TableSkeleton />
                ) : rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-10 text-center text-xs font-medium text-primary/60"
                    >
                      {q !== "" ? (
                        <>
                          <p className="text-sm font-medium text-primary/70">
                            Tidak ada hasil.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setSearchInput("");
                              setQ("");
                            }}
                            className="mt-3 rounded-lg border border-outline bg-white px-4 py-2 text-xs font-bold text-primary transition-colors hover:bg-background"
                          >
                            Reset
                          </button>
                        </>
                      ) : (
                        <>
                          <p className="text-sm font-medium text-primary/70">
                            Belum ada Template &amp; Form.
                          </p>
                          {canManage ? (
                            <p className="mt-1 text-xs text-primary/50">
                              Tambahkan Template &amp; Form untuk mulai mengisi
                              daftar.
                            </p>
                          ) : null}
                        </>
                      )}
                    </td>
                  </tr>
                ) : (
                  rows.map((item, index) => {
                    const fileUrl = safeHttpUrl(item.fileUrl);
                    const uploadedFileName =
                      typeof item.fileName === "string" &&
                      item.fileName.trim() !== ""
                        ? item.fileName
                        : null;
                    // Legacy rows created before sourceType existed are still
                    // classified by their actual payload.
                    const isUpload =
                      item.sourceType === "upload" ||
                      (item.sourceType !== "link" &&
                        uploadedFileName !== null &&
                        fileUrl === null);
                    const picName = item.uploaderPic?.name;
                    return (
                      <tr
                        key={item.id}
                        className="transition-colors hover:bg-background/60"
                      >
                        <td
                          className={`${bodyCell} tabular-nums text-primary/50`}
                        >
                          {index + 1}
                        </td>
                        <td
                          className={`${bodyCell} min-w-64 font-semibold text-primary`}
                        >
                          {displayText(item.name)}
                        </td>
                        <td className={`${bodyCell} min-w-56`}>
                          {isUpload && uploadedFileName ? (
                            <div className="flex flex-col items-start gap-1.5">
                              <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                                <TemplateFormFileBadge
                                  kind={templateFormFileKind(uploadedFileName)}
                                />
                                <span
                                  className="min-w-0 break-all font-semibold text-primary"
                                  title={uploadedFileName}
                                >
                                  {uploadedFileName}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setPreviewItem(item)}
                                  aria-label={`Preview ${item.name}`}
                                  title={`Preview ${uploadedFileName}`}
                                  className="inline-flex items-center gap-1.5 rounded border border-outline/50 px-2.5 py-1 text-[11px] font-bold text-secondary transition-colors hover:bg-secondary hover:text-white"
                                >
                                  <span>Preview</span>
                                  <svg
                                    width="12"
                                    height="12"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                  >
                                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                                    <circle cx="12" cy="12" r="3" />
                                  </svg>
                                </button>
                                <a
                                  href={`/api/template-form/${item.id}/file`}
                                  className="inline-flex items-center gap-1.5 rounded border border-outline/50 px-2.5 py-1 text-[11px] font-bold text-secondary transition-colors hover:bg-secondary hover:text-white"
                                >
                                  <span>Unduh</span>
                                  <svg
                                    width="12"
                                    height="12"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                  >
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                    <path d="m7 10 5 5 5-5" />
                                    <path d="M12 15V3" />
                                  </svg>
                                </a>
                              </div>
                            </div>
                          ) : fileUrl ? (
                            <div className="flex flex-col items-start gap-1.5">
                              <TemplateFormFileBadge kind="link" />
                              <a
                                href={fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded border border-outline/50 px-2.5 py-1 text-[11px] font-bold text-secondary transition-colors hover:bg-secondary hover:text-white"
                              >
                                <span>Buka Link</span>
                                <svg
                                  width="12"
                                  height="12"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  aria-hidden="true"
                                >
                                  <path d="M15 3h6v6" />
                                  <path d="M10 14 21 3" />
                                  <path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5" />
                                </svg>
                              </a>
                            </div>
                          ) : (
                            <span className="text-primary/40">{EMPTY_VALUE}</span>
                          )}
                        </td>
                        <td className={`${bodyCell} min-w-48`}>
                          {displayText(picName)}
                        </td>
                        <td
                          className={`${bodyCell} min-w-40 whitespace-nowrap text-right`}
                        >
                          {canManage ? (
                            <>
                              <Link
                                href={`/dashboard/template-form/${item.id}/edit`}
                                className="rounded px-2.5 py-1 text-xs font-bold text-secondary hover:bg-blue-50"
                              >
                                Edit
                              </Link>
                              <button
                                type="button"
                                disabled={deletingId !== null}
                                onClick={() => void handleDelete(item)}
                                title={`Hapus ${item.name}`}
                                className="rounded px-2.5 py-1 text-xs font-bold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                {deletingId === item.id
                                  ? "Menghapus..."
                                  : "Hapus"}
                              </button>
                            </>
                          ) : (
                            <span className="text-primary/40">{EMPTY_VALUE}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {previewItem ? (
        <DocumentPreviewDialog
          isOpen
          onClose={() => setPreviewItem(null)}
          title={previewItem.name}
          fileUrl={`/api/template-form/${previewItem.id}/file?preview=1`}
          fileType={previewFileTypeFromFileName(previewItem.fileName)}
          watermarkText={previewWatermarkText(nip)}
        />
      ) : null}
    </div>
  );
}
