"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  STAKEHOLDER_CATEGORIES,
  STAKEHOLDER_PAGE_SIZE,
  STAKEHOLDER_TYPES,
} from "@/lib/stakeholder/constants";
import { readStakeholderApiError } from "./api-error";
import {
  isStakeholderItem,
  stakeholderCategoryBadgeClass,
  stakeholderCategoryDisplay,
  stakeholderTypeBadgeClass,
  type StakeholderItem,
} from "./stakeholder-types";

const headerCell =
  "whitespace-nowrap border-b border-outline bg-background px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wide text-primary/60";

const bodyCell =
  "border-b border-outline/50 px-4 py-3 align-top text-xs text-primary/80";

const skeletonRows = ["first", "second", "third", "fourth", "fifth"];

function TableSkeleton({ showActions }: { showActions: boolean }) {
  const cells = [6, 40, 20, 20, 32, 16];
  if (showActions) cells.push(20);
  return (
    <>
      {skeletonRows.map((row) => (
        <tr key={row} className="border-b border-outline/40">
          {cells.map((width, index) => (
            <td key={`${row}-${index}`} className="px-4 py-4">
              <div
                className="h-3 animate-pulse rounded bg-slate-100"
                style={{ width: `${width * 2}px` }}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export default function StakeholderTable({ canManage }: { canManage: boolean }) {
  const [rows, setRows] = useState<StakeholderItem[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [q, setQ] = useState("");
  const [kategoriFilter, setKategoriFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(STAKEHOLDER_PAGE_SIZE);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const hasFilter =
    q !== "" ||
    searchInput !== "" ||
    kategoriFilter !== "" ||
    typeFilter !== "";
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const colSpan = canManage ? 7 : 6;

  // Debounce 300 ms: the raw input becomes the server-side `q`.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = searchInput.trim();
      setQ((current) => {
        if (current !== next) {
          setPage(1);
        }
        return next;
      });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    const requestId = `stakeholder-${page}-${reloadToken}-${q}-${kategoriFilter}-${typeFilter}`;
    let active = true;

    async function loadRows(): Promise<void> {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (q) params.set("q", q);
        if (kategoriFilter) params.set("kategori", kategoriFilter);
        if (typeFilter) params.set("type", typeFilter);
        if (page > 1) params.set("page", String(page));
        const query = params.toString();
        const url = query
          ? `/api/stakeholder?${query}`
          : "/api/stakeholder";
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
        const body = (await response.json()) as {
          data?: unknown;
          meta?: { total?: unknown; page?: unknown; page_size?: unknown };
        };
        if (!Array.isArray(body.data)) {
          throw new Error("INVALID_RESPONSE");
        }
        if (!body.data.every(isStakeholderItem)) {
          throw new Error("INVALID_RESPONSE");
        }
        const metaTotal =
          typeof body.meta?.total === "number" && body.meta.total >= 0
            ? body.meta.total
            : body.data.length;
        const metaPageSize =
          typeof body.meta?.page_size === "number" && body.meta.page_size > 0
            ? body.meta.page_size
            : STAKEHOLDER_PAGE_SIZE;
        if (active) {
          void requestId;
          setRows(body.data);
          setTotal(metaTotal);
          setPageSize(metaPageSize);
        }
      } catch (err) {
        if (!active || controller.signal.aborted) {
          return;
        }
        setError(
          err instanceof Error && err.message === "UNAUTHORIZED"
            ? "Anda tidak memiliki akses ke Stakeholder."
            : "Gagal memuat Stakeholder.",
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
  }, [page, reloadToken, q, kategoriFilter, typeFilter]);

  function handleReset(): void {
    setSearchInput("");
    setQ("");
    setKategoriFilter("");
    setTypeFilter("");
    setPage(1);
  }

  function handleKategoriChange(value: string): void {
    setKategoriFilter(value);
    setPage(1);
  }

  function handleTypeChange(value: string): void {
    setTypeFilter(value);
    setPage(1);
  }

  async function handleDelete(item: StakeholderItem): Promise<void> {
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
      const response = await fetch(`/api/stakeholder/${item.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const message = await readStakeholderApiError(
          response,
          "Gagal menghapus Stakeholder.",
        );
        throw new Error(message);
      }
      // Last row of a later page removed: step back one page, which refetches.
      if (rows.length <= 1 && page > 1) {
        setPage(page - 1);
      } else {
        setReloadToken((value) => value + 1);
      }
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Gagal menghapus Stakeholder.",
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
            Stakeholder
          </h1>
          <p className="max-w-3xl text-base text-primary/70">
            Daftar stakeholder Building Division.
          </p>
        </div>
        {canManage ? (
          <Link
            href="/dashboard/stakeholder/new"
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
            <span>Tambah Stakeholder</span>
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
          aria-label="Daftar Stakeholder"
          aria-busy={loading}
          className="overflow-hidden rounded-lg border border-outline bg-surface shadow-sm"
        >
          <div className="flex flex-col gap-1 border-b border-outline px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-bold text-primary">
                Daftar Stakeholder
              </h2>
              <p className="mt-0.5 text-xs text-primary/50">
                Data stakeholder Building Division.
              </p>
            </div>
            {!loading ? (
              <span className="text-xs font-semibold text-primary/60">
                {total} stakeholder
              </span>
            ) : null}
          </div>

          <div className="border-b border-outline p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="min-w-0 flex-1">
                <label
                  htmlFor="stakeholderSearch"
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
                    id="stakeholderSearch"
                    type="text"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    placeholder="Cari nama stakeholder..."
                    aria-label="Cari nama stakeholder"
                    className="h-10 w-full rounded-lg border border-outline/60 bg-white pl-9 pr-3.5 text-xs font-semibold text-primary placeholder:text-primary/40 focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/20"
                  />
                </div>
              </div>
              <div className="w-full sm:w-44">
                <label
                  htmlFor="stakeholderKategoriFilter"
                  className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-primary/50"
                >
                  Kategori
                </label>
                <select
                  id="stakeholderKategoriFilter"
                  value={kategoriFilter}
                  onChange={(event) =>
                    handleKategoriChange(event.target.value)
                  }
                  aria-label="Filter kategori stakeholder"
                  className="h-10 w-full rounded-lg border border-outline/60 bg-white px-3 text-xs font-semibold text-primary focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/20"
                >
                  <option value="">Semua kategori</option>
                  {STAKEHOLDER_CATEGORIES.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
              <div className="w-full sm:w-44">
                <label
                  htmlFor="stakeholderTypeFilter"
                  className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-primary/50"
                >
                  Jenis
                </label>
                <select
                  id="stakeholderTypeFilter"
                  value={typeFilter}
                  onChange={(event) => handleTypeChange(event.target.value)}
                  aria-label="Filter jenis stakeholder"
                  className="h-10 w-full rounded-lg border border-outline/60 bg-white px-3 text-xs font-semibold text-primary focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/20"
                >
                  <option value="">Semua jenis</option>
                  {STAKEHOLDER_TYPES.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
              {hasFilter ? (
                <button
                  type="button"
                  onClick={handleReset}
                  className="h-10 shrink-0 rounded-lg border border-outline bg-white px-4 text-xs font-bold text-primary transition-colors hover:bg-background"
                >
                  Reset
                </button>
              ) : null}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] border-collapse text-xs">
              <thead>
                <tr>
                  <th scope="col" className={`${headerCell} w-16`}>
                    No
                  </th>
                  <th scope="col" className={headerCell}>
                    Nama
                  </th>
                  <th scope="col" className={headerCell}>
                    Kategori
                  </th>
                  <th scope="col" className={headerCell}>
                    Jenis
                  </th>
                  <th scope="col" className={headerCell}>
                    Contact Person
                  </th>
                  <th scope="col" className={headerCell}>
                    Portofolio
                  </th>
                  {canManage ? (
                    <th scope="col" className={`${headerCell} text-right`}>
                      Aksi
                    </th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <TableSkeleton showActions={canManage} />
                ) : rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={colSpan}
                      className="px-4 py-10 text-center text-xs font-medium text-primary/60"
                    >
                      {hasFilter ? (
                        <>
                          <p className="text-sm font-medium text-primary/70">
                            Tidak ada hasil.
                          </p>
                          <button
                            type="button"
                            onClick={handleReset}
                            className="mt-3 rounded-lg border border-outline bg-white px-4 py-2 text-xs font-bold text-primary transition-colors hover:bg-background"
                          >
                            Reset
                          </button>
                        </>
                      ) : (
                        <>
                          <p className="text-sm font-medium text-primary/70">
                            Belum ada Stakeholder.
                          </p>
                          {canManage ? (
                            <p className="mt-1 text-xs text-primary/50">
                              Tambahkan Stakeholder untuk mulai mengisi daftar.
                            </p>
                          ) : null}
                        </>
                      )}
                    </td>
                  </tr>
                ) : (
                  rows.map((item, index) => {
                    const number =
                      (page - 1) * pageSize + index + 1;
                    return (
                      <tr
                        key={item.id}
                        className="transition-colors hover:bg-background/60"
                      >
                        <td
                          className={`${bodyCell} tabular-nums text-primary/50`}
                        >
                          {number}
                        </td>
                        <td
                          className={`${bodyCell} min-w-56 font-semibold text-primary`}
                        >
                          {item.name}
                        </td>
                        <td className={`${bodyCell} whitespace-nowrap`}>
                          {item.kategori ? (
                            <span
                              className={`inline-flex shrink-0 items-center rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${stakeholderCategoryBadgeClass(item.kategori)}`}
                            >
                              {stakeholderCategoryDisplay(item)}
                            </span>
                          ) : (
                            <span className="text-primary/50">—</span>
                          )}
                        </td>
                        <td className={`${bodyCell} whitespace-nowrap`}>
                          <span
                            className={`inline-flex shrink-0 items-center rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${stakeholderTypeBadgeClass(item.type)}`}
                          >
                            {item.type}
                          </span>
                        </td>
                        <td className={`${bodyCell} min-w-56 whitespace-pre-line`}>
                          {item.contact_person}
                        </td>
                        <td className={`${bodyCell} whitespace-nowrap`}>
                          <a
                            href={item.portfolio_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded border border-outline/50 px-2.5 py-1 text-[11px] font-bold text-secondary transition-colors hover:bg-secondary hover:text-white"
                          >
                            <span>Buka link</span>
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
                        </td>
                        {canManage ? (
                          <td
                            className={`${bodyCell} min-w-40 whitespace-nowrap text-right`}
                          >
                            <Link
                              href={`/dashboard/stakeholder/${item.id}/edit`}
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
                          </td>
                        ) : null}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {total > 0 ? (
            <div className="flex flex-col gap-3 border-t border-outline px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs font-semibold text-primary/60">
                Halaman {page} dari {totalPages} · {total} stakeholder
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  className="rounded-lg border border-outline bg-white px-3.5 py-1.5 text-xs font-bold text-primary transition-colors hover:bg-background disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages || loading}
                  onClick={() => setPage((value) => value + 1)}
                  className="rounded-lg border border-outline bg-white px-3.5 py-1.5 text-xs font-bold text-primary transition-colors hover:bg-background disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          ) : null}
        </section>
      )}
    </div>
  );
}
