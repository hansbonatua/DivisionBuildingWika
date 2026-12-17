"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  STAKEHOLDER_CATEGORIES,
  STAKEHOLDER_TYPES,
  type StakeholderCategory,
  type StakeholderType,
} from "@/lib/stakeholder/constants";
import { readStakeholderApiError } from "./api-error";
import type { StakeholderItem } from "./stakeholder-types";

type StakeholderEditorMode = "create" | "edit";

type StakeholderInitial = {
  name: string;
  type: StakeholderType;
  contactPerson: string;
  portfolioUrl: string;
  kategori: StakeholderCategory | "";
  kategoriLain: string;
};

const EMPTY_INITIAL: StakeholderInitial = {
  name: "",
  type: "Tenaga Ahli",
  contactPerson: "",
  portfolioUrl: "",
  kategori: "",
  kategoriLain: "",
};

const inputClass =
  "h-10 w-full rounded-lg border border-outline/60 bg-white px-3.5 text-xs font-semibold text-primary placeholder:text-primary/40 focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-primary/50";

const textareaClass =
  "min-h-24 w-full resize-y rounded-lg border border-outline/60 bg-white px-3.5 py-2.5 text-xs font-semibold text-primary placeholder:text-primary/40 focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-primary/50";

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export default function StakeholderEditor({
  mode,
  id,
}: {
  mode: StakeholderEditorMode;
  id?: string;
}) {
  const [initial, setInitial] = useState<StakeholderInitial | null>(
    mode === "create" ? EMPTY_INITIAL : null,
  );
  const [recordLoading, setRecordLoading] = useState(mode === "edit");
  const [recordError, setRecordError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (mode !== "edit") {
      return;
    }

    const controller = new AbortController();
    let active = true;

    async function loadRecord(): Promise<void> {
      setRecordLoading(true);
      setRecordError(null);
      setNotFound(false);
      try {
        if (!id) {
          if (active) setNotFound(true);
          return;
        }
        const response = await fetch(`/api/stakeholder/${id}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (response.status === 400 || response.status === 404) {
          if (active) setNotFound(true);
          return;
        }
        if (response.status === 401 || response.status === 403) {
          if (active) setRecordError("UNAUTHORIZED");
          return;
        }
        if (!response.ok) {
          throw new Error("LOAD_FAILED");
        }
        const body = (await response.json()) as { data?: StakeholderItem };
        if (!body.data) {
          throw new Error("INVALID_RESPONSE");
        }
        const detail = body.data;
        const type: StakeholderType = STAKEHOLDER_TYPES.includes(
          detail.type as StakeholderType,
        )
          ? (detail.type as StakeholderType)
          : "Tenaga Ahli";
        const kategori: StakeholderCategory | "" =
          detail.kategori &&
          STAKEHOLDER_CATEGORIES.includes(
            detail.kategori as StakeholderCategory,
          )
            ? (detail.kategori as StakeholderCategory)
            : "";
        if (active) {
          setInitial({
            name: detail.name,
            type,
            contactPerson: detail.contact_person,
            portfolioUrl: detail.portfolio_url,
            kategori,
            kategoriLain: detail.kategori_lain ?? "",
          });
        }
      } catch {
        if (!active || controller.signal.aborted) {
          return;
        }
        setRecordError("Gagal memuat data Stakeholder.");
      } finally {
        if (active) {
          setRecordLoading(false);
        }
      }
    }

    void loadRecord();

    return () => {
      active = false;
      controller.abort();
    };
  }, [mode, id, reloadToken]);

  if (mode === "edit" && recordLoading) {
    return (
      <div className="max-w-3xl rounded-lg border border-outline bg-surface p-8 text-center shadow-sm">
        <p className="text-sm font-medium text-primary/70">
          Memuat data Stakeholder...
        </p>
      </div>
    );
  }

  if (mode === "edit" && notFound) {
    return (
      <div className="max-w-3xl rounded-lg border border-outline bg-surface p-8 text-center shadow-sm">
        <p className="text-sm font-bold text-primary">
          Stakeholder tidak ditemukan.
        </p>
        <p className="mt-1 text-xs text-primary/60">
          Data dengan ID tersebut tidak tersedia.
        </p>
        <Link
          href="/dashboard/stakeholder"
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-secondary"
        >
          Kembali ke Stakeholder
        </Link>
      </div>
    );
  }

  if (mode === "edit" && recordError) {
    const unauthorized = recordError === "UNAUTHORIZED";
    return (
      <div className="max-w-3xl rounded-lg border border-outline bg-surface p-8 text-center shadow-sm">
        <p className="text-sm font-bold text-primary">
          {unauthorized
            ? "Anda tidak memiliki akses ke halaman ini."
            : recordError}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          {!unauthorized ? (
            <button
              type="button"
              onClick={() => setReloadToken((value) => value + 1)}
              className="rounded-lg bg-primary px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-secondary"
            >
              Coba Lagi
            </button>
          ) : null}
          <Link
            href="/dashboard/stakeholder"
            className="rounded-lg border border-outline bg-surface px-5 py-2.5 text-xs font-bold text-primary transition-colors hover:bg-background"
          >
            Kembali ke Stakeholder
          </Link>
        </div>
      </div>
    );
  }

  if (mode === "edit" && !initial) {
    return null;
  }

  return (
    <StakeholderFields
      key={mode === "edit" ? id : "create"}
      mode={mode}
      id={id}
      initial={initial ?? EMPTY_INITIAL}
    />
  );
}

function StakeholderFields({
  mode,
  id,
  initial,
}: {
  mode: StakeholderEditorMode;
  id?: string;
  initial: StakeholderInitial;
}) {
  const router = useRouter();
  const [name, setName] = useState(initial.name);
  const [type, setType] = useState<StakeholderType>(initial.type);
  const [contactPerson, setContactPerson] = useState(initial.contactPerson);
  const [portfolioUrl, setPortfolioUrl] = useState(initial.portfolioUrl);
  const [kategori, setKategori] = useState<StakeholderCategory | "">(
    initial.kategori,
  );
  const [kategoriLain, setKategoriLain] = useState(initial.kategoriLain);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const busyRef = useRef(false);

  function validate(): string | null {
    const trimmedName = name.trim();
    if (trimmedName === "") {
      return "Nama wajib diisi.";
    }
    if (trimmedName.length > 200) {
      return "Nama maksimal 200 karakter.";
    }
    if (!STAKEHOLDER_TYPES.includes(type)) {
      return "Jenis tidak valid.";
    }
    if (kategori === "" || !STAKEHOLDER_CATEGORIES.includes(kategori)) {
      return "Kategori wajib dipilih.";
    }
    const trimmedKategoriLain = kategoriLain.trim();
    if (kategori === "Other") {
      if (trimmedKategoriLain === "") {
        return "Kategori lainnya wajib diisi saat memilih Other.";
      }
      if (trimmedKategoriLain.length > 200) {
        return "Kategori lainnya maksimal 200 karakter.";
      }
    }
    const trimmedContact = contactPerson.trim();
    if (trimmedContact === "") {
      return "Contact person wajib diisi.";
    }
    if (trimmedContact.length > 5000) {
      return "Contact person maksimal 5000 karakter.";
    }
    const trimmedUrl = portfolioUrl.trim();
    if (trimmedUrl === "") {
      return "Portofolio wajib diisi.";
    }
    if (trimmedUrl.length > 2000) {
      return "Portofolio maksimal 2000 karakter.";
    }
    if (!isHttpUrl(trimmedUrl)) {
      return "Portofolio harus diawali http:// atau https://.";
    }
    return null;
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    if (busyRef.current) {
      return;
    }

    const validationError = validate();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setFormError(null);
    busyRef.current = true;
    setSaving(true);
    try {
      const endpoint =
        mode === "create" ? "/api/stakeholder" : `/api/stakeholder/${id}`;
      const response = await fetch(endpoint, {
        method: mode === "create" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          type,
          contact_person: contactPerson.trim(),
          portfolio_url: portfolioUrl.trim(),
          kategori,
          kategori_lain:
            kategori === "Other" ? kategoriLain.trim() : null,
        }),
      });

      if (!response.ok) {
        const message = await readStakeholderApiError(
          response,
          mode === "create"
            ? "Gagal menambahkan Stakeholder."
            : "Gagal menyimpan perubahan Stakeholder.",
        );
        setFormError(message);
        return;
      }

      router.replace("/dashboard/stakeholder");
      router.refresh();
    } catch {
      setFormError(
        mode === "create"
          ? "Gagal menambahkan Stakeholder."
          : "Gagal menyimpan perubahan Stakeholder.",
      );
    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
      className="w-full max-w-3xl space-y-5"
    >
      <div className="overflow-hidden rounded-lg border border-outline bg-surface shadow-sm">
        <div className="border-b border-outline bg-background px-5 py-4">
          <h2 className="text-sm font-bold text-primary">Informasi Stakeholder</h2>
        </div>
        <div className="space-y-5 p-5 sm:p-6">
          <div>
            <label
              htmlFor="stakeholderName"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Nama <span className="text-red-700">*</span>
            </label>
            <input
              id="stakeholderName"
              type="text"
              required
              maxLength={200}
              data-autofocus
              value={name}
              disabled={saving}
              onChange={(event) => setName(event.target.value)}
              placeholder="cth. PT Nama Perusahaan"
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="stakeholderType"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Jenis <span className="text-red-700">*</span>
            </label>
            <select
              id="stakeholderType"
              required
              value={type}
              disabled={saving}
              onChange={(event) =>
                setType(event.target.value as StakeholderType)
              }
              className={inputClass}
            >
              {STAKEHOLDER_TYPES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="stakeholderKategori"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Kategori <span className="text-red-700">*</span>
            </label>
            <select
              id="stakeholderKategori"
              required
              value={kategori}
              disabled={saving}
              onChange={(event) => {
                const next = event.target.value as StakeholderCategory | "";
                setKategori(next);
                if (next !== "Other") {
                  setKategoriLain("");
                }
              }}
              className={inputClass}
            >
              <option value="">Pilih kategori</option>
              {STAKEHOLDER_CATEGORIES.map((option) => (
                <option key={option} value={option}>
                  {option === "Other"
                    ? "Other (isi kategori lainnya)"
                    : option}
                </option>
              ))}
            </select>
          </div>

          {kategori === "Other" ? (
            <div>
              <label
                htmlFor="stakeholderKategoriLain"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Kategori lainnya <span className="text-red-700">*</span>
              </label>
              <input
                id="stakeholderKategoriLain"
                type="text"
                required
                maxLength={200}
                value={kategoriLain}
                disabled={saving}
                onChange={(event) => setKategoriLain(event.target.value)}
                placeholder="cth. Sipil"
                className={inputClass}
              />
              <p className="mt-1 text-[11px] text-primary/50">
                Tuliskan kategori lain. Maksimal 200 karakter.
              </p>
            </div>
          ) : null}

          <div>
            <label
              htmlFor="stakeholderContactPerson"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Contact Person <span className="text-red-700">*</span>
            </label>
            <textarea
              id="stakeholderContactPerson"
              required
              rows={4}
              maxLength={5000}
              value={contactPerson}
              disabled={saving}
              onChange={(event) => setContactPerson(event.target.value)}
              placeholder="cth. Budi — WA 0812xxxxxxxx"
              className={textareaClass}
            />
            <p className="mt-1 text-[11px] text-primary/50">
              Boleh berisi beberapa baris info dan nomor WA. Maksimal 5000
              karakter.
            </p>
          </div>

          <div>
            <label
              htmlFor="stakeholderPortfolioUrl"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Portofolio <span className="text-red-700">*</span>
            </label>
            <input
              id="stakeholderPortfolioUrl"
              type="url"
              required
              maxLength={2000}
              value={portfolioUrl}
              disabled={saving}
              onChange={(event) => setPortfolioUrl(event.target.value)}
              placeholder="https://..."
              className={inputClass}
            />
            <p className="mt-1 text-[11px] text-primary/50">
              Tautan http(s):// menuju portofolio stakeholder.
            </p>
          </div>
        </div>
      </div>

      {formError ? (
        <p
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700"
        >
          {formError}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-end gap-3">
        {saving ? (
          <span className="cursor-not-allowed rounded-lg border border-outline bg-surface px-5 py-2.5 text-xs font-bold text-primary/40">
            Batal
          </span>
        ) : (
          <Link
            href="/dashboard/stakeholder"
            className="rounded-lg border border-outline bg-surface px-5 py-2.5 text-xs font-bold text-primary transition-colors hover:bg-background"
          >
            Batal
          </Link>
        )}
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-primary px-6 py-2.5 text-xs font-bold text-white shadow transition-all hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving
            ? "Menyimpan..."
            : mode === "create"
              ? "Simpan Stakeholder"
              : "Simpan Perubahan"}
        </button>
      </div>
    </form>
  );
}
