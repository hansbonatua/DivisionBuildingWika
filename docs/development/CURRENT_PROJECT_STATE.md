# CURRENT PROJECT STATE — BDWIKA / WIBEX

> **Peta kondisi proyek untuk sesi AI berikutnya.** Ditulis dari audit read-only repository pada **25 November 2026**; diperbarui **16 Desember 2026**.
> **Aturan utama: kode adalah sumber kebenaran.** Bila dokumen ini berbeda dengan kode, kode menang dan dokumen harus diperbarui.
> Dokumen ini **hanya** memuat kondisi; riwayat keputusan ada di `DEVELOPMENT_MASTER_LOG.md`, status per fitur di `FEATURE_REGISTER.md`, dan peta jalan pengembangan (Fase 1–4) di [`ROADMAP.md`](./ROADMAP.md).

| Field | Nilai |
|---|---|
| Terakhir diperbarui | **16 Desember 2026** |
| HEAD | **`a40bf58`** — `feat: master/pdoc filters, gallery, template search, GB level, regulation link, CST off, BLC rename` (15 Dec 2026, 16:47 +0700) |
| Branch | `main` |
| Working tree | **TIDAK BERSIH (belum di-commit)** — pekerjaan A–I sudah masuk commit `a40bf58` (Owner, 15 Desember 2026 16:47 +0700); pekerjaan **J (modul Stakeholder)** selesai di kode/test/build tetapi **belum di-commit**: modified `src/lib/pg/schema.ts`, `src/lib/auth/permissions.ts`, `src/components/dashboard/DashboardSidebar.tsx`, `drizzle/meta/_journal.json`; untracked `drizzle/0037_stakeholder.sql`, `drizzle/meta/0037_snapshot.json`, `src/lib/stakeholder/`, `src/app/api/stakeholder/`, `src/app/dashboard/stakeholder/`, `src/components/dashboard/stakeholder/`, `src/components/dashboard/stakeholderSidebar.test.ts`; ditambah 3 file dokumen governance ini (modified, belum di-commit). Tidak ada commit/push pada pass ini |
| Status remote | tidak diperiksa pada pass ini (tidak ada `git fetch`); asumsikan HEAD lokal = yang akan di-push Owner |
| Migration | **38 file** `drizzle/0000`–`0037` + `meta/_journal.json` **38 entry**; `0032_technical_help_links` **APPLIED**; `0033_project_archives`, `0034_master_project_status`, `0035_project_gallery`, `0036_regulation_document_link`, `0037_stakeholder` **APPLIED di lokal** (konfirmasi Owner, 16 Desember 2026); **status produksi `0036` perlu verifikasi lanjutan** (Owner merencanakan migrate produksi menyusul) dan status produksi `0033`–`0035`, `0037` belum dikonfirmasi; search Template & Form **tidak menambah migration**; revisi Green Building CMS (opsi level), penonaktifan sementara CST + 3 submenu Regulation, reaktivasi `peraturan_pemerintah` + label "Regulasi", dan rename label BLC **tidak menambah migration** dan **tidak mengubah DB/CHECK/permission**; Gallery Project memakai `0035_project_gallery`; modul Stakeholder memakai `0037_stakeholder` |
| Test | **397/397 PASS** (82 suite, 65 file test, 0 fail) — 16 Desember 2026 (naik dari 384/384, 79 suite setelah test baru Stakeholder: access, schema, sidebar) |
| Build | **PASS** (`npm run build`, exit 0, `output: "standalone"`; route `/dashboard/stakeholder`, `/dashboard/stakeholder/new`, `/dashboard/stakeholder/[id]/edit`, `/api/stakeholder`, `/api/stakeholder/[id]` terbentuk di samping route Project Archive + `/dashboard/project-documentation/gallery` + `/dashboard/template-form` + `/dashboard/learning/certificate` + route Regulation) — 16 Desember 2026 |
| Storage | **MinIO (S3-compatible)** — bucket `wibex-public` (baca anonim) dan `wibex-private` (privat); upload via presigned PUT 10 menit, download privat via route ber-guard |

---

## 1. Ringkasan Eksekutif

**WIBEX (BDWIKA)** adalah platform internal Building Division PT Wijaya Karya (Persero) Tbk. yang terdiri dari dua sisi:

1. **Landing page publik** (`/`) — hero, about, Our Project, Green Building, media sosial, klien.
2. **WIBEX Portal / CMS Admin** (`/login` → `/dashboard`) — CMS konten landing + **Core Enterprise** (Program Kerja, Template & Form, Master Project, Stakeholder, Engineering Databases, MSL, Knowledge Management, Metode Kerja Standar, Calculation Sheet, Project Documentation, Berkas, Standard & Regulation, Green Building & ESG, Building Learning Center, Dashboard SASAA, User & RBAC).

**Status keseluruhan: `PRODUCTION-READY untuk modul core yang sudah diverifikasi` + 7 area `IMPLEMENTED BUT NOT FULLY VERIFIED`.**

- 14 modul/area berstatus **IMPLEMENTED & VERIFIED** (sebagian besar lewat runtime 4 role yang dikonfirmasi Owner).
- 7 area sudah selesai secara kode dan static-check PASS, tetapi **belum diverifikasi visual/runtime di Vercel**: Standard & Regulation, Sertifikasi Green Building, Penilaian ESG, Building Learning Center, Project Archive (Archive + Control Archive), Dashboard SASAA (+ Kelola Foto), dan revisi tampilan terbaru (sidebar, kartu SASAA, menu INNOVATION); ditambah revisi Master Project (status + filter tahun/status), revisi PDOC (filter tahun/status proyek + badge), submenu Gallery Project (CRUD Admin & Head Office), search nama Template & Form, dan revisi Green Building CMS (opsi level Pratama/Madya/Utama, default Certified di form, badge level di landing, baris `Level:` di preview CMS); ditambah reaktivasi submenu `peraturan_pemerintah` dengan label tampilan "Regulasi" (2 submenu lain tetap nonaktif), dukungan dokumen Standard & Regulation bersumber Link (URL) additive (migration `0036_regulation_document_link` **APPLIED di lokal** (status produksi perlu verifikasi)), dan rename label tampilan BLC "Certificate" → "Informasi" (key internal/slug/enum DB tetap).
- Tidak ada modul besar yang belum dimulai. Tidak ada temuan CRITICAL yang terbuka.

> **Peta jalan pengembangan:** lihat [`ROADMAP.md`](./ROADMAP.md) — Fase 1 (Development) **selesai**, posisi proyek saat ini di **Fase 2 (Deployment & Stabilization)**, dilanjutkan Fase 3 (Review & Iteration) dan Fase 4 (Future Enhancements).

**Skala kode saat ini**

| Metrik | Jumlah |
|---|---|
| Modul dashboard (`src/app/dashboard/*`) | 25 item (modul + layout/page) |
| Route handler API (`src/app/api/**/route.ts`) | 113 |
| Halaman (`page.tsx`) | 76 (74 di dashboard) |
| Komponen `.tsx` | 275 |
| File test | 65 (82 suite, 397 test, 0 fail) |
| Permission RBAC | 46 |
| Tabel PostgreSQL | 39 |
| Koleksi MongoDB | 5 |
| Migration | 38 (0000–0037) |

---

## 2. Daftar Modul & Status

Legenda: **✅ VERIFIED** = sudah diuji runtime/visual dan dikonfirmasi Owner · **🟡 NOT FULLY VERIFIED** = kode + static check PASS, verifikasi visual/runtime Owner belum ada.

### 2.1 Landing page & CMS

| Modul | Status | Bukti / Catatan |
|---|---|---|
| Landing page publik (Hero, About, Projects, Green Building, Social, Clients, Footer) | ✅ VERIFIED | `src/app/page.tsx`, `src/components/landing/*`; data via `GET /api/<modul>/public`, empty-first (tanpa konten karangan) |
| Navbar landing: HOME, ABOUT, OUR PROJECT, SUSTAINABILITY, **INNOVATION** | 🟡 NOT FULLY VERIFIED (khusus INNOVATION) | `src/components/landing/Navbar.tsx`; SUSTAINABILITY + INNOVATION (`https://im.dewika.id`) `target="_blank"` + `rel="noopener noreferrer"` + ikon ↗, desktop & menu HP; static check PASS, visual belum dicek |
| CMS Hero / Our Project / Green Building / Media Sosial / Our Client | ✅ VERIFIED | MongoDB + bucket MinIO publik; **feed publik Green Building CMS masih 0 item** (lihat TD-05). Revisi 15 Desember 2026 (Green Building CMS): opsi level `Pratama`, `Madya`, `Utama` ditambahkan di belakang `Platinum`, `Gold`, `Silver`, `Certified` (`src/lib/demo/green-building.ts`); default form create disamakan dengan default Zod menjadi `Certified` (`DEFAULT_LEVEL_OPTION`); landing menampilkan badge level di bawah nama proyek hanya bila level tidak kosong (`src/lib/green-buildings/landing-mapper.ts` + `src/components/landing/GreenBuilding.tsx`); preview CMS menampilkan baris `Level: ...` (`CertificatePreview.tsx`). `level` tetap string bebas di Zod/Mongo (bukan enum) sehingga nilai baru otomatis valid; `findPublishedPublic` sudah mengirim `level` sejak sebelumnya; tanpa perubahan API/schema/migration/RBAC; **revisi level menunggu verifikasi visual (masuk TD-03)** |
| Upload gambar CMS + cleanup referensi | ✅ VERIFIED | `src/lib/cms/*`, `src/lib/storage/public-image.ts` |

### 2.2 Core Enterprise

| Modul | Status | Bukti / Catatan |
|---|---|---|
| Auth (NIP + password), sesi opaque, lockout | ✅ VERIFIED | `src/lib/auth/*`; bcrypt cost 12, cookie `wibex_session`, 5 gagal/15 menit |
| RBAC + User Directory (+ posisi Manager, activity log, proteksi admin terakhir, foto profil) | ✅ VERIFIED | `src/lib/auth/permissions.ts` (46 permission, 3 lapis); migration `0025_activity_logs`, `0031_user_activity_logs` |
| Profil mandiri (`/dashboard/profile/edit`) | ✅ VERIFIED | termasuk upload foto profil ≤2 MB (jpeg/png/webp) |
| Program Kerja (+ RI/catatan/evidence, Summary, PDF) | ✅ VERIFIED | runtime 4 role dikonfirmasi Owner |
| Template & Form (link + upload dokumen privat) | ✅ VERIFIED | bucket MinIO privat, download via route ber-guard. Revisi 15 Desember 2026: search nama (`q` opsional, server-side, debounce 300 ms, tombol Reset, empty state "Tidak ada hasil."); hanya kolom `name` yang dicari (tidak ada kolom judul); tanpa migration, tanpa pagination, sidebar/RBAC tidak berubah; **search menunggu cek visual (masuk TD-03)** |
| Stakeholder (modul Core Enterprise baru, standalone) | 🟡 NOT FULLY VERIFIED | tabel `stakeholder` (`name` unik case-insensitive, `type` enum `Tenaga Ahli`/`Konsultan`/`BIM Modeller`, `contact_person` maks 500, `portfolio_url` `http(s)://` maks 2000, audit `created_by`/`updated_by`), **tanpa FK Master Project**; permission baru `STAKEHOLDER_VIEW` (Admin, Head Office, Management, Project) + `STAKEHOLDER_MANAGE` (non-admin Head Office; Admin via super-application); CRUD via halaman terpisah `/dashboard/stakeholder/new` dan `/dashboard/stakeholder/[id]/edit` (pola Template & Form), hapus via `window.confirm`; search debounce 300 ms + pagination 10/halaman (urutan `asc(name), asc(id)`); API `GET`/`POST /api/stakeholder` + `GET`/`PATCH`/`DELETE /api/stakeholder/[id]`; item sidebar tunggal "Stakeholder" setelah Template & Form, ikon single user; migration `0037_stakeholder` **APPLIED di lokal** (konfirmasi Owner, 16 Desember 2026; status produksi belum dikonfirmasi); test baru access/schema/sidebar; static check (tsc, eslint, test 397/397, build) PASS; **visual/runtime pasca-login belum dicek (masuk TD-03)**; kode belum di-commit |
| Master Project (direktori proyek kanonik) | ✅ VERIFIED | GIN trigram, sumber baris modul lain. Revisi 15 Desember 2026: kolom `status` (`finish` / `on_progress`, default `finish`), `year` diperketat 2000–2100, filter Tahun + Status di daftar, field Status di form; migration `0034_master_project_status` APPLIED di lokal (laporan Owner, 15 Desember 2026; status produksi perlu verifikasi); **revisi status/filter menunggu cek visual (masuk TD-03)** |
| Engineering Databases (6 kategori + summary) | ✅ VERIFIED | — |
| MSL Engineering (bulanan, skor, PDF V2.5) | ✅ VERIFIED · **frozen** | jangan refactor tanpa instruksi Owner |
| Struktur Organisasi | ✅ VERIFIED · **frozen** | jangan refactor tanpa instruksi Owner |
| Knowledge Management V2 (Lesson Learn, Best Practice/KI-KM, VA/VE) | ✅ VERIFIED | V1→V2 drop+rebuild; RBAC 4 role PASS 9 Nov 2026 |
| Metode Kerja Standar (6 disiplin A–F, multi PIC, reorder, PDF) | ✅ VERIFIED | RBAC 4 role PASS 9 Nov 2026 |
| Calculation Sheet Template (7 kategori, inline edit) | ⏸️ DINONAKTIFKAN SEMENTARA (comment, 15 Desember 2026) | seluruh 21 file modul di-comment + stub `notFound()`/404 agar build valid; route/page tidak dapat diakses; sidebar tidak menampilkan accordion CST; tabel `calculation_sheet_templates` dan data DB tetap; permission tetap; uncomment untuk restore. Riwayat: runtime browser 4 role PASS 10 Nov 2026; lihat `DL-2026-12-15-09` |
| Project Documentation (Rekap Bulanan + Summary 12 bulan) | ✅ VERIFIED | runtime browser 4 role PASS 10 Nov 2026. Revisi 15 Desember 2026: filter `project_year` + `project_status` di Rekap & Summary, badge status proyek, respons `project_status` + `project_available_years` (additive; `available_years` lama tetap tahun dokumentasi), Export PDF ikut filter; **revisi filter/badge menunggu cek visual (masuk TD-03)**; submenu baru **Gallery Project** ditambahkan |
| Gallery Project (submenu PDOC) | 🟡 NOT FULLY VERIFIED | tabel independen `project_gallery` (nama proyek input manual + link `https://`), CRUD Admin & Head Office (`PROJECT_GALLERY_MANAGE`), baca reuse `DOCUMENTATION_VIEW`, API `/api/project-gallery` + `/api/project-gallery/[id]`, halaman `/dashboard/project-documentation/gallery`, item sidebar setelah Summary Report, migration `0035_project_gallery` (APPLIED di lokal, laporan Owner 15 Desember 2026; status produksi perlu verifikasi); tanpa pagination, search `q` opsional; static check + build PASS; visual/runtime Vercel belum dicek (masuk TD-03) |
| Berkas (Ajukan, Verifikasi, PDF cover, watermark NIP, reject/revisi, TTD inline) | ✅ VERIFIED (Production-Ready) | Sprint 1 runtime Vercel PASS 10 Nov 2026; TTD inline runtime PASS 24 Nov 2026 |
| Dashboard Welcoming (`/dashboard`) | ✅ VERIFIED | commit `eb77e1c`, `activity_logs` |
| Dashboard SASAA (6 grafik bulanan, tabel KM, banner GB, kartu kelengkapan Eng DB) + Kelola Foto | 🟡 NOT FULLY VERIFIED | backend + UI selesai; visual Vercel belum dicek |
| Standard & Regulation (5 submenu; 3 aktif, 2 dinonaktifkan sementara; dokumen File + Link) | 🟡 NOT FULLY VERIFIED — SEBAGIAN AKTIF / SEBAGIAN DINONAKTIFKAN SEMENTARA (comment, 15 Desember 2026) | Reaktivasi 15 Desember 2026: entry `peraturan_pemerintah` di-uncomment di `REGULATION_DISCIPLINES` + `REGULATION_DISIPLIN_DESCRIPTIONS` + `REGULATION_MENU_LABELS`, label tampilan menjadi **"Regulasi"**; key `peraturan_pemerintah` dan slug `/dashboard/regulation/peraturan-pemerintah` **TETAP**; `sni` dan `standar_internasional` tetap nonaktif via comment; 3 submenu aktif: `prosedur_wika`, `peraturan_pemerintah` (Regulasi), `lainnya`. Dokumen dapat bersumber **Link (URL)** secara additive (migration `0036_regulation_document_link`, **APPLIED di lokal** (konfirmasi Owner 16 Desember 2026); **status produksi perlu verifikasi**): kolom file nullable (4 `DROP NOT NULL`), kolom `source_type` + `link_url` nullable, 3 CHECK baru, CHECK lama tidak diubah; baris lama `source_type NULL` dianggap upload; validasi link `http(s)://` maks 2000; DTO tambah `source_type` + `link_url`; dialog toggle File/Link; tabel: link → badge LINK + "Buka link ↗" tanpa Preview/Unduh, file → Preview + Unduh + watermark NIP existing (tidak diubah); tanpa permission baru; tanpa normalisasi data lama. File shared Regulation/DB/data/permission dan migration `0027` tetap; visual + upload nyata + alur link belum dicek (masuk TD-03). Lihat `DL-2026-12-15-09`, `DL-2026-12-15-10`, `DL-2026-12-15-11` |
| Database Green Building & ESG — Sertifikasi | 🟡 NOT FULLY VERIFIED | migration `0028`; visual belum dicek |
| Database Green Building & ESG — Penilaian ESG (12 bulan) | 🟡 NOT FULLY VERIFIED | migration `0029`; visual + optimistic rollback belum dicek |
| Building Learning Center (Sharing, Training, Informasi, Admin Control) | 🟡 NOT FULLY VERIFIED | migration `0030`; upload storage nyata + visual belum dicek. Revisi 15 Desember 2026: rename **label tampilan** "Certificate" → "Informasi" di sidebar, halaman `/dashboard/learning/certificate`, tab admin, form, label tipe, dan test sidebar; key internal `certificate`, slug `/dashboard/learning/certificate`, enum DB, nama file/komponen **TETAP**; kata "sertifikat" (Indonesia) tetap; Certificate Green Building tidak disentuh; **rename menunggu verifikasi visual (masuk TD-03)**. Lihat `DL-2026-12-15-12` |
| Project Archive (Archive + Control Archive) | 🟡 NOT FULLY VERIFIED | Sub-fase 1 (backend) + Sub-fase 2 (UI + sidebar) selesai; tsc/eslint/test/build PASS; migration `0033_project_archives` APPLIED di lokal (laporan Owner, 15 Desember 2026; status produksi perlu verifikasi); visual + CRUD runtime Vercel belum dicek Owner (masuk TD-03) |

### 2.3 Perubahan tampilan terbaru (24–25 November 2026, sudah di HEAD)

| Perubahan | File | Status |
|---|---|---|
| Sidebar: urutan BLC, panel biru Master Project, border 1.5 px pada 4 menu akordeon, rata kiri label | `src/components/dashboard/DashboardSidebar.tsx` | static PASS; visual HP/drawer belum dicek |
| Submenu Master Project: kotak border biru (bukan biru gelap) | `DashboardSidebar.tsx` | static PASS; visual belum dicek |
| Kartu "Proyek Terpilih" SASAA tanpa kotak PIC Proyek | `src/components/dashboard/sasaa/SasaaPage.tsx` | static PASS; visual belum dicek |
| Menu INNOVATION di navbar (desktop + HP, ikon ↗) | `src/components/landing/Navbar.tsx` | static PASS; visual belum dicek |

### 2.4 Wibex Help Assistant (11 Desember 2026) — IMPLEMENTED & VERIFIED

Asisten bantuan mengambang di pojok kanan bawah seluruh halaman `/dashboard`. Data bantuan disimpan di database, sehingga isi cloud berubah tanpa deploy ulang.

| Bagian | Status | Bukti / Catatan |
|---|---|---|
| Tabel `technical_help_links` (migration `0032_technical_help_links`) | ✅ APPLIED | Tabel baru: `id`, `name`, `url`, audit `created_by`/`updated_by`; CHECK `url ~* '^https://'`; unique index `lower(btrim(name))`; definisi di `src/lib/pg/schema.ts` |
| Robot animasi | ✅ VERIFIED | `public/asset/Wibex-Robot.png`; kelas `animate-float` + `@keyframes float` di `src/app/globals.css`, dimatikan oleh `prefers-reduced-motion: reduce` |
| Cloud bantuan dinamis dari DB | ✅ VERIFIED | `src/components/dashboard/help/WibexRobotAssistant.tsx`; daftar tautan dibaca **server-side** di `src/app/dashboard/layout.tsx` dan dikirim sebagai props, jadi cloud sudah terisi pada paint pertama |
| Admin CRUD Modal (Ikon Obeng) | ✅ VERIFIED | `src/components/dashboard/help/HelpLinkAdminDialog.tsx`; ikon obeng hanya dirender bila `canManageHelp` (permission `TECHNICAL_HELP_MANAGE`); sesudah simpan memanggil `router.refresh()` |
| Hide Toggle | ✅ VERIFIED | Tombol X di pojok kiri atas robot menyembunyikan robot + cloud; tombol kecil `?` mengembalikannya; status disimpan di `localStorage` key `wibex_help_hidden` (`1` = tersembunyi, key dihapus = tampil) sehingga tetap tersembunyi setelah refresh |

- Permission: `TECHNICAL_HELP_VIEW` (Admin, Head Office, Management, Project) untuk membaca tautan; `TECHNICAL_HELP_MANAGE` **Admin-only** via super-application rule (array non-Admin kosong `[]` di `src/lib/auth/permissions.ts`, jadi Head Office tidak termasuk) untuk CRUD.
- API: `GET`/`POST /api/technical-help-links` dan `PATCH`/`DELETE /api/technical-help-links/[id]`; URL wajib `https://` (Zod) dan `id` divalidasi regex UUID sebelum query.
- Modal dirender di luar kontainer `z-40` (fragment) agar bisa menutupi header `z-50`.

---

## 3. Status Database

### 3.1 Migration

- **38 migration** di `drizzle/` (`0000`–`0037`) dan `meta/_journal.json` berisi **38 entry** — file dan journal sinkron.
- **APPLIED yang tercatat di dokumentasi/commit:** `0017`–`0030` (termasuk `0024_berkas_search_index`, `0025_activity_logs`, `0026_project_photos`, `0027_standard_regulation`, `0028_project_green_certificates`, `0029_project_esg_assessments`, `0030_building_learning_center`) dan **`0032_technical_help_links`** (11 Desember 2026).
- **`0031_user_activity_logs`** (24 November 2026) tercatat di journal tetapi **belum tercatat sebagai APPLIED di dokumen mana pun** → status penerapan **BELUM DIVERIFIKASI** (lihat TD-11).
- **`0033_project_archives`** (15 Desember 2026) — file SQL + snapshot + journal ada dan sinkron dengan `schema.ts`; status **APPLIED di lokal** (laporan Owner, 15 Desember 2026; metode `drizzle-kit migrate`, tanpa error; journal database 36 entry); **status produksi perlu verifikasi**.
- **`0034_master_project_status`** (15 Desember 2026) — file SQL + snapshot + journal ada dan sinkron dengan `schema.ts`; status **APPLIED di lokal** (laporan Owner, 15 Desember 2026; metode `drizzle-kit migrate`, tanpa error; journal database 36 entry); **status produksi perlu verifikasi**.
- **`0035_project_gallery`** (15 Desember 2026) — file SQL + snapshot + journal ada dan sinkron dengan `schema.ts`; status **APPLIED di lokal** (laporan Owner, 15 Desember 2026; metode `drizzle-kit migrate`, tanpa error; journal database 36 entry saat apply); **status produksi perlu verifikasi**.
- **`0036_regulation_document_link`** (15 Desember 2026) — file SQL + snapshot + journal ada dan sinkron dengan `schema.ts`; status **APPLIED di lokal** (konfirmasi Owner, 16 Desember 2026); **status produksi perlu verifikasi lanjutan** (Owner merencanakan migrate produksi menyusul).
- **`0037_stakeholder`** (16 Desember 2026) — file SQL + snapshot + journal (idx 37) ada dan sinkron dengan `schema.ts`; status **APPLIED di lokal** (konfirmasi Owner, 16 Desember 2026); **status produksi belum dikonfirmasi**.
- **Modul Stakeholder** (16 Desember 2026) memakai migration `0037_stakeholder` — tabel `stakeholder` + unique index `lower(btrim(name))` + 2 FK `users` + 2 index + 5 CHECK.
- **Reaktivasi `peraturan_pemerintah` + label "Regulasi"** (15 Desember 2026) **tidak menambah migration** — hanya uncomment entry + label tampilan.
- **Rename label tampilan BLC "Certificate" → "Informasi"** (15 Desember 2026) **tidak menambah migration** — hanya teks tampilan + test sidebar.
- **Search Template & Form** (15 Desember 2026) **tidak menambah migration** — hanya query `q` opsional di endpoint list yang sudah ada.
- **Revisi Green Building CMS** (15 Desember 2026) **tidak menambah migration** — `level` tetap string bebas di Zod/Mongo.
- Status APPLIED **tidak dapat diperiksa dari repository** (tidak ada akses/kredensial database pada pass ini). Verifikasi butuh `DIRECT_URL`/`DATABASE_URL` + `drizzle-kit`.

### 3.2 Migration terbaru

| Migration | Isi |
|---|---|
| `0025_activity_logs` | tabel `activity_logs` (feed Dashboard Welcoming) |
| `0026_project_photos` | tabel `project_photos` (4 slot foto per proyek, SASAA) |
| `0027_standard_regulation` | `regulation_sub_kategori`, `regulation_document` |
| `0028_project_green_certificates` | `project_green_certificates` (CHECK komposit Lembaga/Level) |
| `0029_project_esg_assessments` | `project_esg_assessments` (12 kolom status bulan, UNIQUE project+year) |
| `0030_building_learning_center` | `learning_categories`, `learning_contents`, `learning_attachments` |
| `0031_user_activity_logs` | tabel log aktivitas user (User Directory) |
| `0032_technical_help_links` | tabel `technical_help_links` (cloud bantuan Wibex Help Assistant) — **APPLIED** |
| `0033_project_archives` | tabel `project_archives` (`name`, `year`, `drive_url`, audit); unique `(year, lower(btrim(name)))`; CHECK regex Google Drive + rentang tahun 2000–2100 — **APPLIED di lokal (laporan Owner, 15 Desember 2026); status produksi perlu verifikasi** |
| `0034_master_project_status` | `master_projects`: tambah kolom `status` default `finish` + CHECK `finish`/`on_progress`; perketat CHECK `year` menjadi 2000–2100 — **APPLIED di lokal (laporan Owner, 15 Desember 2026); status produksi perlu verifikasi** |
| `0035_project_gallery` | tabel `project_gallery` (`name` 1–200, `link` 1–2000 dengan CHECK `^https://`, audit `created_by`/`updated_by` ke `users.id`, timestamptz); unique index `lower(btrim(name))`; index `created_at` + `id` dan `created_by` — **APPLIED di lokal (laporan Owner, 15 Desember 2026); status produksi perlu verifikasi** |
| `0036_regulation_document_link` | `regulation_document`: 4 `DROP NOT NULL` (`file_pathname`, `file_name`, `file_mime_type`, `file_size_bytes`); tambah `source_type text` + `link_url text` nullable; 3 CHECK baru: `regulation_document_source_type_check` (`upload`/`link`), `regulation_document_link_url_check` (`^https?://`, panjang ≤ 2000), `regulation_document_source_integrity_check` (integritas sumber); CHECK lama tidak diubah — **APPLIED di lokal (konfirmasi Owner, 16 Desember 2026); status produksi perlu verifikasi** |
| `0037_stakeholder` | tabel `stakeholder` (`name` 1–200, `type` CHECK `Tenaga Ahli`/`Konsultan`/`BIM Modeller`, `contact_person` 1–500, `portfolio_url` CHECK `^https?://` maks 2000, audit `created_by`/`updated_by` ke `users.id`, timestamptz); unique index `lower(btrim(name))`; 2 FK `users`; 2 index; 5 CHECK — **APPLIED di lokal (konfirmasi Owner, 16 Desember 2026); status produksi belum dikonfirmasi** |

### 3.3 Tabel PostgreSQL (39)

`users` · `sessions` · `login_attempts` · `program_kerja_groups` · `program_kerja` · `program_kerja_monthly` · `program_kerja_pics` · `template_forms` · `knowledge_entries` · `knowledge_evidence` · `knowledge_pics` · `knowledge_evidence_archive` · `knowledge_evidence_selection` · `master_projects` · `project_photos` · `engineering_database_entries` · `msl_assessments` · `msl_year_notes` · `organization_structure` · `metode_kerja_sub_kategori` · `metode_kerja_item` · `metode_kerja_pic` · `regulation_sub_kategori` · `regulation_document` · `calculation_sheet_templates` · `project_documentations` · `berkas_pengajuan` · `berkas_penyusun` · `berkas_validasi` · `activity_logs` · `project_green_certificates` · `project_esg_assessments` · `learning_categories` · `learning_contents` · `learning_attachments` · `technical_help_links` · `project_archives` · `project_gallery` · `stakeholder`

Sumber tunggal skema: **`src/lib/pg/schema.ts`**. Ekstensi `pg_trgm` dipakai untuk pencarian (Master Project, Berkas, BLC).

### 3.4 Koleksi MongoDB (5)

`heroes` · `portfolio_projects` · `green_building_certificates` · `social_posts` · `clients` — hanya untuk konten landing; index dibuat lazy pada request pertama.

---

## 4. Status Pengujian & Kualitas

| Pemeriksaan | Perintah | Hasil | Tanggal |
|---|---|---|---|
| Unit + komponen test | `npm test` | **397/397 PASS**, 82 suite, 65 file, 0 fail, exit 0 | 16 Des 2026 |
| TypeScript | `npx tsc --noEmit` | PASS (exit 0) | 16 Des 2026 |
| ESLint | `npx eslint <file berubah>` | PASS (exit 0) untuk seluruh file baru/berubah scope P4 Stakeholder (16 Des 2026), 5 file scope revisi Green Building, 9 file scope link Regulation, dan 6 file scope rename BLC; 2 file lama (`src/components/landing/GreenBuilding.tsx`, `src/app/dashboard/green-building/[id]/edit/page.tsx`) punya **7 masalah pre-existing** (6 error + 1 warning, `react-hooks/*`) identik dengan `HEAD` — tidak diubah, lihat TD-14 | 15 Des 2026 |
| Build produksi | `npm run build` | **PASS** (exit 0), `output: "standalone"` (Project Archive + revisi Master Project + revisi PDOC + Gallery Project + search Template & Form + revisi Green Building CMS + reaktivasi/link Regulation + rename BLC + modul Stakeholder; route `/dashboard/stakeholder`, `/dashboard/stakeholder/new`, `/dashboard/stakeholder/[id]/edit`, `/api/stakeholder`, `/api/stakeholder/[id]`, `/dashboard/project-documentation/gallery`, `/dashboard/template-form`, `/dashboard/learning/certificate`, dan route Regulation terbentuk) | 16 Des 2026 |
| Hygiene diff | `git diff --check` | PASS (exit 0) | 15 Des 2026 |

**Security patch — sudah diterapkan dan terpasang:**

| Paket | Versi terpasang | Catatan |
|---|---|---|
| `next` | **16.4.6** | patch keamanan (commit `d24fa71`, `a4aa8a3`) |
| `react` / `react-dom` | **19.3.1** | idem |
| `zod` | 4.6.7 | perbaikan vulnerability (`a4aa8a3`) |
| `@vercel/blob` | 2.9.0 | **devDependency** — hanya untuk `scripts/migrate-blob-to-minio.ts`; tidak di-import `src/` |

**Cakupan test:** logika domain murni (skor MSL, agregasi summary, permission/RBAC, schema Zod, storage path, PDF engine, navigasi sidebar) + beberapa komponen React (`@testing-library/react` + `jsdom`). **Tidak ada** E2E/Playwright, tidak ada CI — semua dijalankan manual.

---

## 5. Technical Debt & Pending Tasks

| ID | Prioritas | Item | Tindakan yang disarankan |
|---|---|---|---|
| TD-01 | HIGH | **CSP belum dipasang.** `next.config.ts` hanya memasang `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy` | Susun CSP Report-Only → enforce (perhatikan gambar Blob remote + inline style) |
| TD-02 | HIGH | **Belum ada CI.** `tsc`/`eslint`/`test`/`build` hanya dijalankan manual | Tambahkan pipeline (tsc + eslint + npm test) minimal untuk PR |
| TD-03 | MEDIUM | **7 area belum diverifikasi visual/runtime Vercel:** Regulation, Sertifikasi GB, ESG, BLC, Dashboard SASAA + Kelola Foto, Project Archive (Archive + Control Archive), revisi tampilan (sidebar, kartu SASAA, INNOVATION); **ditambah (a) revisi Master Project (status + filter tahun/status), (b) revisi PDOC (filter `project_year`/`project_status` + badge), (c) Gallery Project (submenu PDOC, tabel + CRUD Admin & Head Office), (d) search nama Template & Form (input Cari Nama, debounce 300 ms, Reset, empty state "Tidak ada hasil."), (e) revisi Green Building CMS (dropdown level `Pratama`/`Madya`/`Utama` + default `Certified` di form add, nilai level terisi di form edit, baris `Level:` di preview CMS, badge level di kartu landing dan hilang bila level kosong), (f) verifikasi pasca-login penonaktifan sementara CST + submenu Regulation: halaman CST dan sub-route → 404, slug nonaktif (`sni`, `standar-internasional`) → 404, 3 submenu aktif tetap berjalan, sidebar tidak menampilkan accordion CST, (g) reaktivasi `peraturan_pemerintah` + label "Regulasi": sidebar dan halaman menampilkan "Regulasi" di `/dashboard/regulation/peraturan-pemerintah`, key/slug tetap, 2 submenu lain (`sni`, `standar_internasional`) tetap nonaktif dan tidak tampil di sidebar, (h) dokumen Regulation bersumber Link: dialog toggle File/Link, simpan link `http(s)://`, dokumen link di tabel menampilkan badge LINK + tombol "Buka link ↗" tanpa Preview/Unduh, dokumen upload tetap Preview + Unduh + watermark NIP, ganti sumber link↔upload, `GET /api/regulation/document/<id-link>/file` → 404, metadata-only update tidak mengubah sumber, (i) rename label BLC "Certificate" → "Informasi": sidebar BLC, judul/empty state `/dashboard/learning/certificate`, tab admin, form dan label tipe menampilkan "Informasi" sementara key internal `certificate`/slug/href tetap; verifikasi tanpa sesi hanya 307 ke `/login`, jadi belum terverifikasi visual | (j) modul **Stakeholder**: item sidebar tunggal "Stakeholder" setelah Template & Form dengan ikon single user, tabel + badge Jenis (Tenaga Ahli/Konsultan/BIM Modeller + fallback), search debounce 300 ms, pagination 10/halaman urutan `asc(name), asc(id)`, tombol Tambah + halaman `/dashboard/stakeholder/new` dan `/[id]/edit`, hapus via `window.confirm`, duplikat nama → 409, link portofolio membuka tab baru, role Management/Project read-only (tanpa Aksi/Tambah), Admin & Head Office CRUD | Owner cek di Vercel dengan 4 role, lalu naikkan status di `FEATURE_REGISTER.md` |
| TD-04 | MEDIUM | `.env.example` ada di disk tetapi **gitignored** (`.gitignore:44` = `.env*`), hanya memuat 4 variabel, dan belum memuat 7 variabel `S3_*` | Track ulang (`!.env.example`) + lengkapi seluruh nama variabel (DB, MinIO, bootstrap admin) |
| TD-05 | MEDIUM | Feed publik **Green Building CMS masih 0 item** (empty state) | Pastikan minimal 1 sertifikat berstatus `Published` |
| TD-06 | MEDIUM | Foto profil: blob orphan bila PATCH gagal, tanpa compare-and-set, tanpa rate limit, pesan 400 generik | Cleanup best-effort + validasi pesan |
| TD-07 | MEDIUM | **`0031_user_activity_logs` belum tercatat APPLIED** | Konfirmasi ke database, lalu catat di dokumen |
| TD-08 | LOW | BLC tab **Kategori** read-only (API belum punya PATCH/DELETE kategori) | Tambahkan kontrak API bila dibutuhkan |
| TD-09 | LOW | Navbar desktop kini 6 item `space-x-8` + logo 180 px + tombol Portal → berpotensi sesak pada 768–1100 px | Kecilkan spacing di `md` bila terlihat meluber |
| TD-10 | LOW | Index MongoDB dibuat lazy pada request pertama | Buat index saat bootstrap/deploy |
| TD-11 | LOW | Tidak ada retensi/penjadwalan `login_attempts` dan `sessions` kedaluwarsa | Scheduler/cron pembersihan |
| TD-12 | LOW | Beberapa komponen besar (mis. `TemplateFormEditor` ±1.000 baris) | Pecah hanya bila disentuh untuk perubahan fungsional |
| TD-13 | INFO | MSL Engineering & Struktur Organisasi berstatus **frozen** | Jangan refactor tanpa instruksi eksplisit Owner |
| TD-14 | LOW | **7 masalah ESLint pre-existing** (6 error + 1 warning, aturan `react-hooks/*`) di `src/components/landing/GreenBuilding.tsx` dan `src/app/dashboard/green-building/[id]/edit/page.tsx`; identik dengan `HEAD`, ditemukan saat pass revisi Green Building dan tidak diubah | Perbaiki terpisah saat file disentuh untuk perubahan fungsional (hindari setState di effect, akses ref saat render) |

**Pending keputusan produk**

1. **Dashboard SASAA — kartu "Persentase Kelengkapan per Proyek"**: saat ini hanya menampilkan **proyek terpilih** (opsi 1), karena frontend hanya menerima `charts.engDb` untuk proyek terpilih. Bila ingin satu bar per proyek, endpoint agregator harus diperluas (bukan sekadar perubahan tampilan).
2. **Integrasi/ekspansi SASAA** (mis. ringkasan lintas proyek) belum direncanakan.
3. **Kebijakan "frozen"** MSL & Struktur Organisasi belum punya dokumen resmi — masih berdasarkan catatan historis.

---

## 6. Environment & Stack

| Komponen | Versi / Detail |
|---|---|
| Framework | **Next.js 16.4.6** (App Router, `output: "standalone"`) |
| UI | **React 19.3.1** / React DOM 19.3.1 |
| Bahasa | TypeScript **5.9.3** (`strict`) |
| Styling | Tailwind CSS **4.3.3** via `@tailwindcss/postcss`; **tanpa** `tailwind.config.*`; token di `src/app/globals.css` (`--primary #001f3f`, `--secondary #0061a5`, `--surface #ffffff`, `--outline #c3c6cf`, `--background #f8f9ff`) |
| Database utama | **PostgreSQL (Neon)** via `postgres` 3.4.9 + **Drizzle ORM 0.45.4** (`drizzle-kit` 0.31.11) |
| Database konten | **MongoDB** (`mongodb` driver 7.7.0) — 5 koleksi landing |
| Storage | **MinIO (S3-compatible)** — `@aws-sdk/client-s3` 3.1177.0 + `@aws-sdk/s3-request-presigner`; dua endpoint (`S3_ENDPOINT_INTERNAL` untuk head/get/put/delete, `S3_ENDPOINT_PUBLIC` untuk presigned PUT + URL publik), `forcePathStyle`; bucket `wibex-public` untuk gambar CMS/foto proyek, `wibex-private` untuk dokumen Template & Form, Regulation, lampiran BLC, PDF Berkas. `@vercel/blob` hanya devDependency untuk script migrasi |
| PDF | `pdf-lib` 1.17.1 (cover + merge + watermark), `pdfjs-dist` 6.5.438 (viewer), `jspdf` 4.2.1 + `jspdf-autotable` 5.0.9 (export client-side) |
| Grafik | `recharts` 3.10.1 |
| Tanda tangan | `signature_pad` 5.1.7 (TTD inline Berkas) |
| Validasi | `zod` 4.6.7 |
| Auth | `bcryptjs` 3.0.3, sesi opaque di PostgreSQL (tanpa NextAuth) |
| Runtime lokal | Node **v24.18.0**, npm **12.2.3**, Windows (Git Bash) |
| Deploy | Vercel (runtime Owner); build lokal PASS |
| Test tooling | `tsx` 4.23.15, `jsdom` 31.0.1, `@testing-library/react` 16.3.3 |

**Script:** `dev` · `build` · `start` · `lint` · `test` (`node --import tsx --test "src/**/*.test.ts" "src/**/*.test.tsx"`).

**Environment variable (nama saja, jangan pernah dicetak nilainya):** `DATABASE_URL`, `DIRECT_URL`, `MONGODB_URI`, `MONGODB_DB_NAME`, `S3_ENDPOINT_INTERNAL`, `S3_ENDPOINT_PUBLIC`, `S3_REGION`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_BUCKET_PUBLIC`, `S3_BUCKET_PRIVATE`, `ADMIN_NIP`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`, `ADMIN_POSITION`, `NODE_ENV`. **Legacy (hanya untuk script migrasi):** `BLOB_READ_WRITE_TOKEN`, `CMS_BLOB_READ_WRITE_TOKEN`, `BLOB_STORE_ID`, `VERCEL_OIDC_TOKEN`.

**Arsitektur wajib diikuti:** `Client Component → Route Handler (auth + Zod + mapping HTTP) → Service (aturan bisnis + otorisasi) → Repository (Drizzle/Mongo) → DB`. Otorisasi 3 lapis (layout guard, route, `assert*` di service). Permission terpusat di `src/lib/auth/permissions.ts`.

---

## 7. Riwayat Perubahan 2–3 Minggu Terakhir (audit `git log`)

| Tanggal | Modul / peristiwa | Commit kunci |
|---|---|---|
| 16 Des 2026 | **P8 Akumulatif — sinkronisasi dokumentasi governance (Stakeholder + status APPLIED `0036`/`0037`)** — hanya 3 dokumen governance; angka aktual: test 397/397 PASS (82 suite, 65 file), migration 38 file/journal 38 entry, 39 tabel PostgreSQL, 46 permission; `0036_regulation_document_link` dan `0037_stakeholder` APPLIED di lokal (konfirmasi Owner); status produksi `0036` perlu verifikasi lanjutan; **semua perubahan kode J (Stakeholder) belum di-commit** | belum di-commit |
| 16 Des 2026 | **Modul Core Enterprise baru: Stakeholder (standalone)** — tabel `stakeholder` (tanpa FK Master Project), permission `STAKEHOLDER_VIEW` (4 role kanonik) + `STAKEHOLDER_MANAGE` (non-admin Head Office; Admin via super-application), API `/api/stakeholder` + `/[id]`, halaman terpisah `/dashboard/stakeholder`, `/new`, `/[id]/edit` (pola Template & Form), search debounce 300 ms + pagination 10/halaman, badge Jenis, hapus via `window.confirm`, item sidebar tunggal setelah Template & Form (ikon single user), migration `0037_stakeholder` (APPLIED di lokal, konfirmasi Owner 16 Desember 2026; status produksi belum dikonfirmasi), test baru access/schema/sidebar; static check + test 397/397 + build PASS; visual/runtime belum dicek (TD-03) | belum di-commit |
| 15 Des 2026 | **Penonaktifan sementara CST + 3 submenu Standard & Regulation via comment** — 21 file CST di-comment + stub `notFound()`/404 (3 page, 1 layout, 3 route API); sidebar CST di-comment; test CST di-comment/disesuaikan; 3 entry Regulation (`sni`, `peraturan_pemerintah`, `standar_internasional`) di-comment di `REGULATION_DISCIPLINES` + `REGULATION_DISIPLIN_DESCRIPTIONS` + `REGULATION_MENU_LABELS`, 2 submenu tersisa (`prosedur_wika`, `lainnya`); file shared/DB/permission tidak diubah; static check + build PASS (377/377, 78 suite; turun dari 427/92 karena test CST di-comment); uncomment untuk restore | `a40bf58` (Owner, 15 Des 2026) |
| 15 Des 2026 | **Rename label tampilan BLC "Certificate" → "Informasi"** — sidebar (`learningMenu`), halaman `/dashboard/learning/certificate` (judul + empty message), tab admin, label tipe (`LEARNING_TYPE_LABELS`), form (opsi, validasi, teks bantuan), test sidebar; key internal `certificate`, slug `/dashboard/learning/certificate`, enum DB, nama file/komponen tetap; kata "sertifikat" (Indonesia) tetap; Certificate Green Building tidak disentuh; static check + build PASS (384/384, 79 suite) | `a40bf58` (Owner, 15 Des 2026) |
| 15 Des 2026 | **Dokumen Standard & Regulation dapat bersumber Link (URL)** — migration `0036_regulation_document_link` (4 `DROP NOT NULL` kolom file, tambah `source_type` + `link_url` nullable, 3 CHECK baru, CHECK lama utuh; **APPLIED di lokal, konfirmasi Owner 16 Desember 2026; status produksi perlu verifikasi**); baris lama `source_type NULL` dianggap upload; validasi link `http(s)://` maks 2000; DTO tambah `source_type` + `link_url`; dialog toggle File/Link; tabel link → "Buka link ↗" tanpa Preview/Unduh, file → Preview + Unduh + watermark NIP existing (tidak diubah); tanpa permission baru; tanpa normalisasi data lama; static check + build PASS (384/384, 79 suite) | `a40bf58` (Owner, 15 Des 2026) |
| 15 Des 2026 | **Reaktivasi submenu `peraturan_pemerintah` + label "Regulasi"** — uncomment entry di `REGULATION_DISCIPLINES`, `REGULATION_DISIPLIN_DESCRIPTIONS`, `REGULATION_MENU_LABELS`; label tampilan menjadi "Regulasi"; key `peraturan_pemerintah` dan slug `/dashboard/regulation/peraturan-pemerintah` TETAP; `sni` dan `standar_internasional` tetap nonaktif; DB/CHECK tidak berubah; static check + build PASS (377/377, 78 suite saat pass) | `a40bf58` (Owner, 15 Des 2026) |
| 15 Des 2026 | **Revisi Green Building CMS: opsi level Pratama/Madya/Utama, default Certified, badge level landing, preview CMS** — `LEVEL_OPTIONS` + `DEFAULT_LEVEL_OPTION` (`src/lib/demo/green-building.ts`); helper murni `src/lib/green-buildings/landing-mapper.ts` + test baru; badge level di kartu landing di bawah nama proyek (hanya bila level tidak kosong); `CertificateForm` default `DEFAULT_LEVEL_OPTION`; `CertificatePreview` prop `level` (`Level: {level || "-"}`); halaman edit meneruskan `level`; tanpa perubahan API/schema/migration/RBAC; static check + build PASS (427/427, 92 suite) | `a40bf58` (Owner, 15 Des 2026) |
| 15 Des 2026 | **Search Nama di Template & Form** — `q` opsional server-side (`templateFormListQuerySchema`, trim, max 200), `ilike(name, %q%)` dengan `escapeLikePattern`, debounce 300 ms, tombol Reset, empty state "Tidak ada hasil." khusus saat `q` aktif; hanya kolom `name`; tanpa migration, tanpa pagination, tanpa perubahan sidebar/RBAC; static check + build PASS | `a40bf58` (Owner, 15 Des 2026) |
| 15 Des 2026 | **Submenu Gallery Project di PDOC** — tabel independen `project_gallery` (nama proyek manual + link `https://`), CRUD Admin & Head Office (`PROJECT_GALLERY_MANAGE`), baca reuse `DOCUMENTATION_VIEW`, API `/api/project-gallery` + `/[id]`, halaman `/dashboard/project-documentation/gallery`, item sidebar setelah Summary Report; migration `0035_project_gallery` (APPLIED di lokal, laporan Owner 15 Desember 2026; status produksi perlu verifikasi); tanpa pagination; static check + build PASS | `a40bf58` (Owner, 15 Des 2026) |
| 15 Des 2026 | **Revisi PDOC** — filter `project_year` + `project_status` di Rekap & Summary, badge status proyek, respons `project_status` + `project_available_years` (additive; `available_years` lama tetap tahun dokumentasi), Export PDF ikut filter; static check + build PASS | `a40bf58` (Owner, 15 Des 2026) |
| 15 Des 2026 | **Revisi Master Project** — kolom `status` (finish/on_progress, default finish), `year` 2000–2100, filter tahun + status, field Status di form; migration `0034_master_project_status` (APPLIED di lokal, laporan Owner 15 Desember 2026; status produksi perlu verifikasi); static check + build PASS | `a40bf58` (Owner, 15 Des 2026) |
| 15 Des 2026 | **Project Archive (Archive + Control Archive)** — backend Sub-fase 1 + UI/sidebar/test Sub-fase 2; migration `0033_project_archives` (APPLIED di lokal, laporan Owner 15 Desember 2026; status produksi perlu verifikasi); static check PASS | `a40bf58` (Owner, 15 Des 2026) |
| 25 Nov 2026 | **Storage beralih dari Vercel Blob ke MinIO (S3-compatible)**: 7 token route presigned PUT, 2 bucket, script migrasi `--dry-run` · audit P2 (dead code & dependensi) · dokumen `ROADMAP.md` (Fase 1–4) | `c9fc8b1` |
| 24 Nov 2026 | User Directory: posisi Manager, user activity log, proteksi admin terakhir, foto profil · Berkas TTD inline · Dashboard SASAA struktur baru (6 grafik, tabel KM, banner GB) · revisi sidebar (urutan, panel biru, border, rata kiri) · revisi pra-deploy | `aaa326a`, `a30c6cb`, `2382319`, `b9477c8`, `8a3270f`, `d5f9ae8`, `8964561`, `dcbf13e` |
| 23 Nov 2026 | **Building Learning Center (BLC)** core enterprise + recap dokumentasi | `b833ca7`, `b34c30e` |
| 20 Nov 2026 | Penyesuaian layout PDF Berkas | `d11577f` |
| 19 Nov 2026 | `output: "standalone"`, perbaikan vulnerability zod, ignore `.cloud-attachments` | `1825357`, `a4aa8a3`, `2842b4e` |
| 18 Nov 2026 | **Sertifikasi Green Building + Penilaian ESG** (migration 0028/0029) · reorder sidebar Core Enterprise | `a6cbe60`, `05898d5`, `4ab2ef7`, `9d52086` |
| 16 Nov 2026 | **Standard & Regulation** (migration 0027) | `d688472` |
| 12 Nov 2026 | **Dashboard SASAA + Kelola Foto** (0026) + security patch Next/React · **Dashboard Welcoming** (0025) · Berkas Sprint 2 + audit + index (0023/0024) | `bb7228f`, `d24fa71`, `eb77e1c`, `c4176cf`, `1eb9280`, `9684fc1` |
| 10–11 Nov 2026 | Berkas Sprint 1 V1 (cover, kode seri, watermark) · CST · PDOC | `1668685`, `d3813b3`, `5636113`, `a7527e1` |
| 8–9 Nov 2026 | **Metode Kerja Standar** (0016) · KM sidebar fix · verifikasi PDOC/CST/MKS/KM | `1857f51`, `9dd9f5d`, `c053c48` |

Detail per perubahan (file, keputusan, hasil verifikasi) ada di `DEVELOPMENT_MASTER_LOG.md`.

---

## 8. Aturan Kerja untuk AI Berikutnya

1. **Baca kode dulu, ubah kemudian.** Dokumen ini ringkasan; detail perilaku ada di file.
2. **Periksa `git status` sebelum bekerja.** Pekerjaan A–I sudah masuk commit `a40bf58` (Owner, 15 Desember 2026); **working tree tidak bersih**: pekerjaan J (modul Stakeholder) selesai di kode/test/build tetapi belum di-commit (`src/lib/pg/schema.ts`, `src/lib/auth/permissions.ts`, `src/components/dashboard/DashboardSidebar.tsx`, `drizzle/meta/_journal.json`, `drizzle/0037_stakeholder.sql`, `drizzle/meta/0037_snapshot.json`, `src/lib/stakeholder/`, `src/app/api/stakeholder/`, `src/app/dashboard/stakeholder/`, `src/components/dashboard/stakeholder/`, `src/components/dashboard/stakeholderSidebar.test.ts`), ditambah 3 file `docs/development/{CURRENT_PROJECT_STATE,DEVELOPMENT_MASTER_LOG,FEATURE_REGISTER}.md` yang termodifikasi setelah pass dokumentasi ini. Jangan `git add .`, jangan revert, dan jangan menghapus perubahan yang bukan milik Anda.
3. **Jangan pernah** menjalankan migration/seed, deploy, commit, atau push tanpa instruksi eksplisit Owner.
4. **Jangan mencetak** nilai environment/secret di chat, log, atau file.
5. **Hormati fitur frozen** (MSL Engineering, Struktur Organisasi): usulkan, jangan langsung refactor.
6. **Ikuti pola yang ada**: Route → Service → Repository, permission terpusat, Zod di batas HTTP, storage DB-first, error domain → HTTP (bukan 500).
7. **Migration baru**: tambahkan file di `drizzle/` (jangan edit migration lama) + perbarui `src/lib/pg/schema.ts` pada perubahan yang sama.
8. **Setelah mengubah kode**: jalankan `npx tsc --noEmit`, `npx eslint <file>`, dan `npm test`; jalankan `npm run build` bila menyentuh routing/konfigurasi. Laporkan hasil sebenarnya.
9. **Bahasa**: kode & komentar Inggris; teks UI dalam Bahasa Indonesia.
10. **UI belum dianggap "verified"** hanya karena static check PASS — verifikasi visual/runtime adalah keputusan Owner.

---

## 9. Yang Belum Terverifikasi (jujur)

- Verifikasi visual pasca-login untuk penonaktifan sementara CST + submenu Standard & Regulation: halaman `/dashboard/calculation-sheet-template` dan sub-route harus 404; `sni` dan `standar_internasional` tetap nonaktif (slug 404, tidak tampil di sidebar); `peraturan_pemerintah` sudah aktif kembali dengan label "Regulasi" (slug `/dashboard/regulation/peraturan-pemerintah`, key tetap); 3 submenu aktif (`prosedur_wika`, `peraturan_pemerintah`/Regulasi, `lainnya`) berjalan; sidebar tidak menampilkan accordion CST. Verifikasi tanpa sesi saat ini hanya mengembalikan 307 ke `/login`, jadi belum terverifikasi visual.
- Verifikasi visual pasca-login dokumen Regulation sumber Link: toggle File/Link di dialog, simpan link `http(s)://` (validasi maks 2000), tabel menampilkan badge LINK + tombol "Buka link ↗" (`target="_blank" rel="noopener noreferrer"`) tanpa Preview/Unduh, dokumen upload tetap Preview + Unduh + watermark NIP, ganti sumber link↔upload menghapus/menambah file dengan benar, metadata-only update tidak mengubah sumber, `GET /api/regulation/document/<id-link>/file` → 404, data lama (`source_type NULL`) tetap tampil sebagai upload.
- Verifikasi visual pasca-login rename label BLC: sidebar "Informasi", judul dan empty state `/dashboard/learning/certificate` memakai "Informasi", tab admin "Informasi", opsi tipe di form "Informasi"; key internal `certificate`, slug `/dashboard/learning/certificate`, enum DB, dan nama file/komponen tidak berubah; kata "sertifikat" (Indonesia) tetap; Certificate Green Building tidak berubah.
- Verifikasi visual pasca-login modul Stakeholder: item sidebar tunggal "Stakeholder" setelah Template & Form dengan ikon single user; tabel menampilkan kolom Nama, Jenis (badge warna + fallback), Contact Person, Portofolio, Aksi (Aksi/Tambah hanya untuk Admin & Head Office); search debounce 300 ms + Reset + empty state ("Tidak ada hasil." vs "Belum ada Stakeholder."); pagination 10/halaman urutan `asc(name), asc(id)`; halaman `/dashboard/stakeholder/new` dan `/[id]/edit` (guard manage), duplikat nama → 409, hapus via `window.confirm`, link portofolio membuka tab baru; Management & Project read-only.
- Status APPLIED migration `0031` (belum tercatat di dokumen mana pun); `0033`, `0034`, `0035`, `0036_regulation_document_link`, dan `0037_stakeholder` sudah **APPLIED di lokal** (konfirmasi Owner, 16 Desember 2026); **status produksi `0036` perlu verifikasi lanjutan** (Owner merencanakan migrate produksi menyusul) dan status produksi `0033`–`0035`, `0037` belum dikonfirmasi; drift schema terhadap database produksi juga belum diperiksa.
- Visual/runtime Vercel untuk 7 area pada TD-03, termasuk RBAC 4 role di modul-modul baru (termasuk Management/Project read-only dan Admin/Head Office CRUD di Project Archive), revisi Master Project (kolom Status, filter Tahun + Status, field Status di form), revisi PDOC (filter `project_year`/`project_status` + badge), Gallery Project (tabel, search + Reset, tombol CRUD hanya Admin/HO, modal tambah/edit/hapus, item sidebar di bawah Summary Report), search nama Template & Form (input Cari Nama, debounce 300 ms, tombol Reset, empty state "Tidak ada hasil." vs "Belum ada Template & Form.", 4 role), dan revisi Green Building CMS (dropdown Level di form add memuat `Pratama`/`Madya`/`Utama` di belakang opsi lama dengan default `Certified`, form edit memakai level tersimpan, preview CMS menampilkan `Level: ...`, badge level di kartu landing tampil di bawah nama proyek dan hilang bila level kosong; catatan: CMS dikelola Admin/Head Office, landing publik), reaktivasi `peraturan_pemerintah` + label "Regulasi" (2 submenu lain tetap nonaktif), dokumen Regulation sumber Link (toggle File/Link, "Buka link ↗" tanpa Preview/Unduh, file tetap Preview + Unduh + watermark NIP, 404 route file untuk dokumen link), dan rename label BLC "Certificate" → "Informasi" (key internal/slug tetap).
- Koreksi dokumentasi lain yang masih tertunda (di luar 3 dokumen governance ini, tidak diubah pada pass ini): `docs/design/PDOC_P2_AUDIT.md` masih menyebut `src/lib/documentation/access.ts` (file tidak ada; helper PDOC ada di `src/lib/project-documentation/service.ts`, helper Gallery di `src/lib/project-gallery/access.ts`); `docs/audit/04_DATABASE_SCHEMA.md` §2.8 (`template_forms`) belum menampilkan timestamp; `TECHNICAL_HELP_MANAGE` Admin-only sudah benar di ketiga dokumen governance ini (`NON_ADMIN_PERMISSION_ROLES["TECHNICAL_HELP_MANAGE"] = []`, 15 Desember 2026).
- Alur upload storage (MinIO) nyata: Regulation (PDF/Word/Excel/ZIP), BLC (thumbnail + lampiran), foto proyek SASAA, foto profil.
- Tampilan sidebar hasil redesign pada layar HP/drawer (kontras border 40%, panel biru, wrap label panjang).
- Tampilan navbar dengan 6 item pada lebar 768–1100 px.
- Isi database produksi (jumlah user, role, data konten), status deployment Vercel, dan domain.
- Kebijakan resmi "frozen" MSL & Struktur Organisasi.
