"use client";

import { useState } from "react";
import ProjectArchiveDialogShell from "@/components/dashboard/project-archive/ProjectArchiveDialogShell";
import { readProjectArchiveApiError } from "@/components/dashboard/project-archive/api-error";
import type { ProjectArchiveItem } from "@/components/dashboard/project-archive/types";

export default function ProjectArchiveDeleteDialog({
  record,
  onClose,
  onDeleted,
}: {
  record: ProjectArchiveItem;
  onClose: () => void;
  onDeleted: (message: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titleId = "project-archive-delete-title";

  async function handleDelete(): Promise<void> {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/project-archives/${record.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error(
          await readProjectArchiveApiError(
            response,
            "Gagal menghapus arsip proyek.",
          ),
        );
      }
      onDeleted("Arsip proyek berhasil dihapus.");
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Gagal menghapus arsip proyek.",
      );
      setBusy(false);
    }
  }

  return (
    <ProjectArchiveDialogShell
      titleId={titleId}
      eyebrow="Project Archive"
      title="Hapus Arsip"
      description="Tindakan ini tidak dapat dibatalkan."
      busy={busy}
      maxWidthClass="max-w-md"
      closeLabel="Tutup dialog hapus"
      onClose={onClose}
    >
      <div className="space-y-4 px-5 py-5 sm:px-6">
        {error ? (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700"
          >
            {error}
          </div>
        ) : null}

        <p className="text-sm text-primary/70">
          Hapus{" "}
          <span className="font-bold text-primary">&ldquo;{record.name}&rdquo;</span>{" "}
          tahun {record.year}?
        </p>
        <p className="text-xs text-primary/50">
          Arsip akan hilang dari halaman Archive dan tidak dapat dikembalikan.
          Tautan Google Drive-nya sendiri tidak ikut terhapus.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-outline bg-background/60 px-5 py-3.5 sm:px-6">
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          className="rounded-lg border border-outline bg-white px-4 py-2.5 text-xs font-bold text-primary transition-colors hover:bg-background disabled:cursor-not-allowed disabled:opacity-50"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={() => void handleDelete()}
          disabled={busy}
          className="rounded-lg bg-red-600 px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? "Menghapus..." : "Hapus"}
        </button>
      </div>
    </ProjectArchiveDialogShell>
  );
}
