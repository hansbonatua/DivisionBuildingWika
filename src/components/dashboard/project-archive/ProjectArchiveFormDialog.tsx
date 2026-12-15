"use client";

import { useState } from "react";
import ProjectArchiveDialogShell from "@/components/dashboard/project-archive/ProjectArchiveDialogShell";
import { readProjectArchiveApiError } from "@/components/dashboard/project-archive/api-error";
import {
  isProjectArchiveItem,
  type ProjectArchiveItem,
} from "@/components/dashboard/project-archive/types";
import {
  ARCHIVE_MAX_YEAR,
  ARCHIVE_MIN_YEAR,
} from "@/lib/project-archive/constants";
import { isGoogleDriveUrl } from "@/lib/project-archive/drive";

const inputClass =
  "w-full rounded-lg border border-outline/60 bg-white px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-primary placeholder:text-primary/40 focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-primary/50";
const labelClass = "mb-1.5 block text-xs font-semibold text-slate-700";

export default function ProjectArchiveFormDialog({
  mode,
  record,
  onClose,
  onSaved,
}: {
  mode: "create" | "edit";
  record?: ProjectArchiveItem;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [name, setName] = useState(record?.name ?? "");
  const [driveUrl, setDriveUrl] = useState(record?.drive_url ?? "");
  const [year, setYear] = useState(
    record ? String(record.year) : String(new Date().getFullYear()),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function validate(): string | null {
    const trimmedName = name.trim();
    if (trimmedName === "") return "Nama arsip wajib diisi.";
    if (trimmedName.length > 200) return "Nama arsip maksimal 200 karakter.";

    const trimmedUrl = driveUrl.trim();
    if (trimmedUrl === "") return "Link Google Drive wajib diisi.";
    if (trimmedUrl.length > 2000) {
      return "Link Google Drive maksimal 2.000 karakter.";
    }
    if (!isGoogleDriveUrl(trimmedUrl)) {
      return "Link harus berupa URL https://drive.google.com atau https://docs.google.com.";
    }

    const yearNumber = Number(year);
    if (
      year.trim() === "" ||
      !Number.isInteger(yearNumber) ||
      yearNumber < ARCHIVE_MIN_YEAR ||
      yearNumber > ARCHIVE_MAX_YEAR
    ) {
      return `Tahun harus berupa angka ${ARCHIVE_MIN_YEAR}–${ARCHIVE_MAX_YEAR}.`;
    }
    return null;
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    if (busy) return;

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const payload = {
        name: name.trim(),
        year: Number(year),
        drive_url: driveUrl.trim(),
      };
      const response = await fetch(
        mode === "edit" && record
          ? `/api/project-archives/${record.id}`
          : "/api/project-archives",
        {
          method: mode === "edit" ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      if (!response.ok) {
        throw new Error(
          await readProjectArchiveApiError(
            response,
            "Gagal menyimpan arsip proyek.",
          ),
        );
      }
      const body = (await response.json()) as { data?: unknown };
      if (!isProjectArchiveItem(body.data)) {
        throw new Error("Respons server tidak valid.");
      }
      onSaved(
        mode === "edit"
          ? "Arsip proyek berhasil diperbarui."
          : "Arsip proyek berhasil ditambahkan.",
      );
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Gagal menyimpan arsip proyek.",
      );
      setBusy(false);
    }
  }

  const title = mode === "edit" ? "Edit Arsip" : "Tambah Arsip";
  const titleId = "project-archive-form-title";

  return (
    <ProjectArchiveDialogShell
      titleId={titleId}
      eyebrow="Project Archive"
      title={title}
      description="Tautan arsip proyek disimpan sebagai URL Google Drive."
      busy={busy}
      closeLabel="Tutup form arsip"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
          {error ? (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700"
            >
              {error}
            </div>
          ) : null}

          <div>
            <label htmlFor="project-archive-name" className={labelClass}>
              Nama <span className="text-red-500">*</span>
            </label>
            <input
              id="project-archive-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={200}
              disabled={busy}
              required
              data-autofocus
              placeholder="Nama arsip proyek"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="project-archive-link" className={labelClass}>
              Link Google Drive <span className="text-red-500">*</span>
            </label>
            <input
              id="project-archive-link"
              type="url"
              value={driveUrl}
              onChange={(event) => setDriveUrl(event.target.value)}
              maxLength={2000}
              disabled={busy}
              required
              placeholder="https://drive.google.com/drive/folders/..."
              className={inputClass}
            />
            <p className="mt-1 text-[11px] text-primary/40">
              Hanya tautan https://drive.google.com atau
              https://docs.google.com.
            </p>
          </div>

          <div>
            <label htmlFor="project-archive-year-field" className={labelClass}>
              Tahun <span className="text-red-500">*</span>
            </label>
            <input
              id="project-archive-year-field"
              type="number"
              value={year}
              onChange={(event) => setYear(event.target.value)}
              min={ARCHIVE_MIN_YEAR}
              max={ARCHIVE_MAX_YEAR}
              step={1}
              disabled={busy}
              required
              placeholder={String(ARCHIVE_MIN_YEAR)}
              className={inputClass}
            />
            <p className="mt-1 text-[11px] text-primary/40">
              Rentang tahun {ARCHIVE_MIN_YEAR}–{ARCHIVE_MAX_YEAR}.
            </p>
          </div>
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
            type="submit"
            disabled={busy}
            className="rounded-lg bg-secondary px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy
              ? "Menyimpan..."
              : mode === "edit"
                ? "Simpan Perubahan"
                : "Simpan"}
          </button>
        </div>
      </form>
    </ProjectArchiveDialogShell>
  );
}
