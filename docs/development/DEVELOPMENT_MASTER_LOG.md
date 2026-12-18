# DEVELOPMENT MASTER LOG — BDWIKA / WIBEX

Catatan kronologis perubahan yang dikerjakan melalui sesi pengembangan terpandu (audit → approval → implementasi → verifikasi).
Dokumentasi audit repository ada di `docs/audit/`; dokumen ini mencatat **perubahan kode dan/atau dokumentasi/governance**, bukan hasil audit.

---

## DL-2026-12-18-02 — Filter Tahun Proyek (dari Master Project) di Engineering Database (Semua 6 Kategori) + P8 Akumulatif Sinkronisasi Governance

| Field | Nilai |
|---|---|
| Feature ID | `ENT-ENGDB` |
| Tanggal | 18 Desember 2026 |
| Status | **SELESAI IMPLEMENTASI — verifikasi visual pasca-login pending (TD-03)**; tsc/eslint/test 422/422/build PASS; **sudah di-commit & di-push** (`e779eee`); sinkronisasi 3 dokumen governance (P8 Akumulatif) |
| Commit | **`e779eee`** — `refactor(engDB) : add year filter` (sudah di-push ke `main`) |
| Branch | `main` |
| Migration | **tidak ada migration** — 40 file (`0000`–`0039`) + journal 40 entry tetap; `0039_esg_bast1_status` masih **BELUM APPLIED** (belum ada konfirmasi migrate); `0038` APPLIED di lokal (konfirmasi Owner sebelumnya); status produksi `0036` perlu verifikasi lanjutan |

### Konteks
Permintaan Owner: menambahkan filter tahun proyek di halaman kategori Engineering Database untuk semua 6 kategori. Sumber tahun dari `master_projects.year` (join existing), server-side, kombinasi AND dengan search `q`, tombol Reset, tanpa migration, tanpa permission baru, tanpa perubahan sidebar, tanpa perubahan DTO/kolom tabel.

### Temuan audit (diverifikasi dari output aktual)
- `engineering_database_entries` sudah punya FK `project_id` uuid NOT NULL → `master_projects.id` (`ON DELETE RESTRICT`) + index `project_id` dan `(category, project_id)`; tidak ada kolom tahun di entries.
- `master_projects.year` integer NOT NULL, CHECK 2000–2100, index `master_projects_year_idx`; sudah ada `innerJoin(masterProjects)` di repository Eng DB.
- List saat ini (`listEngineeringDatabaseEntryRows`) hanya filter `category` + `q`; tanpa count/pagination; response `{ data }` tanpa meta.
- Zod `engineeringDatabaseListQuerySchema` tidak `.strict()`, hanya `category` + `q`; belum ada `project_year`.
- UI halaman kategori hanya input search (debounce 300 ms), tanpa dropdown/tombol Reset; counter `{rows.length} entri`.
- Test Eng DB hanya `engineeringDatabaseMonitoring.test.ts` (4 test, tidak terpengaruh); belum ada test schema/filter Eng DB.
- Pola acuan: Master Project (`listMasterProjectYears()`, `z.coerce.number().int().min(2000).max(2100)`, `meta.available_years`); PDOC (`project_year`, `listProjectYears()`).

### Keputusan
- Param query `project_year` opsional (int 2000–2100) — konvensi PDOC, tidak konflik.
- Field meta `available_years` di-scope ke kategori (hanya tahun yang punya entri di kategori itu), urut desc; response `{ data, meta: { available_years } }` additive dari `{ data }`.
- Kombinasi AND: `category` (wajib) + `q` (opsional) + `project_year` (opsional).
- Schema list query tetap non-strict (param asing diabaikan); DTO item dan kolom tabel tidak berubah; tanpa permission baru (reuse `ENGINEERING_DATABASE_VIEW`); sidebar tidak berubah; tanpa migration.
- UI: dropdown "Tahun" (opsi "Semua tahun" + daftar dari `meta.available_years`), tombol Reset, empty state dibedakan (filter aktif vs kosong).

### Implementasi (file)
- `src/lib/engineering-database/schema.ts` — tambah `project_year` di `engineeringDatabaseListQuerySchema`.
- `src/lib/engineering-database/repository.ts` — `listEngineeringDatabaseEntryRows(category, q?, projectYear?)` dengan `eq(masterProjects.year, projectYear)` digabung AND; fungsi baru `listEngineeringDatabaseEntryYears(category)` (distinct `master_projects.year` via join + filter category, desc); `entryColumns` dan query lain tidak diubah.
- `src/lib/engineering-database/service.ts` — `listEngineeringDatabaseEntries(actor, category, query?: { q?: string; projectYear?: number })` → `{ items, availableYears }` via `Promise.all`; `toItem` tidak diubah.
- `src/app/api/engineering-database/route.ts` — GET membaca `project_year` (`trim() || undefined`), response `{ data, meta: { available_years } }`; endpoint lain tidak diubah.
- `src/components/dashboard/engineering-database/EngineeringDatabaseCategoryPage.tsx` — state `yearFilter` + `availableYears`; `listEndpoint` mengirim `project_year`; dropdown "Tahun"; tombol Reset; empty state "Tidak ada proyek yang cocok dengan filter."; counter, debounce, tombol Monitoring/Tambah tidak diubah.
- `src/lib/engineering-database/schema.test.ts` (baru) — 8 test (`node:test`): category valid/invalid, project_year opsional/coerce/batas 2000 & 2100/di luar rentang/non-angka, q ≤ 200, param asing diabaikan.
- Pemanggil `listEngineeringDatabaseEntries`: hanya route GET list; tidak ada pemanggil lain yang perlu disesuaikan.

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npx tsc --noEmit` | PASS (exit 0) | Freebuff |
| `npx eslint` 6 file scope | PASS (exit 0) | Freebuff |
| `npm test` | **422/422 PASS**, 85 suite, 69 file, 0 fail (naik dari 414/414, 84 suite) | Freebuff |
| `git diff --check` | PASS (exit 0) | Freebuff |
| `npm run build` | PASS (exit 0) | Freebuff |
| Commit / push | `e779eee` di-push ke `main`; working tree bersih sebelum pass dokumen ini | Freebuff |
| Migration / journal | 40 file (`0000`–`0039`) / 40 entry (tidak berubah) | `drizzle/` + `drizzle/meta/_journal.json` |
| Tabel / permission | 39 tabel / 46 permission (tidak berubah) | `src/lib/pg/schema.ts` / `src/lib/auth/permissions.ts` |

### Keputusan teknis kecil
- Tombol Reset dirender di baris filter (bukan di dalam tabel kosong) karena `EngineeringDatabaseTable.tsx` tidak diubah.
- `availableYears` selalu diambil dari meta yang di-scope kategori, sehingga opsi tahun tidak hilang saat filter aktif.
- Test schema tidak memuat kasus `project_year: ""` karena route menormalkan string kosong menjadi `undefined` sebelum parse.

### Catatan risiko (Monitoring BIM, tidak berubah)
- Dependensi Google Sheets "Publish to web" (data publik, cache/update non-realtime); sheet harus tetap publik dan di bawah batas publish; tautan pubhtml saat ini menampilkan error "data melebihi batas kanvas publish" → perlu re-publish Owner sebelum UAT; CSP belum aktif (TD-01) → saat aktif perlu `frame-src https://docs.google.com`.

### Pending
- Verifikasi visual pasca-login 4 role: dropdown Tahun, kombinasi q + project_year, Reset, empty state, daftar tahun menyesuaikan kategori, tombol Monitoring/Tambah tidak berubah, response API `{ data, meta: { available_years } }`. Masuk TD-03.
- Konfirmasi status APPLIED `0039_esg_bast1_status` bila belum; status produksi `0036` masih perlu verifikasi lanjutan.
- Re-publish sheet Google (Monitoring BIM) oleh Owner; pass dokumen ini belum di-commit dan belum di-push.

---

## DL-2026-12-18-01 — Tombol "Monitoring" (Iframe Google Sheets) di Engineering Database → BIM + P8 Mini Sinkronisasi Governance

| Field | Nilai |
|---|---|
| Feature ID | `ENT-ENGDB` |
| Tanggal | 18 Desember 2026 |
| Status | **SELESAI IMPLEMENTASI — verifikasi visual pasca-login pending (TD-03)**; tsc/eslint/test 414/414/build PASS; sinkronisasi 3 dokumen governance pada pass yang sama |
| Commit | **`a2890d1`** — `feat(engineering-database): add BIM monitoring iframe page and button; docs: sync governance` (sudah di-push; awalnya dicatat belum di-commit saat entri ini dibuat) |
| Branch | `main` |
| Migration | **tidak ada migration** — 40 file (`0000`–`0039`) + journal 40 entry tetap; `0039_esg_bast1_status` masih **BELUM APPLIED** (belum ada konfirmasi migrate); `0038` APPLIED di lokal (konfirmasi Owner sebelumnya) |

### Konteks
Permintaan Owner: menampilkan tautan Google Sheets sebagai webview monitoring di Engineering Database → BIM. Metode **iframe murni** dipilih (URL di-hardcode di konstanta; tanpa backend/API/DB, tanpa parameter query tambahan). Tombol "Monitoring" di header halaman BIM sejajar dengan tombol "Tambah BIM"; halaman baru `/dashboard/engineering-database/bim/monitoring` berisi iframe Google Sheets.

### Temuan audit (sebelum implementasi)
- Engineering Database memakai folder dinamis `src/app/dashboard/engineering-database/[category]/page.tsx` + folder statis `msl/` dan `summary/`; folder statis di level `[category]` valid.
- Kategori `BIM` memakai key persis `"BIM"` dengan slug `"bim"` → href `/dashboard/engineering-database/bim`; tombol Tambah hanya untuk `canManage` (Admin, Head Office, Project).
- Permission `ENGINEERING_DATABASE_VIEW` mencakup 4 role kanonik (Admin via super, Head Office, Project, Management) → dipakai ulang; `ENGINEERING_DATABASE_MANAGE` tidak berubah.
- Sidebar accordion Engineering Databases dibangun dari konstanta kategori — tidak ada item Monitoring dan tidak diubah.
- Satu-satunya iframe existing ada di halaman sharing BLC (video embed); tidak ada konflik nama `monitoring`/`pubhtml`.
- Guard view sudah ada di layout `src/app/dashboard/engineering-database/layout.tsx` (`getCurrentUser` + `canViewEngineeringDatabase` → redirect `/dashboard`), termasuk untuk folder statis turunan.

### Keputusan
- Metode iframe (bukan CSV/API/fetch backend); URL di konstanta tunggal `BIM_MONITORING_URL` di `src/lib/engineering-database/monitoring.ts` (domain `docs.google.com`, publish-to-web `pubhtml`, `gid=711672352&single=true`; tidak dicetak penuh di dokumen).
- Tombol "Monitoring" hanya dirender saat `category === "BIM"`, untuk semua viewer; urutan di wadah flex kanan header: Monitoring (kiri) lalu Tambah (kanan); kelas Monitoring `bg-secondary hover:bg-primary` + ikon monitor SVG; tombol Tambah tetap `bg-primary` dan tidak diubah.
- Halaman monitoring berupa server component, mewarisi guard layout Engineering Database (tanpa `layout.tsx` baru), tanpa cek auth tambahan di page.
- Tanpa migration, tanpa permission baru, tanpa perubahan sidebar, tanpa dependency npm baru, tanpa perubahan `next.config.ts`.

### Implementasi (file)
- `src/lib/engineering-database/monitoring.ts` (baru) — `export const BIM_MONITORING_URL = "..."` (URL pubhtml persis).
- `src/app/dashboard/engineering-database/bim/monitoring/page.tsx` (baru) — server component; badge "Core Enterprise • Engineering Databases • BIM"; `<h1>Monitoring BIM</h1>`; deskripsi "Pantau data monitoring BIM melalui Google Sheets."; tombol Kembali → `/dashboard/engineering-database/bim` dan "Buka di Google Sheets" (`target="_blank" rel="noopener noreferrer"`); section `overflow-hidden rounded-xl border border-outline bg-surface shadow-sm` berisi `<iframe src={BIM_MONITORING_URL} title="Monitoring BIM" className="h-[80vh] w-full" loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />` tanpa sandbox; teks fallback "Bila data tidak tampil, buka di Google Sheets." + link tab baru.
- `src/components/dashboard/engineering-database/EngineeringDatabaseCategoryPage.tsx` (diubah) — wadah flex kanan header berisi tombol Monitoring (hanya `category === "BIM"`) di kiri tombol Tambah; perilaku tombol Tambah, tabel, filter, aksi, skeleton tidak diubah.
- `src/components/dashboard/engineeringDatabaseMonitoring.test.ts` (baru) — 4 test (`node:test` + `node:assert/strict`, pola readFileSync/existsSync): file route ada; page memuat "Monitoring BIM", `BIM_MONITORING_URL`, `referrerPolicy`, `loading="lazy"`, `h-[80vh]`; konstanta memuat domain Google Sheets + `gid=711672352`; komponen memuat label Monitoring + href `/dashboard/engineering-database/bim/monitoring`.

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npx tsc --noEmit` | PASS (exit 0) | Freebuff |
| `npx eslint` 4 file scope | PASS (exit 0) | Freebuff |
| `npm test` | **414/414 PASS**, 84 suite, 68 file, 0 fail (naik dari 410/410, 83 suite) | Freebuff |
| `git diff --check` | PASS (exit 0) | Freebuff |
| `npm run build` | PASS (exit 0); route `/dashboard/engineering-database/bim/monitoring` terbentuk | Freebuff |
| Migration / journal | 40 file (`0000`–`0039`) / 40 entry (tidak berubah) | `drizzle/` + `drizzle/meta/_journal.json` |
| Tabel / permission | 39 tabel / 46 permission (tidak berubah) | `src/lib/pg/schema.ts` / `src/lib/auth/permissions.ts` |
| `git status --short` | hanya 1 file modified + 3 file/folder untracked scope Monitoring (+ 3 dokumen governance pada pass P8 Mini) | Freebuff |

### Catatan teknis / risiko
- Dependensi eksternal Google Sheets "Publish to web": data bersifat publik; iframe dirender Google; cache/update Google tidak real-time.
- Sheet harus tetap publik dan di bawah batas publish Google. Tautan pubhtml saat ini menampilkan error Google "data melebihi batas kanvas publish" → **perlu re-publish oleh Owner sebelum UAT** (bukan bug WIBEX).
- CSP belum dipasang (TD-01); saat CSP diaktifkan nanti perlu `frame-src https://docs.google.com`.
- Iframe cross-origin tidak dapat dideteksi sukses/gagalnya oleh parent; karena itu ada teks fallback + link "Buka di Google Sheets".
- P8 Mini (pass ini): hanya 3 dokumen governance `docs/development/*.md` yang diperbarui; tidak ada perubahan kode di luar scope Monitoring.

### Pending
- Verifikasi visual pasca-login 4 role: tombol Monitoring di halaman BIM (dan tidak ada di kategori lain), halaman monitoring (iframe + tombol Kembali + Buka di Google Sheets), Management melihat Monitoring tanpa Tambah, role tanpa akses Eng DB diarahkan ke `/dashboard`. Masuk TD-03.
- Re-publish sheet Google oleh Owner.
- Konfirmasi status APPLIED `0039_esg_bast1_status` bila belum; status produksi `0036` masih perlu verifikasi lanjutan.
- Kode Monitoring + pass dokumen ini belum di-commit dan belum di-push.

---

## DL-2026-12-17-05 — P8 Akumulatif (pass 17 Desember 2026): Sinkronisasi Dokumentasi Governance K/L/M/N + Status Migrasi

| Field | Nilai |
|---|---|
| Feature ID | lintas modul (dokumentasi) |
| Tanggal | 17 Desember 2026 |
| Status | **DOKUMENTASI** — hanya memperbarui 3 dokumen governance (`docs/development/{CURRENT_PROJECT_STATE,DEVELOPMENT_MASTER_LOG,FEATURE_REGISTER}.md`); tidak mengubah kode, DB, migration, atau konfigurasi |
| Commit | **belum di-commit**; HEAD `6a0667a` — `refactor(stakeholder, Regulation):fix pdf and add a fillter ect` (Owner; memuat K/L/M) |
| Branch | `main` |
| Migration | 40 file (`0000`–`0039`), journal 40 entry; `0033`–`0038` APPLIED di lokal (konfirmasi Owner, 16 Des 2026); `0039_esg_bast1_status` **BELUM APPLIED**; status produksi `0036` perlu verifikasi lanjutan, produksi `0033`–`0035`, `0037`, `0038` belum dikonfirmasi |

### Konteks
Permintaan Owner: P8 Akumulatif — sinkronkan 3 dokumen governance agar mencerminkan empat pekerjaan terbaru (K fix Regulation link, L perbaikan preview, M revisi Stakeholder, N status BAST 1 ESG) plus status APPLIED migrasi. Hanya dokumen; tidak ada perubahan kode.

### Temuan audit (diverifikasi dari output aktual)
- **HEAD aktual `6a0667a`**; working tree hanya berisi perubahan N (BAST 1 ESG): modified `src/lib/pg/schema.ts`, `src/lib/esg-assessment/{constants,schema,service}.ts`, `src/app/api/green-building-esg/esg-assessments/[id]/months/[month]/route.ts`, `src/components/dashboard/green-building-esg/{EsgTable.tsx,api-error.ts}`, `drizzle/meta/_journal.json`; untracked `drizzle/0039_esg_bast1_status.sql`, `drizzle/meta/0039_snapshot.json`, `src/lib/esg-assessment/schema.test.ts`; plus 3 dokumen governance modified.
- Angka aktual: `npm test` **410/410 PASS**, 83 suite, 67 file test, 0 fail; migration **40 file** (`0000`–`0039`) + journal **40 entry**; tabel PostgreSQL **39**; permission RBAC **46**; route API **113**; halaman `page.tsx` **76** (74 di dashboard); komponen `.tsx` **275**; item folder dashboard **25**.
- K/L/M sudah di `6a0667a`; N belum di-commit. `0038_stakeholder_kategori` APPLIED di lokal; `0039_esg_bast1_status` BELUM APPLIED.

### Sinkronisasi dokumentasi (pass ini)
- **`CURRENT_PROJECT_STATE.md`** — metadata (17 Des 2026, HEAD `6a0667a`, working tree N, migration 40 file/40 entry + status APPLIED apa adanya, test 410/410 83 suite 67 file, build PASS); ringkasan eksekutif K/L/M/N; skala kode; §2.2 baris Stakeholder (revisi M), Standard & Regulation (fix K), Penilaian ESG (status N); §3.1–§3.3 `0038`/`0039` + tetap 39 tabel; §4 test/eslint/build aktual; TD-03 butir (k)–(n); §7 baris riwayat K/L/M/N + pass P8; §8 working tree N; §9 verifikasi pasca-login K/L/M/N + status APPLIED `0038`/`0039` + status produksi `0036`.
- **`FEATURE_REGISTER.md`** — tanggal revisi 17 Des 2026; `ENT-REGULATION` (fix K), `ENT-ESG` (status BAST 1), `ENT-STAKEHOLDER` (revisi M + migration `0038`); catatan perbaikan preview (L) pada entri terkait + detail §7; angka test pada entri yang disentuh disinkronkan ke 410/410, 83 suite.
- **`DEVELOPMENT_MASTER_LOG.md`** — entri ini (`-05`) + `-04` (N BAST 1), `-03` (M Stakeholder), `-02` (L preview), `-01` (K Regulation link). Entri sebelumnya tidak diduplikasi.

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npm test` | **410/410 PASS**, 83 suite, 67 file, 0 fail | Freebuff |
| `git rev-parse --short HEAD` | `6a0667a` | Freebuff |
| `git status --short` | 8 file kode N + `drizzle/meta/_journal.json`, 2 file migration 0039 baru, 1 test baru, + 3 dokumen governance | Freebuff |
| Migration / journal | 40 file (`0000`–`0039`) / 40 entry | `drizzle/` + `drizzle/meta/_journal.json` |
| Tabel / permission | 39 tabel / 46 permission | `src/lib/pg/schema.ts` / `src/lib/auth/permissions.ts` |
| `git diff --check` | PASS (exit 0) | Freebuff |
| Perubahan kode | **tidak ada** — hanya 3 file `docs/development/*.md` pada pass ini | `git status --short` |

### Pending
- Verifikasi visual/runtime pasca-login Owner untuk K, L, M, N tetap menunggu (TD-03).
- Migration `0039_esg_bast1_status` BELUM APPLIED; status produksi `0036` perlu verifikasi lanjutan; status produksi `0033`–`0035`, `0037`, `0038` belum dikonfirmasi.
- Perubahan N (BAST 1 ESG) dan pass dokumen ini belum di-commit dan belum di-push.
- 7 masalah ESLint pre-existing (`GreenBuilding.tsx`, `green-building/[id]/edit/page.tsx`) tetap ada (TD-14).

---

## DL-2026-12-17-04 — Status "BAST 1" di Penilaian ESG (Database Green Building & ESG)

| Field | Nilai |
|---|---|
| Feature ID | `ENT-ESG` |
| Tanggal | 17 Desember 2026 |
| Status | **SELESAI IMPLEMENTASI — verifikasi visual pasca-login pending (TD-03)**; tsc/eslint/test 410/410/build PASS |
| Commit | **belum di-commit**; HEAD `6a0667a` |
| Branch | `main` |
| Migration | `0039_esg_bast1_status` — file SQL + snapshot + journal idx 39; **BELUM APPLIED** (hanya dibuat offline via `drizzle-kit generate`) |

### Konteks & keputusan
Permintaan Owner: tambah satu opsi status "BAST 1" (warna hitam `border-black bg-black text-white`) di Penilaian ESG; Complete dan Half tidak diubah; tidak ada filter status baru; data lama tidak diubah; SASAA tidak disentuh; counter `completed_months`/`half_months` tidak ditambah field baru.

### Implementasi (file)
- `src/lib/esg-assessment/constants.ts` — `ESG_MONTH_STATUSES = ["Complete", "Half", "BAST 1"]`; `isEsgMonthStatus` otomatis mendukung.
- `src/lib/pg/schema.ts` — 12 CHECK `pea_month_N_status_check` → `in ('Complete','Half','BAST 1')`.
- `drizzle/0039_esg_bast1_status.sql` + `drizzle/meta/0039_snapshot.json` + `drizzle/meta/_journal.json` (idx 39, when 1797499104188) — 12 DROP + 12 ADD constraint.
- `src/lib/esg-assessment/schema.ts` — pesan enum "Status harus Complete, Half, atau BAST 1".
- `src/lib/esg-assessment/service.ts` — `toMonthCell` meloloskan `"BAST 1"`; counter tidak diubah.
- `src/app/api/green-building-esg/esg-assessments/[id]/months/[month]/route.ts` — komentar body menyebut BAST 1.
- `src/components/dashboard/green-building-esg/EsgTable.tsx` — opsi `BAST 1` + kelas hitam.
- `src/components/dashboard/green-building-esg/api-error.ts` — `isEsgMonthCell` mengizinkan `"BAST 1"`.
- `src/lib/esg-assessment/schema.test.ts` (baru, 3 test).
- Tidak diubah: SASAA, `EsgFormDialog.tsx`, `EsgPage.tsx`, `EsgDeleteDialog.tsx`, `types.ts` (re-export `EsgMonthStatus`).

### Verifikasi
| Pemeriksaan | Hasil |
|---|---|
| `npx tsc --noEmit` | PASS (exit 0) |
| `npx eslint` 8 file scope | PASS (exit 0) |
| `npm test` | **410/410 PASS**, 83 suite, 67 file (naik dari 407/407, 82 suite) |
| `git diff --check` | PASS (exit 0) |
| `npm run build` | PASS (exit 0) |

### Pending
Verifikasi visual pasca-login: dropdown 4 opsi, BAST 1 tampil hitam dan tersimpan (`month_N_status = 'BAST 1'`), Complete/Half/kosong tetap, data lama normal, refresh, chart SASAA tidak error. Butuh migration `0039` APPLIED. Masuk TD-03.

---

## DL-2026-12-17-03 — Revisi Modul Stakeholder: Kategori, Filter, Contact Textarea, Urutan Kolom

| Field | Nilai |
|---|---|
| Feature ID | `ENT-STAKEHOLDER` |
| Tanggal | 17 Desember 2026 |
| Status | **SELESAI IMPLEMENTASI — verifikasi visual pasca-login pending (TD-03)**; test 407/82 saat selesai; sudah di `6a0667a` |
| Commit | `6a0667a` (Owner) |
| Branch | `main` |
| Migration | `0038_stakeholder_kategori` — `ADD COLUMN kategori` + `kategori_lain` nullable + 3 CHECK baru; `DROP/ADD CHECK` `contact_person` 1–5000; **APPLIED di lokal** (konfirmasi Owner, 16 Des 2026); status produksi belum dikonfirmasi |

### Konteks & keputusan
Revisi modul Stakeholder: kategori wajib di form/Zod (nullable di DB; 5 nilai: Struktur, MEP, Arsitektur, Geotech, Other), `kategori_lain` wajib hanya untuk Other (maks 200, selain Other null); data lama kategori NULL tidak di-backfill dan tampil "—"; Contact Person maks 500 → 5000 dengan textarea multi-baris (newline internal dipertahankan, trim hanya leading/trailing); filter baru `kategori` + `jenis` (= field API `type`) server-side AND dengan `q`, Reset mengosongkan semua + `setPage(1)`; urutan kolom No | Nama | Kategori | Jenis | Contact Person | Portofolio | Aksi.

### Implementasi (file)
`src/lib/stakeholder/{constants,schema,repository,service}.ts`, `src/lib/pg/schema.ts`, `drizzle/0038_stakeholder_kategori.sql` + snapshot + journal idx 38, `src/app/api/stakeholder/route.ts`, `src/components/dashboard/stakeholder/{stakeholder-types,StakeholderTable,StakeholderEditor}.tsx`, `src/lib/stakeholder/schema.test.ts`. Badge Kategori: Struktur indigo, MEP amber, Arsitektur rose, Geotech teal, Other slate; fallback slate; Other menampilkan `kategori_lain`; NULL → "—" polos tanpa badge. Editor: placeholder "Pilih kategori", opsi Other berlabel "Other (isi kategori lainnya)", input "Kategori lainnya" hanya saat Other, PATCH full.

### Verifikasi
`npx tsc --noEmit` PASS; `npx eslint` file scope PASS; `npm test` **407/407 PASS, 82 suite** saat selesai; `git diff --check` PASS; `npm run build` PASS. Test schema baru: kategori wajib, 5 nilai valid, Other wajib `kategori_lain`, non-Other menolak `kategori_lain`, contact 5000 + newline, filter query; test contact 501→5001.

### Pending
Verifikasi visual pasca-login Owner (kolom/badge/filter/textarea/urutan kolom/form) masuk TD-03. Status produksi migration `0038`.

---

## DL-2026-12-17-02 — Perbaikan Preview Dokumen: Office 50 MB, `.ppt` Legacy, Aset WASM/ICC PDF.js

| Field | Nilai |
|---|---|
| Feature ID | preview dokumen (lintas modul) |
| Tanggal | 17 Desember 2026 |
| Status | **SELESAI IMPLEMENTASI — verifikasi browser belum dijalankan (TD-03)**; sudah di `6a0667a` |
| Commit | `6a0667a` (Owner) |

### Konteks & temuan
Tiga penyebab preview gagal: (1) batas Office 5 MB terlalu kecil; (2) `.ppt` legacy adalah CFB, sedangkan `@web-ppt/core` hanya untuk PPTX/ZIP sehingga gagal parse; (3) PDF dengan gambar JPEG2000/JBIG2 gagal karena aset WASM dan ICC PDF.js belum tersedia.

### Perbaikan (file)
- `src/components/preview/OfficePageView.tsx` — `MAX_PREVIEW_BYTES` 5 MB → 50 MB; pesan "Batas pratinjau adalah 50 MB.".
- `src/components/preview/file-type.ts` — `.ppt` → `unsupported`; `.pptx` tetap `ppt`.
- `public/pdfjs/wasm/` — disalin dari `node_modules/pdfjs-dist/wasm/` (15 file: 4 wasm + 2 fallback JS + 8 LICENSE + helper JS); `public/pdfjs/iccs/` — 2 file. `pdf.worker.min.mjs`, `standard_fonts/`, LICENSE_FOXIT, LICENSE_LIBERATION tidak disentuh.
- `src/components/preview/DocumentPreviewDialog.tsx` — `wasmUrl: "/pdfjs/wasm/"` dan `iccUrl: "/pdfjs/iccs/"` di `pdfjs.getDocument(...)` (`iccUrl` tersedia di pdfjs-dist 6.5.438).
- Test baru `src/components/preview/file-type.test.ts` (7 test).
- Preview + watermark NIP existing tidak diubah.

### Verifikasi
TypeScript, ESLint, `npm test`, `git diff --check`, `npm run build` PASS saat selesai (test 407/82 sebelum test ESG). Tujuan: Word/Excel/PPT > 5 MB tidak lagi gagal preview; `.ppt` legacy memberi pesan ramah "Preview tidak tersedia"; PDF JPEG2000/JBIG2 dapat dirender.

### Pending
Verifikasi manual browser (file > 5 MB, `.ppt` legacy, PDF JPEG2000/JBIG2) belum dijalankan (TD-03).

---

## DL-2026-12-17-01 — Fix Bug Regulation Link: Tombol Simpan Disabled di Mode Tambah + Link

| Field | Nilai |
|---|---|
| Feature ID | `ENT-REGULATION` |
| Tanggal | 17 Desember 2026 |
| Status | **SELESAI IMPLEMENTASI — verifikasi visual pasca-login pending (TD-03)**; sudah di `6a0667a` |
| Commit | `6a0667a` (Owner) |

### Konteks & root cause
Di `src/components/dashboard/regulation/RegulationDocumentDialog.tsx`, `submitDisabled = busy || (!editing && pendingFile === null)` mengunci tombol Simpan pada mode Tambah dengan sumber Link karena `pendingFile` selalu `null` di mode Link.

### Perbaikan
- `submitDisabled = busy || (needsFile && pendingFile === null)` dengan `needsFile = formSourceType === "upload" && (!editing || record?.source_type === "link" || record?.file_name === null)`.
- Label tombol mode Link create → "Simpan".
- Tanpa perubahan Zod/service/API/DB. Test tetap 397 saat fix (sebelum test Stakeholder/preview/ESG ditambahkan).

### Verifikasi & pending
Static check + test 397 PASS saat fix; sudah di `6a0667a`. Verifikasi visual pasca-login Owner (mode Tambah + Link, label "Simpan", mode upload) masuk TD-03.

---

## DL-2026-12-16-02 — P8 Akumulatif (pass 16 Desember 2026): Sinkronisasi Dokumentasi Governance A–J + Status APPLIED `0036`/`0037`

| Field | Nilai |
|---|---|
| Feature ID | lintas modul (dokumentasi) |
| Tanggal | 16 Desember 2026 |
| Status | **DOKUMENTASI** — hanya memperbarui 3 dokumen governance (`CURRENT_PROJECT_STATE.md`, `DEVELOPMENT_MASTER_LOG.md`, `FEATURE_REGISTER.md`); tidak mengubah kode, DB, migration, atau konfigurasi |
| Commit | **belum di-commit**; HEAD `a40bf58` (Owner, 15 Des 2026) |
| Branch | `main` |
| Migration | 38 file (`0000`–`0037`), journal file 38 entry; `0033`–`0037` **APPLIED di lokal** (konfirmasi Owner, 16 Des 2026); status produksi `0036` perlu verifikasi lanjutan, status produksi `0033`–`0035` dan `0037` belum dikonfirmasi |

### Konteks
Permintaan Owner: P8 Akumulatif — sinkronkan 3 dokumen governance agar mencerminkan seluruh pekerjaan sejak HEAD, termasuk item J (Stakeholder) yang baru selesai di kode/test/build, serta status APPLIED terbaru (`0036_regulation_document_link` dan `0037_stakeholder` APPLIED di lokal). Hanya dokumen, tanpa perubahan kode.

### Temuan audit (diverifikasi dari output aktual)
- **HEAD aktual `a40bf58`**; `git status --short` menunjukkan kode P4 Stakeholder belum di-commit (4 modified: `src/lib/pg/schema.ts`, `src/lib/auth/permissions.ts`, `src/components/dashboard/DashboardSidebar.tsx`, `drizzle/meta/_journal.json`; untracked: `drizzle/0037_stakeholder.sql`, `drizzle/meta/0037_snapshot.json`, `src/lib/stakeholder/`, `src/app/api/stakeholder/`, `src/app/dashboard/stakeholder/`, `src/components/dashboard/stakeholder/`, `src/components/dashboard/stakeholderSidebar.test.ts`) + 3 dokumen governance modified.
- A–I sudah tercatat pada pass sebelumnya (`DL-2026-12-15-02` s.d. `DL-2026-12-15-12`) — **tidak diduplikasi**; yang berubah hanya status migration `0036` (kini APPLIED lokal) dan angka terkini test.
- J (Stakeholder) belum tercatat → ditambahkan sebagai `DL-2026-12-16-01` dan entri `ENT-STAKEHOLDER` di `FEATURE_REGISTER.md`.
- Angka aktual: `npm test` **397/397 PASS**, 82 suite, 65 file test, 0 fail; migration **38 file** (`0000`–`0037`) + journal **38 entry**; tabel PostgreSQL **39**; permission RBAC **46**; route API **113**; halaman `page.tsx` **76** (74 di dashboard); komponen `.tsx` **275**; item folder dashboard **25**.

### Sinkronisasi dokumentasi (pass ini)
- **`CURRENT_PROJECT_STATE.md`** — metadata (tanggal 16 Des 2026, HEAD `a40bf58`, working tree tidak bersih dengan daftar file Stakeholder, migration 38 file/38 entry dengan `0033`–`0037` APPLIED lokal dan status produksi apa adanya, test 397/397 82 suite 65 file, build PASS 16 Des 2026); ringkasan eksekutif (tambah Stakeholder, status `0036` APPLIED lokal); skala kode aktual; §2.2 baris baru Stakeholder + `0036` APPLIED lokal; §3.1–§3.3 migration `0037_stakeholder` + tabel `stakeholder` (39 tabel); §4 test/tsc/eslint/build aktual; TD-03 butir (j) Stakeholder; §7 baris riwayat 16 Des 2026 (Stakeholder + P8 Akumulatif) dan status `0036`; §8 aturan working tree diperbarui; §9 verifikasi visual Stakeholder + status APPLIED `0036`/`0037` lokal + status produksi.
- **`FEATURE_REGISTER.md`** — entri baru `ENT-STAKEHOLDER` + detail §6; angka terkini `397/397, 82 suite` pada entri A–I yang menyebut angka; status migration `0036` pada `ENT-REGULATION` menjadi APPLIED di lokal (produksi perlu verifikasi); `TECHNICAL_HELP_MANAGE` Admin-only sudah konsisten (tidak diubah); entri modul lain di luar A–J tidak diubah.
- **`DEVELOPMENT_MASTER_LOG.md`** — entri ini (`-2026-12-16-02`) + `DL-2026-12-16-01` (Stakeholder); entri A–I sebelumnya tidak diduplikasi.

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npm test` | **397/397 PASS**, 82 suite, 65 file, 0 fail | Freebuff |
| `git rev-parse --short HEAD` | `a40bf58` | Freebuff |
| `git status --short` | kode Stakeholder (modified/untracked) + 3 dokumen governance modified | Freebuff |
| Migration / journal | 38 file (`0000`–`0037`) / 38 entry | `drizzle/` + `drizzle/meta/_journal.json` |
| Tabel / permission | 39 tabel / 46 permission | `src/lib/pg/schema.ts` / `src/lib/auth/permissions.ts` |
| `git diff --check` | PASS (exit 0) | Freebuff |
| Perubahan kode | **tidak ada** — hanya 3 file `docs/development/*.md` pada pass ini | `git status --short` |

### Pending
- Verifikasi visual/runtime pasca-login Owner untuk semua item A–J tetap menunggu (TD-03); status modul tidak diangkat ke ✅ penuh.
- Status produksi migration `0036_regulation_document_link` perlu verifikasi lanjutan (Owner merencanakan migrate produksi menyusul); status produksi `0033`–`0035` dan `0037_stakeholder` belum dikonfirmasi.
- Koreksi dokumen lain di luar scope pass ini (belum diubah): `docs/design/PDOC_P2_AUDIT.md` (path `access.ts`), `docs/audit/04_DATABASE_SCHEMA.md` §2.8 (timestamp `template_forms`). `TECHNICAL_HELP_MANAGE` Admin-only sudah konsisten di ketiga dokumen governance ini.
- Kode Stakeholder dan pass dokumen ini belum di-commit dan belum di-push.

---

## DL-2026-12-16-01 — Modul Core Enterprise Baru: Stakeholder (Standalone, Halaman CRUD Terpisah)

| Field | Nilai |
|---|---|
| Feature ID | `ENT-STAKEHOLDER` |
| Tanggal | 16 Desember 2026 |
| Status | **SELESAI IMPLEMENTASI — verifikasi visual pasca-login pending (TD-03)**; static checks + test + build PASS |
| Commit | **belum di-commit**; HEAD `a40bf58` |
| Branch | `main` |
| Migration | `0037_stakeholder` — file SQL + snapshot + journal idx 37; **APPLIED di lokal** (konfirmasi Owner, 16 Des 2026); status produksi belum dikonfirmasi |

### Konteks & keputusan
Permintaan Owner: modul Core Enterprise baru "Stakeholder" yang standalone (tanpa FK Master Project), dengan tabel + search debounce + pagination 10/halaman + CRUD via halaman terpisah (`/new`, `/[id]/edit`) mengikuti pola Template & Form, migration `0037_stakeholder`, permission baru, dan item sidebar di bawah Template & Form. Modul Template & Form hanya acuan, tidak diubah; tidak ada impor dari folder modul lain; tanpa dependency npm baru.

### Implementasi (file)
- Migration: `drizzle/0037_stakeholder.sql` + `drizzle/meta/0037_snapshot.json` + `drizzle/meta/_journal.json` (idx 37) — tabel `stakeholder` (`name` 1–200, `type` CHECK `Tenaga Ahli`/`Konsultan`/`BIM Modeller`, `contact_person` 1–500, `portfolio_url` CHECK `^https?://` maks 2000, audit `created_by`/`updated_by` ke `users.id`, timestamptz); unique index `lower(btrim(name))`; 2 FK `users`; 2 index; 5 CHECK.
- `src/lib/pg/schema.ts` — tabel `stakeholder` + tipe `PgStakeholder`/`NewPgStakeholder` setelah `projectGallery`.
- `src/lib/auth/permissions.ts` — `STAKEHOLDER_VIEW` (Admin, Head Office, Management, Project) dan `STAKEHOLDER_MANAGE` (non-admin Head Office; Admin via super-application).
- `src/components/dashboard/DashboardSidebar.tsx` — `stakeholderMenu` (item tunggal "Stakeholder", ikon single user), `showStakeholder` di `SidebarVisibility`, render blok `<nav aria-label="Stakeholder">` setelah Template & Form.
- `src/lib/stakeholder/{constants,access,schema,repository,service}.ts` — page size 10, tipe, akses, Zod strict, repository, service.
- `src/app/api/stakeholder/{_helpers.ts,route.ts,[id]/route.ts}` — `GET`/`POST` list/create; `GET`/`PATCH`/`DELETE` detail; delete `{ data: { deleted: true, id } }`; list urut `asc(name), asc(id)`, `q` dan `page` opsional, respons `{ data, meta: { total, page, page_size } }`.
- `src/components/dashboard/stakeholder/{stakeholder-types.ts,api-error.ts,StakeholderTable.tsx,StakeholderEditor.tsx}` — tabel client (search debounce 300 ms, pagination, badge Jenis, tombol Tambah/Aksi hanya bila `canManage`, hapus via `window.confirm`) + editor create/edit.
- `src/app/dashboard/stakeholder/{page.tsx,new/layout.tsx,new/page.tsx,[id]/edit/layout.tsx,[id]/edit/page.tsx}` — halaman view + create/edit dengan guard manage di layout.
- Test: `src/lib/stakeholder/{access.test.ts,schema.test.ts}`, `src/components/dashboard/stakeholderSidebar.test.ts`.

### Verifikasi
| Pemeriksaan | Hasil |
|---|---|
| `npx tsc --noEmit` | PASS (exit 0) |
| `npx eslint` file baru/berubah | PASS (exit 0) |
| `npm test` | **397/397 PASS**, 82 suite, 65 file (naik dari 384/384, 79 suite) |
| `git diff --check` | PASS (exit 0) |
| `npm run build` | PASS (exit 0) — route `/dashboard/stakeholder`, `/dashboard/stakeholder/new`, `/dashboard/stakeholder/[id]/edit`, `/api/stakeholder`, `/api/stakeholder/[id]` terbentuk |

### Pending
Verifikasi visual/runtime pasca-login Owner: item sidebar "Stakeholder", tabel + badge Jenis, search debounce, pagination 10/halaman, create/edit via halaman terpisah, hapus via `window.confirm`, read-only Management/Project, duplikat nama 409, link portofolio tab baru. Status produksi migration `0037_stakeholder`. Kode belum di-commit. Masuk TD-03.

---

## DL-2026-12-15-13 — P8 Akumulatif: Sinkronisasi Dokumentasi Governance untuk Semua Pekerjaan A–I (pass 15 Desember 2026)

| Field | Nilai |
|---|---|
| Feature ID | lintas modul (dokumentasi) |
| Tanggal | 15 Desember 2026 |
| Status | **DOKUMENTASI** — hanya memperbarui 3 dokumen governance (`CURRENT_PROJECT_STATE.md`, `DEVELOPMENT_MASTER_LOG.md`, `FEATURE_REGISTER.md`); tidak mengubah kode, DB, migration, atau konfigurasi |
| Commit | **belum di-commit untuk pass dokumen ini**; HEAD `a40bf58` — `feat: master/pdoc filters, gallery, template search, GB level, regulation link, CST off, BLC rename` (15 Dec 2026, 16:47 +0700, dibuat Owner) |
| Branch | `main` |
| Migration | 37 file (`0000`–`0036`), journal file 37 entry; `0033`–`0035` APPLIED di lokal (laporan Owner); `0036_regulation_document_link` **BELUM APPLIED** |

### Konteks
Permintaan Owner: P8 Akumulatif — sinkronkan 3 dokumen governance agar mencerminkan seluruh pekerjaan A–I (Master Project status, filter PDOC, Gallery Project, search Template & Form, revisi Green Building CMS, penonaktifan sementara CST + 3 submenu Regulation, reaktivasi `peraturan_pemerintah` + label "Regulasi", dokumen Regulation sumber Link, rename label BLC "Certificate" → "Informasi"); hanya dokumen, tanpa perubahan kode.

### Temuan audit (diverifikasi dari output aktual)
- **HEAD aktual `a40bf58`** (bukan `df61db7` seperti dugaan di brief); commit dibuat Owner dan sudah memuat seluruh perubahan A–I beserta pembaruan dokumen dari pass sebelumnya. Working tree **bersih (0 entri)** pada awal pass.
- Pekerjaan A–F sudah tercatat di `DEVELOPMENT_MASTER_LOG.md` (`DL-2026-12-15-02` s.d. `DL-2026-12-15-09`) dan di dua dokumen lain — **tidak diduplikasi**.
- G (reaktivasi `peraturan_pemerintah` + label "Regulasi"), H (dokumen Regulation sumber Link, migration `0036`), dan I (rename label BLC "Certificate" → "Informasi") **belum tercatat** di ketiga dokumen → ditambahkan sebagai `DL-2026-12-15-10`, `-11`, `-12`.
- Angka aktual: `npm test` **384/384 PASS**, 79 suite, 62 file test; migration **37 file** (`0000`–`0036`) + journal **37 entry**; tabel PostgreSQL **38**; permission RBAC **44**; route API **111**; halaman **73**; komponen `.tsx` **159**; modul dashboard **21**.

### Sinkronisasi dokumentasi (pass ini)
- **`CURRENT_PROJECT_STATE.md`** — metadata (HEAD `a40bf58`, working tree bersih di awal pass lalu 3 dokumen termodifikasi, migration 37 file/37 entry dengan `0036` BELUM APPLIED, test 384/384 79 suite 62 file, build PASS); ringkasan eksekutif; skala kode; §2.2 baris Standard & Regulation (reaktivasi label "Regulasi" + dokumen Link) dan BLC (label "Informasi"); §3.1–§3.2 migration `0036`; §4 hasil test/ESLint/build aktual; TD-03 butir (f) diperbarui + (g) reaktivasi + (h) link Regulation + (i) rename BLC (format bold diperbaiki); §7 baris riwayat reaktivasi, link Regulation, rename BLC dan kolom commit baris 15 Des → `a40bf58`; §8 aturan working tree; §9 verifikasi visual pasca-login + status APPLIED `0036` + catatan koreksi dokumen lain yang masih tertunda (di luar scope pass ini).
- **`FEATURE_REGISTER.md`** — keterangan revisi + angka test terkini pada `CMS-GREEN`, `ENT-TEMPLATE`, `ENT-MASTER`, `ENT-CST`, `ENT-PDOC`, `ENT-PROJECT-GALLERY`; `ENT-REGULATION` diperbarui (reaktivasi "Regulasi", dokumen Link, migration `0036` BELUM APPLIED); `ENT-BLC` diperbarui (rename label "Informasi", key/slug tetap); kolom commit baris A–I → `a40bf58`; entri modul lain di luar A–I tidak diubah.
- **`DEVELOPMENT_MASTER_LOG.md`** — entri ini (`-13`) + entri baru `DL-2026-12-15-12` (BLC rename), `DL-2026-12-15-11` (Regulation link), `DL-2026-12-15-10` (reaktivasi "Regulasi"); entri `-09` s.d. `-01` tidak diduplikasi.

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npm test` | **384/384 PASS**, 79 suite, 62 file, 0 fail | Freebuff |
| `git rev-parse --short HEAD` | `a40bf58` | Freebuff |
| `git status --short` (awal pass) | 0 entri (bersih) | Freebuff |
| Migration / journal | 37 file (`0000`–`0036`) / 37 entry | `drizzle/` + `drizzle/meta/_journal.json` |
| Tabel / permission | 38 tabel / 44 permission | `src/lib/pg/schema.ts` / `src/lib/auth/permissions.ts` |
| `git diff --check` | PASS (exit 0) | Freebuff |
| Perubahan kode | **tidak ada** — hanya 3 file `docs/development/*.md` pada pass ini | `git status --short` |

### Pending
- Verifikasi visual/runtime pasca-login Owner untuk semua revisi A–I tetap menunggu (TD-03); status modul tidak diangkat ke ✅.
- Migration `0036_regulation_document_link` **BELUM APPLIED**; status produksi `0033`–`0035` belum diverifikasi.
- Koreksi dokumen lain di luar scope pass ini (belum diubah): `docs/design/PDOC_P2_AUDIT.md` (path `access.ts`), `docs/audit/04_DATABASE_SCHEMA.md` §2.8 (timestamp `template_forms`). `TECHNICAL_HELP_MANAGE` Admin-only sudah konsisten di ketiga dokumen governance ini.
- Pass dokumen ini belum di-commit dan belum di-push.

---

## DL-2026-12-15-12 — Rename Label Tampilan BLC: "Certificate" → "Informasi" (key internal, slug, enum DB tetap)

| Field | Nilai |
|---|---|
| Feature ID | `ENT-BLC` |
| Tanggal | 15 Desember 2026 (dicatat pada pass P8 Akumulatif) |
| Status | **SELESAI IMPLEMENTASI — verifikasi visual pasca-login pending (TD-03)**; static checks + build PASS |
| Commit | `a40bf58` (Owner, 15 Des 2026) |
| Branch | `main` |
| Migration | **tidak ada migration** — hanya teks tampilan + test sidebar |

### Konteks & keputusan
Permintaan Owner: ganti label tampilan "Certificate" menjadi "Informasi" di modul Building Learning Center. Hanya teks yang terlihat pengguna yang diubah; key internal `certificate` (enum DB, slug URL `/dashboard/learning/certificate`, nama variabel/file/komponen) TETAP; kata "sertifikat" (Indonesia) di BLC tetap; Certificate di Green Building dan modul lain tidak disentuh. Perilaku, routing, permission, DB, dan data tidak berubah.

### File yang diubah (6 file)
- `src/components/dashboard/DashboardSidebar.tsx` — label `learningMenu` `"Certificate"` → `"Informasi"`; href tetap `/dashboard/learning/certificate`.
- `src/app/dashboard/learning/certificate/page.tsx` — `title` → `"Informasi"`, `emptyMessage` → `"Belum ada Informasi yang dipublikasikan."`; `type="certificate"` tetap; deskripsi "Sertifikasi…" tetap.
- `src/components/dashboard/learning/LearningAdminPage.tsx` — label tab `{ key: "certificate", label: "Informasi" }` dan teks deskripsi "…Training, dan Informasi…".
- `src/components/dashboard/learning/types.ts` — `LEARNING_TYPE_LABELS.certificate` → `"Informasi"`.
- `src/components/dashboard/learning/LearningFormDialog.tsx` — pesan validasi "…Training dan Informasi.", `<option value="certificate">Informasi</option>`, teks bantuan "Card Training/Informasi…".
- `src/components/dashboard/learningSidebar.test.ts` — ekspektasi label sidebar menjadi `"Informasi"`, href tetap.
- `LearningCardGrid.tsx` tidak diubah (tidak punya teks "Certificate"); komentar kode di `LearningCard.tsx` dibiarkan.

### Verifikasi
| Pemeriksaan | Hasil |
|---|---|
| `npx tsc --noEmit` | PASS (exit 0) |
| `npx eslint` 6 file berubah | PASS (exit 0) |
| `npm test` | **384/384 PASS**, 79 suite, 62 file |
| `git diff --check` | PASS (exit 0) |
| `npm run build` | PASS (exit 0) |

### Pending
Verifikasi visual pasca-login: sidebar "Informasi", judul/empty state halaman `/dashboard/learning/certificate`, tab admin, opsi tipe form, dan label tipe menampilkan "Informasi" sementara key/slug/href tetap. Masuk TD-03.

---

## DL-2026-12-15-11 — Dokumen Standard & Regulation Dapat Bersumber Link (URL) — Additive, Preview + Watermark Tetap

| Field | Nilai |
|---|---|
| Feature ID | `ENT-REGULATION` |
| Tanggal | 15 Desember 2026 (dicatat pada pass P8 Akumulatif) |
| Status | **SELESAI IMPLEMENTASI — verifikasi visual pasca-login pending (TD-03)**; migration `0036_regulation_document_link` **BELUM APPLIED** |
| Commit | `a40bf58` (Owner, 15 Des 2026) |
| Branch | `main` |
| Migration | `0036_regulation_document_link` — file SQL + snapshot + journal ada; **BELUM APPLIED**; journal file 37 entry |

### Konteks & keputusan
Permintaan Owner: tambah sumber Link (URL) pada dokumen `regulation_document` secara additive terhadap dokumen File (upload) yang ada. Kontrak lama (upload, unduh, preview, edit, hapus, preview + watermark NIP) wajib utuh; data lama tidak dinormalisasi; tanpa permission baru; CHECK lama tidak diubah.
- Kolom `source_type` dan `link_url` nullable; baris lama `source_type = NULL` dianggap upload di aplikasi.
- Infer `source_type` saat create: bila tidak dikirim, `link_url` ada → `link`, selain itu `upload`.
- Update: form UI selalu mengirim `source_type`; metadata-only pada dokumen upload tidak mengubah `source_type`/`link_url`/file; dokumen link harus ganti ke `source_type: "upload"` + file untuk menjadi upload; update tanpa `source_type` dilarang mengubah `link_url`.
- `getRegulationDocumentFile` untuk dokumen link/missing file melempar `RegulationNotFoundError("Dokumen ini tidak memiliki file")` → route 404.
- Helper `isLinkDocument` ditambah di `regulation-ui.ts`; `toDocumentDto` diekspor untuk test mapper.

### Implementasi (file)
- `drizzle/0036_regulation_document_link.sql` + `drizzle/meta/0036_snapshot.json` + `drizzle/meta/_journal.json` (idx 36) via `drizzle-kit generate --name regulation_document_link`: 4 `DROP NOT NULL` (`file_pathname`, `file_name`, `file_mime_type`, `file_size_bytes`), `ADD COLUMN source_type text`, `ADD COLUMN link_url text`, 3 CHECK baru (`regulation_document_source_type_check`, `regulation_document_link_url_check`, `regulation_document_source_integrity_check`); CHECK lama utuh.
- `src/lib/pg/schema.ts` — hanya `regulationDocument`: kolom file nullable, `sourceType`, `linkUrl`, 3 CHECK baru.
- `src/lib/regulation/schema.ts` — `linkUrlField` (`^https?://`, 1–2000), `sourceTypeField`, `createDocumentSchema` & `updateDocumentSchema` strict + `superRefine` aturan silang.
- `src/lib/regulation/repository.ts` — row/insert/update/kolom select memuat field baru dan kolom file nullable.
- `src/lib/regulation/service.ts` — `RegulationDocumentDto.source_type` (`upload`/`link`/`null`) + `link_url`; `toDocumentDto` diekspor; create/update link & ganti sumber; hapus blob lama best-effort; `getRegulationDocumentFile` tolak dokumen link; `size` fallback `?? 0`.
- `src/components/dashboard/regulation/RegulationDocumentDialog.tsx` — toggle File/Link, input URL, payload sesuai sumber, validasi client link/file, upload + cleanup orphan tetap.
- `src/components/dashboard/regulation/RegulationTable.tsx` — tampilan link (badge LINK + "Buka link ↗" `target="_blank" rel="noopener noreferrer"`, tanpa Preview/Unduh) vs upload (Preview + Unduh + watermark NIP existing tidak diubah).
- `src/components/dashboard/regulation/regulation-ui.ts` — hanya tambah `isLinkDocument`.
- Test: `src/lib/regulation/schema.test.ts` +5 test, `src/lib/regulation/service.test.ts` +2 test mapper DTO.

### Verifikasi
| Pemeriksaan | Hasil |
|---|---|
| `npx tsc --noEmit` | PASS (exit 0) |
| `npx eslint` 9 file scope | PASS (exit 0) |
| `npm test` | **384/384 PASS**, 79 suite, 62 file (sebelum 377/377, 78 suite) |
| `git diff --check` | PASS (exit 0) |
| `npm run build` | PASS (exit 0) |

### Pending
Verifikasi visual pasca-login: toggle File/Link di dialog, simpan link valid, baris link menampilkan "Buka link ↗" tanpa Preview/Unduh, dokumen upload tetap Preview + Unduh + watermark NIP, ganti sumber link↔upload, metadata-only update, `GET /api/regulation/document/<id-link>/file` → 404, data lama tampil sebagai upload. Migration `0036` **BELUM APPLIED**; status produksi perlu verifikasi. Masuk TD-03.

---

## DL-2026-12-15-10 — Reaktivasi Submenu `peraturan_pemerintah` + Label "Regulasi" (key & slug tetap)

| Field | Nilai |
|---|---|
| Feature ID | `ENT-REGULATION` |
| Tanggal | 15 Desember 2026 (dicatat pada pass P8 Akumulatif) |
| Status | **SELESAI IMPLEMENTASI — verifikasi visual pasca-login pending (TD-03)** |
| Commit | `a40bf58` (Owner, 15 Des 2026) |
| Branch | `main` |
| Migration | **tidak ada migration** — DB/CHECK/permission tidak berubah |

### Konteks & keputusan
Permintaan Owner: aktifkan kembali submenu `peraturan_pemerintah` yang sebelumnya dinonaktifkan via comment (`DL-2026-12-15-09`) dan ubah label tampilannya menjadi "Regulasi". Key `peraturan_pemerintah` dan slug `/dashboard/regulation/peraturan-pemerintah` TETAP; `sni` dan `standar_internasional` tetap nonaktif via comment; file shared Regulation tidak disentuh.

### Implementasi (file)
- `src/lib/regulation/constants.ts` — uncomment entry `peraturan_pemerintah` (`slug: "peraturan-pemerintah"`, `name: "Regulasi"`) di `REGULATION_DISCIPLINES`.
- `src/components/dashboard/regulation/regulation-ui.ts` — uncomment deskripsi `peraturan_pemerintah` di `REGULATION_DISIPLIN_DESCRIPTIONS`; `sni` dan `standar_internasional` tetap ter-comment.
- `src/components/dashboard/DashboardSidebar.tsx` — uncomment label `"peraturan-pemerintah": "Regulasi"` di `REGULATION_MENU_LABELS`; `sni` dan `standar-internasional` tetap ter-comment.
- Submenu aktif menjadi 3: `prosedur_wika`, `peraturan_pemerintah` (Regulasi), `lainnya`.

### Verifikasi
| Pemeriksaan | Hasil |
|---|---|
| `npx tsc --noEmit` | PASS (exit 0) |
| `npx eslint` file scope | PASS (exit 0) |
| `npm test` | **377/377 PASS**, 78 suite saat pass (angka terkini 384/384, 79 suite) |
| `npm run build` | PASS (exit 0) |

### Pending
Verifikasi visual pasca-login: sidebar dan halaman menampilkan "Regulasi" di `/dashboard/regulation/peraturan-pemerintah`, key/slug tetap, `sni` dan `standar_internasional` tetap nonaktif/404 dan tidak tampil di sidebar. Masuk TD-03.

---

## DL-2026-12-15-09 — Menonaktifkan sementara CST dan 3 submenu Standard & Regulation via comment (tanpa hapus kode, DB, atau permission)

| Field | Nilai |
|---|---|
| Feature ID | `ENT-CST` + `ENT-REGULATION` |
| Tanggal | 15 Desember 2026 |
| Status | **SELESAI IMPLEMENTASI — verifikasi visual pasca-login pending (TD-03)**; belum di-commit |
| Commit | **belum di-commit** (instruksi: no commit/push); HEAD `df61db7` — `Feat(Core- enterprise):Project Achrive develop` |
| Branch | `main` |
| Migration | **tidak ada migration baru** — 36 file (`0000`–`0035`), journal file 36 entry; DB, CHECK, dan permission tidak diubah |
| Dokumen | pass P8 Mini ini hanya memperbarui `CURRENT_PROJECT_STATE.md`, `DEVELOPMENT_MASTER_LOG.md`, `FEATURE_REGISTER.md` |

### Konteks
Permintaan Owner: menonaktifkan sementara Calculation Sheet Template (CST) dan submenu SNI, Peraturan Pemerintah, serta Standard/Code Internasional; modul akan dikembangkan di versi berikutnya. Kode tidak boleh dihapus, modul lain tidak boleh terganggu, dan DB tidak boleh di-drop.

### Temuan audit
- CST terdiri dari 21 file independen → aman di-comment semua.
- Regulation memiliki 5 submenu yang shared di satu halaman dinamis `[disiplin]`, API dinamis, dan komponen/service shared → comment per-file akan mematikan semuanya. Solusi: comment 3 entry di `REGULATION_DISCIPLINES` (+ deskripsi + label), sisakan `prosedur_wika` + `lainnya`; file shared tidak disentuh.
- Tidak ada modul lain yang mengimpor CST/Regulation.

### Keputusan P3
- CST: comment seluruh 21 file + stub `notFound()`/404 agar build valid; sidebar comment bagian CST; test CST di-comment/disesuaikan.
- Regulation: comment 3 entry di `constants.ts`, `regulation-ui.ts`, dan `REGULATION_MENU_LABELS`; file shared tetap; test Regulation tetap.
- Pilihan keamanan A: route mutasi ID-based dibiarkan; data tetap. DB/migration/CHECK/permission tidak diubah.

### Implementasi
- CST 21 file di-comment: lib (`constants`, `schema`, `repository`, `service`, `cst-draft` + 3 test), API (`_helpers`, `route`, `[id]/route`, `pic-options/route` + `_helpers.test`), halaman (`layout`, `page`, `summary/page`, `[kategori]/page`), komponen (`CalculationSheetTemplatePage`, `CalculationSheetSummaryPage`, `CstTable`, `cstSummaryExportPdf`).
- Stub: 3 page (`page.tsx`, `summary/page.tsx`, `[kategori]/page.tsx`) → `DisabledPage` dengan `notFound()`; 1 layout (`layout.tsx`) → `DisabledLayout` dengan `notFound()`; 3 route API (`route.ts`, `[id]/route.ts`, `pic-options/route.ts`) → `GET` JSON 404 `{ error: { message: "Modul dinonaktifkan" } }`; semuanya ditandai `// STUB — modul dinonaktifkan sementara.`.
- Sidebar: `DashboardSidebar.tsx` — comment import `CST_CATEGORIES`, `isCalculationSheetPath`, `calculationSheetMenu`, `showCalculationSheet`, `calculationSheetOpen`, `isCalculationSheetRoute`, dan blok JSX accordion CST; field `showCalculationSheet`/`calculationSheetOpen` dikeluarkan dari tipe/state; kontribusi CST dihapus dari `showCoreEnterprise`.
- Regulation entry: `src/lib/regulation/constants.ts` (`sni`, `peraturan_pemerintah`, `standar_internasional`), `src/components/dashboard/regulation/regulation-ui.ts` (3 deskripsi), dan `REGULATION_MENU_LABELS` di `DashboardSidebar.tsx`.
- Test: `src/components/dashboard/calculationSheetSidebar.test.ts` di-comment seluruhnya; `DashboardSidebar.test.ts` — import `calculationSheetMenu` dan 2 blok test CST di-comment; 4 test CST lain ikut ter-comment.

### Verifikasi
| Pemeriksaan | Hasil |
|---|---|
| `npx tsc --noEmit` | PASS (exit 0) |
| `npx eslint` semua file yang diubah | PASS (exit 0) |
| `npm test` | **377/377 PASS**, 78 suite, 62 file, 0 fail (sebelum 427/427, 92 suite; 50 test CST di-comment) |
| `git diff --check` | PASS (exit 0) |
| `npm run build` | PASS (exit 0) dengan stub CST |
| `git status --short` | 80 entri: 63 modified + 17 untracked (termasuk perubahan pre-existing); pass ini hanya mengubah file CST/sidebar/Regulation entry/test yang disepakati |
| `git rev-parse --short HEAD` | `df61db7` |
| Manual API | `GET /api/calculation-sheet-template` → 404; `GET /api/calculation-sheet-template/pic-options` → 404 |
| Manual menu | `regulationMenu` aktual hanya 2 item: `Prosedur dan Instruksi Kerja WIKA`, `Lainnya` |
| Manual halaman | semua URL dashboard tanpa sesi → 307 ke `/login`; 404 halaman CST/3 slug Regulation dan fungsi 2 submenu tersisa belum terverifikasi visual pasca-login |

### Reversibilitas
Uncomment 21 file CST, uncomment 3 entry Regulation di 3 tempat (`constants.ts`, `regulation-ui.ts`, `REGULATION_MENU_LABELS`), uncomment bagian CST di sidebar + test CST. Tidak ada kode dihapus; DB/permission utuh.

### Status & pending
- Selesai implementasi; verifikasi visual pasca-login pending (TD-03); belum di-commit.
- Pending: verifikasi visual pasca-login — CST 404, 3 slug Regulation 404, 2 submenu tersisa (`prosedur_wika`, `lainnya`) tetap berjalan, sidebar tidak menampilkan CST dan hanya 2 submenu Regulation.

### Sinkronisasi dokumentasi P8 Mini (pass ini)
- `CURRENT_PROJECT_STATE.md` — metadata (working tree 80 entri, test 377/377, 78 suite, 62 file), skala kode, §2.2 baris CST + Standard & Regulation, §4 test, TD-03 (f), §7, §8, §9.
- `FEATURE_REGISTER.md` — `ENT-CST` dan `ENT-REGULATION`; entri modul lain tidak diubah.
- `DEVELOPMENT_MASTER_LOG.md` — entri ini (paling atas).

---

## DL-2026-12-15-08 — Migration `0033_project_archives`, `0034_master_project_status`, `0035_project_gallery` APPLIED + P8 Sinkronisasi Dokumentasi

| Field | Nilai |
|---|---|
| Feature ID | lintas modul (dokumentasi + status migration) |
| Tanggal | 15 Desember 2026 |
| Status | **DOKUMENTASI / STATUS MIGRATION** — hanya memperbarui 3 dokumen governance; tidak mengubah kode, DB, migration, atau konfigurasi |
| Commit | **belum di-commit** (instruksi: no commit/push); HEAD `df61db7` — `Feat(Core- enterprise):Project Achrive develop` |
| Branch | `main` |
| Migration | 36 file (`0000`–`0035`), journal file 36 entry; journal database **36 entry**; `0033`, `0034`, `0035` **APPLIED di lokal** (laporan Owner, 15 Desember 2026) |

### Konteks
Owner mengonfirmasi migration `0033_project_archives`, `0034_master_project_status`, dan `0035_project_gallery` sudah dijalankan di lokal dengan metode `drizzle-kit migrate` (atau sesuai catatan Owner), tanpa error, dan journal database berisi 36 entry. Owner menyatakan semuanya aman/cocok. Status produksi belum bisa diverifikasi dari kode, jadi dicatat sebagai **APPLIED di lokal (laporan Owner, 15 Desember 2026); status produksi perlu verifikasi**.

### Status migration
- `0033_project_archives` — **APPLIED di lokal** (laporan Owner, 15 Desember 2026); status produksi perlu verifikasi.
- `0034_master_project_status` — **APPLIED di lokal** (laporan Owner, 15 Desember 2026); status produksi perlu verifikasi.
- `0035_project_gallery` — **APPLIED di lokal** (laporan Owner, 15 Desember 2026); status produksi perlu verifikasi.
- Metode: `drizzle-kit migrate` (catatan Owner); **tidak ada error**; journal database 36 entry.
- `0031_user_activity_logs` tetap belum tercatat APPLIED di dokumen mana pun (TD-07).
- Revisi Green Building CMS tidak menambah migration.

### Sinkronisasi dokumentasi P8 (pass ini)
- `CURRENT_PROJECT_STATE.md` — header Migration (0033/0034/0035 APPLIED di lokal, journal database 36 entry, status produksi perlu verifikasi); §2.2 baris Master Project, Gallery Project, Project Archive; §3.1 butir 0033/0034/0035; §3.2 status tiga migration; §7 baris riwayat Gallery Project, Revisi Master Project, Project Archive; §9 status APPLIED migrasi.
- `FEATURE_REGISTER.md` — `ENT-MASTER`, `ENT-PROJECT-ARCHIVE`, `ENT-PROJECT-GALLERY` migration belum APPLIED → APPLIED di lokal (laporan Owner, 15 Desember 2026; status produksi perlu verifikasi). Entri `CMS-GREEN` sudah memiliki keterangan revisi dari pass sebelumnya, tidak diubah lagi; entri modul lain tidak diubah.
- `DEVELOPMENT_MASTER_LOG.md` — entri ini. Entri revisi Green Building **`DL-2026-12-15-07` sudah ada di pass sebelumnya dan tidak diduplikasi**.
- Verifikasi angka pass ini: `npm test` **427/427 PASS** (92 suite, 62 file); `git rev-parse --short HEAD` `df61db7`; `git status --short` 55 entri (38 modified + 17 untracked); `git diff --check` exit 0. Tidak ada perubahan `src/**`/`drizzle/**` pada pass ini.

### Pending
- Verifikasi visual/runtime Vercel untuk revisi Green Building CMS, Master Project, PDOC, Gallery Project, dan search Template & Form tetap menunggu Owner (TD-03). Status modul tidak diangkat ke ✅.
- Status penerapan migration di database produksi (dan drift schema) belum diverifikasi dari kode.
- Belum di-commit dan belum di-push.

---

## DL-2026-12-15-07 — Revisi Green Building CMS: Opsi level Pratama/Madya/Utama, default Certified, badge level di landing, preview CMS

| Field | Nilai |
|---|---|
| Feature ID | `CMS-GREEN` |
| Tanggal | 15 Desember 2026 |
| Status | **🟡 IMPLEMENTED BUT NOT FULLY VERIFIED** — `tsc`, ESLint (5 file scope), `npm test` **427/427 PASS** (92 suite, 62 file), `git diff --check`, dan `npm run build` PASS; visual/runtime Vercel belum dicek Owner (masuk TD-03) |
| Commit | **belum di-commit** (instruksi: no commit/push); HEAD `df61db7` — `Feat(Core- enterprise):Project Achrive develop` |
| Branch | `main` |
| Migration | **tidak ada migration baru** — `level` tetap string bebas (trim, max 100) di Zod/Mongo, bukan enum; journal tetap 36 entry |
| Dokumen | pass P8 Mini ini hanya memperbarui `CURRENT_PROJECT_STATE.md`, `DEVELOPMENT_MASTER_LOG.md`, `FEATURE_REGISTER.md` |

### Konteks
Permintaan Owner: (1) menambah opsi level **Pratama/Madya/Utama** yang digabung dengan opsi lama; (2) memperbaiki default form create menjadi **Certified** agar selaras dengan default Zod; (3) menampilkan level di kartu landing — sebelumnya field `level` sudah dikirim API publik tetapi tidak dipetakan/dirender; (4) memperbaiki preview CMS yang tidak menampilkan level.

### Temuan audit (read-only)
- `LEVEL_OPTIONS` ada di `src/lib/demo/green-building.ts`; opsi lama hanya `Platinum`, `Gold`, `Silver`, `Certified`.
- Zod `level` adalah string bebas (`trim().max(100)`), bukan enum; default create = `"Certified"`; nilai baru otomatis valid tanpa perubahan schema/migration.
- `findPublishedPublic()` di repository sudah memuat `level: 1` di projection; API publik sudah mengirim `level`.
- `src/components/landing/GreenBuilding.tsx` hanya memetakan `projectName`, `imageUrl`, `imageAlt`, `score` (tipe `Certificate` tanpa `level`).
- `CertificatePreview.tsx` tidak punya prop `level`; halaman edit tidak meneruskan level.
- Inkonsistensi: `CertificateForm.tsx` memakai `LEVEL_OPTIONS[0]` (= `Platinum`) sebagai default, padahal default Zod `Certified`.
- `Pratama/Madya/Utama` sebelumnya hanya ada di modul PostgreSQL `project_green_certificates` (migration `0028`), terpisah dari CMS MongoDB.

### Implementasi (satu pass)
- `src/lib/demo/green-building.ts` — `LEVEL_OPTIONS = ["Platinum", "Gold", "Silver", "Certified", "Pratama", "Madya", "Utama"]`; tambah `DEFAULT_LEVEL_OPTION = "Certified"`; `TYPE_OPTIONS`, `STATUS_OPTIONS`, `PUBLISH_OPTIONS` tidak diubah.
- `src/lib/green-buildings/landing-mapper.ts` (baru) — tipe `Certificate` (tambah `level: string`) dan `GreenBuildingPublicPayload` (tambah `level?: unknown`), `toLandingCertificate(item)` dipindahkan dari komponen; guard `projectName`/`imageUrl` tetap; `level` di-trim ke string atau `""`; `alt`/`score` fallback sama seperti sebelumnya.
- `src/lib/green-buildings/landing-mapper.test.ts` (baru) — 9 test `node:test` + `node:assert/strict` (opsi level + default, pemetaan level valid/kosong/bukan string/spasi, guard, fallback alt, score).
- `src/components/landing/GreenBuilding.tsx` — hapus definisi lokal tipe + mapper, impor dari `@/lib/green-buildings/landing-mapper`; badge level di bawah `<h4>` nama proyek, hanya dirender bila `item.cert.level` tidak kosong; fetch, empty state, dan footer Score tidak berubah.
- `src/components/dashboard/green-building/CertificateForm.tsx` — hanya impor `DEFAULT_LEVEL_OPTION` dan default state level: `initialData?.level ?? DEFAULT_LEVEL_OPTION`; dropdown dan field lain tidak berubah.
- `src/components/dashboard/green-building/CertificatePreview.tsx` — prop opsional `level?: string`; render `Level: {level || "-"}` di bawah `certificationBody`; bagian lain preview tidak berubah.
- `src/app/dashboard/green-building/[id]/edit/page.tsx` — meneruskan `level={liveValues?.level ?? certificate.level}` ke `CertificatePreview`.

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npx tsc --noEmit` | PASS (exit 0) | Freebuff |
| `npx eslint` file scope | 5 file (options, mapper, test, form, preview) PASS (exit 0); `GreenBuilding.tsx` + `edit/page.tsx` punya 7 masalah pre-existing identik dengan `HEAD` (6 error + 1 warning, `react-hooks/*`), tidak diubah | Freebuff |
| `npm test` | **427/427 PASS** (92 suite, 62 file, 0 fail) | Freebuff |
| `git diff --check` | PASS (exit 0) | Freebuff |
| `npm run build` | PASS (exit 0; landing page ikut ter-build) | Freebuff |
| `git status --short` | 55 entri: 38 modified + 17 untracked; pass kode hanya 5 file scope + 2 file baru; pass dokumen ini hanya 3 file | Freebuff |
| `git rev-parse --short HEAD` | `df61db7` | Freebuff |

### Keputusan teknis
- Badge level di baris bawah nama proyek (bukan overlay gambar), kelas `inline-flex w-fit items-center rounded-full border border-outline/30 bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-secondary`; teks level apa adanya.
- Baris `Level: {level || "-"}` di preview ditempatkan di bawah `certificationBody`, memakai gaya teks redup yang sama dengan `Year: ...`.
- `DEFAULT_LEVEL_OPTION` sebagai konstanta terpusat agar default tidak hardcode di dua tempat.
- Guard `projectName`/`imageUrl` di mapper tidak berubah; tanpa perubahan API/schema/migration/RBAC/sidebar; tanpa dependency baru.

### Pending
- Verifikasi visual/runtime Vercel Owner: dropdown Level di form add memuat `Pratama`/`Madya`/`Utama` di belakang opsi lama dengan default `Certified`; form edit menampilkan level tersimpan (tidak tertimpa default); preview CMS menampilkan baris `Level: <nilai>`; kartu landing menampilkan badge level di bawah nama proyek dan tidak menampilkan badge bila level kosong. Masuk TD-03; status tetap 🟡 sampai verifikasi Owner. Catatan: 4 role tidak relevan — CMS dikelola Admin/Head Office, landing publik.
- Belum di-commit dan belum di-push.

### Catatan lint
- 7 masalah ESLint pre-existing di `src/components/landing/GreenBuilding.tsx` dan `src/app/dashboard/green-building/[id]/edit/page.tsx` (`react-hooks/set-state-in-effect`, `react-hooks/refs`, `react-hooks/exhaustive-deps`) — di luar scope, tidak diubah (tercatat sebagai TD-14), dicatat untuk pass berikutnya bila file disentuh.

### Sinkronisasi dokumentasi P8 Mini (pass ini)
- `CURRENT_PROJECT_STATE.md` — header (55 entri working tree, 427/427, 92 suite, 62 file, build, revisi Green Building tanpa migration), ringkasan eksekutif, skala kode (file test 62/92/427), §2.1 baris CMS Green Building, §4, TD-03 (e), TD-14 baru, §7 baris revisi Green Building, §8 kalimat working tree, §9.
- `DEVELOPMENT_MASTER_LOG.md` — entri ini (paling atas).
- `FEATURE_REGISTER.md` — keterangan revisi pada baris `CMS-GREEN` (opsi level + default Certified, badge landing, baris `Level:` preview, tanpa migration, tanggal 15 Desember 2026, status tetap dengan catatan 🟡 menunggu verifikasi visual, lihat `DL-2026-12-15-07`). Entri modul lain tidak diubah.

---

## DL-2026-12-15-06 — Fitur Search Nama di Template & Form (+ P8 Sinkronisasi Dokumentasi)

| Field | Nilai |
|---|---|
| Feature ID | `ENT-TEMPLATE` |
| Tanggal | 15 Desember 2026 |
| Status | **IMPLEMENTED BUT NOT FULLY VERIFIED** — `tsc`, ESLint, `npm test` **419/419 PASS** (90 suite, 61 file), `npm run build`, dan `git diff --check` PASS; visual/runtime Vercel belum dicek Owner (masuk TD-03) |
| Commit | **belum di-commit** (instruksi: no commit/push); HEAD `df61db7` — `Feat(Core- enterprise):Project Achrive develop` |
| Branch | `main` |
| Migration | **tidak ada migration baru** — search hanya memakai query `q` opsional di endpoint list yang sudah ada; journal tetap 36 entry |

### Konteks
Permintaan Owner: search nama di modul Template & Form. Audit read-only menemukan hanya ada kolom `name` (tidak ada kolom `judul`/`title`), endpoint list `GET /api/template-form` belum membaca query param, repository `listTemplateFormRows()` belum punya `where`/`ilike`, dan `TemplateFormTable.tsx` belum punya search. Diputuskan search hanya pada `name`.

### Keputusan
- Search hanya `template_forms.name`, server-side, `q` opsional; `templateFormListQuerySchema` `.strict()`, trim, max 200 (pesan "Pencarian maksimal 200 karakter").
- `ilike(templateForms.name, %q%)` dengan `escapeLikePattern` lokal (`/[\\%_]/g` → `\\$&`); tanpa `q` tidak ada `where` (perilaku lama).
- UI: input Cari Nama, debounce 300 ms, tombol Reset (muncul saat `searchInput`/`q` terisi), empty state "Tidak ada hasil." + Reset khusus saat `q` aktif; tanpa `q` tetap "Belum ada Template & Form.".
- Tanpa pagination, tanpa migration, tanpa perubahan RBAC/sidebar; kontrak respons tetap `{ data: items }` tanpa `meta`; hanya file scope Template & Form yang disentuh.

### Implementasi (satu pass)
- `src/lib/template-form/schema.ts` — tambah `templateFormListQuerySchema`; schema create/update/delete tidak diubah.
- `src/lib/template-form/repository.ts` — helper lokal `escapeLikePattern`, import `ilike`, `listTemplateFormRows(filters?: { search?: string })`; `orderBy` tetap `asc(name), asc(id)`; tanpa limit/offset.
- `src/lib/template-form/service.ts` — `listTemplateForms(actor, query?: { q?: string })`; `q` kosong/spasi jadi `undefined`; mapping DTO tidak berubah; fungsi lain tidak disentuh.
- `src/app/api/template-form/route.ts` — `GET(request: Request)`, baca `q`, normalisasi kosong jadi `undefined`, validasi `templateFormListQuerySchema` (400 "Validasi gagal" + `details`), response `{ data }` status 200; POST tidak berubah; `[id]/route.ts` tidak berubah.
- `src/components/dashboard/template-form/TemplateFormTable.tsx` — state `searchInput` + `q`, debounce 300 ms (`setTimeout`), fetch `?q=` dengan efek `[reloadToken, q]`, kotak filter "Cari Nama" + ikon inline di dalam section di atas tabel, tombol Reset, empty state dua kondisi; fetch/loading/error/aksi baris tidak diubah.
- `src/lib/template-form/schema.test.ts` — baru, 7 test (`{}`/`{q}`/trim/`""`/201 karakter/`{page}`/`q` non-string).

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npx tsc --noEmit` | PASS (exit 0) | Freebuff |
| `npx eslint` 6 file scope | PASS (exit 0) | Freebuff |
| `npm test` | **419/419 PASS** (90 suite, 61 file, 0 fail) | Freebuff |
| `git diff --check` | PASS (exit 0; warning LF→CRLF Windows) | Freebuff |
| `npm run build` | PASS (exit 0; route `/dashboard/template-form` terbentuk) | Freebuff |
| `git status --short` | 48 entri: 33 modified + 15 untracked; pass P4 hanya 5 file scope + 1 test baru | Freebuff |
| `git rev-parse --short HEAD` | `df61db7` | Freebuff |

### Pending
- Verifikasi visual/runtime 4 role di `/dashboard/template-form`: input Cari Nama muncul, daftar terfilter setelah debounce 300 ms, tombol Reset muncul saat ada input, Reset memuat ulang penuh, "Tidak ada hasil." + Reset saat kosong dengan `q`, "Belum ada Template & Form." saat kosong tanpa `q`. Masuk TD-03; status tetap 🟡 sampai verifikasi Owner.
- Belum di-commit dan belum di-push.

### Temuan audit (bukan perubahan scope)
- Hanya `template_forms.name` yang dicari; tidak ada kolom judul/title.
- `docs/audit/04_DATABASE_SCHEMA.md` §2.8 belum menampilkan `created_at`/`updated_at` (temuan dokumentasi lama; tidak diubah).

### Sinkronisasi dokumentasi P8 (pass ini)
- `CURRENT_PROJECT_STATE.md` — header (48 entri working tree, 419/419, 90 suite, 61 file, build; migration 36/36; search Template & Form tanpa migration), ringkasan eksekutif, skala kode (test 61/90/419, permission 44, tabel 38), §2.2 baris Template & Form, §3.1–§3.3, §4, TD-03 (d), §7 baris baris baru search Template & Form, §8 kalimat working tree ("bersih" → 48 entri belum di-commit), §9.
- `FEATURE_REGISTER.md` — `ENT-TEMPLATE` keterangan search nama + `DL-2026-12-15-06`; `ENT-MASTER`, `ENT-PDOC`, `ENT-PROJECT-GALLERY` angka test disinkronkan ke 419/419, 90 suite; entri modul lain tidak diubah.
- `DEVELOPMENT_MASTER_LOG.md` — entri ini; `DL-2026-12-15-05` (P8 sebelumnya), `-04` (Gallery), `-03` (PDOC), `-02` (Master Project) sudah ada, tidak diduplikasi. Temuan `docs/design/PDOC_P2_AUDIT.md` (`src/lib/documentation/access.ts` tidak ada) sudah tercatat di `DL-2026-12-15-05`.
- Koreksi fakta: pass P8 sebelumnya menulis "Permission RBAC 42" pada brief; kode aktual (`src/lib/auth/permissions.ts`) berisi **44 permission** — dokumen memakai 44. `TECHNICAL_HELP_MANAGE` sudah Admin-only (`[]` di `NON_ADMIN_PERMISSION_ROLES`, baris 202) dan tidak diubah.

---

## DL-2026-12-15-05 — P8 Sinkronisasi Dokumentasi: Revisi Master Project, PDOC, dan Submenu Gallery Project

| Field | Nilai |
|---|---|
| Feature ID | lintas modul (dokumentasi) |
| Tanggal | 15 Desember 2026 |
| Status | **DOKUMENTASI** — hanya memperbarui 3 dokumen governance; tidak mengubah kode, DB, migration, atau konfigurasi |
| Commit | **belum di-commit** (instruksi: no commit/push); HEAD `df61db7` — `Feat(Core- enterprise):Project Achrive develop` |
| Branch | `main` |
| Migration | 36 file (`0000`–`0035`), journal 36 entry; `0033_project_archives`, `0034_master_project_status`, `0035_project_gallery` **BELUM APPLIED** |

### Perubahan
- **`CURRENT_PROJECT_STATE.md`** — header (89 suite / 412 test / 60 file, working tree 42 entri, migration 36 entry dengan `0034` + `0035` BELUM APPLIED); ringkasan eksekutif; skala kode (route API 111, halaman 73, komponen `.tsx` 159, permission 44, tabel 38, migration 36); §2.2 baris Project Documentation (revisi filter + badge + submenu Gallery) dan baris baru Gallery Project 🟡; §3.1–§3.3 migration `0035_project_gallery` + daftar 38 tabel; §4 test/build aktual; TD-03 mencakup revisi Master Project, revisi PDOC, dan Gallery Project; §7 riwayat 15 Des 2026 (PDOC + Gallery; Master Project sudah ada); §9 status APPLIED + verifikasi visual.
- **`FEATURE_REGISTER.md`** — `ENT-MASTER` menghapus inkompatibilitas angka (412/412, 89 suite); `ENT-PDOC` ditambah catatan revisi filter tahun/status proyek + badge + `project_available_years`; entri baru `ENT-PROJECT-GALLERY` (status `IMPLEMENTED BUT NOT FULLY VERIFIED`, migration `0035`, lihat `DL-2026-12-15-04`). Baris `TECHNICAL_HELP_MANAGE` sudah Admin-only dari pass sebelumnya, tidak diubah.
- **`DEVELOPMENT_MASTER_LOG.md`** — entri ini + `DL-2026-12-15-04` (Gallery Project) + `DL-2026-12-15-03` (revisi PDOC). Entri `DL-2026-12-15-02` (Master Project) dan `DL-2026-12-15-01` (Project Archive) sudah ada, tidak diduplikasi.

### Temuan koreksi dokumentasi
- `docs/design/PDOC_P2_AUDIT.md` menyebut `src/lib/documentation/access.ts`; file tersebut **tidak ada** di kode. Helper akses PDOC ada di `src/lib/project-documentation/service.ts` (`canViewDocumentation`/`canManageDocumentation`/`assertViewAccess`/`assertManageAccess`), dan helper akses Gallery ada di `src/lib/project-gallery/access.ts`. Dokumen design lama tidak diubah pada pass ini.
- `FEATURE_REGISTER.md` sebelumnya sempat menyebut `TECHNICAL_HELP_MANAGE` untuk Admin & Head Office; kode aktual `NON_ADMIN_PERMISSION_ROLES["TECHNICAL_HELP_MANAGE"] = []` (Admin-only). Koreksi sudah ada di dokumen dari pass sebelumnya; diverifikasi ulang dan tidak diubah lagi.

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npm test` | **412/412 PASS** (89 suite, 60 file, 0 fail) | Freebuff |
| `git rev-parse --short HEAD` | `df61db7` | Freebuff |
| `git diff --check` | PASS (exit 0) | Freebuff |
| Perubahan kode | **tidak ada** — hanya 3 file `docs/development/*.md` pada pass ini | `git status --short` |

### Batasan
- Tidak ada commit/push, migration/seed, atau perubahan `src/**`/`drizzle/**` pada pass ini.
- Status revisi Master Project/PDOC tetap ✅ modul dengan catatan menunggu verifikasi visual; Gallery Project tetap 🟡 sampai verifikasi Owner.

---

## DL-2026-12-15-04 — Submenu Gallery Project di PDOC: tabel independen nama proyek + link, CRUD Admin & Head Office

| Field | Nilai |
|---|---|
| Feature ID | `ENT-PROJECT-GALLERY` |
| Tanggal | 15 Desember 2026 |
| Status | **IMPLEMENTED BUT NOT FULLY VERIFIED** — Sub-fase 1 (backend/DB) + Sub-fase 2 (UI + sidebar) selesai; `tsc`, ESLint, `npm test` **412/412 PASS** (89 suite, 60 file), `npm run build`, dan `git diff --check` PASS; visual/runtime Vercel belum dicek Owner (masuk TD-03); migration `0035_project_gallery` **belum APPLIED** |
| Commit | **belum di-commit** (instruksi: no commit/push); HEAD `df61db7` |
| Branch | `main` |
| Migration | `0035_project_gallery` — file SQL + snapshot + journal ada; **BELUM APPLIED**; journal 36 entry |

### Konteks
Permintaan Owner: submenu baru **Gallery Project** di PDOC untuk akses cepat dokumentasi gallery proyek. Nama proyek diinput manual (tanpa FK ke Master Project) dan link wajib `https://`. CRUD hanya Admin & Head Office; role lain read-only.

### Keputusan P1
- Nama = teks bebas tanpa FK; tabel independen `project_gallery`.
- Unik per `lower(btrim(name))`; link wajib `^https://`; nama 1–200, link 1–2000.
- Tanpa pagination; search nama `q` server-side tetap ada.
- Permission baru `PROJECT_GALLERY_MANAGE` (non-admin: Head Office; Admin via super-application rule); baca reuse `DOCUMENTATION_VIEW`.
- Halaman `/dashboard/project-documentation/gallery`; modal Tambah/Edit/Hapus; item sidebar setelah Summary Report.

### Sub-fase 1 — Backend & Database
- `src/lib/pg/schema.ts`: tabel `projectGallery` setelah `projectArchives` (UUID PK, `name`, `link`, audit `created_by`/`updated_by`, timestamptz) + unique index `lower(btrim(name))`, index `created_at` + `id`, index `created_by`, CHECK nama 1–200, link 1–2000, link `^https://`; tipe `PgProjectGallery`/`NewPgProjectGallery`.
- `drizzle/0035_project_gallery.sql` + `drizzle/meta/0035_snapshot.json` via `drizzle-kit generate --name project_gallery` (offline); journal entry idx 35.
- `src/lib/auth/permissions.ts`: `PROJECT_GALLERY_MANAGE` di `PERMISSIONS` dan `NON_ADMIN_PERMISSION_ROLES: [HEAD_OFFICE_ROLE]`; tidak ada `_VIEW` baru.
- `src/lib/project-gallery/{constants,access,schema,repository,service}.ts`; `src/app/api/project-gallery/{_helpers,route}.ts` dan `[id]/route.ts`.
- Test baru: `src/lib/project-gallery/{access,schema}.test.ts`.
- Verifikasi: `npx tsc --noEmit` exit 0; `npx eslint` file baru/berubah exit 0; `npm test` 408/408 PASS (87 suite); `git diff --check` exit 0.

### Sub-fase 2 — UI & Sidebar
- `src/app/dashboard/project-documentation/gallery/page.tsx` (Server Component; `canManage` dari `PROJECT_GALLERY_MANAGE`; memakai layout PDOC yang ada, tanpa layout baru).
- `src/components/dashboard/project-gallery/{types.ts,api-error.ts,ProjectGalleryDialogShell.tsx,ProjectGalleryFormDialog.tsx,ProjectGalleryDeleteDialog.tsx,ProjectGalleryAdminPage.tsx}` (copy-adapt pola Project Archive, tanpa impor dari `project-archive/**` atau `project-documentation/**`).
- `src/components/dashboard/DashboardSidebar.tsx`: entry "Gallery Project" di `projectDocumentationSubmenu` setelah Summary Report, ikon gambar.
- Test baru: `src/components/dashboard/projectGallerySidebar.test.ts`.
- Verifikasi: `npx tsc --noEmit` exit 0; `npx eslint` file Gallery + sidebar + test exit 0; `npm test` 412/412 PASS (89 suite); `npm run build` exit 0 (route `/dashboard/project-documentation/gallery` terbentuk); `git diff --check` exit 0.

### Keputusan teknis
- Modul independen: tidak mengimpor komponen/tipe/helper dari `project-archive/**` atau `project-documentation/**`.
- Edit memakai data baris dari list (tidak ada endpoint `GET /api/project-gallery/[id]`).
- Query list Zod `.strict()` menolak parameter asing (mis. `page`); respons GET `{ data }` tanpa `meta`.
- DELETE mengembalikan `{ data: { id } }`.
- Tanpa pagination; tanpa layout baru (pakai layout PDOC); `Cache-Control: private, no-store` di semua respons API.

### File impacted
- Database/backend: `src/lib/pg/schema.ts`, `src/lib/auth/permissions.ts`, `drizzle/0035_project_gallery.sql`, `drizzle/meta/0035_snapshot.json`, `drizzle/meta/_journal.json`, `src/lib/project-gallery/**`, `src/app/api/project-gallery/**`.
- Frontend: `src/app/dashboard/project-documentation/gallery/page.tsx`, `src/components/dashboard/project-gallery/**`, `src/components/dashboard/DashboardSidebar.tsx`, `src/components/dashboard/projectGallerySidebar.test.ts`.
- Pass dokumentasi: `docs/development/{CURRENT_PROJECT_STATE,DEVELOPMENT_MASTER_LOG,FEATURE_REGISTER}.md`.

### Pending / risiko
- Migration `0035_project_gallery` belum APPLIED ke database (tidak ada akses DB; tidak menjalankan migrate/push/seed).
- Verifikasi visual 4 role di `/dashboard/project-documentation/gallery`: tabel tampil, search + Reset berfungsi, tombol CRUD hanya Admin/Head Office, sidebar item muncul di bawah Summary Report, modal tambah/edit/hapus bekerja. Masuk TD-03; status tetap 🟡 sampai verifikasi Owner.
- Belum di-commit dan belum di-push.

---

## DL-2026-12-15-03 — Revisi PDOC: filter tahun/status proyek + badge status

| Field | Nilai |
|---|---|
| Feature ID | `ENT-PDOC` |
| Tanggal | 15 Desember 2026 |
| Status | **IMPLEMENTED & VERIFIED (modul) — revisi 🟡 menunggu verifikasi visual/runtime Vercel Owner (masuk TD-03)**; Sub-fase 1 backend/API + Sub-fase 2 UI selesai; `tsc`, ESLint, `npm test`, `npm run build`, dan `git diff --check` PASS; perubahan tidak mengubah schema/migration |
| Commit | **belum di-commit** (instruksi: no commit/push); HEAD `df61db7` |
| Branch | `main` |
| Migration | tidak ada migration baru untuk revisi ini |

### Konteks
Permintaan Owner: filter proyek berdasarkan tahun dan status di PDOC (Rekap Bulanan + Summary) dan badge status proyek di baris/tabel.

### Sub-fase 1 — Backend & API
- `src/lib/project-documentation/constants.ts`: definisi status proyek PDOC.
- `src/app/api/project-documentation/_helpers.ts`: parser filter `project_year` + `project_status` (string kosong = tanpa filter); builder filter bersama `buildMasterProjectFilterConditions`.
- `src/lib/project-documentation/repository.ts`: filter Master Project via builder murni (bisa diuji tanpa DB).
- `src/lib/project-documentation/service.ts`: meneruskan filter ke daftar & summary; respons list/summary menambah `project_status` dan `project_available_years` (additive; `available_years` lama tetap tahun dokumentasi).
- Route GET `/api/project-documentation` dan `/api/project-documentation/summary` menerima `project_year` + `project_status`.
- Test: `src/app/api/project-documentation/_helpers.test.ts`, `src/lib/project-documentation/repository.test.ts`, `src/lib/project-documentation/service.test.ts`.

### Sub-fase 2 — UI
- `src/components/dashboard/project-documentation/pdocStatus.ts` + test `pdocStatus.test.ts`: helper label/badge status proyek.
- `ProjectDocumentationPage.tsx` (Rekap): filter tahun proyek + status proyek, badge status di bawah nama proyek, opsi tahun dari `project_available_years`.
- `PdocSummaryPage.tsx` (Summary): filter tahun proyek + status proyek, badge status.
- `PdocTable.tsx`: menampilkan badge status proyek.
- Export PDF memakai `filteredRows` sehingga ikut filter aktif.
- Verifikasi: `npx tsc --noEmit` exit 0; `npx eslint` file berubah exit 0; `npm test` PASS; `npm run build` exit 0; `git diff --check` exit 0.

### Keputusan teknis
- Perubahan additive: field/query lama tetap didukung; `available_years` lama tetap tahun dokumentasi, tahun proyek di `project_available_years`.
- Filter status mengikuti status Master Project (`finish` / `on_progress`).
- Dibaca dari Master Project (LEFT JOIN), bukan disalin ke tabel dokumentasi.

### File impacted
- `src/lib/project-documentation/{constants,repository,service,pdoc-draft,repository.test,pdoc-draft.test,service.test}.ts`, `src/app/api/project-documentation/{_helpers,_helpers.test,route,summary/route}.ts`.
- `src/components/dashboard/project-documentation/{ProjectDocumentationPage,PdocSummaryPage,PdocTable,pdocStatus}.tsx/.ts`, `pdocStatus.test.ts`.

### Pending / risiko
- Verifikasi visual/runtime Vercel Owner (filter tahun + status, badge, Export PDF ikut filter) belum dijalankan; masuk TD-03. Status revisi tetap 🟡 sampai verifikasi Owner.
- Belum di-commit dan belum di-push.

---

## DL-2026-12-15-02 — Revisi Master Project: kolom status + filter tahun/status

| Field | Nilai |
|---|---|
| Feature ID | `ENT-MASTER` |
| Tanggal | 15 Desember 2026 |
| Status | **COMPLETE AND VERIFIED (modul) — revisi 🟡 menunggu verifikasi visual/runtime Vercel Owner (masuk TD-03)**; Sub-fase 1 + Sub-fase 2 selesai; `tsc`, ESLint, `npm test` 387/387 (81 suite, 56 file), `npm run build`, dan `git diff --check` PASS; migration `0034_master_project_status` **belum APPLIED** |
| Commit | **belum di-commit** (instruksi: no commit/push); HEAD `df61db7` — `Feat(Core- enterprise):Project Achrive develop` |
| Branch | `main` |
| Migration | `0034_master_project_status` — file SQL + snapshot + journal ada; **BELUM APPLIED**; journal 35 entry |

### Konteks

Permintaan Owner: tambah status **Finish / On progress** dan filter tahun & status di Master Project. Audit read-only menemukan kolom `year` sudah ada sejak migration `0008`; revisi `year` berarti memperketat CHECK menjadi 2000–2100. Kolom `status` adalah kolom baru dengan default `finish` untuk data lama (keputusan Owner). Perubahan bersifat additive; tidak ada permission baru, pagination, dependency npm baru, atau perubahan sidebar.

### Sub-fase 1 — Backend & Database

- **Schema/migration:** `src/lib/pg/schema.ts` — `masterProjects` menambah `status` (`text`, NOT NULL, default `finish`) + CHECK `master_projects_status_check` (`finish`/`on_progress`); CHECK `master_projects_year_check` diperketat menjadi `between 2000 and 2100`. Migration `drizzle/0034_master_project_status.sql` + `drizzle/meta/0034_snapshot.json` dibuat via `drizzle-kit generate`; journal bertambah entry idx 34. Migration lama tidak diubah.
- **Zod:** `src/lib/master-project/schema.ts` — `statusField`, `MasterProjectStatus`, `createMasterProjectSchema` (status default `finish`), `updateMasterProjectSchema` (status opsional), `listMasterProjectQuerySchema`, `yearField` max 2100.
- **Repository/service:** `src/lib/master-project/repository.ts` — filter `q`/`year`/`status`, `listMasterProjectYears`, kolom `status` di `masterProjectColumns`; `src/lib/master-project/service.ts` — `MasterProjectItem.status`, `listMasterProjects(actor, filters)`, `listMasterProjectYears(actor)`, status di create/update.
- **Route/helper:** `src/app/api/master-project/route.ts` — GET mem-parse query via `listMasterProjectQuerySchema`, respons `{ data, meta: { available_years } }`; `src/app/api/master-project/_helpers.ts` — `validationErrorResponse` (format 400 existing: `message: "Validasi gagal"`, `details: error.flatten().fieldErrors`). `[id]/route.ts` tidak berubah (schema otomatis menerima status).
- **Test baru:** `src/lib/master-project/schema.test.ts` (7 test).
- **Verifikasi:** `npx tsc --noEmit` exit 0; `npx eslint` file berubah exit 0; `npm test` PASS; `git diff --check` exit 0.

### Sub-fase 2 — UI

- **Helper status:** `src/components/dashboard/master-project/masterProjectStatus.ts` (`statusLabel`, `statusBadgeClass`, `isMasterProjectStatus`, `DEFAULT_MASTER_PROJECT_STATUS`, `MASTER_PROJECT_STATUS_OPTIONS`) + test `masterProjectStatus.test.ts` (3 test); fallback status tak dikenal: label `—` + badge netral slate.
- **Tabel daftar:** `MasterProjectTable.tsx` — kolom Status (badge emerald untuk `finish`, amber untuk `on_progress`, tepat setelah kolom Tahun), filter Tahun + Status + Reset, parsing `meta.available_years`, parameter endpoint hanya yang terisi, `colSpan` 7, skeleton 7 sel.
- **Form:** `MasterProjectEditor.tsx` — select Status setelah field Tahun (default `finish`, fallback `finish`), validasi `year` max 2100, payload `status` di POST/PATCH.
- **Verifikasi:** `npx tsc --noEmit` exit 0; `npx eslint` 4 file UI exit 0; `npm test` **387/387 PASS** (81 suite, 56 file); `git diff --check` exit 0; `npm run build` exit 0.

### Keputusan teknis

- Enum status memakai `text` + CHECK (bukan PG enum), konsisten dengan pola repo.
- Data lama dan create baru default `finish`; update boleh mengubah status.
- Tanpa pagination (tetap memuat semua baris); filter berjalan server-side.
- Respons GET `{ data, meta: { available_years } }`; sidebar tidak berubah; modul lain tidak terdampak karena semua select kolom eksplisit.
- `git diff --check` pada Windows Git Bash menampilkan warning LF→CRLF, exit tetap 0.

### File impacted

- Database/backend: `src/lib/pg/schema.ts`, `src/lib/master-project/{schema,repository,service}.ts`, `src/app/api/master-project/{route,_helpers}.ts`, `drizzle/0034_master_project_status.sql`, `drizzle/meta/0034_snapshot.json`, `drizzle/meta/_journal.json`.
- Frontend: `src/components/dashboard/master-project/{MasterProjectTable,MasterProjectEditor}.tsx`, `src/components/dashboard/master-project/masterProjectStatus.ts`, `src/components/dashboard/master-project/masterProjectStatus.test.ts`, `src/lib/master-project/schema.test.ts`.
- Pass dokumentasi ini hanya mengubah `docs/development/{CURRENT_PROJECT_STATE,DEVELOPMENT_MASTER_LOG,FEATURE_REGISTER}.md`.

### Pending / risiko

- Migration `0034_master_project_status` belum APPLIED; bila ada baris lama dengan `year` di luar 2000–2100 (tidak diverifikasi), constraint `year` baru dapat gagal saat migrate — Owner cek data sebelum menjalankan `0034`.
- Verifikasi visual/runtime Vercel Owner (kolom Status, filter Tahun + Status, field Status di form) belum dijalankan; masuk TD-03. Status revisi tetap 🟡 sampai verifikasi Owner.
- Sub-fase 1 + 2 belum di-commit dan belum di-push.

---

## DL-2026-12-15-01 — Modul Core Enterprise Project Archive (Archive + Control Archive)

| Field | Nilai |
|---|---|
| Feature ID | `ENT-PROJECT-ARCHIVE` |
| Tanggal | 15 Desember 2026 |
| Status | **IMPLEMENTED BUT NOT FULLY VERIFIED** — Sub-fase 1 (backend) + Sub-fase 2 (UI + sidebar) selesai; `tsc`, ESLint, `npm test`, `npm run build`, dan `git diff --check` PASS; visual + CRUD runtime Vercel belum dicek Owner (masuk TD-03); migration `0033_project_archives` belum APPLIED |
| Commit | **belum di-commit** (instruksi: no commit/push); HEAD `9b3f9e4` |
| Branch | `main` |
| Migration | `0033_project_archives` — file SQL + snapshot + journal ada; **BELUM APPLIED**; journal 34 entry |
| Koreksi dokumentasi | `TECHNICAL_HELP_MANAGE` di `FEATURE_REGISTER.md` dan `CURRENT_PROJECT_STATE.md` §2.4 disinkronkan ke kode aktual: **Admin-only** via super-application rule, bukan Admin + Head Office |

### Konteks

Modul standalone baru di Core Enterprise, meniru pola UI Building Learning Center (Training): input `name` + `year` + `drive_url` Google Drive. Dua submenu: **Archive** (read-only untuk semua role) dan **Control Archive** (CRUD Admin & Head Office). Tidak menyentuh modul BLC, MSL Engineering, atau Struktur Organisasi. Tidak ada dependency npm baru.

### Sub-fase 1 — Backend & Database

- **Schema/migration:** `src/lib/pg/schema.ts` ditambah tabel `project_archives` setelah `technical_help_links` (UUID PK, `name`, `year`, `drive_url`, audit `created_by`/`updated_by` ke `users.id`, timestamptz) dengan unique index `(year, lower(btrim(name)))`, index tahun/created_by, dan 4 CHECK (nama 1–200, tahun 2000–2100, URL 1–2000, regex `^https://(drive\.google\.com|docs\.google\.com)/`). Migration `drizzle/0033_project_archives.sql` + `drizzle/meta/0033_snapshot.json` dibuat via `drizzle-kit generate --name project_archives` (tanpa migrate/push); `drizzle/meta/_journal.json` bertambah entry idx 33.
- **RBAC:** `PROJECT_ARCHIVE_VIEW` (Head Office, Project, Management; Admin via super-application) dan `PROJECT_ARCHIVE_MANAGE` (Head Office; Admin via super-application) di `src/lib/auth/permissions.ts`.
- **Backend:** `src/lib/project-archive/{constants,drive,access,schema,repository,service}.ts`; `src/app/api/project-archives/_helpers.ts`, `route.ts` (GET/POST), `[id]/route.ts` (PATCH/DELETE). Service mengecek duplikat (tahun, nama) → 409 dan menurunkan `thumbnail_url` dari ID file Drive atau `null`.
- **Test baru:** `src/lib/project-archive/drive.test.ts`, `schema.test.ts`, `access.test.ts`.
- **Verifikasi:** `npx tsc --noEmit` exit 0; `npx eslint` file baru/berubah exit 0; `npm test` **372/372 PASS** (79 suite, 53 file); `git diff --check` exit 0.

### Sub-fase 2 — UI & Sidebar

- **Sidebar:** `src/components/dashboard/DashboardSidebar.tsx` — akordeon Project Archive di Core Enterprise setelah BLC, sebelum Master Project; `projectArchiveMenu` (Archive, Control Archive), `isProjectArchivePath`, field `showProjectArchive`/`showProjectArchiveManage` di `SidebarVisibility`, state `projectArchiveOpen`; item Control Archive difilter oleh `showProjectArchiveManage`.
- **Halaman:** `src/app/dashboard/project-archive/{layout,page}.tsx`, `archive/page.tsx` (guard `PROJECT_ARCHIVE_VIEW`), `control/page.tsx` (guard `PROJECT_ARCHIVE_MANAGE`).
- **Komponen:** `src/components/dashboard/project-archive/{types,api-error,ProjectArchiveDialogShell,ProjectArchiveCard,ProjectArchiveGrid,ProjectArchiveFormDialog,ProjectArchiveDeleteDialog,ProjectArchiveAdminPage}.tsx`.
- **Test baru:** `src/components/dashboard/projectArchiveSidebar.test.ts` (5 test navigasi/visibility).
- **Verifikasi:** `npx tsc --noEmit` exit 0; `npx eslint` file baru/berubah exit 0; `npm test` **377/377 PASS** (79 suite, 54 file); `npm run build` exit 0 (route `/dashboard/project-archive`, `/archive`, `/control` terbentuk); `git diff --check` exit 0.

### Keputusan teknis

- Fallback thumbnail tanpa `thumbnail_url`: `/asset/wibex-icon.png` dengan `object-contain` di latar netral.
- Modal Edit memakai data baris dari list karena endpoint `GET /api/project-archives/[id]` belum ada (backend Sub-fase 1 hanya menyediakan PATCH/DELETE); tidak membuat endpoint baru.
- Pencarian di grid Archive memakai debounce 300 ms; pencarian di Control Archive memakai submit form manual; filter tahun langsung memuat ulang di keduanya.
- Tombol CRUD di Control Archive digate prop `canManage` dari server page (guard tetap redirect untuk non-manager).
- Pagination memakai `page_size` 24 dari meta API; item respons divalidasi sebelum masuk state React.

### File impacted (pass Sub-fase 1 + 2)

- Database: `src/lib/pg/schema.ts`, `src/lib/auth/permissions.ts`, `drizzle/0033_project_archives.sql`, `drizzle/meta/0033_snapshot.json`, `drizzle/meta/_journal.json`.
- Backend: `src/lib/project-archive/**`, `src/app/api/project-archives/**`.
- Frontend: `src/app/dashboard/project-archive/**`, `src/components/dashboard/project-archive/**`, `src/components/dashboard/DashboardSidebar.tsx`, `src/components/dashboard/projectArchiveSidebar.test.ts`.
- Pass dokumentasi ini hanya mengubah `docs/development/{CURRENT_PROJECT_STATE,DEVELOPMENT_MASTER_LOG,FEATURE_REGISTER}.md`.

### Pending / risiko

- Migration `0033_project_archives` belum APPLIED ke database (tidak ada akses DB; tidak menjalankan migrate/push/seed).
- Verifikasi visual dan runtime Vercel 4 role — Management/Project read-only, Admin/Head Office CRUD — belum dijalankan Owner; masuk TD-03. Status tetap 🟡 sampai verifikasi Owner.
- Perubahan Sub-fase 1 + 2 belum di-commit dan belum di-push.

---

## DL-2026-12-11-01 — Wibex Help Assistant & Hide Toggle

| Field | Nilai |
|---|---|
| Feature ID | `ENT-WIBEX-HELP` |
| Tanggal | 11 Desember 2026 |
| Status | **IMPLEMENTED & VERIFIED** — backend, database, UI, dan Hide Toggle selesai; `tsc`, ESLint, `npm test`, dan `npm run build` PASS; migration `0032_technical_help_links` **APPLIED** |
| Commit | **belum di-commit** (instruksi: no commit/push) |
| Branch | `main` |
| Migration | `0032_technical_help_links` — **APPLIED**; journal 33 entry |

### Perubahan

#### 1. Tabel baru `technical_help_links` (migration `0032`)
- Satu tabel koleksi, bukan singleton: modal Admin mengelola banyak baris, dan "tidak ada bantuan" cukup berarti tidak ada baris (tanpa `is_active` atau soft delete), mengikuti preseden `organization_structure`.
- Kolom: `id`, `name`, `url`, audit `created_by` (NOT NULL, `ON DELETE no action`) dan `updated_by` (nullable, `SET NULL`).
- Integrity: CHECK `url ~* '^https://'` dan unique index `lower(btrim(name))` supaya nama bantuan tidak duplikat tanpa peduli huruf besar/kecil dan spasi tepi.
- Migration dibuat lewat `npx drizzle-kit generate --name technical_help_links` (bukan tulis tangan) agar snapshot chain `0000`–`0031` tetap utuh; hasilnya hanya berisi tabel baru. Definisi tabel ditambahkan di `src/lib/pg/schema.ts`.

#### 2. Animasi CSS (robot mengambang)
- `src/app/globals.css`: `@theme { --animate-float }`, `@keyframes float` (naik 10 px pada 50%), dan `@media (prefers-reduced-motion: reduce)` yang mematikan animasi.
- Terverifikasi ikut ter-generate di CSS build Tailwind v4: `.animate-float{animation:var(--animate-float)}`, `@keyframes float{0%,to{transform:translateY(0)}50%{transform:translateY(-10px)}}`, dan `.animate-float{animation:none}` di dalam blok `prefers-reduced-motion:reduce`.

#### 3. Server-side fetching (cloud bantuan dinamis)
- `src/app/dashboard/layout.tsx` membaca tautan bantuan di server (dalam `try/catch`) dan menghitung `canManageHelp = hasPermission(role, TECHNICAL_HELP_MANAGE)`; keduanya dikirim sebagai props ke `DashboardShell`, lalu ke `WibexRobotAssistant`.
- Tidak ada `useEffect` + fetch di client: bubble sudah berisi data pada HTML pertama, dan tidak ada waterfall. Sesudah CRUD, dialog memanggil `router.refresh()` sehingga layout membaca ulang baris dan mengganti props.
- Daftar tautan tidak disalin ke state lokal (aturan `react-hooks/set-state-in-effect`), sehingga tampilan tidak bisa menyimpang dari database.

#### 4. RBAC & API
- Permission baru di `src/lib/auth/permissions.ts`: `TECHNICAL_HELP_VIEW` (Admin, Head Office, Management, Project) dan `TECHNICAL_HELP_MANAGE` (Admin, Head Office).
- Modul `src/lib/technical-help/{types,access,schema,repository,service,error-response}.ts`; route `GET`/`POST /api/technical-help-links` dan `PATCH`/`DELETE /api/technical-help-links/[id]`; URL wajib `https://` lewat Zod dan `id` divalidasi regex UUID sebelum query; API tetap menegakkan 403 walaupun UI menyembunyikan tombol.

#### 5. Admin CRUD Modal (Ikon Obeng)
- `src/components/dashboard/help/HelpLinkAdminDialog.tsx`: tabel tautan, form tambah/edit (nama + URL), dan hapus, ditutup dengan `router.refresh()`.
- Ikon obeng hanya dirender bila `canManageHelp` (presentation only).
- Dialog dirender **di luar** kontainer `z-40` (fragment) karena `z-40` membentuk stacking context sehingga anak `z-[100]` tidak akan bisa menutupi header `z-50`.

#### 6. Hide Toggle
- Tombol X di **pojok kiri atas** robot (ikon obeng tetap di pojok kanan atas, jadi tidak bertabrakan) menyembunyikan robot besar dan cloud bantuan.
- Saat tersembunyi, hanya tombol bulat kecil `w-10 h-10` berisi `?` yang tampil; klik tombol itu menampilkan kembali robot.
- Status disimpan di `localStorage` key `wibex_help_hidden` (`"1"` = tersembunyi, key dihapus = tampil), jadi pilihan bertahan setelah refresh.
- Status dibaca lewat `useSyncExternalStore` (server snapshot selalu "tampil"), bukan `useEffect` + `setState`, sehingga tidak ada hydration mismatch dan aturan `react-hooks/set-state-in-effect` tetap terpenuhi. Perubahan juga tersinkron antar tab lewat event `storage`.

### File impacted
- Database/data: `drizzle/0032_technical_help_links.sql`, `drizzle/meta/0032_snapshot.json`, `drizzle/meta/_journal.json`, `src/lib/pg/schema.ts`, `src/lib/auth/permissions.ts`.
- Backend: `src/lib/technical-help/**`, `src/app/api/technical-help-links/**`.
- Frontend: `src/app/globals.css`, `src/app/dashboard/layout.tsx`, `src/components/dashboard/DashboardShell.tsx`, `src/components/dashboard/help/WibexRobotAssistant.tsx`, `src/components/dashboard/help/HelpLinkAdminDialog.tsx`, `public/asset/Wibex-Robot.png`.
- Pass dokumentasi ini hanya mengubah `docs/development/{CURRENT_PROJECT_STATE,DEVELOPMENT_MASTER_LOG,FEATURE_REGISTER}.md`.

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npx tsc --noEmit` | **PASS** (exit 0) | Freebuff |
| `npx eslint src/components/dashboard/help/WibexRobotAssistant.tsx` | **PASS** (exit 0) | Freebuff |
| `npm test` | **359/359 PASS** (76 suite, 50 file) | Freebuff |
| `npm run build` | **PASS** (exit 0); `animate-float` ditemukan di CSS hasil build | Freebuff |
| `git diff --check` | **PASS** (exit 0) | Freebuff |
| Migration `0032_technical_help_links` | **APPLIED** (dikonfirmasi Owner) | Owner |
| Visual browser | **NOT RUN pada pass ini** — tampilan robot, cloud, modal, dan Hide Toggle belum dilihat ulang setelah patch UI | — |

### Batasan
- Tidak ada commit/push/deploy dan tidak ada migration/seed dijalankan pada pass ini.
- Patch Hide Toggle hanya menyentuh `WibexRobotAssistant.tsx`; backend, API, dan skema tidak berubah.
- Tampilan hasil Hide Toggle belum diverifikasi secara visual di browser.

---

## DL-2026-11-25-03 — Pembersihan Dead Code & Sinkronisasi State

| Field | Nilai |
|---|---|
| Feature ID | lintas modul (pembersihan dead code + dokumentasi) |
| Tanggal | 25 November 2026 |
| Status | **IMPLEMENTED & VERIFIED (static)** — hanya menghapus simbol yang tidak terpakai dan menyinkronkan dokumen; tidak mengubah logika bisnis, skema database, atau kontrak API |
| Commit | **belum di-commit** (instruksi: no commit/push/deploy); HEAD `c9fc8b1` — `deploy:install minIO` |
| Branch | `main` |
| Migration | 32 file (`0000`–`0031`); tidak ada migration dibuat, diubah, atau dijalankan |

### Perubahan

#### 1. Sinkronisasi `CURRENT_PROJECT_STATE.md` dengan fakta terbaru
- Header: HEAD `dcbf13e` → **`c9fc8b1`** (`deploy:install minIO`, 25 Nov 2026 14:16 +0700); test **358 → 359**; baris **Storage** baru: MinIO (S3-compatible), bucket `wibex-public` (baca anonim) + `wibex-private` (privat), presigned PUT 10 menit.
- Baris **Working tree** diperbaiki dari klaim "BERSIH" menjadi status sebenarnya (16 entri `git status`, belum di-commit).
- Penyebutan storage diselaraskan: 4 titik "Vercel Blob" pada tabel modul & stack → MinIO; `@vercel/blob` ditandai **devDependency khusus `scripts/migrate-blob-to-minio.ts`** (tidak di-import `src/`); 3 penyebutan `358` → `359`.
- Daftar environment: 7 variabel `S3_*` ditambahkan; `BLOB_READ_WRITE_TOKEN`, `CMS_BLOB_READ_WRITE_TOKEN`, `BLOB_STORE_ID`, `VERCEL_OIDC_TOKEN` dipindah ke label **legacy (hanya script migrasi)**.
- TD-04 diperbarui: `.env.example` belum memuat 7 variabel `S3_*`.
- Riwayat perubahan: baris 25 Nov 2026 (migrasi MinIO, audit P2, `ROADMAP.md`).

#### 2. File aset dihapus (5 file, risiko nol)
- `public/file.svg`, `public/globe.svg`, `public/next.svg`, `public/vercel.svg`, `public/window.svg` — sisa template Next.js; 0 referensi di `src/` (diverifikasi grep).

#### 3. Komponen yatim dihapus (1 file)
- `src/components/dashboard/sasaa/SasaaStatsGrid.tsx` (5,0 KB) — `export default` tanpa importer statis maupun dinamis; halaman SASAA memakai `MslSection`, `EngDbCompletionChart`, `EsgChart`, `MonthlyBarChart`, `KnowledgeTable`, dan `ProjectPhotoCarousel`, bukan komponen ini.

#### 4. Dependensi dihapus (1 paket)
- `@testing-library/user-event` di-uninstall; `devDependencies` 15 → **14**. Tidak ada `userEvent` di seluruh test.

#### 5. Variabel/fungsi lokal mati dihapus (4 dari 5 temuan ESLint)
- `src/components/landing/About.tsx` — type alias `Stat` (tidak pernah dipakai).
- `src/components/landing/Footer.tsx` — fungsi ikon `CallIcon` (tidak pernah dipakai).
- `src/lib/program-kerja/service.ts` — helper `assertNoteAccess` (tidak pernah dipanggil; pengecekan `canUpdateProgramNote` tetap dilakukan inline di baris 442, sehingga import tidak menjadi yatim).
- `src/lib/demo/social-media.ts` — parameter `_username` pada `getAccountPostCount` dihapus, call-site di `SocialAccountSummary.tsx` disesuaikan menjadi `getAccountPostCount()` (perilaku identik, stub selalu mengembalikan 0).

#### 6. `_passwordHash` — SENGAJA DIPERTAHANKAN
- `src/lib/users/service.ts:52` — `const { passwordHash: _passwordHash, ...safe } = user;` adalah **pola omit keamanan**, bukan dead code. Menghapusnya akan memasukkan `passwordHash` ke objek `SafeUser` yang dikembalikan ke route handler (kebocoran hash password). Warning ESLint pada baris ini diterima sebagai konsekuensi yang disengaja.

### File impacted
- Delete: `public/{file,globe,next,vercel,window}.svg`; `src/components/dashboard/sasaa/SasaaStatsGrid.tsx`
- Modify (kode): `src/components/landing/About.tsx`, `src/components/landing/Footer.tsx`, `src/lib/program-kerja/service.ts`, `src/lib/demo/social-media.ts`, `src/components/dashboard/social-media/SocialAccountSummary.tsx`
- Modify (dependensi): `package.json`, `package-lock.json`
- Modify (dokumentasi): `docs/development/CURRENT_PROJECT_STATE.md`
- Add (dokumentasi, pass sebelumnya): `docs/development/ROADMAP.md`
- **Tidak disentuh:** 12 foto proyek ±119 MB di `public/asset/`, 332 export internal-only, `@vercel/blob` (masih dipakai script migrasi)

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npm test` | **359/359 PASS** (76 suite, 50 file, 0 fail, 29,2s) | Freebuff |
| `npx tsc --noEmit` | PASS (exit 0) | Freebuff |
| `npm run build` | **PASS** — "Compiled successfully in 61s", `output: "standalone"` | Freebuff |
| `npx eslint` (6 file kode tersentuh) | 0 error, **1 warning** (`_passwordHash`, disengaja) | Freebuff |
| `git diff --check` | PASS (exit 0) | Freebuff |
| Referensi tersisa | 0 untuk `SasaaStatsGrid`, `@testing-library/user-event`, dan 5 SVG | grep |
| `git status --short` | 16 entri: 9 modified, 6 deleted, 1 untracked (`ROADMAP.md`) | Freebuff |

### Batasan
- Tidak ada commit/push/deploy; tidak ada migration/seed dijalankan.
- Tidak ada verifikasi visual/runtime browser pada pass ini — status modul 🟡 di `FEATURE_REGISTER.md` tidak berubah.
- Satu warning ESLint tersisa (`_passwordHash`) dan diterima secara sadar; lihat §6.
- Pembersihan aset 131,75 MB dan 332 export internal-only **tidak** dikerjakan (menunggu verifikasi database & keputusan Owner).

---

## DL-2026-11-25-02 — Roadmap Pengembangan (Fase 1–4)

| Field | Nilai |
|---|---|
| Feature ID | seluruh modul (dokumentasi) |
| Tanggal | 25 November 2026 |
| Status | **DOKUMENTASI** — membuat `ROADMAP.md` dan menautkannya dari dokumen kondisi; tidak mengubah kode sumber, API, database, atau migration |
| Commit | `c9fc8b1` — `deploy:install minIO` (HEAD) |
| Branch | `main` |
| Working tree | bersih sebelum pass; setelah pass hanya 3 file dokumentasi berubah |
| Migration | 32 file (`0000`–`0031`); tidak ada migration dibuat, diubah, atau dijalankan |

### Perubahan
- **`docs/development/ROADMAP.md` (baru)** — dokumen peta jalan resmi v1.0: ringkasan 4 fase + kriteria keluar, **Fase 1** (Landing, Auth/RBAC, 17 modul Core Enterprise dengan status `Production-Ready` dan 6 area 🟡), **Fase 2** (prasyarat environment, 7 langkah deploy ke Vercel, migrasi Vercel Blob → MinIO, pembersihan dead code hasil audit P2, tabel TD-01–TD-13), **Fase 3** (UAT stakeholder Dashboard SASAA + penyesuaian UI BLC), **Fase 4** (12 kandidat enhancement: notifikasi, CI/CD, CSP, scheduler retensi, SASAA lintas proyek, E2E, observability, backup MinIO, dsb.), plus risiko & aturan perubahan dokumen.
- **`CURRENT_PROJECT_STATE.md`** — menambahkan tautan ke `ROADMAP.md` pada blok pengantar dan pada ringkasan eksekutif.
- **`DEVELOPMENT_MASTER_LOG.md`** — entri ini; tidak ada perubahan isi historis.
- Tidak ada perubahan pada `FEATURE_REGISTER.md` (status fitur tidak berubah pada pass ini).

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `git diff --check` | PASS (exit 0) | Freebuff |
| Perubahan kode sumber | **tidak ada** — hanya 3 file `.md` | `git status` |
| `npm test` / `npm run build` | tidak dijalankan ulang — pass ini hanya menyentuh dokumentasi | — |

### Batasan
- Tidak ada commit/push/deploy; tidak ada migration/seed dijalankan.
- Angka dead code pada Fase 2 mengikuti audit P2 (25 November 2026): 1 komponen yatim, 26 export nilai mati, 14 export tipe mati, 5 variabel lokal mati, 1 devDependency mati, 40 aset `public/` tak terpakai (131,75 MB). Belum ada yang dihapus.
- Status APPLIED `0031_user_activity_logs` tetap **belum terverifikasi** (TD-07).
- Header `CURRENT_PROJECT_STATE.md` (HEAD `dcbf13e`, 358 test, Vercel Blob) belum disinkronkan pada pass ini; roadmap memakai fakta terbaru (HEAD `c9fc8b1`, 359 test, storage MinIO).

---

## DL-2026-11-25-01 — Final Audit & Peta Kondisi Proyek

| Field | Nilai |
|---|---|
| Feature ID | seluruh modul (audit dokumentasi) |
| Tanggal | 25 November 2026 |
| Status | **RECAP DOKUMENTASI** — hanya menulis ulang `CURRENT_PROJECT_STATE.md`; tidak mengubah kode, API, database, atau migration |
| Commit | `dcbf13e` — `refactor(pre-deploy):new revision-1` (HEAD) |
| Branch | `main` |
| Working tree | bersih sebelum dan sesudah pass (hanya dua file dokumentasi yang berubah) |
| Migration | 32 file (`0000`–`0031`), journal 32 entry; `0017`–`0030` tercatat APPLIED; **`0031_user_activity_logs` belum tercatat APPLIED** |

### Perubahan
- **`docs/development/CURRENT_PROJECT_STATE.md` ditulis ulang** menjadi peta kondisi ringkas: header HEAD/tanggal, ringkasan eksekutif, tabel status per modul (VERIFIED vs NOT FULLY VERIFIED), status database (35 tabel PG, 5 koleksi Mongo, 32 migration), status pengujian, technical debt bernomor `TD-01`–`TD-13`, stack & environment, riwayat 2–3 minggu terakhir, aturan kerja, dan daftar hal yang belum terverifikasi.
- **`DEVELOPMENT_MASTER_LOG.md`** menerima entri ini; tidak ada perubahan isi historis.
- Tidak ada perubahan pada `FEATURE_REGISTER.md` (status fitur tidak berubah pada pass ini).

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npm test` | **358/358 PASS** (76 suite, 50 file) | Freebuff |
| `npx tsc --noEmit` | PASS (exit 0) | Freebuff |
| `npx eslint <file berubah>` | PASS (exit 0) | Freebuff |
| `npm run build` | **PASS** — "Compiled successfully in 72s", 69 halaman, `output: "standalone"` | Freebuff |
| `git diff --check` | PASS | Freebuff |
| Migration APPLIED | tidak dapat diperiksa dari repository (tanpa kredensial DB); `0017`–`0030` mengikuti catatan sebelumnya | — |

### Batasan
- Tidak ada commit/push/deploy; tidak ada migration/seed dijalankan.
- Tidak ada verifikasi visual/runtime Vercel pada pass ini; status modul yang belum dicek Owner tetap `IMPLEMENTED BUT NOT FULLY VERIFIED`.

---

## DL-2026-11-24-01 — Recap: BLC & Penyesuaian Akhir

| Field | Nilai |
|---|---|
| Feature ID | `ENT-BLC` (recap seluruh modul) |
| Tanggal | 24 November 2026 |
| Status | **RECAP DOKUMENTASI** — hanya memperbarui tiga dokumen development; tidak mengubah kode sumber, database, atau API |
| Commit | `b833ca7` — `feat:BLC core enterprise` (HEAD saat pass ini) |
| Branch | `main` |
| Baseline | `d11577f` — `style(berkas): adjust document code box position and rename table header` |
| Migration | `0028_project_green_certificates`, `0029_project_esg_assessments`, dan `0030_building_learning_center` — **APPLIED**; journal 31 entry |

### Perubahan

#### 1. Building Learning Center (BLC) — selesai (`b833ca7`)
- **Database:** tiga tabel pada migration `0030_building_learning_center` — `learning_categories` (nama unik case-insensitive, `sort_order`), `learning_contents` (tipe `sharing`/`training`/`certificate`, CHECK payload yang memisahkan `video_url` untuk sharing dan `external_url` untuk training/certificate, CHECK URL video YouTube/Vimeo embed, CHECK thumbnail https, `UNIQUE(id, type)`, index GIN trigram `judul`), dan `learning_attachments` (khusus sharing, maksimal 20 MB, `file_pathname` unik, FK komposit `ON DELETE CASCADE`). Migration **APPLIED**; journal 31 entry.
- **Backend Sub-fase 1:** modul domain `src/lib/learning/*`, route `GET`/`POST /api/learning/contents`, `GET`/`PUT`/`DELETE /api/learning/contents/[id]`, `GET`/`POST /api/learning/categories`, `POST /api/learning/upload-token`, dan `GET /api/learning/attachments/[id]/file`; DTO memuat `thumbnail_url`, `attachment_count`, dan `video_embed_url`; list mengembalikan `meta.total`, `meta.page`, `meta.page_size` (24), dan `meta.available_categories`.
- **Backend Sub-fase 2:** namespace CMS `cms/learning/` pada `src/lib/cms/storage-path.ts` untuk thumbnail publik; lampiran privat berprefix `learning/`; route cleanup baru `POST /api/learning/upload/cleanup` yang menolak (409) pathname yang masih direferensikan baris database; kontrak PATCH lampiran memakai union `{id, nama}` untuk lampiran lama dan input lampiran baru, sehingga edit tidak menghapus file yang tidak diubah.
- **RBAC:** `LEARNING_VIEW` (Admin, Head Office, Management, Project) untuk layout `/dashboard/learning` dan pembacaan; `LEARNING_MANAGE` (Admin, Head Office) untuk mutasi dan Admin Control. Menu Admin Control hanya dirender untuk `LEARNING_MANAGE`.
- **UI:** accordion **Building Learning Center** di Core Enterprise dengan submenu **Sharing Session**, **Training**, **Certificate**, dan **Admin Control**; card grid 24 item dengan filter Kategori dan search Judul; kartu Sharing membuka detail internal (judul, deskripsi, kategori, iframe 16:9, daftar lampiran, tombol Kembali); kartu Training/Certificate membuka `external_url` di tab baru; Admin Control bertab Sharing/Training/Certificate/Kategori dengan tabel Edit/Hapus dan dialog form (video URL + thumbnail + banyak lampiran untuk sharing; external link + thumbnail untuk training/certificate). Tab Kategori read-only karena kontrak API belum menyediakan PATCH/DELETE kategori.
- **Test:** `src/components/dashboard/learningSidebar.test.ts` (path helper, empat menu, visibilitas per role, gating `LEARNING_MANAGE`, state accordion) serta test schema/service/storage-path BLC.

#### 2. Penyesuaian Layout PDF Berkas (`d11577f`)
- Kode Dokumen dipindah ke pojok kanan atas di dalam kotak border hitam 0,5 pt, sejajar border kanan tabel dan dipusatkan vertikal pada band logo; teks dikapitalisasi, Helvetica regular 9 pt, lebar mengikuti teks (maksimum 200 pt).
- Header kolom pertama tabel cover berubah dari `Tim Penyusun` menjadi `Penyusun`; test `pdf-engine.test.ts` disesuaikan.
- Status: `IMPLEMENTED & VERIFIED (static)`; render visual PDF belum diperiksa Owner.

#### 3. Status akhir modul sebelumnya
- **Standard & Regulation** — commit `d688472`; migration `0027_standard_regulation` **APPLIED**; `IMPLEMENTED BUT NOT FULLY VERIFIED` (visual Vercel dan upload nyata belum dicek).
- **Database Green Building & ESG** — commit `a6cbe60`; migration `0028_project_green_certificates` dan `0029_project_esg_assessments` **APPLIED** (`0029` dikonfirmasi `05898d5`); Sertifikasi dan Penilaian ESG `IMPLEMENTED BUT NOT FULLY VERIFIED`.
- **Reorder Sidebar Core Enterprise** — commit `4ab2ef7`; murni pemindahan blok JSX tanpa perubahan teks, ikon, `href`, maupun permission.
- **Modul lain** — Berkas `IMPLEMENTED & VERIFIED (Production-Ready)`, PDOC dan CST `IMPLEMENTED & VERIFIED`, Dashboard Welcoming `IMPLEMENTED & VERIFIED`, Dashboard SASAA & Kelola Foto `IMPLEMENTED BUT NOT FULLY VERIFIED`.

### File impacted
- Hanya dokumentasi: `docs/development/CURRENT_PROJECT_STATE.md`, `docs/development/DEVELOPMENT_MASTER_LOG.md`, dan `docs/development/FEATURE_REGISTER.md`.
- Tidak ada perubahan pada `src/**`, `drizzle/**`, schema database, API, atau konfigurasi.

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npm test` | **299/299 PASS** (72 suite) | Freebuff (dijalankan ulang pada pass ini) |
| `npx tsc --noEmit` / ESLint file BLC | **PASS** | Freebuff (pass implementasi P4 Sub-fase 2) |
| `git diff --check` | **PASS** | Freebuff (pass dokumentasi ini) |
| Runtime browser / Vercel BLC | **NOT RUN** — grid kartu, filter/search, detail sharing, video embed, upload/download lampiran, Admin Control, dan RBAC 4 role belum dicek Owner | — |

### Batasan
- Pass ini murni dokumentasi: tidak ada commit, push, deploy, migration, seed, atau DB write.
- Status BLC tetap `IMPLEMENTED BUT NOT FULLY VERIFIED` sampai Owner memeriksa visual Vercel dan alur upload/download lampiran.
- Angka test 299/299 berasal dari eksekusi `npm test` pada working tree bersih di HEAD `b833ca7`.

---

## DL-2026-11-20-01 — Penyesuaian Layout PDF Berkas

| Field | Nilai |
|---|---|
| Feature ID | `ENT-BERKAS` |
| Tanggal | 20 November 2026 |
| Status | **IMPLEMENTED & VERIFIED (static)** — `npx tsc --noEmit`, `npm test` 286/286 (70 suite), dan `git diff --check` PASS; hasil render PDF belum diperiksa secara visual |
| Commit | `d11577f` — `style(berkas): adjust document code box position and rename table header` |
| Branch | `main` |
| Baseline | `1825357` — `chore: enable standalone output` |
| Migration | tidak ada |

### Perubahan
- **Kode Dokumen dipindah ke pojok kanan atas dalam kotak** (`drawKodeSeri` di `src/lib/berkas/pdf-engine.ts`). Sebelumnya teks digambar rata kanan, bold 9 pt, di atas baris header tabel. Sekarang nilai diubah ke huruf KAPITAL lalu digambar `drawRectangle()` dengan border hitam `rgb(0, 0, 0)` 0,5 pt tanpa fill, lebar mengikuti teks + padding 8 pt kiri/kanan (maksimum 200 pt, teks berlebih dipotong `fitLine`), tinggi 9 pt + padding 5 pt atas/bawah.
- **Penempatan:** tepi kanan kotak sejajar border kanan tabel (`MARGIN_X + CONTENT_WIDTH` = 802 pt, jadi 40 pt dari tepi kanan halaman) dan kotak dipusatkan vertikal pada band logo WIKA (`LOGO_TOP` sampai `logoY`), sehingga tidak menabrak logo di tengah maupun judul di bawahnya.
- **Tipografi kotak:** `Helvetica` regular 9 pt (tidak bold), teks rata tengah horizontal dan vertikal di dalam kotak.
- **Header kolom pertama tabel:** `"Tim Penyusun"` → `"Penyusun"`. Nama, jabatan, gambar TTD, tanggal, serta header `Validasi 1`/`Validasi 2` tidak berubah.
- **Test:** `src/lib/berkas/pdf-engine.test.ts` disesuaikan karena test lama memvalidasi perilaku lama (teks rata kanan tepat di border tabel, ukuran 9 pt bold). Test kini memakai kode seri huruf kecil sebagai input, lalu memastikan output `WIKA/BA/2026/001` (kapitalisasi), posisi di margin atas, inset padding dari tepi kanan, keberadaan stroke `#000000` 0,5 pt beserta path kotaknya, serta header `Penyusun` ada dan `Tim Penyusun` tidak lagi muncul.
- **Dokumentasi:** bagian H.3 `docs/design/BERKAS_P3_TECHNICAL_DESIGN.md` kini mencantumkan langkah Kode Dokumen dengan posisi **pojok kanan atas (di dalam kotak border)** dan header kolom 1 menjadi `Penyusun`. Pass dokumentasi ini tidak mengubah kode sumber, database, atau API.

### File impacted
- `src/lib/berkas/pdf-engine.ts` — `drawKodeSeri` (konstanta kotak baru) dan label header kolom 1.
- `src/lib/berkas/pdf-engine.test.ts` — penyesuaian assert kode dokumen + header.
- `docs/design/BERKAS_P3_TECHNICAL_DESIGN.md` dan `docs/development/DEVELOPMENT_MASTER_LOG.md` — pass dokumentasi ini.

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npx tsc --noEmit` | **PASS** | Freebuff (implementasi) |
| `npm test` | **286/286 PASS** (70 suite), termasuk test `pdf-engine` | Freebuff (implementasi) |
| `git diff --check` | **PASS** | Freebuff (implementasi + pass dokumentasi) |
| Render visual PDF | **NOT RUN** — PDF hasil belum dibuka/diperiksa Owner | — |

### Batasan
- Geometri kotak diverifikasi lewat operator list PDF.js (transform kotak: x 708,456; y 499,5; 93,544 × 19 pt → tepi kanan 802 pt, atas 518,5 pt terhadap `LOGO_TOP` 531 pt), bukan lewat pemeriksaan Visual.
- Bagian H lainnya pada dokumen desain (kanvas 595 × 842 portrait, margin/koordinat logo, dan detail grid sel) masih menggambarkan desain awal dan **belum disinkronkan** dengan implementasi landscape 842 × 595 yang berlaku; pass ini hanya memperbaiki butir Kode Dokumen dan header kolom 1 sesuai permintaan.
- Tidak ada commit/push pada pass dokumentasi ini.

---

## DL-2026-11-18-03 — Reorder Menu Sidebar Core Enterprise

| Field | Nilai |
|---|---|
| Feature ID | `ENT-SIDEBAR-NAV` |
| Tanggal | 18 November 2026 |
| Status | **IMPLEMENTED & VERIFIED (static)** — reorder tampilan murni; `npx tsc --noEmit`, ESLint `DashboardSidebar.tsx`, `npm test` 286/286, dan `git diff --check` PASS; visual browser belum dicek Owner |
| Commit | `4ab2ef7` — `style(sidebar): reorder core enterprise menu items` |
| Branch | `main` |
| Baseline | `05898d5` — `docs: confirm esg migration 0029 applied in database` |
| Migration | tidak ada |

### Perubahan
- **Urutan menu Core Enterprise** di `src/components/dashboard/DashboardSidebar.tsx` diubah menjadi: Struktur Organisasi → Program Kerja → Metode Kerja Standar → Calculation Sheet Template → Standard & Regulation → Master Project → Engineering Databases → Database Green Building & ESG → Knowledge Management → Project Documentation → Berkas → Template & Form.
- **Murni pemindahan blok JSX:** 180 baris ditambah dan 180 baris dihapus dengan hash himpunan baris identik, sehingga tidak ada teks, ikon, kelas Tailwind, `href`, permission (`hasPermission`/`canView*`), maupun state accordion yang berubah.
- **Di luar Core Enterprise tidak berubah:** Dashboard, Landing Page Manager, dan Administrasi tetap pada urutan lama.
- **Dokumentasi:** urutan grup pada `docs/audit/07_MODULE_AND_FEATURE_INVENTORY.md` disinkronkan dan menunjuk ke entri ini. Pass dokumentasi ini tidak mengubah kode.

### File impacted
- `src/components/dashboard/DashboardSidebar.tsx` — hanya urutan blok menu (commit `4ab2ef7`).
- `docs/audit/07_MODULE_AND_FEATURE_INVENTORY.md` dan `docs/development/DEVELOPMENT_MASTER_LOG.md` — pass dokumentasi ini.

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npx tsc --noEmit` | **PASS** | Freebuff (implementasi reorder) |
| `npx eslint src/components/dashboard/DashboardSidebar.tsx` | **PASS**, 0 error / 0 warning | Freebuff (implementasi reorder) |
| `npm test` | **286/286 PASS** (70 suite) | Freebuff (implementasi reorder) |
| `git diff --check` | **PASS** | Freebuff (implementasi + pass dokumentasi) |
| Runtime visual browser | **NOT RUN** — urutan akhir pada sidebar belum dilihat Owner | — |

### Batasan
- Tidak ada test yang memvalidasi urutan menu; test sidebar hanya memeriksa isi menu Green Building & ESG, route helper, visibilitas role, dan state accordion — semuanya tetap lulus tanpa perubahan.
- Belum ada pemeriksaan visual di browser/Vercel setelah reorder.
- Tidak ada commit/push pada pass dokumentasi ini.

---

## DL-2026-11-18-02 — Penilaian ESG

| Field | Nilai |
|---|---|
| Feature ID | `ENT-GREEN-ESG-ASSESS` |
| Tanggal | 18 November 2026 |
| Status | **IMPLEMENTED BUT NOT FULLY VERIFIED** — backend, database, dan UI selesai; migration `0029_project_esg_assessments` **dibuat** (penerapan belum terverifikasi); static checks PASS (286/286, 70 suite); visual Vercel belum dicek Owner |
| Commit | `a6cbe60` — `feat(green-building): implement certification and ESG assessment modules with full backend, UI, and database migrations` |
| Branch | `main` |
| Baseline | `bb7228f` + implementasi Sertifikasi Green Building dan Penilaian ESG |
| Migration | `0029_project_esg_assessments` — **dibuat** (`drizzle/0029_project_esg_assessments.sql`, snapshot `0029`, journal `idx: 29`; total 30 entry); penerapan di database belum terverifikasi |

### Perubahan
- **Tabel `project_esg_assessments`:** satu baris = satu proyek pada satu tahun, dengan 12 kolom status bulan nullable (`month_1_status`–`month_12_status`) alih-alih tabel pivot, karena grid selalu 12 bulan dan hanya ada tiga nilai: `NULL`, `Complete`, `Half`. `UNIQUE(project_id, year)` (`pea_project_year_unique`) menjamin satu penilaian per proyek per tahun sekaligus melayani lookup per proyek; FK `project_id` `ON DELETE RESTRICT`; CHECK per bulan `Complete`/`Half`/`NULL`; CHECK `documentation_url` http(s) maksimal 2.048 karakter; index `pea_year_idx`. `year` adalah **snapshot** `master_projects.year` yang diisi server, sehingga perubahan Master Project tidak menulis ulang riwayat.
- **Migration:** `0029_project_esg_assessments` dibuat lewat `drizzle-kit generate` (bukan tulis tangan) — DDL, snapshot `0029`, dan journal `idx: 29` konsisten; journal kini **30 entry**. Migration **belum dijalankan** pada pass ini dan penerapannya belum terverifikasi, sehingga tabel bisa saja belum ada di database.
- **Modul domain baru:** `src/lib/esg-assessment/{constants,schema,repository,service}.ts`. Body Create/Update memakai `.strict()` sehingga `id`, `year`, field audit, dan nama proyek dari client ditolak; status bulan divalidasi sebagai `Complete`/`Half`/`null`. Guard memakai ulang `src/lib/green-building-esg/access.ts` dan tipe error domain Green Building & ESG, jadi `_helpers.ts` tidak berubah.
- **RBAC:** `GREEN_BUILDING_ESG_VIEW` untuk Admin, Head Office, Management, dan Project (list + layout guard); `GREEN_BUILDING_ESG_MANAGE` untuk Admin dan Head Office (create/update/delete/PATCH). Tidak ada permission baru di `src/lib/auth/permissions.ts`.
- **API:** `GET /api/green-building-esg/esg-assessments?year=...&search=...` (`meta.total`, `meta.available_years`; `q` alias `search`), `POST`, `PUT`/`DELETE /api/green-building-esg/esg-assessments/[id]`, dan `PATCH /api/green-building-esg/esg-assessments/[id]/months/[month]` yang menerima satu status, idempoten, dan mengembalikan DTO lengkap (`months`, `completed_months`, `half_months`). Ganti proyek saat update me-reset `year` dan mempertahankan 12 status bulan; bentrok unik → 409. Response privat `Cache-Control: private, no-store`.
- **UI:** submenu **Penilaian ESG** di accordion **Database Green Building & ESG**; halaman `/dashboard/green-building-esg/esg` dengan tabel `table-fixed` + `overflow-x-auto` 12 kolom bulan, `<select>` native per sel (kosong putih tanpa border, `Complete` hijau, `Half` kuning), filter tahun dari `available_years`, search nama proyek (debounce 300 ms), dialog tambah/edit (combobox Master Project, tahun read-only dari proyek, link dokumentasi), dan dialog hapus.
- **Perilaku edit sel:** optimistic update langsung pada UI, `PATCH` per bulan, state `savingCells` menandai sel yang menyimpan (spinner, `aria-busy`, sel lain pada baris yang sama di-`disabled` agar `updated_at` tidak saling menimpa). Sukses mengganti baris dengan DTO response tanpa refetch; gagal mengembalikan sel ke nilai semula dan menampilkan `role="alert"` dengan tombol ulang.
- **Catatan proses:** saat P4 dimulai, backend Sub-fase 1 Penilaian ESG belum ada di repository (tidak ada `src/lib/esg-assessment/`, tabel schema, route API, maupun migration `0029`). Backend + migration dikerjakan lebih dulu atas persetujuan Owner, lalu UI.
- **Dokumentasi:** status kedua submenu dicatat di tiga dokumen development; pass dokumentasi ini tidak mengubah kode sumber, database, atau API.

### File impacted
- Backend/data: `src/lib/pg/schema.ts`, `src/lib/esg-assessment/{constants,schema,repository,service}.ts`, `src/app/api/green-building-esg/esg-assessments/**`, `drizzle/0029_project_esg_assessments.sql`, `drizzle/meta/0029_snapshot.json`, `drizzle/meta/_journal.json`.
- Frontend: `src/components/dashboard/DashboardSidebar.tsx`, `src/app/dashboard/green-building-esg/esg/{layout,page}.tsx`, `src/components/dashboard/green-building-esg/{EsgPage,EsgTable,EsgFormDialog,EsgDeleteDialog}.tsx`, serta `types.ts` dan `api-error.ts`.
- Test: `src/components/dashboard/greenBuildingSidebar.test.ts` (dua submenu + file route `esg`).
- Pass dokumentasi ini hanya mengubah `docs/development/{CURRENT_PROJECT_STATE,DEVELOPMENT_MASTER_LOG,FEATURE_REGISTER}.md`.

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npx tsc --noEmit` | **PASS** | Freebuff (implementasi backend & UI) |
| `npx eslint` (ESG + sidebar) | **PASS**, 0 error / 0 warning | Freebuff (implementasi backend & UI) |
| `npm test` | **286/286 PASS** (70 suite) | Freebuff (implementasi backend & UI) |
| `git diff --check` | **PASS** | Freebuff (pass dokumentasi) |
| Migration `0029_project_esg_assessments` | **DIBUAT**; belum dijalankan dan belum terverifikasi APPLIED | Freebuff (generate) |
| Runtime visual Vercel | **NOT RUN** — grid 12 bulan, optimistic update/rollback, dialog, filter, search, dan RBAC 4 role belum dicek Owner | — |

### Batasan
- Status sengaja tetap `IMPLEMENTED BUT NOT FULLY VERIFIED` sampai Owner memeriksa visual Vercel, interaksi 12 sel bulan (termasuk jalur gagal/rollback), dialog tambah/edit/hapus, filter tahun, search proyek, dan RBAC Admin/Head Office vs Management/Project.
- Migration `0029` belum dijalankan; tabel `project_esg_assessments` belum terbukti ada di database, sehingga modul Penilaian ESG belum bisa dipakai sampai migration APPLIED.
- Tidak ada test khusus `esg-assessment`; verifikasi otomatis yang ada adalah TypeScript, ESLint, dan test sidebar.
- Tidak ada commit, push, deploy, migration, seed, atau DB write pada pass dokumentasi ini.

---

## DL-2026-11-18-01 — Sertifikasi Green Building

| Field | Nilai |
|---|---|
| Feature ID | `ENT-GREEN-ESG` |
| Tanggal | 18 November 2026 |
| Status | **IMPLEMENTED BUT NOT FULLY VERIFIED** — backend, database, dan UI selesai; migration `0028_project_green_certificates` **APPLIED**; static checks PASS (286/286, 70 suite); visual Vercel belum dicek Owner |
| Commit | `a6cbe60` — `feat(green-building): implement certification and ESG assessment modules with full backend, UI, and database migrations` |
| Branch | `main` |
| Baseline | `bb7228f` + implementasi Standard & Regulation dan Database Green Building & ESG |
| Migration | `0028_project_green_certificates` — **APPLIED** (18 November 2026); journal kini 30 entry setelah `0029_project_esg_assessments` dibuat |

### Perubahan
- **Tabel `project_green_certificates`:** menyimpan sertifikat per Master Project dengan FK `project_id` `ON DELETE RESTRICT`, `project_value`, snapshot `location`, `certificate_year` 2000–2100, `lembaga`, `level`, `status`, `documentation_url`, serta audit `created_by`/`updated_by`. CHECK komposit memastikan `level` cocok dengan `lembaga`; CHECK dokumentasi membatasi URL http(s) maksimal 2.048 karakter tanpa whitespace. Index `pgc_project_id_idx` dan `pgc_certificate_year_idx` ditambahkan; nama proyek selalu di-JOIN dari `master_projects`.
- **Migration:** `0028_project_green_certificates` sudah **APPLIED**; journal 29 entry; snapshot `0028` tersedia. Tidak ada upload file/Blob — dokumentasi hanya URL.
- **RBAC:** `GREEN_BUILDING_ESG_VIEW` untuk Admin, Head Office, Management, dan Project; `GREEN_BUILDING_ESG_MANAGE` untuk Admin dan Head Office. Admin memperoleh keduanya melalui super-application rule. Layout guard, service, dan API sama-sama menegakkan permission; `project-options` hanya untuk MANAGE.
- **API:** `GET /api/green-building-esg/certificates?year=...&search=...` (filter tahun + search nama proyek, `q` tetap diterima sebagai alias), `POST /api/green-building-esg/certificates`, `PUT`/`DELETE /api/green-building-esg/certificates/[id]`, dan `GET /api/green-building-esg/project-options?q=...`. List mengembalikan `data` + `meta.total` + `meta.available_years`; response privat `Cache-Control: private, no-store`.
- **UI:** accordion **Database Green Building & ESG** di Core Enterprise, submenu **Sertifikasi Green Building**; halaman `/dashboard/green-building-esg/sertifikasi` dengan tabel 9 kolom, filter tahun, search proyek, skeleton, empty state, dialog tambah/edit, dan dialog hapus. Form memakai combobox Master Project baru; pilihan level dihitung dari lembaga dan di-reset saat lembaga berubah. Read-only role melihat tabel tanpa tombol mutasi.
- **Pemisahan modul:** namespace `/dashboard/green-building-esg` dan `/api/green-building-esg` terpisah dari CMS lama `/dashboard/green-building` dan `/api/green-buildings`; komponen KM tidak diubah.
- **Test:** test access/schema Green Building dan navigasi sidebar ditambahkan; total suite menjadi 286/286 PASS (70 suite).
- **Dokumentasi:** status fitur dicatat di tiga dokumen development; pass ini tidak mengubah kode sumber, database, atau API.

### File impacted
- Backend/data: `src/lib/pg/schema.ts`, `src/lib/auth/permissions.ts`, `src/lib/green-building-esg/{access,constants,repository,schema,service}.ts`, `src/app/api/green-building-esg/**`, `drizzle/0028_project_green_certificates.sql`, `drizzle/meta/0028_snapshot.json`, `drizzle/meta/_journal.json`.
- Frontend: `src/components/dashboard/DashboardSidebar.tsx`, `src/app/dashboard/green-building-esg/{layout,page}.tsx`, `src/app/dashboard/green-building-esg/sertifikasi/{layout,page}.tsx`, `src/components/dashboard/green-building-esg/{SertifikasiPage,CertificateTable,CertificateFormDialog,CertificateDeleteDialog,GreenBuildingProjectCombobox,GreenBuildingEsgDialogShell}.tsx`, serta `types.ts` dan `api-error.ts`.
- Test: `src/lib/green-building-esg/{access,schema}.test.ts`, `src/components/dashboard/greenBuildingSidebar.test.ts`.
- Pass dokumentasi ini hanya mengubah `docs/development/{CURRENT_PROJECT_STATE,DEVELOPMENT_MASTER_LOG,FEATURE_REGISTER}.md`.

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npx tsc --noEmit` | **PASS** | Freebuff (implementasi Sub-fase 1 & 2) |
| `npx eslint` (Green Building + Sidebar) | **PASS**, 0 error / 0 warning | Freebuff (implementasi Sub-fase 2) |
| `npm test` | **286/286 PASS** (70 suite; termasuk Green Building access/schema dan navigasi sidebar) | Freebuff (implementasi Sub-fase 2) |
| `git diff --check` | **PASS** | Freebuff (pass dokumentasi) |
| Migration `0028_project_green_certificates` | **APPLIED**; journal 29 entry | Owner-confirmed melalui konteks P8 |
| Runtime visual Vercel | **NOT RUN** — visual tabel/dialog/form, filter, search, dan RBAC 4 role belum dicek Owner | — |

### Batasan
- Status sengaja tetap `IMPLEMENTED BUT NOT FULLY VERIFIED` sampai Owner memeriksa visual Vercel, interaksi tabel/dialog, form dinamis Lembaga/Level, filter tahun, search proyek, dan RBAC Admin/Head Office vs Management/Project.
- Migration `0028` tidak dijalankan ulang pada pass dokumentasi ini; status APPLIED mengikuti konteks P8.
- Tidak ada commit, push, deploy, migration, seed, DB write, atau perubahan kode pada pass ini.

---

## DL-2026-11-16-01 — Standard & Regulation

| Field | Nilai |
|---|---|
| Feature ID | `ENT-REGULATION` |
| Tanggal | 16 November 2026 |
| Status | **IMPLEMENTED BUT NOT FULLY VERIFIED** — backend, database, dan UI selesai; migration `0027_standard_regulation` **APPLIED**; static checks PASS (270/270, 65 suite); visual Vercel dan alur upload nyata belum dicek Owner |
| Commit | Belum di-commit; pass dokumentasi ini tidak melakukan commit/push |
| Branch | `main` |
| Baseline | `bb7228f` + implementasi Standard & Regulation (backend, database, UI) |
| Migration | `0027_standard_regulation` — **APPLIED** (16 November 2026); journal 28 entry |

### Perubahan
- **Tabel baru:** `regulation_sub_kategori` dan `regulation_document` dengan relasi satu sub-kategori ke banyak dokumen, FK `ON DELETE RESTRICT`, CHECK disiplin/kode/nama/urutan/catatan, unique kode per disiplin dan per sub-kategori, unique `file_pathname`, serta index sort. Migration `0027_standard_regulation` sudah **APPLIED**.
- **Kebijakan file:** Private Blob, maksimal 20 MB; format PDF, DOC/DOCX, XLS/XLSX, dan ZIP. ZIP menerima `application/zip`, `application/x-zip-compressed`, dan fallback `application/octet-stream`; token upload berlaku 10 menit, tanpa overwrite/suffix; metadata diverifikasi melalui `headBlob()` sebelum row disimpan; blob lama dihapus best-effort setelah commit.
- **API:** `GET /api/regulation/[disiplin]`, CRUD sub-kategori, CRUD dokumen, `POST /api/regulation/upload`, `POST /api/regulation/upload/cleanup`, `GET /api/regulation/document/[id]/file`, dan `POST /api/regulation/reorder`. Response privat memakai `Cache-Control: no-store`; pathname file tidak diekspos ke browser.
- **RBAC:** `REGULATION_VIEW` untuk Admin, Head Office, Management, dan Project; `REGULATION_MANAGE` untuk Admin dan Head Office, termasuk delete. Layout guard dan API sama-sama menegakkan permission.
- **Tabel berjenjang:** kolom No, Sub-Kategori dengan `rowSpan`, Kode Dokumen, Judul Dokumen, File (nama & ukuran), Catatan, dan Aksi. Sub-kategori tanpa dokumen menampilkan empty state; dokumen memiliki tombol download; tombol mutasi hanya tampil untuk `REGULATION_MANAGE`.
- **Form upload:** dialog tambah/edit dokumen memilih file, menampilkan nama/ukuran dan progress, meminta token upload, mengunggah langsung ke Private Blob, lalu menyimpan metadata. Jika metadata gagal disimpan, blob baru dibersihkan melalui endpoint cleanup; file lama tidak berubah saat edit gagal.
- **UI:** accordion **Standard & Regulation** di Core Enterprise dengan lima submenu (Prosedur dan Instruksi Kerja WIKA, SNI, Peraturan Pemerintah, Standard/Code Internasional, Lainnya); root `/dashboard/regulation` redirect ke Prosedur WIKA; halaman disiplin, dialog sub-kategori/dokumen, dialog hapus dengan penanganan 409, download per dokumen, mode baca, dan layout guard.
- **Dokumentasi:** status fitur dicatat di tiga dokumen development; pass ini tidak mengubah kode sumber, database, atau API.

### File impacted
- Backend/data: `src/lib/pg/schema.ts`, `src/lib/auth/permissions.ts`, `src/lib/regulation/{access,constants,repository,schema,service,storage}.ts`, `src/app/api/regulation/**`, `drizzle/0027_standard_regulation.sql`, `drizzle/meta/0027_snapshot.json`, `drizzle/meta/_journal.json`.
- Frontend: `src/components/dashboard/DashboardSidebar.tsx`, `src/app/dashboard/regulation/{layout,page}.tsx`, `src/app/dashboard/regulation/[disiplin]/page.tsx`, `src/components/dashboard/regulation/{RegulationDisiplinPage,RegulationTable,RegulationSubKategoriDialog,RegulationDocumentDialog,RegulationDeleteDialog,RegulationFileField,RegulationDialogShell}.tsx`, dan `src/components/dashboard/regulation/regulation-ui.ts`.
- Test: `src/lib/regulation/{access,schema,service,storage}.test.ts`.
- Pass dokumentasi ini hanya mengubah `docs/development/{CURRENT_PROJECT_STATE,DEVELOPMENT_MASTER_LOG,FEATURE_REGISTER}.md`.

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npx tsc --noEmit` | **PASS** | Freebuff (implementasi) |
| `npx eslint` (Regulation + Sidebar) | **PASS**, 0 error / 0 warning | Freebuff (implementasi) |
| `npm test` | **270/270 PASS** (65 suite; termasuk Regulation storage/schema/access/reorder) | Freebuff (implementasi) |
| `git diff --check` | **PASS** | Freebuff (pass dokumentasi) |
| Migration `0027_standard_regulation` | **APPLIED**; journal 28 entry | Owner-confirmed melalui konteks P8 |
| Runtime visual Vercel | **NOT RUN** — visual, interaksi CRUD, download, dan upload nyata belum dicek Owner | — |

### Batasan
- Status sengaja tetap `IMPLEMENTED BUT NOT FULLY VERIFIED` sampai Owner memeriksa visual Vercel, tabel berjenjang, dialog, download, dan upload file nyata.
- Build Next.js dengan route Regulation belum dijalankan pada pass ini; hasil build terakhir yang tercatat adalah baseline SASAA 98 routes.
- Migration `0027` tidak dijalankan ulang pada pass dokumentasi ini; status APPLIED mengikuti konteks P8.
- Tidak ada commit, push, deploy, migration, seed, DB write, atau perubahan kode pada pass ini.

---

## DL-2026-11-12-07 — Dashboard SASAA, Kelola Foto & Security Patch

| Field | Nilai |
|---|---|
| Feature ID | `ENT-SASAA` |
| Tanggal | 12 November 2026 |
| Status | **IMPLEMENTED BUT NOT FULLY VERIFIED** — backend dan UI selesai; migration `0026_project_photos` **APPLIED**; build PASS 98 routes; visual Vercel belum dicek |
| Commit | `bb7228f` — `feat(sasaa): implement executive dashboard, photo carousel, and admin photo management`; security patch `package.json`/`package-lock.json` belum di-commit |
| Branch | `main` |
| Baseline | `eb77e1c` + Dashboard SASAA/Kelola Foto + security patch |
| Migration | `0026_project_photos` — **APPLIED** (12 November 2026); journal 27 entry |

### Perubahan
- **Tabel `project_photos`:** menyimpan tepat empat slot foto per proyek dengan `UNIQUE(project_id, slot)`, unique `blob_pathname`, CHECK slot 1–4, validasi URL HTTPS, MIME JPEG/PNG/WEBP/AVIF, dan ukuran 1–5.242.880 byte. FK `project_id` memakai `ON DELETE CASCADE`; audit `created_by`/`updated_by` mengikuti konvensi enterprise.
- **Aggregator API:** `GET /api/dashboard/sasaa` untuk dropdown seluruh proyek dan `GET /api/dashboard/sasaa/[projectId]` untuk agregat foto, MSL, Engineering Database, PDOC, dan Knowledge Management. Query agregat dijalankan paralel; MSL hanya mengekspos skor rata-rata, kategori, jumlah bulan, dan bulan terbaru.
- **API foto Admin:** `POST /api/master-project/photos/upload`, `GET /api/master-project/[id]/photos`, dan `PUT /api/master-project/[id]/photos`. Penggantian foto memakai transaksi database, verifikasi metadata Blob, validasi namespace pathname, dan cleanup Blob lama setelah commit.
- **UI Carousel:** `SasaaPage` dan `ProjectPhotoCarousel` menampilkan empat foto dengan autoplay 6000 ms, pause saat hover/focus, tombol prev/next, indikator dot, hitungan slide, dukungan `prefers-reduced-motion`, serta empty state bila foto belum lengkap.
- **Empat widget:** kartu MSL (skor rata-rata/kategori), Engineering Database (total entri dan kategori), PDOC (minggu terisi dan bulan terdokumentasi), serta Knowledge Management (total dan rincian Lesson Learn/Best Practice/VA-VE). Tersedia skeleton, error/retry, dan state kosong.
- **Kelola Foto Admin:** halaman tabel seluruh Master Project dengan status foto `0/4`–`4/4`; modal empat slot untuk upload, ganti, hapus, preview, progress, dan simpan atomik. Upload browser langsung ke Blob Public; route dan halaman dijaga `MASTER_PROJECT_PHOTOS_MANAGE`.
- **Navigasi/RBAC:** submenu **Dashboard SASAA** dan **Kelola Foto Proyek** di accordion Master Project; `DASHBOARD_SASAA_VIEW` mencakup Admin, Head Office, Management, dan Project, sedangkan `MASTER_PROJECT_PHOTOS_MANAGE` hanya Admin.
- **Security patch:** Next.js dinaikkan ke `16.4.6` dan React/React DOM ke `19.3.1` untuk perbaikan CVE. `npm ls` mengonfirmasi versi terpasang; perubahan dependency masih berada di working tree.
- **Build:** `npx next build` **PASS — 98 routes**.

### File impacted
- Backend: `src/lib/pg/schema.ts`, `src/lib/auth/permissions.ts`, `src/lib/dashboard/{sasaa-service,project-photo-storage}.ts`, `src/lib/master-project/{repository,service}.ts`, route `src/app/api/dashboard/sasaa/*`, dan route `src/app/api/master-project/**/photos/*`.
- Frontend: `src/components/dashboard/DashboardSidebar.tsx`, `src/components/dashboard/sasaa/*`, `src/components/dashboard/master-project/{PhotosManagePage,PhotoUploadDialog,photo-types}.tsx|ts`, dan route `src/app/dashboard/master-project/{sasaa,photos}/*`.
- Data: `drizzle/0026_project_photos.sql`, `drizzle/meta/0026_snapshot.json`, dan `drizzle/meta/_journal.json` (27 entry).
- Dependency: `package.json`, `package-lock.json`.
- Pass dokumentasi ini hanya mengubah tiga dokumen development dan tidak mengubah kode, database, atau API.

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npx tsc --noEmit` | **PASS** | Freebuff (implementasi) |
| `npx eslint` (file UI/API SASAA) | **PASS** — 0 error, 2 warning `no-img-element` untuk Blob remote | Freebuff (implementasi) |
| `npm test` | **256/256 PASS** (61 suite) | Freebuff (implementasi) |
| `npx next build` | **PASS — 98 routes** | Konteks P8/Owner |
| `git diff --check` | **PASS** | Freebuff (pass dokumentasi) |
| Migration `0026_project_photos` | **APPLIED**; journal 27 entry | Owner-confirmed |
| Runtime visual Vercel | **NOT RUN** | — |

### Batasan
- Visual Vercel, interaksi carousel, dan alur upload/ganti/hapus empat foto belum diperiksa pada pass ini; status sengaja tetap `IMPLEMENTED BUT NOT FULLY VERIFIED`.
- Migration `0026_project_photos` tidak dijalankan ulang pada pass dokumentasi ini; status APPLIED mengikuti konfirmasi konteks P8.
- Security patch `package.json`/`package-lock.json` belum di-commit; pass ini tidak melakukan commit, push, deploy, migration, seed, atau DB write.
- Dokumentasi ini hanya mengubah `docs/development/{CURRENT_PROJECT_STATE,DEVELOPMENT_MASTER_LOG,FEATURE_REGISTER}.md`.

---

## DL-2026-11-12-06 — Dashboard Welcoming (Backend & UI)

| Field | Nilai |
|---|---|
| Feature ID | `ENT-DASHBOARD` |
| Tanggal | 12 November 2026 |
| Status | **IMPLEMENTED & VERIFIED** — commit `eb77e1c` sudah di-push ke Vercel; static checks PASS (256/256, 61 suite); migration `0025_activity_logs` **APPLIED**; log terintegrasi ke Berkas, Master Project, dan PDOC |
| Commit | `eb77e1c` — `feat(dashboard): implement welcoming dashboard UI with stats and activities`; sudah di-push ke Vercel |
| Branch | `main` |
| Baseline | `0805776` + implementasi Dashboard Welcoming |
| Migration | `0025_activity_logs` — **APPLIED** (12 November 2026); journal 26 entry |

### Perubahan
- **Tabel `activity_logs`:** menyimpan `actor_user_id` (nullable), `action`, `entity_type`, `title`, dan timestamp; migration `0025_activity_logs` sudah **APPLIED**.
- **`logActivity()`:** fungsi `logActivity(actorId, action, entityType, title, tx?)` di `src/lib/activity-log/service.ts`; dapat memakai transaksi domain agar log dan perubahan data tersimpan atomik.
- **Integrasi tiga modul:** Berkas (`createBerkas`, submit TTD, reject, revisi, delete), Master Project (create/update/delete), dan PDOC (update dokumentasi).
- **`getDashboardData()`:** query role-scoped untuk statistik, Action Center, dan lima aktivitas terbaru; Project dibatasi pada proyek sebagai PIC, Berkas sebagai pemohon, dan aktivitas sebagai aktor; Admin/Head Office/Management melihat data global.
- **UI Dashboard:** `/dashboard` menjadi Server Component yang memanggil `getCurrentUser()` dan `getDashboardData()`, lalu merender `DashboardView` client. Komponen: `WelcomeCard`, `StatGrid`/`StatCard`, `ActionCenter`, `QuickLinks`, `ActivityFeed`, dan `DashboardSkeleton`; route `loading.tsx` menampilkan skeleton.
- **Empty state:** Action Center menampilkan “Tidak ada tindakan yang dibutuhkan saat ini. Kerja bagus!”; Activity Feed menampilkan “Belum ada aktivitas tercatat”. Statistik yang belum tersedia ditampilkan `-` dan “Tidak tersedia”.

### File impacted
- Backend: `src/lib/pg/schema.ts`, `src/lib/activity-log/service.ts`, `src/lib/dashboard/service.ts`, serta integrasi di `src/lib/berkas/{service,repository}.ts`, `src/lib/master-project/{service,repository}.ts`, dan `src/lib/project-documentation/{service,repository}.ts`.
- Frontend: `src/app/dashboard/{page,loading}.tsx` dan `src/components/dashboard/welcoming/*`.
- Data/docs: `drizzle/0025_activity_logs.sql`, `drizzle/meta/0025_snapshot.json`, `drizzle/meta/_journal.json`, dan tiga dokumen development ini.
- Pass dokumentasi ini hanya mengubah tiga dokumen development dan tidak mengubah kode, database, atau API.

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npx tsc --noEmit` | **PASS** | Freebuff |
| `npx eslint` (file dashboard) | **PASS** | Freebuff |
| `npm test` | **256/256 PASS** (61 suite) | Freebuff |
| `git diff --check` | **PASS** | Freebuff |
| Migration `0025_activity_logs` | **APPLIED**; journal 26 entry | Owner-confirmed |
| Commit/push Vercel | `eb77e1c` sudah di-push | Owner-confirmed |

### Batasan
- Migration `0025` tidak dijalankan ulang pada pass dokumentasi ini; status APPLIED mengikuti konteks P8 dan konfirmasi Owner.
- Runtime/visual Dashboard Welcoming tidak direproduksi pada pass dokumentasi ini; verifikasi UI mengacu pada static checks dan commit yang sudah di-push.
- Tidak ada commit, push, deploy, migration, seed, atau DB write pada pass ini.

---

## DL-2026-11-12-05 — Berkas Final Polish (Production-Ready)

| Field | Nilai |
|---|---|
| Feature ID | `ENT-BERKAS` |
| Tanggal | 12 November 2026 |
| Status | **IMPLEMENTED & VERIFIED (Production-Ready)** — Audit Readiness dan Final Polish selesai; static checks PASS (256/256, 61 suite); migration `0024_berkas_search_index` **APPLIED** |
| Commit | Belum di-commit; pass dokumentasi ini tidak melakukan commit/push |
| Branch | `main` |
| Baseline | `0805776` + working tree Final Polish |
| Migration | `0024_berkas_search_index` — **APPLIED** (12 November 2026); journal 25 entry |

### Perubahan
- **Index pencarian:** index GIN trigram `berkas_pengajuan_judul_trgm_idx` dan `berkas_pengajuan_kode_seri_trgm_idx` ditambahkan pada schema dan migration `0024_berkas_search_index`; migration sudah **APPLIED**.
- **Validasi TTD:** `assertDecodableTtdImage` memakai `pdf-lib` (`embedPng`/`embedJpg`) untuk memastikan TTD penyusun dan validator benar-benar PNG/JPEG yang dapat didekode; file rusak ditolak dengan error 400 `File TTD rusak atau tidak valid`.
- **Orphan blob:** cleanup pada `createBerkas` (termasuk `failCreate`) sekarang memakai `cleanupBerkasBlobsIfUnreferenced`, sehingga blob yang sudah direferensikan tidak dihapus saat kegagalan/acknowledgment ambigu.
- **Dead code:** `listBerkasRows`, `formatBerkasDate`, dan `berkasStatusNote` dihapus beserta assertion test yang tidak lagi relevan.
- **PDF.js:** folder `standard_fonts` disalin ke `public/pdfjs/standard_fonts/`; `standardFontDataUrl` dikonfigurasi pada viewer dan page-count loader; warning font pada test dibersihkan.
- **Audit Readiness:** seluruh temuan High & Medium ditutup; modul dinyatakan `IMPLEMENTED & VERIFIED (Production-Ready)`.

### File impacted
- Backend: `src/lib/berkas/service.ts`, `src/lib/berkas/repository.ts`, `src/lib/pg/schema.ts`.
- Frontend: `src/components/dashboard/berkas/{client,PdfViewerModal,types}.tsx|ts` dan test terkait.
- Data/docs: `drizzle/0024_berkas_search_index.sql`, `drizzle/meta/0024_snapshot.json`, `public/pdfjs/standard_fonts/`, serta tiga dokumen development ini.
- Pass dokumentasi ini hanya mengubah tiga dokumen development dan tidak mengubah kode, database, atau API.

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npx tsc --noEmit` | **PASS** | Freebuff |
| `npx eslint` (file Final Polish) | **PASS** | Freebuff |
| `npm test` | **256/256 PASS** (61 suite) | Freebuff |
| `git diff --check` | **PASS** | Freebuff |
| Migration `0024_berkas_search_index` | **APPLIED**; journal 25 entry | Owner-confirmed |
| Audit Readiness High & Medium | **CLOSED** — seluruh temuan diselesaikan | Freebuff + Owner |

### Batasan
- Migration `0024` tidak dijalankan ulang pada pass dokumentasi ini; status APPLIED mengikuti konfirmasi Owner.
- Smoke test browser Sprint 2/final polish tidak direproduksi pada pass dokumentasi ini; verifikasi Final Polish berbasis static checks dan 256 test.
- Tidak ada commit, push, deploy, migration, seed, atau DB write pada pass ini.

---

## DL-2026-11-12-03 — Berkas Sprint 2 & Final Polish

| Field | Nilai |
|---|---|
| Feature ID | `ENT-BERKAS` |
| Tanggal | 12 November 2026 |
| Status | **IMPLEMENTED & VERIFIED** — Sprint 2 dan final polish selesai; static checks PASS (251/251, 60 suite); Sprint 1 runtime Vercel PASS (Owner-confirmed 10 November 2026); smoke test browser untuk fitur baru belum dijalankan pada pass dokumentasi ini |
| Commit | Belum di-commit; working tree memuat perubahan Sprint 2/final polish |
| Branch | `main` |
| Baseline | `0805776` + working tree Sprint 2/final polish |
| Migration | `0023_berkas_sprint2` — **APPLIED** (mengikuti konfirmasi database Sprint 2 sudah dimigrasi); journal 24 entry |

### Perubahan
- **Sprint 2 database:** status `DITOLAK`; kolom `rejection_reason` (1–2.000), `rejected_at`, `rejected_by` (FK users), `revision_count` (default 0, CHECK ≥0); CHECK rejection state; partial unique index `kode_seri` hanya untuk nilai non-null. Migration `0023_berkas_sprint2`.
- **Reject & revisi API:** `POST /api/berkas/[id]/reject` untuk Admin atau validator slot aktif; `PUT /api/berkas/[id]/revisi` hanya pemohon/Admin, memverifikasi PDF baru dan page count server-side, mereset ke `MENUNGGU_TTD_1`, mengosongkan TTD validator, menaikkan `revision_count`, dan membersihkan PDF/TTD lama setelah commit.
- **Pagination & search:** `GET /api/berkas?search=&page=&limit=` mengembalikan `data`, `assignments`, dan `pagination`; UI Ajukan/Verifikasi memakai search debounce 300ms dan navigasi Prev/Next.
- **Orphan blob cleanup:** `cleanupBerkasBlobs()` best-effort, tidak throw, dipanggil pada create gagal, TTD gagal, revisi, dan delete; pathname milik record lain tidak dihapus saat unique-pathname conflict.
- **Server-side page count:** PDF asli dan PDF revisi dihitung dengan `pdf-lib`; batas 1–200 halaman ditegakkan kembali di server.
- **Preview watermark:** `getWatermarkedGeneratedPdf()` dipakai bersama oleh download dan `GET /api/berkas/[id]/view?type=generated`; keduanya memakai watermark NIP yang sama dan response preview `inline`, `private, no-store`.
- **Info pengunggah:** tabel Ajukan menampilkan ikon tautan, `Oleh: [Pemohon], [Tanggal]` dengan format PDOC (`12 Nov 2026`), serta nama/ukuran file; klik judul tetap membuka PDF original.
- **Cover styling:** garis merah 2 pt di bawah judul dan footer biru gelap 35 pt berisi dua baris peringatan hak cipta WIKA, hanya pada halaman cover; `applyWatermark` tidak diubah.
- **Notifikasi Sidebar:** `GET /api/berkas/notifications` mengembalikan `{ needsAction }` dari validator slot aktif dan Berkas `DITOLAK` milik pemohon; badge merah pada accordion Berkas dan submenu Ajukan/Verifikasi, fetch saat mount/route berubah dan interval 30 detik.
- **UI Sprint 2:** dialog Revisi menampilkan alasan penolakan dan upload PDF baru; dialog Tolak mewajibkan alasan ≤2.000 karakter; baris `DITOLAK` tidak menampilkan Upload TTD; status badge `DITOLAK` merah gelap; catatan TTD maksimum 2.000 karakter.

### File impacted
- Backend: `src/lib/pg/schema.ts`, `src/lib/berkas/{schema,repository,service,pdf-engine,access}.ts`, route `src/app/api/berkas/{route,upload-token,notifications}/route.ts`, `src/app/api/berkas/[id]/{ttd,view,download,reject,revisi}/route.ts`.
- Frontend: `src/components/dashboard/berkas/{BerkasAjukanPage,BerkasVerifikasiPage,BerkasRevisiDialog,BerkasRejectDialog,BerkasPagination,PdfViewerModal,types,client,BerkasTtdDialog}.tsx|ts`, route pages Ajukan/Verifikasi, dan `src/components/dashboard/DashboardSidebar.tsx`.
- Data/docs: `drizzle/0023_berkas_sprint2.sql`, snapshot `0023`, `drizzle/meta/_journal.json`, dan tiga dokumen development ini.

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npx next typegen` | **PASS** — route type baru tersedia | Freebuff |
| `npx tsc --noEmit` | **PASS** | Freebuff |
| `npx eslint` (Berkas + Sidebar + route baru) | **PASS** | Freebuff |
| `npm test` | **251/251 PASS** (60 suite; termasuk test cover/garis merah/footer WIKA) | Freebuff |
| `git diff --check` | **PASS** | Freebuff |
| Runtime browser Sprint 2/final polish | **NOT RUN pada pass ini** — Sprint 1 V1 runtime Vercel PASS (Owner-confirmed 10 November 2026) | — |
| Migration `0023` | **APPLIED** (konfirmasi database Sprint 2 sudah dimigrasi); journal 24 entry | Owner-confirmed melalui konteks P4 UI |

### Batasan
- Smoke test browser untuk Revisi, Tolak, preview watermark, badge Sidebar, dan cover PDF belum dijalankan pada pass dokumentasi ini.
- Perubahan kode Sprint 2/final polish masih berada di working tree dan belum di-commit; dokumentasi ini tidak melakukan commit/push.
- Migration `0023` tidak dijalankan ulang pada pass dokumentasi; status apply mengikuti konfirmasi Owner bahwa database Sprint 2 sudah dimigrasi.

---

## DL-2026-11-10-07 — Modul Berkas V1 IMPLEMENTED & VERIFIED

| Field | Nilai |
|---|---|
| Feature ID | `ENT-BERKAS` |
| Tanggal | 10 November 2026 |
| Status | **IMPLEMENTED & VERIFIED** — runtime Vercel PASS (Owner-confirmed 10 November 2026); static checks PASS; migration `0020`, `0021`, dan `0022` **APPLIED** |
| Commit | `1668685` (fondasi) → `a85d26f` (layout cover) → `bb0dfdd` (strict grid) → `d3813b3` (kode seri, landscape, delete) → `0805776` (reposisi kode seri); pass dokumentasi ini belum di-commit |
| Branch | `main` |
| Baseline | `0805776` |
| Migration | `0020_berkas_pengajuan`, `0021_berkas_catatan`, `0022_berkas_kode_seri` — **APPLIED** (Owner-confirmed melalui runtime Vercel); journal 23 entry |

### Perubahan
- **Database schema (3 tabel):** `berkas_pengajuan` (status `MENUNGGU_TTD_1` → `MENUNGGU_TTD_2` → `SELESAI`, `version`, metadata PDF asli/generated, `catatan` ≤2.000, `kode_seri` ≤100), `berkas_penyusun` (maks 4, TTD wajib), `berkas_validasi` (tepat 2 slot, TTD opsional sampai giliran). Migration `0020` membuat 3 tabel, 5 FK, 7 index + unique constraint, dan 22 CHECK; `0021` menambah `catatan`; `0022` menambah `kode_seri` + CHECK 1–100.
- **PDF Engine:** `pdf-lib` di server untuk cover dan merge; `pdfjs-dist` untuk viewer canvas dengan worker statis di `public/pdfjs/`. Cover A4 landscape 842 × 595 pt memakai grid strict 3 kolom (header 28, nama 30, jabatan 34, TTD 80, tanggal 16 pt), sehingga baris tidak bergeser meski judul panjang atau penyusun lebih dari satu.
- **UI:** sidebar **Berkas** dengan submenu **Ajukan** dan **Verifikasi**; form pengajuan (PDF asli, penyusun, jabatan manual, dua validator, Kode Seri opsional), modal TTD, halaman verifikasi dengan catatan verifikator, viewer read-only, dan tombol/modal hapus khusus Admin.
- **PDF Landscape:** cover dan halaman tanda tangan dicetak A4 landscape; merge cover + PDF asli dilakukan sekali saat Validator 2 menandatangani dan disimpan sebagai generated PDF.
- **Watermark NIP:** teks `NIP: <nip>` diagonal 45°, abu-abu, opacity 0,15, ditempel per halaman saat download; user tanpa NIP ditolak 403 `NIP_REQUIRED`. Cover tidak dibangun ulang saat unduh.
- **Kode Seri:** kolom `kode_seri` pada `berkas_pengajuan`; input opsional maksimal 100 karakter di form Ajukan; dikembalikan di DTO; digambar Helvetica Bold 9 pt rata kanan tepat di atas garis atas tabel cover, hanya bila terisi.
- **Delete Admin:** permission `BERKAS_DELETE` hanya untuk Admin melalui super-application; route `DELETE /api/berkas/[id]`; repository menghapus record dan objek turunannya secara cascade; tombol/modal konfirmasi hanya tampil untuk Admin.
- **Dokumentasi:** current state, master log, dan feature register disinkronkan pada pass ini; tidak ada perubahan source, database, atau API.

### File impacted
- Add/modify: `src/lib/pg/schema.ts`, `src/lib/berkas/{schema,repository,service,pdf-engine,access}.ts` + `pdf-engine.test.ts`; `src/app/api/berkas/[id]/{route,ttd,view,download}/route.ts`; `src/components/dashboard/berkas/{BerkasAjukanPage,BerkasFormDialog,BerkasDeleteDialog,BerkasTtdDialog,BerkasVerifikasiPage,PdfViewerModal,types}.tsx|ts`; `src/lib/auth/permissions.ts`; `drizzle/0020_berkas_pengajuan.sql`, `drizzle/0021_berkas_catatan.sql`, `drizzle/0022_berkas_kode_seri.sql`, snapshot `0020`–`0022`, `drizzle/meta/_journal.json`.
- Pass dokumentasi ini hanya mengubah `docs/development/{CURRENT_PROJECT_STATE,DEVELOPMENT_MASTER_LOG,FEATURE_REGISTER}.md`.

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npx tsc --noEmit` | **PASS** | Freebuff |
| `npx eslint` (Berkas) | **PASS**, 0 warning | Freebuff |
| `npm test` | **248/248 PASS** (60 suite; termasuk test posisi kode seri di PDF) | Freebuff |
| `git diff --check` | **PASS** | Freebuff |
| Migration `0020` + `0021` + `0022` | **APPLIED** — journal 23 entry | Owner-confirmed melalui runtime Vercel |
| Deploy Vercel | **PASS** | Owner-confirmed (10 November 2026) |
| Runtime Vercel | **PASS** — pengajuan, verifikasi berurutan, cover landscape, kode seri, watermark NIP, delete Admin | **Owner-confirmed** (10 November 2026) |
| PDF visual (cover, merge, watermark) | **PASS** — cover landscape dan kode seri di pojok kanan atas | Owner-confirmed |

### Batasan
- Runtime dijalankan Owner di Vercel; Freebuff tidak mereproduksi sesi 4 role pada pass dokumentasi ini.
- Delete bersifat sengaja Admin-only dan menghapus objek turunan secara cascade; rollback `0022` adalah drop kolom `kode_seri`, sedangkan rollback `0020`/`0021` menghapus ketiga tabel Berkas (urutan: `berkas_validasi`, `berkas_penyusun`, `berkas_pengajuan`).
- Tidak ada commit, push, deploy, migration, seed, atau DB write pada pass dokumentasi ini.

---

## DL-2026-11-10-06 — Modul Berkas P4 A–E implemented

| Field | Nilai |
|---|---|
| Feature ID | `ENT-BERKAS` |
| Tanggal | 10 November 2026 |
| Status | **IMPLEMENTED BUT NOT FULLY VERIFIED** — implementasi P4 A–E selesai; static checks PASS; migration `0020`/`0021` **CREATED / NOT APPLIED**; runtime Vercel/browser **NOT RUN**. **Superseded oleh `DL-2026-11-10-07`.** |
| Commit | `1668685` — `feat(berkas): implement ajukan and verifikasi modules with pdf watermark` (41 file, +15.037 / −1); pass dokumentasi ini belum di-commit |
| Branch | `main` |
| Baseline | `7e1b54d`; `HEAD` = `1668685` |
| Migration | `0020_berkas_pengajuan` + `0021_berkas_catatan` — **CREATED / NOT APPLIED**; journal 22 entry |

### Perubahan
- **Dependency baru:** `pdf-lib` `^1.17.1` untuk cover, merge, dan watermark di server; `pdfjs-dist` `^6.5.438` untuk viewer, dengan worker statis di `public/pdfjs/pdf.worker.min.mjs`. `jspdf` tetap dipakai exporter client-side modul lain.
- **Tabel `berkas_pengajuan`:** identitas judul ≤200, pemohon, metadata PDF asli (pathname unik, nama, MIME `application/pdf`, ukuran ≤20 MB, halaman 1–200), metadata generated PDF (pathname unik parsial, ukuran ≤32 MB), status `MENUNGGU_TTD_1`/`MENUNGGU_TTD_2`/`SELESAI`, `version` ≥1, `submitted_at`, `completed_at`, dan `catatan` ≤2.000. CHECK menegakkan konsistensi status ↔ `completed_at`, status ↔ generated PDF, serta pathname generated ≠ original.
- **Tabel `berkas_penyusun`:** maksimal 4 penyusun per berkas, unique `(berkas_id, urutan)` dan `(berkas_id, user_id)`, snapshot nama/jabatan, TTD wajib PNG/JPEG ≤2 MB, pathname TTD unik.
- **Tabel `berkas_validasi`:** tepat 2 slot (`urutan` 1–2), unique validator per berkas, snapshot nama/jabatan, TTD opsional namun konsisten (pathname + MIME + ukuran + waktu terisi bersama).
- **Migration:** `0020_berkas_pengajuan.sql` membuat 3 tabel, 5 FK (pemohon/penyusun/validator ke `users`, anak ke `berkas_pengajuan` cascade), 7 index (termasuk unique parsial untuk generated PDF dan TTD validator), serta 22 CHECK. `0021_berkas_catatan.sql` menambahkan kolom `catatan` + CHECK panjang ≤2.000. Snapshot `0020`/`0021` tersedia; journal menjadi 22 entry.
- **Permission:** `BERKAS_VIEW`, `BERKAS_CREATE`, `BERKAS_VALIDATE`, `BERKAS_DOWNLOAD`, dengan helper `access.ts`. Admin memperoleh keempatnya lewat super-application; `BERKAS_VIEW`/`BERKAS_DOWNLOAD` untuk Head Office, Management, Project; `BERKAS_CREATE`/`BERKAS_VALIDATE` untuk Head Office dan Management. Validasi tetap record-scoped: pemegang permission harus validator yang ditugaskan, dan download menolak user tanpa NIP.
- **API:** `GET`/`POST /api/berkas` (daftar dan create dengan verifikasi objek Blob via `headBlob` + validasi `%PDF-`, enkripsi, dan jumlah halaman), `POST /api/berkas/upload-token` (token unggah per prefix `original`/`penyusun_ttd`), `GET /api/berkas/user-options`, `POST /api/berkas/[id]/ttd`, `GET /api/berkas/[id]/view`, dan `GET /api/berkas/[id]/download`. TTD dan download berjalan pada `runtime = "nodejs"`; response privat `no-store`.
- **Storage privat:** helper `putBlob()` ditambahkan ke `src/lib/storage/blob.ts`; pathname `berkas/uploads/{actorId}/{uploadId}/...` dan `berkas/{berkasId}/...` divalidasi per segmen, tidak pernah dikirim sebagai URL publik.
- **PDF Engine (`src/lib/berkas/pdf-engine.ts`):** cover A4 portrait 595 × 842 pt dengan logo, judul maksimal 3 baris, dan tabel tanda tangan 3 kolom (penyusun + Validasi 1 + Validasi 2); merge cover + PDF asli dilakukan sekali saat Validator 2 menandatangani, lalu disimpan sebagai generated PDF. Watermark `NIP: <nip>` diagonal 45°, abu-abu, opacity 0,15, ditempel per halaman pada setiap download sehingga cover tidak dibangun ulang.
- **UI:** sidebar **Berkas** dengan submenu **Ajukan** dan **Verifikasi**; `/dashboard/berkas` redirect ke `/ajukan`; `layout.tsx` menjaga `BERKAS_VIEW`. Halaman Ajukan (form PDF asli, maks 4 penyusun dengan jabatan manual, dua validator), halaman Verifikasi (antrean, catatan verifikator, aksi TTD), modal TTD, dan viewer `pdfjs-dist` berbasis `<canvas>` tanpa toolbar PDF.
- **Dokumentasi:** `docs/design/BERKAS_P3_TECHNICAL_DESIGN.md` masuk repository; current state, feature register, dan master log disinkronkan pada pass ini.

### File impacted
- Add: `src/lib/berkas/{access,storage-path,schema,repository,service,pdf-engine}.ts` + test `schema.test.ts`, `pdf-engine.test.ts`; `src/app/api/berkas/{route,upload-token,user-options,_helpers}.ts`, `src/app/api/berkas/[id]/{ttd,view,download}/route.ts`; `src/app/dashboard/berkas/{layout,page}.tsx`, `{ajukan,verifikasi}/page.tsx`; `src/components/dashboard/berkas/{BerkasAjukanPage,BerkasFormDialog,BerkasTtdDialog,BerkasVerifikasiPage,PdfViewerModal,client,types}.tsx|ts` + `types.test.ts`; `drizzle/0020_berkas_pengajuan.sql`, `drizzle/0021_berkas_catatan.sql`, snapshot `0020`/`0021`; `public/pdfjs/pdf.worker.min.mjs`; `docs/design/BERKAS_P3_TECHNICAL_DESIGN.md`.
- Modify: `package.json`, `package-lock.json`, `src/lib/pg/schema.ts`, `src/lib/auth/permissions.ts`, `src/lib/storage/blob.ts`, `src/components/dashboard/DashboardSidebar.tsx`, `src/components/dashboard/DashboardSidebar.test.ts`, `drizzle/meta/_journal.json`.
- Pass dokumentasi ini hanya mengubah `docs/development/{CURRENT_PROJECT_STATE,DEVELOPMENT_MASTER_LOG,FEATURE_REGISTER}.md`.

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npx tsc --noEmit` | **PASS** | Freebuff |
| `npx eslint` (Berkas + sidebar + permissions/storage) | **PASS**, 0 warning | Freebuff |
| `npm test` | **245/245 PASS** (60 suite; termasuk test schema, pdf-engine, types, dan navigasi sidebar Berkas) | Freebuff |
| `git diff --check` | **PASS** | Freebuff |
| Migration `0020` + `0021` | **CREATED / NOT APPLIED** — journal 22 entry; tidak dijalankan pada pass ini | Freebuff |
| Deploy Vercel | **NOT RUN** | — |
| Runtime browser 4 role | **NOT RUN** — menunggu uji Vercel | — |
| PDF visual (cover, merge, watermark) | **NOT RUN** — baru diuji lewat unit test `pdf-engine` | — |

### Batasan
- Migration `0020`/`0021` belum diterapkan: tabel Berkas belum ada di database, sehingga seluruh endpoint akan gagal sampai migration dijalankan. Rollback: drop `berkas_validasi`, `berkas_penyusun`, `berkas_pengajuan` (urutan itu), lalu hapus kolom `catatan` bila `0021` dicabut.
- Runtime Vercel belum diuji: ketersediaan `runtime = "nodejs"` untuk TTD/download, token Blob privat, batas ukuran request, bundling `pdf-lib`/`pdfjs-dist`, dan jalur worker viewer belum terbukti di lingkungan Vercel.
- Cover, merge, dan watermark baru diverifikasi lewat unit test `pdf-engine`; hasil visual PDF dan alur TTD dua validator belum diamati di browser.
- Tidak ada commit, push, deploy, migration, seed, atau DB write pada pass dokumentasi ini.

---

## DL-2026-11-10-05 — WIBEX Governance & Engineering Workflow approved

| Field | Nilai |
|---|---|
| Feature ID | `GOV-WIBEX-001` |
| Tanggal | 10 November 2026 |
| Status | **IMPLEMENTED & VERIFIED** — Governance dan Engineering Workflow **APPROVED & EFFECTIVE** oleh Owner (Hans), 10 November 2026 |
| Commit | Tidak ada commit/push pada pass ini; baseline saat itu `8cfef26` |
| Branch | `main` |
| Dokumen | Governance, Workflow, Feature Register, Current State, Master Project Index, AI Handoff Guide |

### Perubahan dokumentasi
- **WIBEX Development Governance** dinaikkan dari status tinjauan Owner menjadi **`APPROVED & EFFECTIVE`**; approval Owner (Hans) dicatat 10 November 2026.
- **WIBEX Engineering Workflow** menjadi dokumen operasional turunan resmi dengan status **`APPROVED & EFFECTIVE`**.
- **Feature Register** `GOV-WIBEX-001` menjadi **`COMPLETE AND VERIFIED`**; **Current State**, **Master Project Index**, dan **AI Developer Handoff Guide** diselaraskan.
- Tidak ada perubahan aturan, source code, database, migration, API, dependency, atau config.

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| Pemeriksaan status tinjauan lama | **0 match pada dokumen governance aktif**; sisa match hanya entri log/design historis | Freebuff |
| `git diff --check` | **PASS** | Freebuff |
| `git status --short` | Hanya file dokumentasi | Freebuff |

### Batasan
- Approval berasal dari keputusan Owner; Freebuff hanya memperbarui status dan metadata.
- Tidak ada commit, push, deploy, migration, atau perubahan runtime pada pass ini.

---

## DL-2026-11-10-04 — CST runtime 4 role PASS

| Field | Nilai |
|---|---|
| Feature ID | `ENT-CST` |
| Tanggal | 10 November 2026 |
| Status | **IMPLEMENTED & VERIFIED** — runtime browser 4 role PASS (Owner-confirmed 10 November 2026); static checks PASS; migration `0017` APPLIED |
| Commit kode | `5636113` — `feat: core enterprise calculation sheet template v-1`; dokumentasi pass ini belum di-commit |
| Branch | `main` |
| Baseline | `8cfef26` |
| Migration | `0017_calculation_sheet_templates` **APPLIED** (Owner-confirmed melalui runtime) |

### Perubahan dokumentasi
- **Status CST dinaikkan** dari `IMPLEMENTED BUT NOT FULLY VERIFIED` menjadi **`IMPLEMENTED & VERIFIED`** setelah Owner menjalankan runtime browser 4 role.
- **Cakupan runtime PASS:** tujuh kategori, header kategori `colSpan`, dan navigasi sidebar per kategori; inline Create/Edit/Delete; URL invalid ditolak; duplikasi kode ditolak; Admin dan Head Office dapat mengedit, Management dan Project read-only.
- **Migration `0017`** dinyatakan **APPLIED** karena CRUD runtime berhasil terhadap tabel CST.
- **Dokumentasi yang disinkronkan:** current state, feature register, API, authentication/authorization, dan module inventory. Tidak ada perubahan kontrak API, source, schema, dependency, atau database.

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| Git baseline | `HEAD` = `origin/main` = `8cfef26`; working tree clean sebelum edit | Freebuff |
| `npx tsc --noEmit` | **PASS** | Freebuff |
| `npm test` | **233/233 PASS** (59 suite) | Freebuff |
| `git diff --check` | **PASS** | Freebuff |
| Runtime browser 4 role | **PASS** — seluruh cakupan di atas | **Owner-confirmed** (10 November 2026) |
| Migration `0017` | **APPLIED** | Owner-confirmed melalui runtime |

### Batasan
- Runtime dijalankan Owner di browser; Freebuff tidak mereproduksi sesi 4 role pada pass dokumentasi ini.
- Tidak ada commit, push, deploy, migration, seed, atau DB write pada pass ini.

---

## DL-2026-11-10-03 — PDOC runtime 4 role PASS

| Field | Nilai |
|---|---|
| Feature ID | `ENT-PDOC` |
| Tanggal | 10 November 2026 |
| Status | **IMPLEMENTED & VERIFIED** — runtime browser 4 role PASS (Owner-confirmed 10 November 2026); static checks PASS; migration `0018` + `0019` APPLIED |
| Commit | fitur `a7527e1`; dokumentasi `062f8d4`; tidak ada commit/push pada pass ini |
| Branch | `main` |
| Baseline | `062f8d4` |
| Migration | `0018_project_documentations` + `0019_project_documentation_period` **APPLIED** (Owner-confirmed) |

### Perubahan dokumentasi
- **Status PDOC dinaikkan** dari `IMPLEMENTED BUT NOT FULLY VERIFIED` menjadi **`IMPLEMENTED & VERIFIED`** setelah Owner menjalankan runtime browser 4 role.
- **Cakupan runtime PASS:** rekap bulanan (filter tahun/bulan, tabel semua project), edit inline 5 URL + catatan dengan audit per minggu, URL kosong `—`/metadata kosong, URL invalid error per baris, simpan tanpa perubahan tidak mengubah timestamp, Summary Report 12 bulan dengan `0/5`, PDF rekap A4 landscape dengan filter line periode, sidebar accordion pada kedua route, serta desktop + mobile.
- **RBAC runtime PASS:** Admin, Head Office, Management, Project. Management read-only; Admin/Head Office/Project dapat mengelola.
- **Dokumentasi yang disinkronkan:** current state, feature register, API, authentication/authorization, dan module inventory. Tidak ada perubahan kontrak API, source, schema, dependency, atau database.

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| Git baseline | `HEAD` = `origin/main` = `062f8d4`; working tree clean sebelum edit | Freebuff |
| `npx tsc --noEmit` | **PASS** | Freebuff |
| `npm test` | **233/233 PASS** (59 suite; 58 test PDOC di 6 file) | Freebuff |
| `git diff --check` | **PASS** | Freebuff |
| Runtime browser 4 role | **PASS** — seluruh cakupan di atas | **Owner-confirmed** (10 November 2026) |
| Migration `0018` + `0019` | **APPLIED** | Owner-confirmed |

### Batasan
- Runtime dijalankan Owner di browser; Freebuff tidak mereproduksi sesi 4 role pada pass dokumentasi ini.
- Tidak ada commit, push, deploy, migration, seed, atau DB write pada pass ini.

---

## DL-2026-11-10-02 — PDOC Monthly Delta committed & documentation sync — HISTORICAL

> **HISTORICAL:** status runtime pending di bawah adalah kondisi sebelum verifikasi 4 role; lihat `DL-2026-11-10-03`.

| Field | Nilai |
|---|---|
| Feature ID | `ENT-PDOC` |
| Tanggal | 10 November 2026 |
| Status | **IMPLEMENTED BUT NOT FULLY VERIFIED** — commit/push selesai; static checks PASS; migration `0018` APPLIED; **0019 APPLIED** (Owner-confirmed 10 November 2026); runtime 4-role PDOC pending Owner |
| Commit | **`a7527e1`** — `feat: project documentation monthly recap and summary report`; sudah di-push ke `origin/main` |
| Branch | `main` (`HEAD` = `origin/main` = `a7527e1`; working tree clean sebelum sinkronisasi dokumen P8) |
| Baseline | `5636113..a7527e1`; 41 file, +15.396 / −29 |
| Migration | `0018_project_documentations` **APPLIED**; **0019 APPLIED** — `0019_project_documentation_period` (Owner-confirmed 10 November 2026) |

### Perubahan yang masuk commit
- **Identitas periodik:** `project_documentations` memakai `(project_id, year, month)` dengan unique composite; unique tunggal `project_id` dihapus; CHECK bulan 1–12 dan tahun ≥2000 ditambahkan melalui migration `0019`.
- **API:** `GET /api/project-documentation?year&month` untuk rekap periode, `PUT /api/project-documentation/[projectId]/[year]/[month]` untuk upsert per periode, dan `GET /api/project-documentation/summary?year` untuk matriks 12 bulan. Periode berasal dari path/query, bukan body.
- **Frontend:** halaman rekap memiliki dropdown Tahun/Bulan dan fetch ulang saat filter berubah; halaman Summary menampilkan semua Master Project × 12 bulan dengan `0/5` untuk bulan kosong; PDF rekap mencantumkan periode.
- **Routing/sidebar:** root PDOC redirect ke `/rekap-bulanan`; route `/summary` read-only; Project Documentation menjadi accordion dengan submenu **Rekap Bulanan** dan **Summary Report**.
- **Dokumentasi:** desain P2/P3 delta, audit 05–07, master log, feature register, dan current state disinkronkan. Test bertambah dari 224 menjadi **233/233** (59 suite; 58 test PDOC di 6 file).

### File impacted
- Commit `a7527e1`: `src/lib/project-documentation/*`, `src/app/api/project-documentation/*`, `src/components/dashboard/project-documentation/*`, `src/app/dashboard/project-documentation/*`, `DashboardSidebar.tsx`, `permissions.ts`, `pg/schema.ts`, `drizzle/0018_*`, `drizzle/0019_*`, `drizzle/meta/_journal.json`, dokumen desain/audit/development.
- Pass dokumentasi P8 ini hanya mengubah `docs/development/{CURRENT_PROJECT_STATE,DEVELOPMENT_MASTER_LOG,FEATURE_REGISTER}.md` dan `docs/audit/{05,06,07}`; tidak ada perubahan source, API, service, UI, schema, dependency, atau database.

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| Git baseline | `HEAD` = `origin/main` = `a7527e1`; working tree clean sebelum edit dokumen | Freebuff |
| `npx tsc --noEmit` | **PASS** | Freebuff |
| `npx eslint` (file PDOC + sidebar) | **PASS** | Freebuff |
| `npm test` | **233/233 PASS** (59 suite; 58 test PDOC di 6 file) | Freebuff |
| `git diff --check` | **PASS** | Freebuff |
| Migration `0018` | **APPLIED** (Owner-confirmed) | Owner |
| Migration `0019` | **APPLIED** | Owner-confirmed |
| Runtime API/browser empat role | **NOT RUN** — menunggu visual test Owner | — |

### Batasan
- Migration `0019` APPLIED berdasarkan konfirmasi Owner; status ini tidak diverifikasi ulang lewat query DB pada pass ini.
- Runtime API terautentikasi, visual browser empat role, dan PDF belum dijalankan.
- Dokumentasi P8 di-commit setelah gate hijau; tidak ada push, deploy, seed, atau DB write pada pass ini.

---

## DL-2026-11-10-01 — Project Documentation V1 (P4 A–D) — HISTORICAL

> **HISTORICAL:** status di bawah adalah kondisi sebelum commit `a7527e1`. Untuk kondisi aktual lihat `DL-2026-11-10-02`.

| Field | Nilai |
|---|---|
| Feature ID | `ENT-PDOC` |
| Tanggal | 10 November 2026 |
| Status | **IMPLEMENTED BUT NOT FULLY VERIFIED** — static checks PASS; migration `0018` APPLIED (Owner-confirmed); commit/push/deploy dan visual browser pending Owner |
| Commit | **belum di-commit** (instruksi: no commit/push/deploy) |
| Branch | `main` |
| Baseline | `5636113` |
| Migration | `0018_project_documentations` **APPLIED** (Owner-confirmed) |

### Perubahan
- **Model dokumentasi flat per Master Project**: tabel `project_documentations` dengan `project_id` UNIQUE, lima slot URL minggu, pasangan audit `week_n_updated_by`/`week_n_updated_at` per minggu, `catatan`, dan audit level baris. Project tanpa dokumentasi tetap tampil karena Master Project menjadi driving table.
- **API**: `GET /api/project-documentation` mengembalikan seluruh Master Project beserta lima minggu; `PUT /api/project-documentation/[projectId]` melakukan upsert satu baris. Tidak ada `POST` atau `DELETE`. Service memvalidasi URL `http(s)` ≤2.048 dan catatan ≤2.000, memeriksa keberadaan project, serta memetakan FK/unique ke 409 dan CHECK ke 400.
- **Audit per minggu**: URL yang berubah memperoleh aktor dan timestamp baru; URL yang sama mempertahankan metadata lama; URL yang dikosongkan menghapus URL sekaligus pasangan audit minggu tersebut. Row audit diperbarui saat ada perubahan.
- **UI**: satu halaman `/dashboard/project-documentation` dengan tabel 8 kolom (Nama Proyek, Minggu 1–5, Catatan, Aksi), inline edit satu baris, validasi error `colSpan` penuh, search client-side berdasarkan nama project, dan PDF A4 landscape dari baris yang terlihat. PDF memotong URL dan tidak mencetak metadata uploader.
- **Sidebar/RBAC**: menu tunggal **Project Documentation** di Core Enterprise; `DOCUMENTATION_VIEW` untuk Admin, Head Office, Management, Project; `DOCUMENTATION_MANAGE` untuk Admin, Head Office, Project. Management read-only; Project dapat mengelola seluruh project tanpa ownership.
- **Dokumentasi**: sinkronisasi master log, feature register, current state, API, authentication/authorization, dan module inventory.

### File impacted
- Add: `src/lib/project-documentation/{constants,schema,repository,service,pdoc-draft}.ts` + test schema/repository/service/pdoc-draft; `src/app/api/project-documentation/{route,_helpers}.ts` + `_helpers.test.ts`, `[projectId]/route.ts`; `src/components/dashboard/project-documentation/{ProjectDocumentationPage,PdocTable}.tsx`, `pdocExportPdf.ts`; `src/app/dashboard/project-documentation/{page,layout}.tsx`; `src/components/dashboard/projectDocumentationSidebar.test.ts`; `drizzle/0018_project_documentations.sql`, `drizzle/meta/0018_snapshot.json`; `docs/design/PDOC_P2_AUDIT.md`, `docs/design/PDOC_P3_TECHNICAL_DESIGN.md`.
- Modify: `src/lib/pg/schema.ts`, `src/lib/auth/permissions.ts`, `drizzle/meta/_journal.json`, `src/components/dashboard/DashboardSidebar.tsx`, `docs/development/{DEVELOPMENT_MASTER_LOG,FEATURE_REGISTER,CURRENT_PROJECT_STATE}.md`, `docs/audit/{05_API_DOCUMENTATION,06_AUTHENTICATION_AND_AUTHORIZATION,07_MODULE_AND_FEATURE_INVENTORY}.md`.
- Tidak berubah pada Sub-fase D: source code, API, service, repository, database, migration, dependency, dan modul lain (MSL/MKS/CST/KM).

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npx tsc --noEmit` | **PASS** | Freebuff |
| `npx eslint` (PDOC + sidebar) | **PASS**, 0 warning | Freebuff |
| `npm test` | **224/224 PASS** (56 suite; 49 test PDOC di 6 file) | Freebuff |
| `git diff --check` | **PASS** | Freebuff |
| Migration `0018` | **APPLIED** (Owner-confirmed); tidak dijalankan ulang pada Sub-fase D | Owner |
| Runtime API/DB + browser empat role | **NOT RUN** — menunggu visual test dan commit/push Owner | — |

### Batasan
- Tidak ada commit, push, deploy, atau migration pada Sub-fase D.
- Runtime API terautentikasi dan visual browser empat role belum dijalankan oleh Freebuff; status keseluruhan tetap `IMPLEMENTED BUT NOT FULLY VERIFIED`.
- Verifikasi PDOC bersifat static/unit test (repo tanpa jsdom); PDF dan lifecycle browser perlu dikonfirmasi Owner.

---

## DL-2026-11-04-16 — WIBEX Development Governance organization-wide

| Field | Nilai |
|---|---|
| Feature ID | `GOV-WIBEX-001` |
| Tanggal | 4 November 2026 |
| Status | **IMPLEMENTED BUT NOT FULLY VERIFIED — READY FOR OWNER REVIEW** — preliminary review ChatGPT selesai; koreksi diterapkan; final review dan approval Owner pending |
| Commit | **belum di-commit** (instruksi: no commit/push) |
| Branch | `main` (HEAD `d342bda`) |
| File baru | `docs/development/WIBEX_DEVELOPMENT_GOVERNANCE.md` |
| File diubah | `docs/development/WIBEX_ENGINEERING_WORKFLOW.md`, `docs/development/FEATURE_REGISTER.md`, `docs/development/DEVELOPMENT_MASTER_LOG.md`, `docs/audit/MASTER_PROJECT_INDEX.md`, `docs/audit/AI_DEVELOPER_HANDOFF_GUIDE.md` |

### Keputusan
- Menyiapkan usulan standar governance resmi untuk **seluruh WIBEX**, bukan hanya Knowledge Management V1.1.
- Menetapkan pembagian tugas: **Owner** sebagai decision maker, **ChatGPT** sebagai technical reviewer, **Freebuff** sebagai implementer.
- Menetapkan lifecycle sembilan phase: requirement, audit, desain, implementasi, integrasi, QA, regresi, dokumentasi, final acceptance.
- Menetapkan **Mandatory Review Gate** per phase dengan status **PASS / CONDITIONAL / FAIL**; gate tidak boleh dilewati.
- Menetapkan status verifikasi **PASS / FAIL / NOT RUN / NOT APPLICABLE / HISTORICAL** dan status final **IMPLEMENTED & VERIFIED / IMPLEMENTED BUT NOT FULLY VERIFIED / BLOCKED / NOT ACCEPTED**.
- Menetapkan standard evidence, change safety, data protection, Git/deploy governance, documentation governance, dan acceptance.
- Menetapkan Knowledge Management V1.1 sebagai **penerapan pertama** standar, bukan batas cakupan.

### Audit dokumen existing
- `WIBEX_ENGINEERING_WORKFLOW.md` ditemukan sebagai prosedur operasional existing; dipertahankan dan diturunkan di bawah governance kanonik.
- Workflow lama belum memuat peran reviewer independen dan review gate per phase; bagian tersebut ditambahkan sebagai rujukan, bukan duplikasi aturan.
- `FEATURE_REGISTER.md` memakai status fitur yang berbeda dari status review/acceptance; governance menetapkan pemetaan eksplisit.
- `DEVELOPMENT_MASTER_LOG.md` sebelumnya menyebut hanya perubahan kode; cakupan diperluas ke dokumentasi/governance.
- `AI_DEVELOPER_HANDOFF_GUIDE.md` sudah memakai PASS/FAIL/NOT RUN; ditambahkan rujukan wajib ke governance.
- Tidak ditemukan dokumen governance organization-wide lain di repository.

### Verifikasi
| Pemeriksaan | Hasil |
|---|---|
| Struktur dokumen governance | **PASS** — 15 bagian, roles, 12 scope, lifecycle, gate, evidence, safety, Git/deploy, docs, acceptance |
| Cross-reference workflow | **PASS** — workflow menyatakan tunduk pada governance |
| Cross-reference master index | **PASS** — kedua dokumen development ditautkan |
| Feature register | **PASS** — `GOV-WIBEX-001` tercatat |
| Perubahan source code | **TIDAK ADA** |
| Perubahan database/migration | **TIDAK ADA** |
| `git diff --check` | **PASS** |
| Technical review ChatGPT | **PRELIMINARY COMPLETED** — koreksi diterapkan; final review pending |
| Final acceptance Owner | **PENDING** — status keseluruhan `READY FOR OWNER REVIEW` |

### Batasan
- Governance ini mengatur proses; ia tidak mengubah runtime, API, database, atau modul mana pun.
- Status `IMPLEMENTED BUT NOT FULLY VERIFIED` dipakai secara sengaja karena review independen belum dijalankan; jangan membaca dokumen ini sebagai bukti final acceptance fitur.
- Detail requirement V1.1 tidak disalin ke dokumen governance ini; V1.1 tetap berstatus target yang disetujui dan belum diimplementasikan.
- **Documentation debt:** `docs/development/CURRENT_PROJECT_STATE.md` sengaja tidak diubah; snapshot 3 November 2026 dipertahankan sampai ada task pembaruan khusus.

---

## DL-2026-11-04-15 — Knowledge Management menjadi item top-level sidebar

| Field | Nilai |
|---|---|
| Feature ID | `ENT-KNOW` |
| Tanggal | 4 November 2026 |
| Status | **IMPLEMENTED** — unit test, typecheck, ESLint, build PASS; browser Head Office **PASS**; Admin/Management/Project **NOT RUN** (tanpa sesi/kredensial) |
| Commit | **belum di-commit** (instruksi: no commit/push) |
| Branch | `main` (HEAD `d342bda`) |
| File diubah | `src/components/dashboard/DashboardSidebar.tsx`, `docs/audit/06_AUTHENTICATION_AND_AUTHORIZATION.md`, `docs/audit/07_MODULE_AND_FEATURE_INVENTORY.md`, `docs/audit/MASTER_PROJECT_INDEX.md`, `docs/development/FEATURE_REGISTER.md`, dokumen ini |
| File baru | `src/components/dashboard/DashboardSidebar.test.ts` (16 test) |

### Perubahan
- Knowledge Management dipindah dari accordion di dalam Program Kerja menjadi **item top-level sendiri**, sibling Program Kerja di grup Core Enterprise.
- Accordion KM memakai state `knowledgeOpen` sendiri; render tidak lagi bergantung pada `programKerjaOpen`.
- Default terbuka untuk semua role yang memiliki `KNOWLEDGE_MANAGEMENT_VIEW`; tetap dapat ditutup manual dan otomatis terbuka saat route `/dashboard/knowledge-management/*` aktif.
- Program Kerja tidak lagi memuat KM dan tidak lagi ikut terbuka otomatis saat masuk route KM. Dua link Program Kerja tidak berubah.
- Tiga route KM tidak berubah: Lesson Learn, Best Practice / KI KM, VA/VE.
- Model visibilitas/state murni diekspor dari `DashboardSidebar.tsx` agar dapat diuji tanpa DOM.

### Tanpa perubahan
Permission (`permissions.ts` tidak disentuh), API, database, migration, service/repository, guard route, MSL Engineering, dan Struktur Organisasi.

### Verifikasi
| Pemeriksaan | Hasil |
|---|---|
| Focused sidebar test | **PASS 16/16** |
| `npm test` (full) | **PASS 39/39** |
| `npx tsc --noEmit` | **PASS** (exit 0) |
| `npx eslint DashboardSidebar.tsx DashboardSidebar.test.ts` | **PASS** (exit 0) |
| `npx next build` | **PASS** (71 route, termasuk 4 route KM) |
| `git diff --check` | **PASS** (exit 0) |
| Browser Head Office — desktop 1280×800 | **PASS** — KM item top-level, expanded, 3 submenu terlihat; Program Kerja collapsed |
| Browser Head Office — mobile 390×844 | **PASS** — sidebar off-canvas dibuka, KM dan 3 submenu terlihat |
| Browser Head Office — active route | **PASS** — `/dashboard/knowledge-management/lesson-learn` auto-expand, `aria-current="page"` + highlight |
| Browser Head Office — independensi | **PASS** — Program Kerja dibuka (2 link) tanpa menutup KM; tidak ada entri ganda |
| Browser Admin / Management / Project | **NOT RUN** — tidak ada sesi atau kredensial role tersebut |

### Keterbatasan
- Komentar lama di `src/lib/auth/permissions.ts` masih menyebut KM "under Program Kerja"; file itu di luar batas perubahan yang disetujui, sehingga komentar tidak diubah. Perilaku izin tetap benar dan tercakup unit test.
- Verifikasi visual baru dilakukan untuk Head Office. Admin, Management, dan Project belum diuji di browser karena tidak ada sesi/kredensial; kelulusan tiga role tersebut hanya berlaku pada model navigasi (unit test), bukan browser.
- Console browser Head Office hanya berisi HMR/Fast Refresh dan warning ukuran gambar header yang sudah ada sebelumnya; tidak ada error aplikasi.

---

## DL-2026-11-04-02 — Knowledge Management V1: remediasi temuan second pass

| Field | Nilai |
|---|---|
| Feature ID | `ENT-KNOW` |
| Tanggal | 4 November 2026 |
| Status | **IMPLEMENTED BUT NOT FULLY VERIFIED** (typecheck/lint/unit test/build PASS; migration tetap belum dijalankan) |
| Commit | **belum di-commit** |
| Branch | `main` (HEAD `d342bda`) |

### Perubahan
- **KM-01 (FIXED).** `evidence` dan `picIds` tidak lagi memiliki `default([])` (`lib/knowledge-management/schema.ts`). Keduanya wajib; payload tanpa salah satunya → 400. `[]` eksplisit tetap sah sebagai instruksi mengosongkan.
- **KM-02 (DISABLED).** Tombol hapus seluruh record dihapus dari `KnowledgeTable`; `DELETE /api/knowledge-management/entry/[id]` kini menjawab **405**. Service/repository delete ikut dihapus agar tidak ada jalur kode yang tidak terpakai. Penghapusan evidence per baris di editor tetap ada.
- **KM-03 (IMPLEMENTED).** Token `expectedUpdatedAt` (ISO/null) ditambahkan ke kontrak; `GET` mengembalikan `updatedAt` per baris. Service membandingkan token (`conflict.ts`), lalu menulis dengan `UPDATE … WHERE id = ? AND updated_at = ?`; nol baris → 409. UI menampilkan pesan dan tombol "Muat ulang & batalkan perubahan".
- **KM-04 (PENDING).** Validasi content tidak diubah (Zod `min(1)` + CHECK database). Perubahan yang diperlukan bila owner memutuskan opsional didokumentasikan di `FEATURE_REGISTER`.
- **KM-06 (FIXED).** Pesan 409 Master Project kini menyebut Knowledge Management.
- **KM-08 (FIXED).** `23503`/`23001` dipetakan ke `KnowledgeConflictError` → 409, bukan 500.
- **KM-05 (DEFERRED).** Snapshot/`prevId` tidak disentuh; tetap tercatat sebagai task maintenance terpisah.

### Verifikasi
| Pemeriksaan | Hasil |
|---|---|
| `npx tsc --noEmit` | PASS |
| `npx eslint <file berubah>` | PASS |
| `npm test` | PASS 21/21 (9 test baru: 4 kontrak array + 5 concurrency token) |
| `npx next build` | PASS |
| `git diff --check` | PASS |
| Migration dijalankan | **TIDAK** (tidak ada perubahan skema pada remediasi ini) |

### Catatan
Tidak ada perubahan skema/migration pada remediasi ini: KM-01, KM-02, KM-03, KM-06, dan KM-08 murni perubahan kode. `drizzle/meta` tidak disentuh.

---

## DL-2026-11-04-01 — Knowledge Management V1 (Lesson Learn, Best Practice / KI KM, VA/VE)

| Field | Nilai |
|---|---|
| Feature ID | `ENT-KNOW` |
| Tanggal | 4 November 2026 |
| Status | **IMPLEMENTED BUT NOT FULLY VERIFIED** (tsc/ESLint/unit test/build PASS; migration belum dijalankan; uji browser end-to-end belum) |
| Commit | **belum di-commit** (instruksi: no commit/push) |
| Branch | `main` (HEAD `d342bda`) |
| File baru | `lib/knowledge-management/*` (4), `api/knowledge-management/**` (4 route + `_helpers`), `dashboard/knowledge-management/**` (layout + 4 page), `components/dashboard/knowledge-management/KnowledgeTable.tsx`, `drizzle/0013_knowledge_management.sql`, 1 file test |
| File diubah | `lib/auth/permissions.ts`, `lib/pg/schema.ts`, `components/dashboard/DashboardSidebar.tsx`, `package.json`, dokumen audit/development |

### Keputusan arsitektur
- **Satu tabel bersama** `knowledge_entries` + `UNIQUE(project_id, knowledge_type)`; tiga submenu dibedakan `knowledge_type` (`lesson_learn`, `best_practice`, `va_ve`). Alasan: kolom identik, dan constraint tunggal menjamin aturan "satu data per proyek per submenu".
- **Daftar proyek dari Master Project** (`LEFT JOIN`), bukan baris placeholder. Proyek tanpa knowledge tetap tampil; proyek baru otomatis muncul.
- **Routing terpisah.** Halaman di `/dashboard/knowledge-management/*` dengan layout guard `KNOWLEDGE_MANAGEMENT_VIEW`. Guard `/dashboard/program-kerja` **tidak diubah** (tetap menolak Project). Sidebar menampilkan grup Program Kerja yang berisi accordion Knowledge Management, sehingga hierarki visual sesuai permintaan tanpa melemahkan guard lama.
- **PIC tanpa filter status.** Hanya role Head Office; user suspended tetap eligible dan diberi label "(non-aktif)" pada pilihan.
- **Evidence** disimpan sebagai nama + URL; tidak ada upload atau penyalinan file ke Blob.

### Database
Migration aditif `0013_knowledge_management.sql`: 3 tabel, 3 CHECK pada `knowledge_entries`, 2 CHECK pada evidence, `UNIQUE(project_id, knowledge_type)`, 3 index, 6 FK (project RESTRICT; entry cascade; user NO ACTION/SET NULL).

Catatan penting: `drizzle-kit generate` semula juga mengeluarkan `organization_structure` dan kolom MSL karena snapshot `0011`/`0012` tidak ada. Statement itu dihapus manual dari `0013`; hanya objek Knowledge Management yang tersisa.

### Verifikasi
| Pemeriksaan | Hasil |
|---|---|
| `npx tsc --noEmit` | PASS (exit 0) |
| `npx eslint <file berubah>` | PASS (exit 0, setelah memindahkan setState keluar dari body effect) |
| `npm test` (baru, `node --import tsx --test`) | PASS 12/12 (URL evidence, konten multiline, tipe, permission) |
| `npx next build` | PASS; 4 route knowledge muncul di output |
| Migration dijalankan | **TIDAK** — butuh database; bukan bagian dari instruksi |
| Uji API/UI per role | **BELUM** — server dev perlu dijalankan ulang dan login 4 role |

### Risiko / catatan
- Migration belum diterapkan: tabel belum ada di database mana pun, sehingga endpoint knowledge akan gagal sampai `0013` dijalankan (setelah backup).
- Rollback: drop `knowledge_pics`, `knowledge_evidence`, `knowledge_entries` (urutan itu), lalu hapus baris jurnal `0013` bila migration dicabut.
- Tanpa CI: unit test berjalan lokal lewat `npm test`.

---

## DL-2026-11-03-01 — Landing Page: WIBEX Portal opens in a new tab

| Field | Nilai |
|---|---|
| Feature ID | `LP-NAV-002` |
| Tanggal | 3 November 2026 |
| Status | **IMPLEMENTED BUT NOT FULLY VERIFIED** (typecheck/lint/diff PASS; markup & tidak-adanya navigasi in-place terbukti; `/login` di tab baru belum diverifikasi visual) |
| Commit | **belum di-commit** (sesuai instruksi: no commit/push) |
| Branch | `main` (tracking `origin/main` @ `84e0a90`) |
| File diubah | `src/components/landing/Navbar.tsx` (1 file, +2 / −0) |

### Latar belakang
Tombol **WIBEX Portal** di navbar landing sebelumnya memakai Next.js `<Link href="/login">` tanpa `target`, sehingga klik menavigasi **di tab yang sama** dan pengguna meninggalkan landing page. Tombol **SUSTAINABILITY** di komponen yang sama sudah membuka tab baru (`target="_blank"` + `rel="noopener noreferrer"`). Pemilik produk meminta perilaku Portal disamakan: `/login` terbuka di tab baru, landing tetap terbuka di tab asal.

### Detail perubahan
```diff
           <Link
             href="/login"
+            target="_blank"
+            rel="noopener noreferrer"
             className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-lg bg-secondary px-3 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:bg-primary md:h-10 md:px-4 md:text-sm"
           >
             <span>WIBEX Portal</span>
```

Tidak berubah: komponen (`Link`), `href="/login"`, seluruh className, ukuran, warna, posisi, ikon gembok, teks "WIBEX Portal", tombol SUSTAINABILITY (desktop & mobile), alur login, konfigurasi, dependency.

### Alasan teknis
- Next.js App Router memperlakukan klik sebagai navigasi browser biasa bila `target` bukan `_self`: `node_modules/next/dist/client/app-dir/link.js` baris 45–56 (`isModifiedEvent` → `target && target !== '_self'`), sehingga handler klik `return` tanpa `router.push`. Jadi dua atribut cukup; tidak perlu mengganti ke `<a>`.
- `rel="noopener noreferrer"` mencegah tab baru mengakses `window.opener` (reverse tabnabbing) dan menyamakan kebijakan dengan tautan eksternal yang sudah ada. Untuk URL internal `/login` efek `noreferrer` nihil karena halaman tidak memakai Referer.
- Client component murni: tidak ada perubahan server, route, API, database, atau storage.

### Verifikasi
| Pemeriksaan | Perintah | Exit | Hasil |
|---|---|---|---|
| TypeScript | `npx tsc --noEmit` | 0 | PASS (seluruh proyek) |
| ESLint | `npx eslint src/components/landing/Navbar.tsx` | 0 | PASS (0 error/warning) |
| Whitespace | `git diff --check` | 0 | PASS |
| Diff scope | `git diff src/components/landing/Navbar.tsx` | — | hanya +2 baris (`target`, `rel`) pada elemen Portal |

### Browser testing
Dev server `http://localhost:3000` merespons HTTP 200 (Next dev, hot reload).

| Uji | Hasil |
|---|---|
| Klik WIBEX Portal (desktop 1280×~800) | klik terkirim pada koordinat (1136, 32) |
| Tab landing setelah klik | **tetap** `http://localhost:3000/` — tidak ada navigasi in-place ✔ |
| Markup hasil render | `a[href="/login"]` dengan `target="_blank"`, `rel="noopener noreferrer"`, teks "WIBEX Portal" utuh ✔ |
| Tombol SUSTAINABILITY | tetap `target="_blank"` + `rel="noopener noreferrer"` ✔ |
| Tampilan mobile (390×844) | tautan "WIBEX Portal" tetap ada di header; tidak ada perubahan CSS sehingga tampilan tidak berubah ✔ |
| Isi tab baru (`/login`) | **tidak dapat diobservasi** oleh tooling browser sesi ini — daftar tab terkelola tidak menampilkan tab baru yang dibuka Chromium. Tidak diklaim PASS. |

Kesimpulan verifikasi: perubahan markup dan tidak-adanya navigasi in-place **terbukti**; pembukaan tab baru secara visual **belum terverifikasi langsung** dan perlu konfirmasi manual di browser pengguna.

### Catatan / risiko
- Cookie `wibex_session` bersifat per-origin, jadi login di tab baru juga berlaku di tab landing (perilaku normal, bukan regresi).
- Setelah login, `router.replace("/dashboard")` berjalan di tab baru; tab landing tetap pada posisinya — ini konsekuensi yang diinginkan.
- Jika kelak `/login` menambahkan parameter tujuan (`?next=`), perilaku tab baru harus diuji ulang.
- Working tree memiliki perubahan lain yang sudah ada sebelumnya (`About.tsx`, `Clients.tsx`, `Footer.tsx`, `SocialMedia.tsx`) — tidak disentuh pada pekerjaan ini.

## DL-2026-11-04-03 — Knowledge Management: inline editing + evidence per baris

**Permintaan.** Final business requirement: inline table editing mengacu pola MSL Engineering (modul MSL tidak diubah); content wajib; PIC minimal satu user Head Office dan semua status akun eligible; evidence opsional dan ditambahkan kapan saja; multiple PIC/evidence tetap didukung; optimistic concurrency dipertahankan; hapus seluruh record tetap nonaktif.

**Perubahan.**
- `schema.ts`: payload inline = `content` + `picIds` (min 1) + `expectedUpdatedAt`; `evidence` dikeluarkan dari kontrak record dan punya `evidencePayloadSchema` sendiri.
- `service.ts`: operasi evidence individual (`addKnowledgeEvidence`, `updateKnowledgeEvidenceById`, `deleteKnowledgeEvidenceById`); PIC kosong → 400; `23514` → 400; inline save tidak lagi menulis evidence.
- `repository.ts`: helper evidence per baris + `max(sort_order)`; `replaceKnowledgeEvidence` dihapus.
- Route baru: `POST /[projectId]/[type]/evidence`, `PATCH|DELETE /evidence/[id]`.
- `KnowledgeTable.tsx`: textarea + checkbox PIC inline; setiap evidence punya `Ubah`/`Hapus`; `+ Tambah evidence` di sel Evidence; token tetap dikirim pada inline save.
- `drizzle/0014_knowledge_pic_minimum.sql`: dua constraint trigger deferred yang menegakkan minimal 1 PIC, plus entri journal.
- Dokumentasi: `04_DATABASE_SCHEMA.md`, `05_API_DOCUMENTATION.md`, `07_MODULE_AND_FEATURE_INVENTORY.md`, `08_BUSINESS_PROCESS_AND_DATA_FLOW.md`, `FEATURE_REGISTER.md`.

**Verifikasi.**

| Pemeriksaan | Perintah | Hasil |
|---|---|---|
| TypeScript | `npx tsc --noEmit` | PASS |
| ESLint | `npx eslint` (seluruh file berubah) | PASS |
| Unit test | `npm test` | PASS 21/21 |
| Build | `npx next build` | PASS |
| Migration check | `npx drizzle-kit check` | PASS ("Everything's fine") |
| Whitespace | `git diff --check` | PASS |

**Batasan.** Migration `0013`/`0014` belum dijalankan; belum ada uji HTTP/DB end-to-end; tidak ada commit, push, deployment, atau migration produksi.

## DL-2026-11-04-04 — Knowledge Management V1: staging verification (BLOCKED di Phase 2)

**Phase 1 — Repository readiness: PASS.** Branch `main`, HEAD `d342bda`; 14 file termodifikasi dan seluruh path untracked dipertahankan (termasuk `docs/development/WIBEX_ENGINEERING_WORKFLOW.md`). Journal `0000`–`0014` konsisten; `0013`/`0014` direview; remediasi terakhir (evidence per baris, PIC minimum, trigger) terpasang.

**Phase 2 — Staging database safety: BLOCKED (STOP).** Satu-satunya kredensial menunjuk Neon `ep-tiny-sunset-b4im0t43.c-6.us-east-2.aws.neon.tech`, database `neondb`, `sslmode=require`. Tidak ada penanda staging/non-produksi, tidak ada kredensial pembanding, dan tidak tersedia `pg_dump`, `psql`, maupun Docker untuk membuat dan memverifikasi backup. Sesuai stop condition (environment tidak dapat dibuktikan non-produksi; backup tidak dapat dibuat/diverifikasi), **tidak ada migration yang dijalankan** dan database Neon tidak disentuh.

**Phase 3–5 — Migration, DB integration, API end-to-end: NOT RUN.** Konsekuensi langsung stop condition di atas.

**Runtime HTTP yang diamati (tanpa sesi, tanpa operasi tulis):**

| Request | Status | Body |
|---|---|---|
| `GET /api/knowledge-management?type=lesson_learn` | **401** | `{"error":{"message":"Unauthenticated"}}` |
| `GET /api/knowledge-management/pic-options` | **401** | idem |
| `POST /api/knowledge-management/[projectId]/[type]/evidence` | **401** | idem |
| `PATCH /api/knowledge-management/evidence/[id]` | **401** | idem |
| `DELETE /api/knowledge-management/evidence/[id]` | **401** | idem |
| `PUT /api/knowledge-management/[projectId]/[type]` | **401** | idem |
| `DELETE /api/knowledge-management/entry/[id]` | **405** | pesan fitur hapus dinonaktifkan |
| `GET /dashboard/knowledge-management/lesson-learn` | **307** | redirect ke login |

**Phase 6 — Browser testing empat role: NOT RUN.** Tidak ada kredensial akun untuk Admin/Head Office/Management/Project. Tidak ada screenshot fitur yang dapat diambil tanpa sesi; tidak ada hasil yang diklaim PASS.

**Phase 7 — Regression: PASS (statis).** `git status` menunjukkan tidak ada perubahan pada `src/lib/msl`, `src/lib/organization-structure`, maupun route/halaman MSL/Struktur Organisasi (frozen). `npx next build` berhasil mengompilasi seluruh route, termasuk modul lain.

**Phase 8 — QA: PASS.** `npx tsc --noEmit` 0 · ESLint file berubah 0 · `npm test` 21/21 · `npx drizzle-kit check` PASS · `npx next build` PASS · `git diff --check` 0.

**Phase 9 — Backup, rollback, status.** Backup **tidak dibuat** (tidak ada tool yang tersedia; stop condition). Rollback belum diperlukan karena tidak ada DDL yang dijalankan. Bila migration kelak dijalankan: `DROP TRIGGER knowledge_entries_require_pic_trigger ON knowledge_entries; DROP TRIGGER knowledge_pics_require_remaining_trigger ON knowledge_pics; DROP FUNCTION knowledge_entries_require_pic(); DROP FUNCTION knowledge_pics_require_remaining();` lalu untuk `0013` drop `knowledge_pics`, `knowledge_evidence`, `knowledge_entries` (urutan anak → induk).

**Final status: BLOCKED.** Migration wajib, uji DB, API terautentikasi, dan browser empat role belum dieksekusi. Owner perlu menyediakan database non-produksi yang terkonfirmasi beserta tool backup, dan akun uji untuk empat role.

## DL-2026-11-04-05 — Knowledge Management: migration `0013`/`0014` di `neondb` (APPLIED)

**Otorisasi.** Owner mengesahkan implementasi objek database pada database WIBEX Neon yang ada (`neondb`), tanpa database/branch staging baru.

**1. Target terverifikasi.** Koneksi `DIRECT_URL` → host Neon `ep-tiny-sunset-b4im0t43.c-6.us-east-2.aws.neon.tech`, database `neondb`, `sslmode=require`; server PostgreSQL 18.6. Kredensial tidak dicetak.

**2. Audit riwayat sebelum eksekusi.** `drizzle.__drizzle_migrations` berisi **13 baris**; hash SHA-256 setiap baris cocok dengan file `0000`–`0012`, tidak ada entri tak dikenal, dan seluruh tabel historis yang diharapkan ada (`users`, `sessions`, `program_kerja*`, `template_forms`, `master_projects`, `engineering_database_entries`, `login_attempts`, `msl_assessments`, `msl_year_notes`, `organization_structure`). Tidak ada tabel/trigger Knowledge Management. Pending tepat `0013` dan `0014`. Data saat audit: 7 Master Project; user aktif 3 Admin, 5 Head Office, 1 Management, 1 Project.

**3. Eksekusi.** `npx drizzle-kit migrate` (hash resmi Drizzle) → `migrations applied successfully`, exit 0. Hanya `0013_knowledge_management` dan `0014_knowledge_pic_minimum` yang dijalankan; tidak ada DDL pada modul lain.

**4. Verifikasi objek (23/23 PASS).**

| Objek | Hasil |
|---|---|
| `knowledge_entries`, `knowledge_evidence`, `knowledge_pics` | PASS — ada |
| `UNIQUE(project_id, knowledge_type)` | PASS |
| CHECK content, tipe, nama evidence, URL `^https?://` | PASS |
| 6 foreign key (RESTRICT ke Master Project, NO ACTION/SET NULL ke users, CASCADE evidence/PIC) | PASS |
| `knowledge_entries_require_pic_trigger` | PASS — `enabled=O`, `deferrable=true`, `initdeferred=true` |
| `knowledge_pics_require_remaining_trigger` | PASS — deferrable, initdeferred |
| Riwayat migrasi | 15 baris; hash `0013`/`0014` cocok dengan file |

**5. Uji perilaku (semua di dalam transaksi yang di-rollback).** Entry tanpa PIC → `23514`; entry + 1 PIC + evidence → diterima; hapus PIC terakhir → `23514`; content spasi saja → `23514`; URL evidence `javascript:` → `23514`; duplikasi `(project, type)` → `23505`. Setelah seluruh uji: **0 baris** Knowledge Management tertinggal.

**6. Inkonsistensi/error.** Tidak ada. Satu NOTICE `schema "drizzle" already exists` dan `relation "__drizzle_migrations" already exists` dari migrator — normal, bukan kegagalan.

**7. Final status database: APPLIED & VERIFIED.** Sisa yang belum diuji: API terautentikasi empat role dan browser end-to-end (tidak ada kredensial akun uji). Tidak ada deployment, commit, atau push.

## DL-2026-11-04-06 — Post-migration application verification (BLOCKED: tanpa kredensial; fixture belum disetujui)

**Phase A — API read-only terautentikasi: NOT RUN.** Tidak ada kredensial akun untuk Admin/Head Office/Management/Project. `sessions` berisi 7 baris, tetapi token mentah tidak tersedia (yang disimpan hanya hash) dan memakai sesi milik pengguna lain tidak diotorisasi. Permintaan tanpa sesi yang sudah diuji tetap **401** pada seluruh endpoint Knowledge Management dan **307** pada halaman dashboard.

**Matriks permission (runtime, eksekusi kode — bukan HTTP):**

| Role | `KNOWLEDGE_MANAGEMENT_VIEW` | `KNOWLEDGE_MANAGEMENT_MANAGE` | `PROGRAM_KERJA_VIEW` |
|---|---|---|---|
| Admin | true | true | true |
| Head Office | true | true | true |
| Management | true | false | true |
| Project | true | false | **false** |

Hasil ini konsisten dengan desain: Project tetap dapat membuka Knowledge Management tetapi tidak dapat membuka halaman Program Kerja lain.

**Phase B — negative API: NOT RUN** (butuh sesi). Validasi tingkat skema sudah tercakup unit test 21/21: content kosong/spasi ditolak, `picIds` hilang/`[]` ditolak, evidence bukan bagian payload record, URL tidak aman ditolak. Status HTTP sebenarnya belum diuji.

**Phase C — fixture safety gate: STOPPED sesuai instruksi.** Tidak ada fixture dibuat. `knowledge_entries`/`knowledge_evidence`/`knowledge_pics` = **0/0/0** baris.

**Usulan fixture (menunggu persetujuan owner):**
- 1 Master Project sementara: `name` = `ZZ-KM-VERIFY-<timestamp>`, `location` = `TEST-ONLY`, `year` = 2026, `pic_user_id`/`created_by` = user Admin yang ada.
- Akun uji: cukup kredensial 4 akun existing (Admin, Head Office aktif, Head Office `suspended`, Management, Project); tidak perlu user baru.
- Record uji: 1 entry `lesson_learn` (content multiline) + 2 PIC Head Office (1 aktif, 1 suspended) + 2 evidence valid; 1 entry `va_ve` tanpa evidence.
- Cleanup: hapus evidence → PIC → entry untuk `project_id` fixture, lalu hapus Master Project; verifikasi count = 0 dan tidak ada baris yatim.

**Phase D — browser: NOT RUN.** Tidak ada akun; tidak ada screenshot yang diklaim.

**Phase E — regression: PASS (statis).** Tidak ada perubahan pada modul frozen (MSL Engineering, Struktur Organisasi) dan `npx next build` mengompilasi seluruh route. Uji fungsional runtime modul lain belum dijalankan.

**Status akhir putaran ini: BLOCKED** — menunggu kredensial akun uji (Phase A/B/D) dan persetujuan fixture (Phase C). Tidak ada deployment, commit, atau push.

## DL-2026-11-04-07 — Fixture execution preflight: STOP (kredensial empat role tidak tersedia)

**Pemeriksaan secret lokal (nama variabel saja, nilai tidak dibaca/dicetak).** `.env.local` memuat koneksi database, Blob/Vercel, MongoDB, dan hanya kredensial **Admin** (`ADMIN_EMAIL`, `ADMIN_PASSWORD`). Tidak ada variabel untuk Head Office, Management, maupun Project; tidak ada file `.env.test.local`/credential file lain di workspace.

**Konsekuensi.** Sesuai prioritas eksekusi (berhenti bila kredensial empat role belum tersedia), **tidak ada Master Project fixture dan tidak ada Knowledge Management record yang dibuat**. Tidak ada login, sesi, atau operasi tulis lain yang dijalankan.

**Verifikasi database tetap bersih (read-only).** Master Project 7, `knowledge_entries` 0, `knowledge_evidence` 0, `knowledge_pics` 0, Engineering Database 0, MSL assessment 7 — identik dengan kondisi sebelum audit. Tidak ada artefak fixture di working tree.

**Yang masih diperlukan dari owner.** (1) Tambahkan ke `.env.local` (untracked, jangan di-commit): `HO_EMAIL`/`HO_PASSWORD`, `MANAGEMENT_EMAIL`/`MANAGEMENT_PASSWORD`, `PROJECT_EMAIL`/`PROJECT_PASSWORD`; (2) keputusan untuk skenario PIC Head Office **suspended** — saat ini tidak ada user Head Office suspended, dan membuat/men-suspend user memerlukan persetujuan terpisah; (3) persetujuan tertulis pembuatan fixture `ZZ-KM-VERIFY-*` di `neondb`.

**Status: BLOCKED.** API terautentikasi, browser empat role, dan cleanup belum dapat dijalankan karena fixture belum boleh dibuat.

## DL-2026-11-04-08 — Eksekusi mandiri: kredensial Admin ditolak, fixture tidak dibuat

**Percobaan login (nilai kredensial tidak dicetak).** `.env.local` memuat `ADMIN_NIP`, `ADMIN_PASSWORD`, dan `ADMIN_EMAIL`, tetapi `POST /api/auth/login` mengembalikan **401 Invalid NIP or password** baik dengan NIP maupun dengan email. Artinya kredensial yang tersimpan tidak cocok dengan database yang sedang dipakai; tidak dilakukan tebakan password dan tidak ada sesi yang dibuat.

**Fixture.** Tidak ada Master Project maupun record Knowledge Management yang dibuat karena autentikasi gagal sebelum langkah tersebut. Skrip uji sementara dan log sudah dihapus.

**Verifikasi database (read-only) sesudah percobaan.** Master Project 7, fixture `ZZ-KM-VERIFY-%` 0, `knowledge_entries` 0, `knowledge_evidence` 0, `knowledge_pics` 0, `sessions` tidak bertambah. Dua percobaan login gagal tercatat pada ledger `login_attempts` (perilaku normal keamanan; tidak dihapus).

**Yang masih diperlukan.** Kredensial Admin yang valid untuk database aktif, plus kredensial Head Office, Management, dan Project bila uji empat role ingin diselesaikan. Tanpa itu, API/browser terautentikasi tetap **BLOCKED**.

## DL-2026-11-04-09 — Investigasi blocker login: target DB cocok, NIP env salah

**Target database.** `DIRECT_URL` = host direct `ep-tiny-sunset-b4im0t43...neon.tech`, `DATABASE_URL` = host pooler `ep-tiny-sunset-b4im0t43-pooler...neon.tech`; keduanya database **neondb**, PostgreSQL 18.6, `sslmode=require`. Aplikasi memakai `DATABASE_URL` (`src/lib/pg/client.ts`), migrasi memakai `DIRECT_URL` (`drizzle.config.ts`). Kedua koneksi melihat `drizzle.__drizzle_migrations` **15 baris dengan timestamp terakhir identik** dan data `users` yang sama — direct dan pooler menunjuk endpoint Neon yang sama, bukan database berbeda.

**Kontrak login.** Identifier adalah **NIP saja** (`loginSchema.nip`), lookup `users.nip`, verifikasi bcrypt, lalu status harus `active`. Email tidak pernah dipakai sebagai identifier.

**Temuan akar masalah.** `ADMIN_EMAIL` cocok dengan user **Administrator** (Admin, `active`, id `b0d26ba2-...`), dan `ADMIN_PASSWORD` **cocok dengan hash bcrypt akun tersebut**. Namun `ADMIN_NIP` di `.env.local` **tidak sama** dengan NIP tersimpan: panjang 7 vs 8 karakter, karakter pertama berbeda. Jadi 401 disebabkan identifier yang salah, bukan password atau database yang salah.

**Dampak keamanan.** Tercatat 3 kegagalan pada 2026-11-04 (2 untuk identity NIP salah, 1 untuk identity email): di bawah ambang lockout 5 kegagalan/15 menit, sehingga akun **tidak terkunci** dan tetap `active`. Tidak ada baris `login_attempts` yang dihapus.

**Resolusi.** Owner perlu mengoreksi `ADMIN_NIP` di `.env.local` (satu karakter awal) memakai NIP akun Administrator yang sebenarnya; password tidak perlu diubah. Kredensial Head Office, Management, dan Project tetap belum tersedia.

## DL-2026-11-04-10 — Eksekusi Admin end-to-end, bug KM-03 ditemukan & diperbaiki, fixture bersih

**Login Admin.** NIP benar diambil langsung dari database untuk `ADMIN_EMAIL` (nilai tidak dicetak); login **200**, role Admin. Tidak ada reset password atau perubahan user. Head Office/Management/Project tetap tanpa kredensial sehingga uji role tersebut BLOCKED.

**Runtime API (fixture 1 proyek, 3 record, 4 PIC, 3 evidence).** Suite pertama 40 cek: **36 PASS, 4 FAIL**. Semua kegagalan berasal dari satu bug: guarded UPDATE membandingkan `updated_at` PostgreSQL (mikrodetik) dengan token JSON (milidetik), sehingga setiap inline edit pertama mengembalikan **409**; PIC replacement ikut gagal dan uji "content untouched" gagal sebagai akibatnya.

**Perbaikan.** `updateKnowledgeContentIfUnchanged` (`src/lib/knowledge-management/repository.ts`) sekarang membandingkan epoch milidetik: `floor(extract(epoch from updated_at) * 1000) = expected.getTime()`. Tidak ada migration; presisi token tetap sama dengan yang diterima browser sehingga konflik nyata tetap ditolak.

**Verifikasi ulang pada fixture yang sama:** **10/10 PASS** — edit token fresh **200**, token basi **409**, konten tersimpan, stale write tidak menimpa, PIC replacement **200**, PIC menjadi 1, evidence tetap 1, PATCH evidence **200**.

**Browser (Admin, cookie via gate lokal).** Tiga submenu (Lesson Learn, Best Practice/KI KM, VA/VE) merender fixture; inline edit dilakukan lewat UI dan tersimpan (dikonfirmasi di database: konten 199 karakter memuat penanda UI). Console hanya berisi HMR/Fast Refresh, tanpa error aplikasi.

**Validasi API lain yang PASS:** content kosong 400, PIC hilang/[] 400, PIC Admin 409, `javascript:`/URL relatif 400, tipe tidak valid 400, hapus record 405, hapus proyek saat masih direferensikan 409, tanpa sesi 401, serta batas PIC/evidence sesuai scope.

**Cleanup.** Evidence (2) → PIC (3) → entry (3) → Master Project dihapus dalam satu transaksi; **CLEANUP PASS**, tanpa baris yatim. Database akhir: 7 Master Project, 0 fixture, 0 entry/evidence/PIC, 0 Engineering Database, 7 MSL, 10 user. Logout **200**.

**Regression & kualitas.** `tsc --noEmit` 0, ESLint 0, unit test **21/21**, `next build` **0**, `git diff --check` 0. Modul frozen (MSL Engineering, Struktur Organisasi) tidak berubah. Tidak ada deployment, commit, atau push.

**Status.** Admin: **PASS**. Head Office, Management, Project: **BLOCKED** (kredensial tidak tersedia). Knowledge Management V1 siap untuk acceptance Admin; acceptance empat role belum lengkap.

## DL-2026-11-04-11 — Token concurrency presisi mikrodetik, session cleanup, regresi final

**Audit presisi.** Implementasi sebelumnya membandingkan epoch milidetik, sehingga dua penyimpanan dalam milidetik yang sama dapat menerima token basi. Token sekarang adalah string UTC `YYYY-MM-DDTHH:MM:SS.ffffffZ` yang dihasilkan PostgreSQL (`to_char(... AT TIME ZONE 'UTC', '...US...')`) dan dikembalikan apa adanya; klien tidak lagi melewati `Date`. `findKnowledgeEntry` mengembalikan string yang sama, `updateKnowledgeContentIfUnchanged` memakai `updated_at = $token::timestamptz` dan menulis `updated_at = now()`, sehingga presisi penuh dipertahankan tanpa migration.

**Bukti.** Unit test **22/22** (termasuk token berbeda 1 mikrodetik dalam milidetik yang sama dianggap basi). Bukti guard SQL dengan tabel sementara (tanpa baris produksi): token fresh = 1 baris, replay token yang sama = 0, token beda 500 mikrodetik pada milidetik yang sama = 0, token tepat = 1 — **GUARD_PROOF PASS**. Uji HTTP concurrency pasca-perubahan **NOT RUN** karena pembuatan fixture tambahan dilarang pada fase ini; jalur HTTP Admin (fresh 200, stale 409) terakhir terverifikasi pada DL-10.

**Session security.** Lima sesi uji Admin (dibuat 06:27–06:37 UTC) dihapus berdasarkan ID tepat; `sessions` kembali **7** (baseline), sesi pra-uji 03:36 dan sesi pengguna lain tidak disentuh.

**QA final.** `tsc` 0, ESLint 0, unit test 22/22, `next build` 0, `drizzle-kit check` PASS, `git diff --check` 0. Modul frozen tidak berubah. Database: 7 Master Project, 0 fixture, 0 entry/evidence/PIC, 7 sesi, 10 user. Tidak ada migration, deployment, commit, atau push.

**Role.** Head Office, Management, Project tetap **BLOCKED**: tidak ada kredensial di `.env.local` maupun file secret lain; hanya `ADMIN_*` yang tersedia. Akun existing teridentifikasi (5 Head Office aktif, 1 Management, 1 Project) tetapi password tidak tersedia dan tidak boleh direset/dibuat.

**Status.** Admin **PASS**; concurrency **PASS (unit + SQL guard)**; HTTP concurrency pasca-perubahan **NOT RUN**; tiga role **BLOCKED**; acceptance empat role belum lengkap.

## DL-2026-11-04-12 — Timestamp monotonic ketat & keputusan acceptance final

**Monotonicity.** `updated_at = now()` diganti menjadi `greatest(clock_timestamp(), updated_at + interval '1 microsecond')`. `now()` adalah waktu mulai transaksi dan dapat berulang atau mundur bila jam disesuaikan; GREATEST menjamin setiap update sukses memiliki token yang **naik ketat** minimal 1 mikrodetik, tanpa mengubah tipe kolom, serialisasi string, atau semantik guard.

**Bukti monotonicity (tabel sementara, tanpa baris produksi).** Dengan `updated_at` diset ke 2030 (simulasi jam mundur), dua update menghasilkan `2030-01-01T00:00:00.123457Z` lalu `.123458Z`; pada jalur jam normal dua update menghasilkan token berbeda yang naik. **MONO_PROOF PASS**. Unit test bertambah menjadi **23/23 PASS**, termasuk token berbeda tepat 1 mikrodetik.

**Uji HTTP paralel — NOT RUN.** Tidak ada database uji terisolasi (`docker`, `psql`, `pg_ctl`, `initdb`, `postgres` semuanya tidak tersedia) dan tidak ada persetujuan fixture produksi tambahan, sehingga dua request simultan dengan token yang sama belum diuji lewat HTTP. Bukti yang ada: guard SQL (fresh=1 baris, replay=0 baris) dan unit test.

**RBAC tiga role — BLOCKED.** Tidak ada kredensial Head Office/Management/Project di `.env.local` atau file secret lain, dan tidak ada handoff browser dari pemilik akun. Tidak ada impersonasi, pembuatan user, atau reset password. Akun existing tetap: 5 Head Office aktif, 1 Management, 1 Project.

**QA final.** `tsc` 0, ESLint 0, unit test 23/23, `next build` 0, `drizzle-kit check` PASS, `git diff --check` 0. Modul frozen tidak berubah. Database tetap 7 Master Project, 0 fixture, 0 entry/evidence/PIC, 7 sesi (baseline), 10 user.

**Keputusan acceptance.** Admin: **PASS**. Timestamp monotonicity: **PASS**. Uji HTTP paralel: **NOT RUN**. Head Office/Management/Project: **BLOCKED**. Status keseluruhan: **BELUM READY FOR FINAL ACCEPTANCE** sampai uji paralel dan tiga role diselesaikan.

## DL-2026-11-04-13 — Verifikasi akhir: environment tidak tersedia, role BLOCKED

**A1 — kesiapan lingkungan.** Tidak ada database uji terisolasi: tidak ada `.env.test*`, `docker-compose`, atau workflow CI; `docker`/`psql`/`pg_ctl`/`initdb`/`postgres` tidak ada di PATH. Port 5432 memang terbuka dengan proses `postgres.exe` (PID 6764, service Windows), tetapi tidak ada kredensial, DSN, skema uji, atau konfigurasi proyek yang menunjuk ke sana; aplikasi tetap memakai `DATABASE_URL` produksi `neondb`. Membuat database/fixture baru dilarang tanpa persetujuan owner baru.

**A2 — uji HTTP paralel: NOT RUN.** Tidak dapat dijalankan tanpa lingkungan terisolasi atau fixture produksi tambahan. Bukti tidak langsung tetap berlaku: guard SQL (fresh=1 baris, replay=0 baris) dan unit test 23/23.

**A3 — timestamp integrity: PASS (dari DL-12, tidak berubah).** Serialisasi 6 digit mikrodetik, `GREATEST(clock_timestamp(), updated_at + 1µs)` menjamin kenaikan ketat, token fresh diterima, token basi ditolak, dua token dalam milidetik sama dibedakan, dan simulasi jam mundur (2030) tetap menghasilkan +1µs.

**A4 — regresi final.** `tsc` 0, ESLint 0, unit test **23/23**, `next build` 0, `drizzle-kit check` 0, `git diff --check` 0; modul frozen tidak berubah.

**B — role acceptance: BLOCKED.** Browser tidak memiliki sesi terautentikasi (tab dashboard diarahkan ke `/login`), hanya ada satu tab, dan tidak ada handoff dari pemilik akun Head Office/Management/Project. Kredensial ketiga role juga tidak ada di secret lokal. Tidak ada impersonasi, pembuatan user, suspend, atau reset password. Akun aktif tetap 5 Head Office, 1 Management, 1 Project.

**C — keamanan & integritas.** Tidak ada mutasi tak sah yang dijalankan pada fase ini. Database: 7 Master Project, 0 fixture, 0 entry/evidence/PIC, 7 sesi (baseline), 10 user. Tidak ada sesi uji tersisa.

**Keputusan akhir.** Admin **PASS**; timestamp **PASS**; uji HTTP paralel **NOT RUN**; tiga role **BLOCKED**. Status keseluruhan **BELUM READY FOR FINAL ACCEPTANCE**.

## DL-2026-11-04-14 — Role handoff tidak tersedia; PostgreSQL lokal tidak dapat diakses

**Phase A — role testing: BLOCKED.** Browser hanya memiliki tab di `/login` (tidak ada sesi terautentikasi); tidak ada handoff dari pemilik akun Head Office/Management/Project. Secret lokal tetap hanya `ADMIN_*`; tidak ada `HO_*`/`MANAGEMENT_*`/`PROJECT_*`. Tidak ada impersonasi, pembuatan user, suspend, atau reset password. Uji GET, visibilitas, mutasi, PIC options, dan pembatasan Program Kerja untuk ketiga role **NOT RUN**.

**Phase B — PostgreSQL lokal.** Service `postgresql-x64-17` **RUNNING** (PID 6764, akun `NT AUTHORITY\NetworkService`, data dir `C:\Program Files\PostgreSQL\17\data`, listen `*:5432`). `pg_hba.conf` memakai **scram-sha-256** untuk semua koneksi local/host, dan `psql -w` gagal dengan "no password supplied". Tidak ada DSN/kredensial uji resmi di repo maupun secret; tidak ada bukti database uji terpisah. Sesuai instruksi, tidak ada tebakan password, pembuatan database, atau perubahan konfigurasi. **Berhenti dan meminta bantuan owner.**

**Phase C — concurrent HTTP: NOT RUN.** Bergantung pada lingkungan uji terisolasi yang tidak tersedia; fixture produksi tambahan juga tidak disetujui.

**Phase D — dokumentasi.** Matriks acceptance role ditambahkan ke `06_AUTHENTICATION_AND_AUTHORIZATION.md`; status per modul sudah tercatat di `05`, `07`, `08`, dan `FEATURE_REGISTER`.

**Security hygiene vs RBAC.** Security hygiene **PASS** (tidak ada mutasi tak sah, tidak ada sesi uji tersisa, user tidak berubah). RBAC authorization tiga role **BELUM terverifikasi runtime** dan tidak boleh dilaporkan PASS.

**Status akhir.** Admin PASS; timestamp PASS; concurrent HTTP NOT RUN; Head Office/Management/Project BLOCKED. **BELUM READY FOR FINAL ACCEPTANCE**.

---

## DL-2026-11-05-01 — Commit KM V1 (c75d426)

| Field | Nilai |
|---|---|
| Feature ID | `ENT-KNOW` |
| Tanggal | 5 November 2026 |
| Status | **COMMITTED & PUSHED** — commit `c75d426`; tidak ada perubahan source pada pencatatan ini |
| Commit | `c75d426` "feat:KM core enterprise v.1" |
| Branch | `main` |
| Push | sudah di `origin/main` (verified) |
| Otorisasi | Owner (Hans) |
| Isi | 40 file: KM V1 (migration 0013/0014, API, lib, sidebar, dashboard, test), dokumentasi audit + development, `package.json` |
| File landing | 5 file landing sudah ter-commit di `d342bda`, bukan di commit ini |

### Catatan

Commit ini menutup rangkaian DL-01…DL-16 yang sebelumnya menyatakan "belum di-commit". Penambahan entri ini hanya dokumentasi log; tidak ada perubahan source code, migration, database, config, atau deployment.

---

## DL-2026-11-05-02 — Knowledge Management V2

| Field | Nilai |
|---|---|
| Feature ID | `ENT-KNOW` |
| Tanggal | 5 November 2026 |
| Status | **IMPLEMENTED & VERIFIED** — Admin PASS; Head Office/Management/Project PASS (runtime 4 role, Owner confirmed 9 November 2026 — lihat `DL-2026-11-09-01`); migration APPLIED |
| Commit | belum di-commit (instruksi: no commit/push) |
| Branch | `main` |
| Baseline | `c75d426` |
| Migration | `0015_knowledge_management_v2_fresh` APPLIED di `neondb` |
| Data V1 | di-DROP (Owner accepted risk; 1 test record) |

### Perubahan
- Model V1 → V2: multiple records per project/kategori, form-based CRUD (bukan inline editing), evidence exactly-one, version-based concurrency, permanent delete
- Frontend: `KnowledgeTable` rewrite dengan rowspan grouping, `KnowledgeFormDialog` (modal Add/Edit), `KnowledgeDeleteDialog` (konfirmasi), `KnowledgeManagementPage` (shell)
- API: 6 endpoint V2 + 1 pendukung (`project-options`); hapus 4 endpoint V1
- Database: DROP V1 tables, REBUILD V2 fresh via migration 0015 (single statement batch, no partial state)

### Verifikasi
| Pemeriksaan | Hasil |
|---|---|
| `npx tsc --noEmit` | PASS |
| `npx eslint` | PASS |
| `npm test` | 44/44 PASS |
| `git diff --check` | PASS |
| Migration APPLIED | PASS — 8/8 schema verification |
| API test | 71/73 → fix 2 di E+ → final PASS |
| Concurrency test | 4/4 PASS |
| Regression test | 7/7 PASS (MSL, Org, Program Kerja, Master Project, User, Landing CMS, Sidebar) |
| Runtime browser | PASS (gate Owner) |
| 4 role | PASS — Admin, Head Office, Management, Project (diverifikasi 9 November 2026) |
| Cleanup | PASS — 0 record, 0 test project, users identik, modul lain tidak berubah |

### Known limitations
- Head Office, Management, Project: **PASS** sejak 9 November 2026 (runtime 4 role, Owner confirmed); sebelumnya tidak dapat diuji karena kredensial tidak tersedia dan tidak ada impersonasi pembuatan user
- 4 drift `schema.ts` vs DB dari Sub-Fase M: diperbaiki di Sub-Fase F (termasuk snapshot `0015_snapshot.json`)
- `drizzle.config.ts` tidak membaca `.env.local` otomatis — didokumentasikan di `docs/audit/13_DEPLOYMENT_AND_ENVIRONMENT_GUIDE.md`

### Batasan
- Tidak ada commit/push/deploy
- Tidak menyentuh modul MSL/Org
- Migration 0015 fresh menggantikan 0015/0016/0017 (superseded)
- Data V1 (1 test record) hilang per keputusan Owner

---

## DL-2026-11-05-03 — KM V2 Enhancement (View, PDF, Filter, Search)

| Field | Nilai |
|---|---|
| Feature ID | `ENT-KNOW` (enhancement) |
| Tanggal | 5 November 2026 |
| Status | **IMPLEMENTED & VERIFIED** — Admin runtime PASS (Owner confirmed); HO/Mgmt/Project PASS (runtime 4 role, Owner confirmed 9 November 2026); enhancement 4 fitur terimplementasi |
| Commit | belum di-commit (instruksi: no commit/push) |
| Branch | `main` |
| Baseline | `303ca9b` + enhancement A→D (uncommitted) |

### Perubahan
- F-01: Modal View read-only (`KnowledgeViewDialog`)
- F-02a: PDF per-record (A4 portrait) dari modal View
- F-02b: PDF seluruh tabel (A4 landscape) dari page header, filter aktif tercetak
- F-03: Filter tahun (client-side, dari record ter-muat)
- F-04: Search dropdown proyek (single-select, dari record ter-muat)
- D-KM-ENH-04: Kolom Aksi di KnowledgeTable selalu render (Lihat selalu, Edit kondisional)

### File impacted
- Add: `KnowledgeViewDialog.tsx`, `KnowledgeFilterToolbar.tsx`, `KnowledgeProjectCombobox.tsx`, `knowledgeExportPdf.ts`, `knowledgeExportPdf.test.ts`
- Modify: `KnowledgeTable.tsx`, `types.ts`, `types.test.ts`, `KnowledgeFormDialog.tsx`
- Tidak berubah: API, schema, migration, database, MSL/Org

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npx tsc --noEmit` | PASS | Freebuff |
| `npx eslint` | PASS | Freebuff |
| `npm test` | 60/60 PASS (16 test enhancement baru) | Freebuff |
| `git diff --check` | PASS | Freebuff |
| Runtime Admin 4 fitur enhancement | PASS | **Owner confirmed** |
| Runtime regression Form/Delete/Table | PASS | **Owner confirmed** |
| Runtime PDF View + Download | PASS | **Owner confirmed** |
| 4 role runtime | PASS — Admin, Head Office, Management, Project | **Owner confirmed** (9 November 2026) |
| Cleanup DB | PASS | **Owner confirmed** |

### Catatan sumber runtime
Runtime test dilakukan oleh Owner di browser sendiri. Freebuff tidak dapat menjalankan runtime karena kredensial Admin tidak tersedia untuk Freebuff. Owner mengonfirmasi hasil runtime PASS untuk Sub-Fase B, C, dan D sebelum dokumentasi ini ditulis. Ini sesuai governance §11.3.

### Known limitations
- RBAC 4 role **PASS** sejak 9 November 2026 (Admin, Head Office, Management, Project) — catatan lama "3 role BLOCKED" / follow-up RB-21 ditutup
- File naming collision (dua download detik sama) — konsekuensi requirement, risiko sangat rendah
- jsPDF test smoke PASS di Node; wrapper browser hanya manual test (Owner confirmed)

### Batasan
- Tidak ada commit/push/deploy
- Tidak menyentuh modul MSL/Org
- MSL/Program Kerja exporter TIDAK di-refactor
- Tidak menambah dependency

---

## DL-2026-11-08-01 — MKS P4 Finalization (Sidebar KM, Table UI, Sub-Fase E)

| Field | Nilai |
|---|---|
| Feature ID | `ENT-MKS` |
| Tanggal | 8 November 2026 |
| Status | **IMPLEMENTED & VERIFIED** — static checks PASS; runtime visual tabel dan RBAC 4 role PASS (Owner confirmed 9 November 2026) |
| Commit | belum di-commit (instruksi: no commit/push/deploy) |
| Branch | `main` |
| Baseline | `ea70ba2` + MKS A–D (uncommitted); migration `0016` APPLIED |

### Perubahan
- Sidebar KM: `knowledgeOpen` menjadi `isKnowledgeManagementPath(pathname)` saja (menyimpang dari DL-2026-11-04-15 atas keputusan Owner 8 November 2026). MKS dan KM kini sama-sama route-driven.
- `getInitialSidebarAccordionState(pathname)` tidak lagi menerima parameter role; parameter dihapus agar tidak menyesatkan pembaca.
- Tabel MKS: padding baris `py-3` → `py-2`, header `py-2.5`, chip PIC `py-0.5`, catatan clamp 2 baris, tombol aksi seragam `h-7` + `shrink-0` (↑/↓ menjadi tombol ikon `w-7`), kontainer aksi `whitespace-nowrap`, sel Aksi `align-middle`, baris sub-kategori `bg-blue-50` dengan teks biru (item tetap putih), kolom Aksi 150px → 240px, `min-w` tabel 1080px → 1130px.
- Kolom **No dihapus** dari tabel disiplin (8 → 7 kolom; `colSpan` header/empty state ikut 7) dan dari PDF Summary (`TABLE_HEADERS`, `BASE_COLUMN_WIDTHS`, `summaryPdfCells` tanpa `index`/`no`; lebar kolom lain diskalakan ulang).
- **Summary Report dirombak** mengikuti pola Program Kerja: Disiplin menjadi baris header `colSpan` penuh (navy, teks putih) dengan sub-kategori/item di bawahnya; tabel UI dan PDF menjadi 5 kolom. Helper baru `buildSummaryTree()` (Disiplin → Sub-Kategori → Item, dipakai UI dan PDF) dan `buildSummaryPdfBody()`; Sub-Kategori memakai `rowSpan` di UI dan teks-sekali-di-baris-pertama di PDF, dengan jumlah baris mengikuti hasil filter. Filter client-side tetap.
- **Tabel Disiplin di-merge** seperti Summary: sel Sub-Kategori memakai `rowSpan={items.length + 1}` (`subKategoriRowSpan()`), header menjadi `Sub-Kategori | Item | PIC | Evidence | Catatan | Jumlah | Aksi` (tetap 7 kolom), item memakai kolom Item (kode + nama), `min-w` 1290px. Hanya markup: props `onAdd*/onEdit*/onDelete*/onReorder*`, state, dan API tidak berubah.
- Dokumentasi: laporan `docs/design/MKS_P4_FINALIZATION.md`, koreksi klaim KM di `docs/audit/06`, penanda resolusi di `SIDEBAR_ACCORDION_AUDIT.md`.

### File impacted
- Modify: `DashboardSidebar.tsx`, `DashboardSidebar.test.ts`, `metodeKerjaSidebar.test.ts`, `MetodeKerjaTable.tsx`
- Add: `docs/design/MKS_P4_FINALIZATION.md`
- Tidak berubah: API, service, repository, schema, migration, database, modul MSL/Org

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npx tsc --noEmit` | PASS | Freebuff |
| `npx eslint` (sidebar + folder MKS) | PASS, 0 warning | Freebuff |
| `npm test` | 115/115 PASS (30 suite) | Freebuff |
| `git diff --check` | PASS | Freebuff |
| Migration `0016` | APPLIED sebelum fase ini; tidak dijalankan ulang | Freebuff |
| Runtime visual tabel (Summary + Disiplin merge) | PASS | **Owner confirmed** (9 November 2026) |
| RBAC 4 role (Admin, Head Office, Management, Project) | PASS | **Owner confirmed** (9 November 2026) — lihat `DL-2026-11-09-01` |

### Batasan
- Tidak ada commit/push/deploy/migration
- Tidak ada dependency baru, tidak ada auto-collapse logic
- Kolom Aksi 200px menyimpang dari P3 H.2 (140px) agar toolbar tidak membungkus

---

## DL-2026-11-09-01 — RBAC 4 Roles Verification (MKS & KM V2)

| Field | Nilai |
|---|---|
| Feature ID | `ENT-MKS`, `ENT-KNOW` |
| Tanggal | 9 November 2026 |
| Status | **IMPLEMENTED & VERIFIED** — RBAC 4 role PASS di runtime; tidak ada temuan |
| Commit | belum di-commit (instruksi: no commit/push) |
| Branch | `main` |
| Baseline | `ea70ba2` + MKS P4 (uncommitted), termasuk redesign Summary dan merge Sub-Kategori tabel Disiplin |

### Perubahan
- Verifikasi runtime 4 role oleh Owner untuk Metode Kerja Standar (MKS) dan Knowledge Management V2 (KM V2).
- Tiga role yang sebelumnya **BLOCKED** (Head Office, Management, Project) kini **PASS**; tidak ada perubahan source code, API, database, atau UI pada entri ini (murni dokumentasi).

### Hasil RBAC
| Role | MKS | KM V2 | Cakupan yang diverifikasi |
|---|---|---|---|
| Admin | PASS | PASS | Full CRUD: create, update, delete, reorder (sub-kategori, item, PIC) |
| Head Office | PASS | PASS | CRUD tanpa Delete — tombol Hapus tidak tersedia, API menolak |
| Management | PASS | PASS | Read-only — tanpa tombol mutasi dan tanpa endpoint mutasi |
| Project | PASS | PASS | Read-only — termasuk tidak membuka modul/menu yang tidak diizinkan |

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npx tsc --noEmit` | PASS | Freebuff |
| `npm test` | 122/122 PASS (30 suite) | Freebuff |
| `git diff --check` | PASS | Freebuff |
| Runtime 4 role MKS | PASS | **Owner confirmed** |
| Runtime 4 role KM V2 | PASS | **Owner confirmed** |

### Dampak dokumentasi
- `FEATURE_REGISTER.md`: `ENT-KNOW` dan `ENT-MKS` menjadi **IMPLEMENTED & VERIFIED**; catatan BLOCKED pada bagian RBAC dihapus.
- `CURRENT_PROJECT_STATE.md`: status proyek menjadi **FULLY VERIFIED**; known limitation "3 role BLOCKED" dihapus.
- `DEVELOPMENT_MASTER_LOG.md`: status akhir `DL-2026-11-05-02`, `DL-2026-11-05-03`, dan `DL-2026-11-08-01` diperbarui; fakta historis kapan role diuji tetap dicatat apa adanya.

### Batasan
- Tidak ada commit/push/deploy
- Tidak ada perubahan source code, API, DB, UI, atau dependency

---

## DL-2026-11-09-02 — Calculation Sheet Template V1 (P4 A–D)

| Field | Nilai |
|---|---|
| Feature ID | `ENT-CST` |
| Tanggal | 9 November 2026 |
| Status | **IMPLEMENTED BUT NOT FULLY VERIFIED** — static checks PASS; migration `0017` belum di-apply; runtime API/DB + visual browser pending Owner |
| Commit | belum di-commit (instruksi: no commit/push/deploy) |
| Branch | `main` |
| Baseline | `c053c48` |

### Perubahan
- **Master reference flat**: satu halaman `/dashboard/calculation-sheet-template`, satu tabel inline, tujuh kategori kanonik hardcoded tanpa angka prefix — Arsitektur, Struktur, Infrastruktur, Geoteknik, Green Building, MEEP, Lainnya.
- **Model**: tabel `calculation_sheet_templates` dengan kategori, kode, nama, satu PIC Head Office, URL evidence opsional, dan catatan opsional. Unique kode per kategori; tanpa upload, reorder, PDF, atau optimistic concurrency.
- **API**: 5 method — `GET` list flat, `POST` create (201), `PUT`/`DELETE` per id, `GET pic-options` (Manage-only). `kategori` hanya pada create dan ditolak strict pada update; semua respons `Cache-Control: no-store`.
- **UI**: 7 `<tbody>` dengan header kategori `colSpan={6}` + anchor id, inline edit satu baris pada satu waktu, create draft per kategori, error validasi di bawah baris, PIC `<select>` dari `pic-options`, dan pesan sukses/gagal.
- **Sidebar**: menu top-level accordion "Calculation Sheet Template" dengan tujuh submenu anchor (`#arsitektur` … `#lainnya`); submenu aktif mengikuti hash, bukan hanya pathname. Management/Project tetap melihat menu dan tabel dalam mode baca.
- **RBAC**: `CALCULATION_SHEET_VIEW` untuk Admin, Head Office, Management, Project; `CALCULATION_SHEET_MANAGE` hanya Admin dan Head Office (termasuk delete).

### File impacted
- Add: `src/lib/calculation-sheet-template/{constants,schema,repository,service,cst-draft}.ts` + `{schema,service,cst-draft}.test.ts`; `src/app/api/calculation-sheet-template/{route,_helpers}.ts`, `{route,_helpers}.test.ts`, `[id]/route.ts`, `pic-options/route.ts`; `src/components/dashboard/calculation-sheet-template/{CalculationSheetTemplatePage,CstTable}.tsx`; `src/app/dashboard/calculation-sheet-template/{page,layout}.tsx`; `src/components/dashboard/calculationSheetSidebar.test.ts`; `drizzle/0017_calculation_sheet_templates.sql`; `drizzle/meta/0017_snapshot.json`; `docs/design/CST_P2_AUDIT.md`; `docs/design/CST_P3_TECHNICAL_DESIGN.md`
- Modify: `src/lib/pg/schema.ts`, `src/lib/auth/permissions.ts`, `drizzle/meta/_journal.json`, `src/components/dashboard/DashboardSidebar.tsx`, dokumen `docs/development/{DEVELOPMENT_MASTER_LOG,FEATURE_REGISTER,CURRENT_PROJECT_STATE}.md`, `docs/audit/{05_API_DOCUMENTATION,06_AUTHENTICATION_AND_AUTHORIZATION,07_MODULE_AND_FEATURE_INVENTORY}.md`
- Tidak berubah: frontend modul lain, API/service modul lain, serta migration yang sudah APPLIED (`0015`, `0016`)

### Verifikasi
| Pemeriksaan | Hasil | Sumber |
|---|---|---|
| `npx tsc --noEmit` | PASS | Freebuff |
| `npx eslint` (CST lib/API/UI + Sidebar) | PASS, 0 warning | Freebuff |
| `npm test` | **174/174 PASS** (45 suite; 155 sebelum CST + 19 test CST) | Freebuff |
| `git diff --check` | PASS | Freebuff |
| Migrasi `0017` | **BELUM dijalankan** — file dibuat, snapshot sinkron, journal file 18 entry; journal database masih 17 entry | Freebuff |
| Uji runtime API/DB + browser | **NOT RUN** — menunggu migration dan runtime test Owner | — |

### Batasan
- Tidak ada commit/push/deploy
- Tidak ada migration yang dijalankan; `psql` tidak tersedia di environment ini
- Runtime 4 role, inline CRUD, dan anchor scroll belum diuji terhadap database/browser nyata; status keseluruhan tetap `IMPLEMENTED BUT NOT FULLY VERIFIED` sampai Owner menyelesaikan runtime test
- Verifikasi UI bersifat statis + unit test (repo tanpa jsdom)
