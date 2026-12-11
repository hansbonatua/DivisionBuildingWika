"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { TechnicalHelpLinkDto } from "@/lib/technical-help/types";

// Admin CRUD modal for the Wibex Help Assistant links.
//
// Deliberately dependency-free (native overlay, like OrganizationStructureDialog
// and the rest of the dashboard): no dialog library, no form library.
//
// After every successful mutation the dialog calls router.refresh(). That
// re-renders app/dashboard/layout.tsx on the server, which re-reads the list and
// passes it down as `initialLinks` — so the robot bubble and this table cannot
// drift apart. The local `items` update immediately for a responsive table; the
// refresh is what makes the rest of the dashboard agree.

type FormState = {
  id: string | null;
  name: string;
  url: string;
};

const EMPTY_FORM: FormState = { id: null, name: "", url: "" };

type ApiErrorBody = {
  error?: { message?: string; details?: Record<string, string[] | undefined> };
};

/** Prefer the API's own message; append the first field error when present. */
function readErrorMessage(body: unknown, fallback: string): string {
  const parsed = body as ApiErrorBody | null;
  const message = parsed?.error?.message;
  if (!message) return fallback;
  const details = parsed?.error?.details;
  const firstDetail = details
    ? Object.values(details)
        .flat()
        .find((item): item is string => typeof item === "string" && item.length > 0)
    : undefined;
  return firstDetail ? `${message}: ${firstDetail}` : message;
}

export default function HelpLinkAdminDialog({
  initialLinks,
  onClose,
}: {
  initialLinks: TechnicalHelpLinkDto[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [items, setItems] = useState<TechnicalHelpLinkDto[]>(initialLinks);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Mount-only: move focus into the dialog and lock background scrolling.
  useEffect(() => {
    closeButtonRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  // Kept separate from the mount effect so a changing onClose never re-focuses.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  function startEdit(item: TechnicalHelpLinkDto): void {
    setForm({ id: item.id, name: item.name, url: item.url });
    setError(null);
    setNotice(null);
    nameInputRef.current?.focus();
  }

  function cancelEdit(): void {
    setForm(EMPTY_FORM);
    setError(null);
    setNotice(null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (busy) return;

    const name = form.name.trim();
    const url = form.url.trim();
    if (!name) {
      setError("Nama bantuan wajib diisi.");
      return;
    }
    if (!url.startsWith("https://")) {
      setError("Link bantuan harus diawali https://");
      return;
    }

    const editing = form.id !== null;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch(
        editing ? `/api/technical-help-links/${form.id}` : "/api/technical-help-links",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, url }),
        },
      );
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        setError(readErrorMessage(body, "Gagal menyimpan bantuan."));
        return;
      }

      const saved = (body as { data: TechnicalHelpLinkDto }).data;
      setItems((current) =>
        editing
          ? current.map((item) => (item.id === saved.id ? saved : item))
          : [...current, saved],
      );
      setForm(EMPTY_FORM);
      setNotice(editing ? "Bantuan diperbarui." : "Bantuan ditambahkan.");
      router.refresh();
    } catch {
      setError("Gagal menyimpan bantuan. Periksa koneksi lalu coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(item: TechnicalHelpLinkDto): Promise<void> {
    if (busy) return;
    if (!window.confirm(`Hapus bantuan "${item.name}"?`)) return;

    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch(`/api/technical-help-links/${item.id}`, {
        method: "DELETE",
      });
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        setError(readErrorMessage(body, "Gagal menghapus bantuan."));
        return;
      }
      setItems((current) => current.filter((row) => row.id !== item.id));
      if (form.id === item.id) {
        setForm(EMPTY_FORM);
      }
      setNotice("Bantuan dihapus.");
      router.refresh();
    } catch {
      setError("Gagal menghapus bantuan. Periksa koneksi lalu coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-admin-title"
      className="fixed inset-0 z-[100] flex items-end justify-center bg-primary/40 p-4 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div
        className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-outline/60 bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-outline/40 px-5 py-4">
          <div className="min-w-0">
            <h2 id="help-admin-title" className="text-base font-bold text-primary">
              Kelola Bantuan
            </h2>
            <p className="mt-0.5 text-xs text-primary/60">
              Nama dan link ini tampil di balon bantuan robot untuk semua pengguna.
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-outline/60 text-primary transition-colors hover:bg-slate-100"
          >
            <svg
              aria-hidden="true"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={(event) => void handleSubmit(event)} className="px-5 pt-4">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto]">
            <label className="block">
              <span className="text-[11px] font-bold tracking-wider text-primary/70 uppercase">
                Nama Bantuan
              </span>
              <input
                ref={nameInputRef}
                type="text"
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                maxLength={80}
                disabled={busy}
                placeholder="Contoh: Panduan Pengajuan Berkas"
                className="mt-1 w-full rounded-lg border border-outline/70 px-3 py-2 text-sm text-primary outline-none transition-colors focus:border-secondary disabled:bg-slate-50"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-bold tracking-wider text-primary/70 uppercase">
                Link URL
              </span>
              <input
                type="url"
                value={form.url}
                onChange={(event) => setForm((current) => ({ ...current, url: event.target.value }))}
                maxLength={2000}
                disabled={busy}
                placeholder="https://forms.gle/..."
                className="mt-1 w-full rounded-lg border border-outline/70 px-3 py-2 text-sm text-primary outline-none transition-colors focus:border-secondary disabled:bg-slate-50"
              />
            </label>
            <div className="flex items-end gap-2">
              <button
                type="submit"
                disabled={busy}
                className="h-[38px] rounded-lg bg-primary px-4 text-xs font-bold whitespace-nowrap text-white transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? "Menyimpan..." : form.id ? "Simpan" : "Tambah"}
              </button>
              {form.id ? (
                <button
                  type="button"
                  onClick={cancelEdit}
                  disabled={busy}
                  className="h-[38px] rounded-lg border border-outline px-3 text-xs font-bold text-primary transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Batal
                </button>
              ) : null}
            </div>
          </div>

          {error ? (
            <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">
              {error}
            </p>
          ) : null}
          {notice ? (
            <p aria-live="polite" className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
              {notice}
            </p>
          ) : null}
        </form>

        <div className="mt-4 border-t border-outline/40 px-5 pb-5">
          {items.length === 0 ? (
            <p className="mt-4 rounded-lg border border-dashed border-outline bg-background/40 px-4 py-6 text-center text-xs font-semibold text-primary/60">
              Belum ada bantuan. Tambahkan satu di atas.
            </p>
          ) : (
            <table className="mt-3 w-full table-fixed border-collapse text-left">
              <thead>
                <tr className="text-[10px] font-bold tracking-wider text-primary/50 uppercase">
                  <th className="w-[38%] py-2 pr-2">Nama</th>
                  <th className="w-[37%] py-2 pr-2">URL</th>
                  <th className="w-[25%] py-2 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-t border-outline/30">
                    <td className="truncate py-2 pr-2 text-xs font-semibold text-primary" title={item.name}>
                      {item.name}
                    </td>
                    <td className="py-2 pr-2">
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block truncate text-xs text-secondary underline-offset-2 hover:underline"
                        title={item.url}
                      >
                        {item.url}
                      </a>
                    </td>
                    <td className="py-2 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        disabled={busy}
                        className="rounded-md border border-outline/70 px-2 py-1 text-[11px] font-bold text-primary transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(item)}
                        disabled={busy}
                        className="ml-1.5 rounded-md border border-red-200 px-2 py-1 text-[11px] font-bold text-red-700 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
