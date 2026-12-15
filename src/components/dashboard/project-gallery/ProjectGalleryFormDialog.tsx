"use client";

import { useState } from "react";
import ProjectGalleryDialogShell from "@/components/dashboard/project-gallery/ProjectGalleryDialogShell";
import { readProjectGalleryApiError } from "@/components/dashboard/project-gallery/api-error";
import {
  isProjectGalleryItem,
  type ProjectGalleryItem,
} from "@/components/dashboard/project-gallery/types";
import { GALLERY_NAME_MAX } from "@/lib/project-gallery/constants";

const inputClass =
  "w-full rounded-lg border border-outline/60 bg-white px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-primary placeholder:text-primary/40 focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-primary/50";
const labelClass = "mb-1.5 block text-xs font-semibold text-slate-700";

export default function ProjectGalleryFormDialog({
  mode,
  record,
  onClose,
  onSaved,
}: {
  mode: "create" | "edit";
  record?: ProjectGalleryItem;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [name, setName] = useState(record?.name ?? "");
  const [link, setLink] = useState(record?.link ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function validate(): string | null {
    const trimmedName = name.trim();
    if (trimmedName === "") return "Nama Proyek wajib diisi.";
    if (trimmedName.length > GALLERY_NAME_MAX) {
      return `Nama Proyek maksimal ${GALLERY_NAME_MAX} karakter.`;
    }

    const trimmedLink = link.trim();
    if (trimmedLink === "") return "Link wajib diisi.";
    if (trimmedLink.length > 2000) return "Link maksimal 2.000 karakter.";
    if (!/^https:\/\//i.test(trimmedLink)) {
      return "Link harus diawali https://.";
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
        link: link.trim(),
      };
      const response = await fetch(
        mode === "edit" && record
          ? `/api/project-gallery/${record.id}`
          : "/api/project-gallery",
        {
          method: mode === "edit" ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      if (!response.ok) {
        throw new Error(
          await readProjectGalleryApiError(
            response,
            "Gagal menyimpan Gallery Project.",
          ),
        );
      }
      const body = (await response.json()) as { data?: unknown };
      if (!isProjectGalleryItem(body.data)) {
        throw new Error("Respons server tidak valid.");
      }
      onSaved(
        mode === "edit"
          ? "Gallery Project berhasil diperbarui."
          : "Gallery Project berhasil ditambahkan.",
      );
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Gagal menyimpan Gallery Project.",
      );
      setBusy(false);
    }
  }

  const title = mode === "edit" ? "Edit Gallery Project" : "Tambah Gallery Project";
  const titleId = "project-gallery-form-title";

  return (
    <ProjectGalleryDialogShell
      titleId={titleId}
      eyebrow="Gallery Project"
      title={title}
      description="Nama proyek dan tautan https:// dokumentasi gallery."
      busy={busy}
      closeLabel="Tutup form gallery"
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
            <label htmlFor="project-gallery-name" className={labelClass}>
              Nama Proyek <span className="text-red-500">*</span>
            </label>
            <input
              id="project-gallery-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={200}
              disabled={busy}
              required
              data-autofocus
              placeholder="Nama proyek"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="project-gallery-link" className={labelClass}>
              Link <span className="text-red-500">*</span>
            </label>
            <input
              id="project-gallery-link"
              type="url"
              value={link}
              onChange={(event) => setLink(event.target.value)}
              maxLength={2000}
              disabled={busy}
              required
              placeholder="https://..."
              className={inputClass}
            />
            <p className="mt-1 text-[11px] text-primary/40">
              Link harus diawali https://.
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
            {busy ? "Menyimpan..." : "Simpan"}
          </button>
        </div>
      </form>
    </ProjectGalleryDialogShell>
  );
}
