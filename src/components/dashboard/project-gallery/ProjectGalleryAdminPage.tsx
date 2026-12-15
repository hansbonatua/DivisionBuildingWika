"use client";

import { useEffect, useRef, useState } from "react";
import ProjectGalleryDeleteDialog from "@/components/dashboard/project-gallery/ProjectGalleryDeleteDialog";
import ProjectGalleryFormDialog from "@/components/dashboard/project-gallery/ProjectGalleryFormDialog";
import {
  isProjectGalleryItem,
  type ProjectGalleryItem,
} from "@/components/dashboard/project-gallery/types";

type DialogState =
  | { mode: "create" }
  | { mode: "edit"; record: ProjectGalleryItem };

export default function ProjectGalleryAdminPage({
  canManage,
}: {
  canManage: boolean;
}) {
  const [rows, setRows] = useState<ProjectGalleryItem[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProjectGalleryItem | null>(
    null,
  );
  const requestIdRef = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    const requestId = ++requestIdRef.current;
    let active = true;

    async function load(): Promise<void> {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (q !== "") params.set("q", q);
        const query = params.toString();
        const response = await fetch(
          `/api/project-gallery${query ? `?${query}` : ""}`,
          { signal: controller.signal, cache: "no-store" },
        );
        if (!response.ok) throw new Error("GALLERY_FAILED");
        const body = (await response.json()) as { data?: unknown };
        if (!active || requestId !== requestIdRef.current) return;
        setRows(
          Array.isArray(body.data)
            ? body.data.filter(isProjectGalleryItem)
            : [],
        );
      } catch {
        if (
          active &&
          !controller.signal.aborted &&
          requestId === requestIdRef.current
        ) {
          setError("Gagal memuat data Gallery Project.");
        }
      } finally {
        if (active && requestId === requestIdRef.current) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [q, reloadToken]);

  function handleFilterSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setQ(searchInput.trim());
  }

  function resetSearch(): void {
    setSearchInput("");
    setQ("");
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

  const hasFilters = q !== "" || searchInput !== "";

  return (
    <div className="space-y-6">
      <div className="border-b border-outline pb-4">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <span className="rounded border border-blue-200 bg-blue-100 px-2 py-0.5 text-[11px] font-bold uppercase text-secondary">
            Core Enterprise
          </span>
          <span className="text-xs text-primary/50">•</span>
          <span className="text-xs text-primary/50">Project Documentation</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-primary">
          Gallery Project
        </h1>
        <p className="mt-1 max-w-3xl text-base text-primary/70">
          Daftar cepat dokumentasi gallery proyek.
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
                  htmlFor="project-gallery-admin-search"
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
                    id="project-gallery-admin-search"
                    type="search"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    placeholder="Cari nama proyek..."
                    className="h-10 w-full rounded-lg border border-outline/60 bg-white pl-9 pr-3.5 text-xs font-semibold text-primary placeholder:text-primary/40 focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/20"
                  />
                </div>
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
                  onClick={resetSearch}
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
                + Tambah Gallery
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
              {q !== ""
                ? "Tidak ada hasil."
                : "Belum ada data Gallery Project."}
            </p>
            {q !== "" ? (
              <button
                type="button"
                onClick={resetSearch}
                className="mt-3 rounded-lg border border-outline bg-white px-4 py-2 text-xs font-bold text-primary transition-colors hover:bg-background"
              >
                Reset
              </button>
            ) : canManage ? (
              <button
                type="button"
                onClick={() => setDialog({ mode: "create" })}
                className="mt-3 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-secondary"
              >
                Tambah Gallery Project Pertama
              </button>
            ) : null}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="bg-background/60 text-[11px] uppercase tracking-wide text-primary/50">
                <tr>
                  <th className="w-16 px-4 py-3 font-bold">No</th>
                  <th className="px-4 py-3 font-bold">Nama Proyek</th>
                  <th className="px-4 py-3 font-bold">Link</th>
                  {canManage ? (
                    <th className="px-4 py-3 text-right font-bold">Aksi</th>
                  ) : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline/60">
                {rows.map((item, index) => (
                  <tr key={item.id} className="hover:bg-background/40">
                    <td className="px-4 py-3 text-primary/60">{index + 1}</td>
                    <td className="px-4 py-3">
                      <p className="max-w-[420px] truncate font-bold text-primary">
                        {item.name}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-secondary hover:underline"
                      >
                        Buka link ↗
                      </a>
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
          <div className="border-t border-outline px-4 py-3 text-xs font-semibold text-primary/60">
            <span>{rows.length} gallery</span>
          </div>
        ) : null}
      </section>

      {dialog ? (
        <ProjectGalleryFormDialog
          mode={dialog.mode}
          record={dialog.mode === "edit" ? dialog.record : undefined}
          onClose={() => setDialog(null)}
          onSaved={handleSaved}
        />
      ) : null}

      {deleteTarget ? (
        <ProjectGalleryDeleteDialog
          record={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDeleted={handleDeleted}
        />
      ) : null}
    </div>
  );
}
