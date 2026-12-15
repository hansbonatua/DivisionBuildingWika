"use client";

import { useEffect, useState } from "react";
import ProjectArchiveDeleteDialog from "@/components/dashboard/project-archive/ProjectArchiveDeleteDialog";
import ProjectArchiveFormDialog from "@/components/dashboard/project-archive/ProjectArchiveFormDialog";
import {
  isProjectArchiveItem,
  isProjectArchiveYear,
  type ProjectArchiveItem,
} from "@/components/dashboard/project-archive/types";

type DialogState =
  | { mode: "create" }
  | { mode: "edit"; record: ProjectArchiveItem };

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function ProjectArchiveAdminPage({
  canManage,
}: {
  canManage: boolean;
}) {
  const [rows, setRows] = useState<ProjectArchiveItem[]>([]);
  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [q, setQ] = useState("");
  const [year, setYear] = useState("");
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(24);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProjectArchiveItem | null>(
    null,
  );

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function load(): Promise<void> {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ page: String(page) });
        if (q !== "") params.set("q", q);
        if (year !== "") params.set("year", year);
        const response = await fetch(
          `/api/project-archives?${params.toString()}`,
          { signal: controller.signal, cache: "no-store" },
        );
        if (!response.ok) throw new Error("ARCHIVE_FAILED");
        const body = (await response.json()) as {
          data?: unknown;
          meta?: {
            total?: unknown;
            page_size?: unknown;
            available_years?: unknown;
          };
        };
        if (!active) return;
        setRows(
          Array.isArray(body.data)
            ? body.data.filter(isProjectArchiveItem)
            : [],
        );
        setTotal(typeof body.meta?.total === "number" ? body.meta.total : 0);
        setPageSize(
          typeof body.meta?.page_size === "number" && body.meta.page_size > 0
            ? body.meta.page_size
            : 24,
        );
        setAvailableYears(
          Array.isArray(body.meta?.available_years)
            ? body.meta.available_years.filter(isProjectArchiveYear)
            : [],
        );
      } catch {
        if (active && !controller.signal.aborted) {
          setError("Gagal memuat data Project Archive.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [page, reloadToken, q, year]);

  function handleFilterSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setQ(searchInput.trim());
    setPage(1);
  }

  function resetFilters(): void {
    setSearchInput("");
    setQ("");
    setYear("");
    setPage(1);
  }

  function handleSaved(message: string): void {
    setDialog(null);
    setNotice(message);
    setReloadToken((value) => value + 1);
  }

  function handleDeleted(message: string): void {
    setDeleteTarget(null);
    setNotice(message);
    setReloadToken((value) => value + 1);
  }

  const hasFilters = q !== "" || year !== "";
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      <div className="border-b border-outline pb-4">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <span className="rounded border border-blue-200 bg-blue-100 px-2 py-0.5 text-[11px] font-bold uppercase text-secondary">
            Core Enterprise
          </span>
          <span className="text-xs text-primary/50">•</span>
          <span className="text-xs text-primary/50">Project Archive</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-primary">
          Control Archive
        </h1>
        <p className="mt-1 max-w-3xl text-base text-primary/70">
          Kelola daftar arsip proyek dan tautan Google Drive-nya.
        </p>
      </div>

      {notice ? (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="shrink-0 font-bold text-emerald-700 hover:underline"
          >
            Tutup
          </button>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setReloadToken((value) => value + 1)}
            className="rounded border border-red-300 bg-white px-3 py-1.5 font-bold text-red-700 transition-colors hover:bg-red-100"
          >
            Coba Lagi
          </button>
        </div>
      ) : null}

      <section className="rounded-lg border border-outline bg-surface shadow-sm">
        <div className="border-b border-outline p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <form
              onSubmit={handleFilterSubmit}
              className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-end"
            >
              <div className="min-w-0 flex-1">
                <label
                  htmlFor="project-archive-admin-search"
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
                    id="project-archive-admin-search"
                    type="search"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    placeholder="Cari nama arsip..."
                    className="h-10 w-full rounded-lg border border-outline/60 bg-white pl-9 pr-3.5 text-xs font-semibold text-primary placeholder:text-primary/40 focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/20"
                  />
                </div>
              </div>

              <div className="w-full sm:w-56">
                <label
                  htmlFor="project-archive-admin-year"
                  className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-primary/50"
                >
                  Tahun
                </label>
                <select
                  id="project-archive-admin-year"
                  value={year}
                  onChange={(event) => {
                    setYear(event.target.value);
                    setPage(1);
                  }}
                  className="h-10 w-full rounded-lg border border-outline/60 bg-white px-3 text-xs font-semibold text-primary focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/20"
                >
                  <option value="">Semua tahun</option>
                  {availableYears.map((item) => (
                    <option key={item} value={String(item)}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="h-10 shrink-0 rounded-lg border border-outline bg-white px-4 text-xs font-bold text-primary transition-colors hover:bg-background"
              >
                Cari
              </button>

              {hasFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="h-10 shrink-0 rounded-lg border border-outline bg-white px-4 text-xs font-bold text-primary transition-colors hover:bg-background"
                >
                  Reset
                </button>
              ) : null}
            </form>

            {canManage ? (
              <button
                type="button"
                onClick={() => setDialog({ mode: "create" })}
                className="shrink-0 rounded-lg bg-secondary px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-primary"
              >
                + Tambah Arsip
              </button>
            ) : null}
          </div>
        </div>

        {loading ? (
          <div className="space-y-2 p-4">
            {["r1", "r2", "r3", "r4"].map((key) => (
              <div
                key={key}
                className="h-11 w-full animate-pulse rounded-lg bg-slate-100"
              />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-primary/70">
              {hasFilters
                ? "Tidak ada arsip yang cocok dengan filter."
                : "Belum ada arsip proyek."}
            </p>
            {hasFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 rounded-lg border border-outline bg-white px-4 py-2 text-xs font-bold text-primary transition-colors hover:bg-background"
              >
                Reset Filter
              </button>
            ) : canManage ? (
              <button
                type="button"
                onClick={() => setDialog({ mode: "create" })}
                className="mt-3 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-secondary"
              >
                Tambah Arsip Pertama
              </button>
            ) : null}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="bg-background/60 text-[11px] uppercase tracking-wide text-primary/50">
                <tr>
                  <th className="px-4 py-3 font-bold">Nama</th>
                  <th className="px-4 py-3 font-bold">Tahun</th>
                  <th className="px-4 py-3 font-bold">Link</th>
                  <th className="px-4 py-3 font-bold">Diperbarui</th>
                  {canManage ? (
                    <th className="px-4 py-3 text-right font-bold">Aksi</th>
                  ) : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline/60">
                {rows.map((item) => (
                  <tr key={item.id} className="hover:bg-background/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-16 shrink-0 overflow-hidden rounded border border-outline bg-slate-100">
                          {item.thumbnail_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.thumbnail_url}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src="/asset/wibex-icon.png"
                              alt=""
                              className="h-full w-full object-contain p-1.5 opacity-60"
                            />
                          )}
                        </div>
                        <p className="max-w-[320px] truncate font-bold text-primary">
                          {item.name}
                        </p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-secondary">
                        {item.year}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <a
                        href={item.drive_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-secondary hover:underline"
                      >
                        Buka link ↗
                      </a>
                    </td>
                    <td className="px-4 py-3 text-primary/60">
                      {formatDate(item.updated_at)}
                    </td>
                    {canManage ? (
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setDialog({ mode: "edit", record: item })
                            }
                            className="rounded border border-outline bg-white px-3 py-1.5 font-bold text-primary transition-colors hover:bg-background"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            className="rounded border border-red-200 bg-red-50 px-3 py-1.5 font-bold text-red-700 transition-colors hover:bg-red-100"
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && rows.length > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline px-4 py-3 text-xs font-semibold text-primary/60">
            <span>
              Halaman {page} dari {totalPages} · {total} arsip
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                disabled={page <= 1}
                className="rounded-lg border border-outline bg-white px-3 py-1.5 font-bold text-primary transition-colors hover:bg-background disabled:cursor-not-allowed disabled:opacity-40"
              >
                Sebelumnya
              </button>
              <button
                type="button"
                onClick={() =>
                  setPage((value) => Math.min(totalPages, value + 1))
                }
                disabled={page >= totalPages}
                className="rounded-lg border border-outline bg-white px-3 py-1.5 font-bold text-primary transition-colors hover:bg-background disabled:cursor-not-allowed disabled:opacity-40"
              >
                Berikutnya
              </button>
            </div>
          </div>
        ) : null}
      </section>

      {dialog ? (
        <ProjectArchiveFormDialog
          mode={dialog.mode}
          record={dialog.mode === "edit" ? dialog.record : undefined}
          onClose={() => setDialog(null)}
          onSaved={handleSaved}
        />
      ) : null}

      {deleteTarget ? (
        <ProjectArchiveDeleteDialog
          record={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDeleted={handleDeleted}
        />
      ) : null}
    </div>
  );
}
