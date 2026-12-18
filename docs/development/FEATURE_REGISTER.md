# FEATURE REGISTER — BDWIKA / WIBEX

Register fitur dan perubahan perilaku yang dikelola melalui alur audit → approval → implementasi.
Status memakai: `COMPLETE AND VERIFIED` · `IMPLEMENTED BUT NOT FULLY VERIFIED` · `PARTIALLY IMPLEMENTED` · `NOT STARTED` · `PLACEHOLDER` · `UNKNOWN`.

> **Revisi terakhir:** 18 Desember 2026 — Monitoring BIM (iframe Google Sheets) + filter tahun proyek di Engineering Database + sinkronisasi 3 dokumen governance (P8 Akumulatif); angka test terkini **422/422 PASS, 85 suite, 69 file** (HEAD `e779eee`, sudah di-push; Monitoring di `a2890d1`, filter tahun di `e779eee`).

## 1. Ringkasan

| Feature ID | Nama | Area | Status | Commit |
|---|---|---|---|---|
| `LP-NAV-001` | Navbar landing: tautan section + SUSTAINABILITY (tab baru) | Landing | COMPLETE AND VERIFIED | `84e0a90` |
| `LP-NAV-002` | **WIBEX Portal membuka `/login` di tab baru** | Landing | **IMPLEMENTED BUT NOT FULLY VERIFIED** | belum di-commit |
| `LP-CLIENTS-001` | Kartu Our Client dapat diklik + sanitizer URL | Landing | IMPLEMENTED BUT NOT FULLY VERIFIED | belum di-commit (perubahan lama) |
| `LP-SOCIAL-001` | Media Sosial: tautan Instagram tab baru | Landing | COMPLETE AND VERIFIED | `84e0a90` |
| `CMS-HERO` | Hero CMS | CMS | COMPLETE AND VERIFIED | — |
| `CMS-PROJECT` | Our Project CMS + modal detail | CMS | COMPLETE AND VERIFIED | `84e0a90` |
| `CMS-GREEN` | **Green Building CMS** (MongoDB) + kartu landing; revisi 15 Desember 2026: opsi level `Pratama`, `Madya`, `Utama` ditambahkan di belakang opsi lama (`Platinum`, `Gold`, `Silver`, `Certified`) dan default form create disamakan dengan Zod menjadi `Certified` (`DEFAULT_LEVEL_OPTION`); landing menampilkan badge level di bawah nama proyek hanya bila level tidak kosong (`src/lib/green-buildings/landing-mapper.ts` + `GreenBuilding.tsx`); preview CMS menampilkan baris `Level: ...` (`CertificatePreview` prop `level`, diteruskan dari halaman edit); `level` tetap string bebas di Zod/Mongo sehingga nilai baru otomatis valid; tanpa migration, tanpa perubahan API/schema/RBAC | CMS | IMPLEMENTED (data publik 0 item) — revisi level 15 Desember 2026 static checks + build PASS (angka saat pass 427/427, 92 suite; angka terkini 397/397, 82 suite); **revisi menunggu verifikasi visual/runtime Vercel Owner (masuk TD-03)**. Lihat `DL-2026-12-15-07` | `a40bf58` (Owner, 15 Des 2026) |
| `CMS-SOCIAL` | Media Sosial CMS | CMS | COMPLETE AND VERIFIED | — |
| `CMS-CLIENT` | Our Client CMS | CMS | COMPLETE AND VERIFIED | — |
| `ENT-AUTH` | Login NIP + sesi + lockout | Enterprise | COMPLETE AND VERIFIED | — |
| `ENT-USER` | User control + RBAC | Enterprise | COMPLETE AND VERIFIED | — |
| `ENT-PROKER` | Program Kerja + summary + PDF | Enterprise | COMPLETE AND VERIFIED | — |
| `ENT-TEMPLATE` | **Template & Form** (dokumen privat); revisi 15 Desember 2026: search nama (`q` opsional server-side, hanya kolom `name`, debounce 300 ms, tombol Reset, empty state "Tidak ada hasil."); tanpa migration, tanpa pagination, sidebar/RBAC tidak berubah | Enterprise | **COMPLETE AND VERIFIED** — revisi search nama static checks + build PASS (angka saat pass 419/419, 90 suite; angka terkini 397/397, 82 suite); **search menunggu verifikasi visual/runtime Vercel Owner (masuk TD-03)**. Lihat `DL-2026-12-15-06` | `a40bf58` (Owner, 15 Des 2026) |
| `ENT-MASTER` | **Master Project** — direktori proyek kanonik; revisi 15 Desember 2026: kolom `status` (`finish` / `on_progress`, default `finish`), `year` diperketat 2000–2100, filter Tahun + Status di daftar, field Status di form | Enterprise | **COMPLETE AND VERIFIED** — revisi status/filter (Sub-fase 1 backend + Sub-fase 2 UI) static checks + build PASS (angka saat pass 419/419, 90 suite; angka terkini 397/397, 82 suite); migration `0034_master_project_status` APPLIED di lokal (laporan Owner, 15 Desember 2026; status produksi perlu verifikasi); **revisi menunggu verifikasi visual/runtime Vercel Owner (masuk TD-03)**. Lihat `DL-2026-12-15-02` | `a40bf58` (Owner, 15 Des 2026) |
| `ENT-ENGDB` | Engineering Databases (6 kategori + summary); **Monitoring BIM (iframe Google Sheets)** — tombol "Monitoring" (ikon monitor SVG, `bg-secondary hover:bg-primary`) di header halaman kategori BIM saja, di kiri tombol "Tambah BIM", untuk semua viewer (termasuk Management tanpa Tambah); halaman `/dashboard/engineering-database/bim/monitoring` (server component) berisi badge "Core Enterprise • Engineering Databases • BIM", `<h1>Monitoring BIM</h1>`, tombol Kembali → `/dashboard/engineering-database/bim`, tombol "Buka di Google Sheets" (tab baru), iframe `h-[80vh] w-full` `title="Monitoring BIM"` `loading="lazy"` `referrerPolicy="strict-origin-when-cross-origin"` tanpa sandbox, dan teks fallback "Bila data tidak tampil, buka di Google Sheets." + link; URL di konstanta tunggal `BIM_MONITORING_URL` (`src/lib/engineering-database/monitoring.ts`; domain `docs.google.com`, publish-to-web pubhtml `gid=711672352&single=true`) | Enterprise | **COMPLETE AND VERIFIED** (inti Engineering Databases); **fitur Monitoring BIM: IMPLEMENTED BUT NOT FULLY VERIFIED** — reuse permission `ENGINEERING_DATABASE_VIEW` (4 role), guard halaman mewarisi layout Engineering Database (`canViewEngineeringDatabase`; tanpa layout baru), tanpa permission baru, tanpa migration, tanpa perubahan sidebar, tanpa backend/API/DB; test baru `src/components/dashboard/engineeringDatabaseMonitoring.test.ts` (4 test); static checks + build PASS (route terbentuk); test terkini **422/422 PASS, 85 suite, 69 file**; dependensi Google Sheets "Publish to web" (data publik, cache/update non-real-time); tautan pubhtml saat ini menampilkan error Google "data melebihi batas kanvas publish" → **perlu re-publish sheet oleh Owner sebelum UAT**; bila CSP diaktifkan nanti perlu `frame-src https://docs.google.com`; **verifikasi visual pasca-login belum dijalankan (TD-03)**. **Filter tahun proyek (18 Des 2026, sudah di-commit `e779eee`, di-push):** sumber `master_projects.year` via join existing (FK `project_id`, tanpa migration/kolom baru di entries), semua 6 kategori halaman `/dashboard/engineering-database/[category]` (bukan summary/msl); param `project_year` opsional (int 2000–2100, konvensi PDOC), AND dengan `category` + `q`; response GET list `{ data, meta: { available_years } }` (additive; tahun di-scope kategori, desc); dropdown "Tahun" (opsi "Semua tahun" + daftar dari meta) + tombol Reset di baris filter + empty state "Tidak ada proyek yang cocok dengan filter." saat filter aktif; schema list tetap non-strict; DTO item dan kolom tabel tidak berubah; tanpa permission baru (reuse `ENGINEERING_DATABASE_VIEW`), sidebar tidak berubah; test baru `src/lib/engineering-database/schema.test.ts` (8 test), test Monitoring tetap PASS; **verifikasi visual pasca-login belum dijalankan (TD-03)**. Lihat `DL-2026-12-18-02`; `DL-2026-12-18-01` | inti: `—`; Monitoring BIM di `a2890d1`; filter tahun di `e779eee` |
| `ENT-MSL` | MSL Engineering (protected) | Enterprise | COMPLETE AND VERIFIED | — |
| `ENT-ORG` | Struktur Organisasi (protected) | Enterprise | COMPLETE AND VERIFIED | — |
| `ENT-KNOW` | **Knowledge Management V2** (Lesson Learn, Best Practice / KI KM, VA/VE) | Enterprise | **IMPLEMENTED & VERIFIED** — V1→V2 via drop+rebuild; `0015_knowledge_management_v2_fresh` APPLIED 2026-11-05; RBAC 4 role PASS (Admin, Head Office, Management, Project — Owner confirmed 2026-11-09). Enhancement 2026-11-05: View modal, PDF (tabel + per-record), filter tahun, search proyek. Lihat DL-2026-11-05-03, DL-2026-11-09-01 | belum di-commit |
| `ENT-MKS` | **Metode Kerja Standar** (summary + 6 disiplin A–F, PIC multi, reorder, PDF) | Enterprise | **IMPLEMENTED & VERIFIED** — `0016_metode_kerja_standar` APPLIED; static checks PASS (122/122); runtime fitur, UI tabel (Summary grouping + merge Sub-Kategori) PASS; RBAC 4 role PASS (Owner confirmed 2026-11-09). Lihat `DL-2026-11-08-01`, `DL-2026-11-09-01` | belum di-commit |
| `ENT-CST` | **Calculation Sheet Template V1** (master reference flat, 7 kategori, inline editing, PIC Head Office); sejak 15 Desember 2026 dinonaktifkan sementara via comment | Enterprise | **DINONAKTIFKAN SEMENTARA (comment)** — 15 Desember 2026: seluruh 21 file CST di-comment + stub `notFound()`/404 agar build valid; route/page tidak dapat diakses; sidebar tidak menampilkan accordion CST; test CST di-comment (saat penonaktifan 377/377 PASS, 78 suite; turun dari 427/92; angka terkini 397/397, 82 suite); tabel `calculation_sheet_templates` dan data DB tetap; permission tetap; uncomment untuk restore. Riwayat: `IMPLEMENTED & VERIFIED` — `0017_calculation_sheet_templates` **APPLIED**; static checks PASS (233/233 total; suite CST PASS); runtime browser 4 role PASS (Owner-confirmed 10 November 2026): 7 kategori + header `colSpan` + sidebar, inline Create/Edit/Delete, URL invalid ditolak, duplikasi kode ditolak; Admin & Head Office manage, Management & Project read-only. Lihat `DL-2026-12-15-09`; `DL-2026-11-10-04`; `DL-2026-11-09-02` historis | `5636113` (implementasi awal); penonaktifan sementara di `a40bf58` (Owner, 15 Des 2026) |
| `ENT-PDOC` | **Project Documentation V1 + Monthly Delta** (rekap bulanan, filter tahun/bulan, summary 12 bulan, audit per minggu, inline editing, search, PDF); revisi 15 Desember 2026: filter `project_year` + `project_status` di Rekap & Summary, badge status proyek, respons `project_status` + `project_available_years` (additive; `available_years` lama tetap tahun dokumentasi), Export PDF ikut filter | Enterprise | **IMPLEMENTED & VERIFIED** — runtime browser 4 role PASS (Owner-confirmed 10 November 2026); **0018 + 0019 APPLIED**; static checks PASS (233/233, 59 suite; 58 test PDOC di 6 file); rekap/inline/audit/Summary/PDF/filter/accordion PASS; Management read-only, Admin/Head Office/Project manage. Revisi filter/badge static checks + build PASS (angka saat pass 419/419, 90 suite; angka terkini 397/397, 82 suite); **revisi menunggu verifikasi visual/runtime Vercel Owner (masuk TD-03)**. Lihat `DL-2026-11-10-03`; `DL-2026-12-15-03`; `DL-2026-11-10-02` historis | `a7527e1`; docs `062f8d4`; revisi di `a40bf58` (Owner, 15 Des 2026) |
| `ENT-BERKAS` | **Berkas** — Ajukan & Verifikasi PDF: Sprint 2 Reject/Revisi, pagination/search, orphan blob cleanup, server-side page count, preview watermark, info pengunggah, cover garis merah + footer WIKA, notifikasi Sidebar, TTD penyusun + 2 validator, kode seri, viewer canvas, watermark NIP, delete Admin, Final Polish | Enterprise | **IMPLEMENTED & VERIFIED (Production-Ready)** — Sprint 1 runtime Vercel PASS (Owner-confirmed 10 November 2026); Audit Readiness + Final Polish PASS (256/256, 61 suite); **seluruh temuan Audit High & Medium telah diselesaikan** (index GIN trigram judul/kode_seri, validasi decodability TTD, cleanup orphan blob create, dead code, PDF.js fonts); migration `0020`–`0024` **APPLIED**, termasuk `0024_berkas_search_index`. Lihat `DL-2026-11-12-05`; `DL-2026-11-12-03`; `DL-2026-11-10-07`; `DL-2026-11-10-06` historis | `1668685`; `0805776`; Final Polish sudah di-commit sebelum `eb77e1c` |
| `ENT-DASHBOARD` | **Dashboard Welcoming** — sapaan, 4 statistik, Action Center, Quick Links, Activity Feed | Enterprise | **IMPLEMENTED & VERIFIED** — commit `eb77e1c` sudah di-push ke Vercel; migration `0025_activity_logs` **APPLIED**; `activity_logs` + `logActivity` terintegrasi ke Berkas, Master Project, dan PDOC; `getDashboardData` role-scoped; UI `/dashboard`; static checks PASS (256/256, 61 suite). Lihat `DL-2026-11-12-06` | `eb77e1c` |
| `ENT-SASAA` | **Dashboard SASAA & Kelola Foto** — agregator MSL/Engineering Database/PDOC/KM, carousel empat foto, empat widget, upload foto Admin | Enterprise | **IMPLEMENTED BUT NOT FULLY VERIFIED** — `0026_project_photos` **APPLIED**; aggregator API, UI SASAA, carousel, empat widget, dan Kelola Foto Admin selesai; security patch Next.js `16.4.6` / React `19.3.1`; build PASS 98 routes; visual Vercel belum dicek. Lihat `DL-2026-11-12-07` | `bb7228f`; security patch belum di-commit |
| `ENT-REGULATION` | **Standard & Regulation** — lima submenu; 3 aktif (`prosedur_wika`, `peraturan_pemerintah` berlabel tampilan **"Regulasi"**, `lainnya`), 2 nonaktif sementara via comment (`sni`, `standar_internasional`); tabel berjenjang Sub-Kategori → Dokumen, dokumen bersumber **File (upload privat PDF/Word/Excel/ZIP maks 20 MB) atau Link (URL)**, CRUD, download, dan RBAC | Enterprise | **IMPLEMENTED BUT NOT FULLY VERIFIED — SEBAGIAN AKTIF / SEBAGIAN DINONAKTIFKAN SEMENTARA (2 submenu, comment, 15 Desember 2026)** — Reaktivasi 15 Desember 2026: `peraturan_pemerintah` di-uncomment di `REGULATION_DISCIPLINES`, `REGULATION_DISIPLIN_DESCRIPTIONS`, `REGULATION_MENU_LABELS`; label tampilan menjadi "Regulasi"; key `peraturan_pemerintah` dan slug `/dashboard/regulation/peraturan-pemerintah` TETAP; `sni` dan `standar_internasional` tetap nonaktif via comment; DB/CHECK/permission tidak berubah (`DL-2026-12-15-10`). Dokumen dapat bersumber **Link (URL)** secara additive: migration `0036_regulation_document_link` (**APPLIED di lokal**, konfirmasi Owner 16 Desember 2026; status produksi perlu verifikasi; 4 `DROP NOT NULL` kolom file, tambah `source_type` + `link_url` nullable, 3 CHECK baru, CHECK lama tidak diubah); baris lama `source_type NULL` dianggap upload; validasi link `http(s)://` maks 2000; DTO tambah `source_type` + `link_url`; dialog toggle File/Link; tabel: link → badge LINK + "Buka link ↗" tanpa Preview/Unduh, file → Preview + Unduh + watermark NIP existing (tidak diubah); tanpa permission baru; tanpa normalisasi data lama; `GET /api/regulation/document/<id-link>/file` → 404 (`DL-2026-12-15-11`). Riwayat: backend/database/UI selesai; `REGULATION_VIEW` untuk empat role dan `REGULATION_MANAGE` untuk Admin/Head Office; migration `0027_standard_regulation` **APPLIED**; static checks + build PASS (angka saat pass akhir 410/410, 83 suite); **fix K (17 Des 2026, sudah di `6a0667a`)**: tombol Simpan tidak lagi disabled di mode Tambah + sumber Link (`submitDisabled = busy || (needsFile && pendingFile === null)`; `needsFile = formSourceType === "upload" && (!editing || record?.source_type === "link" || record?.file_name === null)`), label Link mode create "Simpan", tanpa perubahan Zod/service/API/DB; catatan perbaikan preview dokumen (L) berlaku untuk preview dokumen Regulation lihat detail §7 — Word/Excel/PPT > 5 MB hingga 50 MB, `.ppt` legacy "Preview tidak tersedia", aset WASM/ICC PDF.js, watermark NIP existing tidak diubah; visual Vercel, upload nyata, alur link, fix tombol Simpan, dan reaktivasi label menunggu verifikasi visual Owner (masuk TD-03); verifikasi visual belum ada. Lihat `DL-2026-12-17-01`; `DL-2026-12-17-02`; `DL-2026-12-15-10`; `DL-2026-12-15-11`; `DL-2026-12-15-09`; `DL-2026-11-16-01` | `d688472` (implementasi awal); perubahan 15 Des 2026 di `a40bf58` (Owner) |
| `ENT-GREEN-ESG` | **Database Green Building & ESG — Sertifikasi Green Building** — tabel `project_green_certificates`, CHECK komposit Lembaga/Level, dokumentasi URL, API list/create/update/delete + project-options, filter tahun, search nama proyek, dan UI tabel/form dengan level dinamis | Enterprise | **IMPLEMENTED BUT NOT FULLY VERIFIED** — migration `0028_project_green_certificates` **APPLIED**; backend/database/UI selesai; `GREEN_BUILDING_ESG_VIEW` untuk empat role dan `GREEN_BUILDING_ESG_MANAGE` untuk Admin/Head Office; static checks PASS (286/286, 70 suite); visual Vercel belum dicek Owner. Lihat `DL-2026-11-18-01` | `a6cbe60` |
| `ENT-ESG` (alias `ENT-GREEN-ESG-ASSESS`) | **Database Green Building & ESG — Penilaian ESG** — tabel `project_esg_assessments` dengan 12 kolom status bulan, `UNIQUE(project_id, year)`, `year` snapshot Master Project, dokumentasi URL, API list/create/update/delete + PATCH satu bulan, filter tahun, search nama proyek, dan UI grid 12 bulan dengan `<select>` native per sel (optimistic update + rollback) | Enterprise | **IMPLEMENTED BUT NOT FULLY VERIFIED** — migration `0029_project_esg_assessments` **APPLIED** 18 November 2026 (dikonfirmasi `05898d5`); backend/database/UI selesai; `GREEN_BUILDING_ESG_VIEW` untuk empat role dan `GREEN_BUILDING_ESG_MANAGE` untuk Admin/Head Office (permission dipakai ulang, tanpa permission baru); static checks PASS (286/286, 70 suite); visual Vercel belum dicek Owner. **Revisi N (17 Desember 2026, belum di-commit):** tambah status **"BAST 1"** (nilai persis, kapital satu spasi) warna hitam `border-black bg-black text-white`; Complete (hijau) dan Half (kuning) tidak diubah; `ESG_MONTH_STATUSES = ["Complete", "Half", "BAST 1"]`; 12 CHECK `pea_month_N_status_check` → `in ('Complete','Half','BAST 1')` via migration `0039_esg_bast1_status` (**BELUM APPLIED**; 12 DROP + 12 ADD); `toMonthCell` + `isEsgMonthCell` izinkan "BAST 1"; counter `completed_months`/`half_months` tetap (BAST 1 tidak dihitung, tidak ada `bast_1_months`); tidak ada filter status; `EsgFormDialog` tidak diubah; **SASAA tidak diubah** (BAST 1 fallback abu-abu di `MonthlyBarChart`, tidak dihitung di `EsgChart`, tidak error); test baru `src/lib/esg-assessment/schema.test.ts` (3 test); test terkini **410/410 PASS, 83 suite, 67 file**; **verifikasi visual belum ada (TD-03)**. Lihat `DL-2026-12-17-04`; `DL-2026-11-18-02` | `a6cbe60`; status BAST 1 belum di-commit (HEAD `6a0667a`) |
| `ENT-BLC` | **Building Learning Center (BLC)** — accordion Core Enterprise dengan tiga submenu (Sharing Session, Training, **Informasi**) + Admin Control; card grid 24 item dengan filter kategori dan search judul; detail sharing dengan iframe video 16:9 dan lampiran privat; kartu training/informasi membuka tautan eksternal; namespace CMS `cms/learning/` dan cleanup upload orphan | Enterprise | **IMPLEMENTED BUT NOT FULLY VERIFIED** — migration `0030_building_learning_center` **APPLIED**; backend Sub-fase 1 + 2 dan seluruh UI selesai; `LEARNING_VIEW` untuk empat role dan `LEARNING_MANAGE` untuk Admin/Head Office. Revisi 15 Desember 2026: rename **label tampilan** "Certificate" → "Informasi" di sidebar (`learningMenu`), halaman `/dashboard/learning/certificate` (judul + empty message), tab admin, label tipe (`LEARNING_TYPE_LABELS`), form (opsi, validasi, teks bantuan), dan test sidebar; key internal `certificate`, slug `/dashboard/learning/certificate`, enum DB, nama file/komponen TETAP; kata "sertifikat" (Indonesia) tetap; Certificate Green Building tidak disentuh; tanpa perubahan API/DB/permission; static checks + build PASS (angka terkini 397/397, 82 suite); **rename menunggu verifikasi visual/runtime Vercel Owner (masuk TD-03)**. Riwayat: static checks awal PASS (299/299, 72 suite); runtime browser, alur upload Blob nyata, dan visual Vercel belum dicek Owner. Lihat `DL-2026-12-15-12`; `DL-2026-11-24-01`; desain `docs/design/BLC_P3_DESIGN.md` | `b833ca7`; rename di `a40bf58` (Owner, 15 Des 2026) |
| `ENT-PROJECT-ARCHIVE` | **Project Archive** — accordion Core Enterprise dengan 2 submenu: Archive (read-only, semua role `PROJECT_ARCHIVE_VIEW`) dan Control Archive (CRUD, Admin & Head Office via `PROJECT_ARCHIVE_MANAGE`); grid kartu dengan filter nama + tahun dan pagination 24 item; tabel admin + modal tambah/edit/hapus; input `name`, `year` (2000–2100), `drive_url` Google Drive; API `GET`/`POST /api/project-archives` dan `PATCH`/`DELETE /api/project-archives/[id]` | Enterprise | **IMPLEMENTED BUT NOT FULLY VERIFIED** — migration `0033_project_archives` (file + snapshot + journal ada; **APPLIED di lokal**, laporan Owner 15 Desember 2026; status produksi perlu verifikasi); Sub-fase 1 backend + Sub-fase 2 UI/sidebar selesai; static checks PASS (377/377, 79 suite; build PASS); visual + CRUD runtime Vercel 4 role belum dicek Owner (masuk TD-03); implementasi 15 Desember 2026. Lihat `DL-2026-12-15-01` | belum di-commit |
| `ENT-PROJECT-GALLERY` | **Gallery Project** — submenu baru PDOC (`/dashboard/project-documentation/gallery`, item sidebar setelah Summary Report); tabel independen `project_gallery` (nama proyek input manual + link `https://`); CRUD Admin & Head Office via `PROJECT_GALLERY_MANAGE`, baca reuse `DOCUMENTATION_VIEW`; API `GET`/`POST /api/project-gallery` dan `PATCH`/`DELETE /api/project-gallery/[id]`; tabel sederhana tanpa pagination, search nama `q` opsional, modal Tambah/Edit/Hapus | Enterprise | **IMPLEMENTED BUT NOT FULLY VERIFIED** — migration `0035_project_gallery` (file + snapshot + journal ada; **APPLIED di lokal**, laporan Owner 15 Desember 2026; status produksi perlu verifikasi); Sub-fase 1 backend + Sub-fase 2 UI/sidebar selesai; static checks + build PASS (angka saat pass 419/419, 90 suite; angka terkini 397/397, 82 suite; route `/dashboard/project-documentation/gallery` terbentuk); visual/runtime Vercel 4 role belum dicek Owner (masuk TD-03); implementasi 15 Desember 2026. Lihat `DL-2026-12-15-04` | `a40bf58` (Owner, 15 Des 2026) |
| `ENT-STAKEHOLDER` | **Stakeholder** — modul Core Enterprise baru standalone (tanpa FK Master Project): tabel `stakeholder` (`name` unik case-insensitive maks 200, `type` enum `Tenaga Ahli`/`Konsultan`/`BIM Modeller`, `kategori` nullable di DB/wajib di form — 5 nilai: Struktur, MEP, Arsitektur, Geotech, Other, `kategori_lain` nullable/wajib saat Other maks 200, `contact_person` maks 5000, `portfolio_url` `http(s)://` maks 2000, audit); permission baru `STAKEHOLDER_VIEW` (Admin, Head Office, Management, Project) + `STAKEHOLDER_MANAGE` (non-admin Head Office; Admin via super-application rule); CRUD via halaman terpisah `/dashboard/stakeholder/new` dan `/dashboard/stakeholder/[id]/edit` (pola Template & Form) + hapus via `window.confirm`; search debounce 300 ms + pagination 10/halaman urutan `asc(name), asc(id)`; filter `kategori` + `jenis` (= field API `type`) server-side AND dengan `q`, Reset mengosongkan semua + `setPage(1)`; urutan kolom No | Nama | Kategori | Jenis | Contact Person | Portofolio | Aksi; Contact Person textarea multi-baris (`min-h-24`, `resize-y`, newline internal dipertahankan); sidebar item tunggal "Stakeholder" setelah Template & Form dengan ikon single user; API `GET`/`POST /api/stakeholder` + `GET`/`PATCH`/`DELETE /api/stakeholder/[id]` | Enterprise | **IMPLEMENTED BUT NOT FULLY VERIFIED** — migration `0037_stakeholder` + `0038_stakeholder_kategori` (file + snapshot + journal idx 37/38 ada; **APPLIED di lokal**, konfirmasi Owner 16 Desember 2026; status produksi belum dikonfirmasi); **revisi M (17 Des 2026, sudah di `6a0667a`)**: kategori + `kategori_lain` (data lama `kategori NULL` tidak di-backfill, tampil "—" polos tanpa badge; saat edit wajib pilih kategori placeholder "Pilih kategori"), badge Kategori (Struktur indigo, MEP amber, Arsitektur rose, Geotech teal, Other slate; fallback slate; Other menampilkan `kategori_lain`), opsi Other di dropdown "Other (isi kategori lainnya)", input "Kategori lainnya" hanya saat Other, PATCH full; contact 500 → 5000; migration `0038` = `ADD COLUMN kategori` + `kategori_lain` nullable + 3 CHECK baru + `DROP/ADD CHECK` contact 1–5000; test schema baru (kategori wajib, 5 nilai valid, Other wajib `kategori_lain`, non-Other menolak `kategori_lain`, contact 5000 + newline, filter query; test contact 501→5001); static checks + build PASS (test terkini **410/410 PASS, 83 suite, 67 file**); **verifikasi visual/runtime pasca-login belum ada (TD-03)**. Lihat `DL-2026-12-17-03`; `DL-2026-12-16-01` | `6a0667a` (modul awal + revisi M, Owner) |
| `ENT-WIBEX-HELP` | **Wibex Help Assistant** — robot animasi mengambang di `/dashboard`, cloud bantuan dinamis dari tabel `technical_help_links`, Admin CRUD Modal lewat Ikon Obeng, dan Hide Toggle yang tersimpan di `localStorage` | Enterprise | **IMPLEMENTED & VERIFIED** — migration `0032_technical_help_links` **APPLIED**; RBAC `TECHNICAL_HELP_VIEW` (empat role) dan `TECHNICAL_HELP_MANAGE` (**Admin-only** via super-application rule; array non-Admin `[]`); API GET/POST/PATCH/DELETE; data dibaca server-side di `app/dashboard/layout.tsx`; animasi `animate-float` dengan `prefers-reduced-motion`; hide/restore lewat key `wibex_help_hidden`; static checks PASS. Lihat `DL-2026-12-11-01` | belum di-commit |
| `GOV-WIBEX-001` | **WIBEX Development Governance** — standar organization-wide | Governance | **COMPLETE AND VERIFIED** — **APPROVED & EFFECTIVE**; Approved by Owner 10 November 2026; workflow operasional turunan resmi; tidak ada perubahan source/DB | belum di-commit |

## 2. Detail `LP-NAV-002` — WIBEX Portal New Tab Behavior

**Latar belakang.** Tombol WIBEX Portal di navbar landing membuka `/login` di tab yang sama sehingga pengguna meninggalkan landing page. Tombol SUSTAINABILITY di komponen yang sama sudah membuka tab baru. Perilaku disamakan.

**File yang diubah.** `src/components/landing/Navbar.tsx` — satu elemen `<Link href="/login">` pada CTA kanan header (+2 baris).

**Perubahan.**
- `target="_blank"` → dokumen tujuan dibuka di tab baru.
- `rel="noopener noreferrer"` → menutup akses `window.opener` dan konsisten dengan tautan eksternal lain di komponen ini.

**Yang tidak berubah.** Komponen tetap Next.js `Link`; URL tetap `/login`; className, ukuran, warna, posisi, ikon, dan teks tidak berubah; tombol SUSTAINABILITY tidak disentuh; alur autentikasi, API, database, storage, dan konfigurasi tidak berubah.

**Alasan teknis.** `next/dist/client/app-dir/link.js` (baris 45–56) memperlakukan `target` selain `_self` sebagai navigasi browser, bukan `router.push`. Karena itu dua atribut cukup tanpa mengganti komponen atau menambah handler.

**Hasil verifikasi.**
- TypeScript `npx tsc --noEmit` → exit 0 (PASS).
- ESLint `npx eslint src/components/landing/Navbar.tsx` → exit 0 (PASS).
- `git diff --check` → exit 0 (PASS).
- Diff hanya menambah dua baris pada elemen Portal.
- Browser: klik Portal tidak menavigasi tab landing (tetap `/`); markup ter-render `target="_blank"` + `rel="noopener noreferrer"`; SUSTAINABILITY tetap sama; mobile 390×844 tidak berubah.
- Keterbatasan: tab baru tidak muncul pada daftar tab terkelola tooling, sehingga isi `/login` di tab baru belum diamati langsung.

**Status.** `IMPLEMENTED BUT NOT FULLY VERIFIED` — kode & tooling hijau, konfirmasi visual tab baru menunggu pemeriksaan manual.

**Commit.** Belum di-commit (instruksi task: no commit/push).

## 3. Detail `ENT-KNOW` — Knowledge Management (V1 → V2)

> **V2 (5 November 2026).** Model V1 digantikan **drop+rebuild**: multiple records per project/kategori, form modal Add/Edit, evidence exactly-one, optimistic concurrency berbasis `version` integer, dan permanent delete. `0015_knowledge_management_v2_fresh` **APPLIED** di `neondb`; journal 16 entry. Seluruh rincian V1 di bawah ditandai **SUPERSEDED** dan dipertahankan sebagai sejarah. V1.1: **SUPERSEDED by V2** — lihat `DL-2026-11-05-02` (commit V1 `c75d426` tercatat di `DL-2026-11-05-01`).
>
> **Status V2.** `IMPLEMENTED & VERIFIED` — API 71/73 lalu dua temuan diperbaiki di E+ (updated_by null saat create, pesan validasi spesifik); concurrency 4/4 PASS; regresi 7/7 PASS; runtime browser Admin PASS (gate Owner); RBAC 4 role PASS (Admin, Head Office, Management, Project — Owner confirmed 9 November 2026, `DL-2026-11-09-01`).

### Enhancement 2026-11-05 (P4) — View, PDF, Filter, Search

**Status.** `IMPLEMENTED & VERIFIED` — empat fitur enhancement terimplementasi; runtime Admin PASS; RBAC 4 role PASS (**Owner confirmed** 9 November 2026). Detail: `DL-2026-11-05-03`, `DL-2026-11-09-01`.

**Perubahan.**
- F-01: modal View read-only (`KnowledgeViewDialog`) dengan focus trap, Escape/backdrop, dan data dari record yang sudah dimuat (tanpa fetch baru).
- F-02a: PDF per-record A4 portrait dari modal View.
- F-02b: PDF seluruh tabel A4 landscape dari header page; hanya record yang lolos filter yang dicetak.
- F-03: filter tahun client-side dari record ter-muat.
- F-04: search dropdown proyek single-select dari record ter-muat (bukan `project-options`, yang Manage-only dan dibatasi 50).
- D-KM-ENH-04: kolom Aksi selalu render; **Lihat** untuk semua role, **Edit** hanya Manage.

**File.** Add `KnowledgeViewDialog.tsx`, `KnowledgeFilterToolbar.tsx`, `KnowledgeProjectCombobox.tsx`, `knowledgeExportPdf.ts`, `knowledgeExportPdf.test.ts`; modify `KnowledgeTable.tsx`, `types.ts`, `types.test.ts`, `KnowledgeFormDialog.tsx` (hanya ekstraksi combobox).

**Tidak berubah.** API, schema, migration, database, MSL/Org; tidak ada dependency baru. Filter dan PDF sepenuhnya client-side.

**Verifikasi.** `tsc` PASS, `eslint` PASS, `npm test` 60/60 PASS (16 test enhancement baru), `git diff --check` PASS (semua Freebuff); runtime Admin dan cleanup PASS (**Owner confirmed**).

### Detail V1 (historis — SUPERSEDED)

**Kebutuhan.** Tiga submenu (Lesson Learn, Best Practice / KI KM, VA/VE) di bawah item top-level **Knowledge Management** — sibling Program Kerja, bukan accordion di dalamnya (restrukturisasi navigasi 4 November 2026). Setiap tabel menampilkan seluruh Master Project, isi knowledge multiline, banyak evidence (nama + URL), dan banyak PIC Head Office. Satu proyek maksimal satu data per submenu.

**Keputusan teknis.**
- Satu tabel `knowledge_entries` + `UNIQUE(project_id, knowledge_type)`, bukan tiga tabel identik: kolom sama, pembeda hanya `knowledge_type`.
- Baris tabel berasal dari Master Project (`LEFT JOIN`), bukan dari tabel knowledge. Tidak ada placeholder, proyek baru otomatis muncul.
- Inline table editing: content + PIC disimpan bersama per baris; evidence dikelola satu per satu lewat endpoint sendiri sehingga tidak pernah saling menimpa.
- Evidence (`knowledge_evidence`) dan PIC (`knowledge_pics`) sebagai tabel anak. PIC diganti atomik dalam transaksi inline save; evidence ditulis per baris (`POST`/`PATCH`/`DELETE`).
- `project_id` **ON DELETE RESTRICT**: Master Project dengan knowledge tidak bisa di-hard-delete (409), sehingga knowledge tidak hilang diam-diam.
- Namespace route terpisah `/dashboard/knowledge-management/*` dengan guard sendiri; `PROGRAM_KERJA_VIEW` tidak diubah sehingga Project tetap tidak bisa membuka halaman Program Kerja lain.
- PIC: hanya role Head Office, **tanpa filter status** (suspended tetap eligible), disimpan sebagai `user_id`.

**File utama.** `src/lib/knowledge-management/{access,schema,conflict,repository,service}.ts`, 6 route di `src/app/api/knowledge-management/**`, layout + 3 halaman di `src/app/dashboard/knowledge-management/**`, `src/components/dashboard/knowledge-management/KnowledgeTable.tsx`, `DashboardSidebar.tsx`, `permissions.ts`, `pg/schema.ts`, `drizzle/0013_knowledge_management.sql`, `drizzle/0014_knowledge_pic_minimum.sql`.

**Verifikasi.** `npx tsc --noEmit` PASS · ESLint seluruh file berubah PASS · `npm test` PASS (39/39, termasuk 16 test navigasi sidebar) · `npx next build` PASS · `npx drizzle-kit check` PASS. **Browser:** Head Office navigasi **PASS** (desktop/mobile/active route); Admin, Management, Project **NOT RUN** (tanpa sesi/kredensial).

**Status.** `IMPLEMENTED BUT NOT FULLY VERIFIED`.

### Remediasi second-pass (4 November 2026)

| Temuan | Status | Perubahan |
|---|---|---|
| KM-01 — default array destruktif | **FIXED** | `picIds` wajib (min 1); evidence dikeluarkan dari payload inline sehingga tidak bisa terhapus oleh save konten |
| KM-02 — hapus seluruh record di luar scope | **DISABLED** | Tombol Hapus dihapus dari tabel; route `DELETE /entry/[id]` → 405; hapus evidence per baris tetap tersedia |
| KM-03 — silent concurrent overwrite | **VERIFIED (Admin)** | Token `expectedUpdatedAt` string UTC **presisi mikrodetik** (tanpa konversi `Date`) + UPDATE terjaga `WHERE updated_at = token::timestamptz`; token basi/sama-milidetik → 409 + tombol muat ulang. Timestamp baru monotonic ketat (`GREATEST(clock_timestamp(), updated_at + 1µs)`). Runtime Admin PASS; uji HTTP paralel dan role lain belum dijalankan |
| KM-04 — content wajib | **PENDING BUSINESS DECISION** | Tidak diubah; lihat catatan perubahan yang diperlukan di bawah |
| KM-06 — pesan 409 Master Project | **FIXED** | Pesan menyebut Knowledge Management |
| KM-08 — FK violation → 500 | **FIXED** | 23503/23001 dipetakan ke 409 dengan pesan jelas |

**Status acceptance (4 November 2026).** Admin: **PASS**. Monotonic timestamp: **PASS** (unit + SQL proof). Uji HTTP dua penulis simultan: **NOT RUN** (tidak ada DB uji terisolasi; fixture produksi tambahan tidak disetujui). Head Office, Management, Project: **PASS** — runtime 4 role **Owner confirmed** 9 November 2026 (pada pencatatan 4 November ketiganya belum diuji karena kredensial/handoff belum tersedia).

**KM-04 — diputuskan 4 November 2026.** Owner menetapkan content **wajib** (bukan opsional), sehingga CHECK `knowledge_entries_content_check` dan `min(1)` di Zod **tetap dipertahankan**. Tidak ada migration yang diperlukan untuk content; migration `0014` hanya menambah penjaga PIC minimal satu.

### Pembaruan business requirement (4 November 2026)

| Aturan | Implementasi |
|---|---|
| Inline table editing (pola MSL Engineering) | Content + PIC diedit per baris di tabel; Simpan/Batal di kolom Aksi |
| Content wajib, tidak boleh kosong | Zod `min(1)` + CHECK database (sudah ada) + guard UI |
| PIC minimal satu, role Head Office | Zod `min(1)` + service (role & keberadaan user) + constraint trigger `0014` |
| Semua status akun Head Office eligible | PIC options tanpa filter status; label "(non-aktif)" |
| Evidence opsional dan boleh kosong | Bukan bagian payload inline; tanpa evidence tetap sah |
| Evidence ditambahkan kapan saja | `POST /[projectId]/[type]/evidence`; record harus ada |
| Multiple PIC & multiple evidence | Tetap didukung (maks 50 PIC, unlimited praktis untuk evidence) |
| Evidence tidak mengubah content/PIC | Endpoint evidence terpisah, tidak menulis `knowledge_entries`/`knowledge_pics` |
| Optimistic concurrency dipertahankan | Token `expectedUpdatedAt` pada inline save; evidence tidak mengubah token |
| Hapus seluruh record tetap nonaktif | `DELETE /entry/[id]` → 405, tombol Hapus record tidak ada |

## 4. Detail `GOV-WIBEX-001` — WIBEX Development Governance

**Kebutuhan.** Menetapkan satu standar kerja yang berlaku untuk seluruh proyek, modul, fitur, perubahan, dan pemeliharaan WIBEX — bukan hanya Knowledge Management V1.1. Standar harus mengatur peran, lifecycle, review gate, bukti, keamanan perubahan, Git/deploy, dokumentasi, dan final acceptance.

**Dokumen kanonik.** `docs/development/WIBEX_DEVELOPMENT_GOVERNANCE.md`.

**Dokumen operasional turunan.** `docs/development/WIBEX_ENGINEERING_WORKFLOW.md` — memuat konteks teknis dan langkah rinci; tunduk pada governance dan tidak boleh melemahkannya.

**Keputusan inti.**
- Owner = decision maker; ChatGPT = technical reviewer; Freebuff = implementer.
- Prinsip: **Freebuff mengerjakan, ChatGPT mengevaluasi, Owner menyetujui.**
- Setiap phase wajib melewati review gate: **PASS / CONDITIONAL / FAIL**.
- Status verifikasi: **PASS / FAIL / NOT RUN / NOT APPLICABLE / HISTORICAL**.
- Status final: **IMPLEMENTED & VERIFIED / IMPLEMENTED BUT NOT FULLY VERIFIED / BLOCKED / NOT ACCEPTED**.
- Cakupan: 12 area pekerjaan WIBEX, termasuk database, API, frontend, RBAC, integrasi, deployment, regresi, technical debt, dan dokumentasi.
- Change safety: lindungi pekerjaan lokal, jangan reset/stash/overwrite tanpa otorisasi, verifikasi target DB, migration harus punya strategi data dan rollback.
- Git/deploy: tanpa instruksi Owner — no commit, no push, no deploy, no production release.
- Dokumentasi: gunakan dokumen existing, hindari duplikasi, jangan menandai selesai tanpa bukti.

**Penerapan pertama.** Knowledge Management V1.1. Statusnya **APPROVED SPECIFICATION / READY FOR IMPLEMENTATION**, bukan fitur yang sudah selesai; V1 tetap menjadi kondisi runtime aktual sampai implementasi V1.1 disetujui dan diverifikasi.

**Status review.** Preliminary technical review ChatGPT selesai dan koreksi diterapkan. Owner (Hans) menyetujui Governance dan Engineering Workflow pada **10 November 2026**; status governance menjadi **APPROVED & EFFECTIVE** dan status register **COMPLETE AND VERIFIED**.

**Batasan.** Perubahan ini murni dokumentasi. Tidak ada perubahan source code, database, migration, API, frontend, deployment, commit, atau push.

## 5. Detail `ENT-BERKAS` — Modul Berkas (Ajukan & Verifikasi)

**Status.** `IMPLEMENTED & VERIFIED (Production-Ready)` — Sprint 1 runtime Vercel PASS (Owner-confirmed 10 November 2026); Audit Readiness + Final Polish static checks PASS (256/256, 61 suite); migration `0020`–`0024` **APPLIED**, termasuk `0024_berkas_search_index`. Notifikasi Sidebar, Footer WIKA, dan Garis Merah **IMPLEMENTED & VERIFIED** melalui test otomatis dan pemeriksaan statis. Detail: `DL-2026-11-12-05`; `DL-2026-11-12-03`; `DL-2026-11-10-07`; `DL-2026-11-10-06` historis.

**Alur.** Pemohon mengunggah satu PDF asli (≤20 MB, 1–200 halaman) beserta TTD penyusun; record lahir berstatus `MENUNGGU_TTD_1`. Validator 1 menandatangani → `MENUNGGU_TTD_2`; Validator 2 menandatangani → cover A4 landscape dibuat, digabung dengan PDF asli, disimpan sebagai generated PDF, lalu status `SELESAI`. Kode Seri opsional (≤100 karakter) tampil di pojok kanan atas cover. Viewer menampilkan PDF asli secara read-only; unduhan memakai generated PDF berwatermark `NIP: <nip>` diagonal 45° (abu-abu, opacity 0,15) per halaman. Admin dapat menghapus record beserta objek turunannya.

**Model.** `berkas_pengajuan` (termasuk `catatan` ≤2.000, `kode_seri` ≤100, `rejection_reason` 1–2.000, `rejected_at`, `rejected_by`, `revision_count`) + `berkas_penyusun` (maks 4) + `berkas_validasi` (tepat 2, validator berbeda). Migration `0020_berkas_pengajuan` menambah 3 tabel, 5 FK, 7 index + unique constraint, dan 22 CHECK; `0021_berkas_catatan` menambah `catatan`; `0022_berkas_kode_seri` menambah `kode_seri` + CHECK 1–100; `0023_berkas_sprint2` menambah status `DITOLAK`, kolom rejection/revision, CHECK rejection state, dan partial unique index `kode_seri`; `0024_berkas_search_index` menambah index GIN trigram `judul`/`kode_seri`. Journal 25 entry; kelima migration **APPLIED**.

**API.** `GET`/`POST /api/berkas`, `GET /api/berkas/notifications`, `POST /api/berkas/upload-token`, `GET /api/berkas/user-options`, `POST /api/berkas/[id]/ttd`, `POST /api/berkas/[id]/reject`, `PUT /api/berkas/[id]/revisi`, `GET /api/berkas/[id]/view` (original atau `?type=generated`), `GET /api/berkas/[id]/download`, dan `DELETE /api/berkas/[id]` (Admin-only). TTD, download, reject/revisi, notifikasi, dan delete memakai `runtime = "nodejs"`; pathname Blob privat tidak pernah dikirim ke client.

**RBAC.** `BERKAS_VIEW` dan `BERKAS_DOWNLOAD` (Admin, Head Office, Management, Project); `BERKAS_CREATE` dan `BERKAS_VALIDATE` (Admin, Head Office, Management); `BERKAS_DELETE` hanya Admin lewat super-application. Validasi bersifat record-scoped: permission saja tidak cukup, actor harus validator yang ditugaskan; download menolak user tanpa NIP (403 `NIP_REQUIRED`).

**Dependency.** `pdf-lib` `^1.17.1` (server: cover, merge, watermark) dan `pdfjs-dist` `^6.5.438` (viewer canvas, worker di `public/pdfjs/`).

**Verifikasi.** `tsc` PASS, `eslint` PASS, `npm test` **256/256 PASS** (61 suite; termasuk test cover/garis merah/footer WIKA, posisi kode seri, dan Final Polish), `git diff --check` PASS. Runtime Vercel V1 **PASS** (Owner-confirmed 10 November 2026): pengajuan, verifikasi berurutan, cover landscape, kode seri, watermark NIP, viewer, dan delete Admin. Runtime browser Sprint 2/final polish belum diuji ulang.

**Batasan.** Runtime V1 dijalankan Owner di Vercel; Freebuff tidak mereproduksi sesi 4 role pada pass dokumentasi ini. Delete bersifat sengaja Admin-only dan cascade ke objek turunan. Smoke test browser Sprint 2/final polish belum dijalankan; perubahan kode Sprint 2/final polish belum di-commit dan tidak ada commit/push pada pass ini.

### Sprint 2 & Final Polish (12 November 2026)

**Status.** `IMPLEMENTED & VERIFIED (Production-Ready)` — static checks PASS (256/256, 61 suite); migration `0023_berkas_sprint2` dan `0024_berkas_search_index` **APPLIED**; Notifikasi Sidebar, Footer WIKA, dan Garis Merah **IMPLEMENTED & VERIFIED**. Detail: `DL-2026-11-12-05`; `DL-2026-11-12-03`.

**Cakupan tambahan.**
- **Reject/Revisi:** status `DITOLAK`, kolom `rejection_reason`/`rejected_at`/`rejected_by`/`revision_count`; `POST /api/berkas/[id]/reject` oleh Admin/validator aktif; `PUT /api/berkas/[id]/revisi` oleh pemohon/Admin dengan PDF baru, reset ke `MENUNGGU_TTD_1`, TTD validator dikosongkan, dan revision counter bertambah.
- **Pagination/search:** `GET /api/berkas` mendukung `search`, `page`, `limit`, serta response `data`, `assignments`, dan `pagination`; UI memakai debounce 300ms dan Prev/Next.
- **Orphan cleanup & page count:** pembersihan blob best-effort pada create/TTD/revisi/delete; create memakai `cleanupBerkasBlobsIfUnreferenced` agar blob yang sudah direferensikan tidak terhapus; PDF asli dan revisi dihitung server-side dengan `pdf-lib` (1–200 halaman).
- **Final Polish:** index GIN trigram `judul`/`kode_seri`; validasi decodability TTD PNG/JPEG dengan `pdf-lib` (error 400); dead code dibersihkan; font PDF.js disalin ke `public/pdfjs/standard_fonts/` dan `standardFontDataUrl` dikonfigurasi.
- **Preview watermark:** tombol Preview memanggil `/api/berkas/[id]/view?type=generated`; endpoint dan download memakai `getWatermarkedGeneratedPdf()` yang sama sehingga watermark NIP identik.
- **Info pengunggah:** tabel Ajukan menampilkan ikon tautan, nama pemohon, dan tanggal dibuat format PDOC (`Oleh: Nama, 12 Nov 2026`).
- **Cover styling:** garis merah 2 pt di bawah judul dan footer biru gelap 35 pt berisi dua baris peringatan hak cipta WIKA, hanya halaman cover; `applyWatermark` tidak diubah.
- **Notifikasi Sidebar:** `GET /api/berkas/notifications` mengembalikan `{ needsAction }` dari validator slot aktif dan Berkas `DITOLAK` milik pemohon; badge merah tampil pada accordion Berkas dan submenu Ajukan/Verifikasi, diperbarui saat mount/route berubah dan setiap 30 detik.
- **Verifikasi:** `npx tsc --noEmit` PASS, ESLint file terkait PASS, `npm test` 256/256 PASS (61 suite), `git diff --check` PASS. Runtime browser fitur baru belum diuji ulang.

## 6. Detail `ENT-STAKEHOLDER` — Modul Stakeholder (16 Desember 2026)

**Status.** `IMPLEMENTED BUT NOT FULLY VERIFIED` — kode, test, dan build selesai pada 16 Desember 2026; verifikasi visual/runtime pasca-login Owner belum ada (masuk TD-03); kode belum di-commit (HEAD `a40bf58`).

**Kebutuhan & keputusan.** Modul Core Enterprise baru "Stakeholder" yang standalone (tanpa FK Master Project), dengan tabel + search debounce + pagination 10/halaman + CRUD via halaman terpisah mengikuti pola Template & Form; migration `0037_stakeholder`; permission baru `STAKEHOLDER_VIEW` dan `STAKEHOLDER_MANAGE`; item sidebar tunggal "Stakeholder" di bawah Template & Form.

**Cakupan.**
- Tabel `stakeholder`: `name` (1–200, unik case-insensitive via unique index `lower(btrim(name))`), `type` (`Tenaga Ahli`/`Konsultan`/`BIM Modeller`), `contact_person` (maks 500), `portfolio_url` (`http(s)://`, maks 2000), audit `created_by`/`updated_by`.
- Permission: `STAKEHOLDER_VIEW` untuk Admin, Head Office, Management, Project; `STAKEHOLDER_MANAGE` untuk non-admin Head Office (Admin via super-application rule). Management & Project read-only.
- API: `GET`/`POST /api/stakeholder` dan `GET`/`PATCH`/`DELETE /api/stakeholder/[id]`; list urut `asc(name), asc(id)`, page size 10, `q` opsional; delete mengembalikan `{ data: { deleted: true, id } }`.
- UI: `/dashboard/stakeholder` (tabel, badge Jenis, search debounce 300 ms, pagination, tombol Tambah + Aksi hanya bila `canManage`), `/dashboard/stakeholder/new`, `/dashboard/stakeholder/[id]/edit`; hapus via `window.confirm`.

**Verifikasi.** `npx tsc --noEmit` PASS; `npx eslint` seluruh file scope PASS; `npm test` **397/397 PASS, 82 suite, 65 file** (naik dari 384/384, 79 suite); `git diff --check` PASS; `npm run build` PASS (route `/dashboard/stakeholder*` dan `/api/stakeholder*` terbentuk); migration/journal 38 file/38 entry; tabel PostgreSQL 39; permission RBAC 46.

**Revisi M (17 Desember 2026, sudah di `6a0667a`).** Kolom `kategori` (nullable di DB, wajib di Zod/form; 5 nilai: Struktur, MEP, Arsitektur, Geotech, Other) + `kategori_lain` (nullable; wajib hanya untuk Other, maks 200; selain Other null); data lama `kategori NULL` tidak di-backfill dan tampil "—" tanpa badge; Contact Person maks 500 → 5000, UI textarea multi-baris (`min-h-24`, `resize-y`), newline internal dipertahankan, trim hanya leading/trailing; filter `kategori` + `jenis` (= field API `type`) server-side AND dengan `q`, Reset mengosongkan semua + `setPage(1)`; urutan kolom No | Nama | Kategori | Jenis | Contact Person | Portofolio | Aksi; badge Kategori static map (Struktur indigo, MEP amber, Arsitektur rose, Geotech teal, Other slate; fallback slate), Other menampilkan `kategori_lain`; editor: placeholder "Pilih kategori", opsi Other "Other (isi kategori lainnya)", input "Kategori lainnya" hanya saat Other, PATCH full. Migration `0038_stakeholder_kategori` (`ADD COLUMN kategori` + `kategori_lain` nullable + 3 CHECK baru + `DROP/ADD CHECK` contact 1–5000) **APPLIED di lokal** (konfirmasi Owner 16 Des 2026; status produksi belum dikonfirmasi). Test schema baru + test contact 501→5001; test saat selesai 407/407 PASS, 82 suite.

**Verifikasi.** `npx tsc --noEmit` PASS; `npx eslint` seluruh file scope PASS; `npm test` **410/410 PASS, 83 suite, 67 file** (terkini 17 Des 2026); `git diff --check` PASS; `npm run build` PASS.

**Pending.** Verifikasi visual/runtime pasca-login Owner (sidebar, tabel + badge Kategori, filter Kategori + Jenis + Reset, urutan kolom, textarea Contact Person, search debounce, pagination, create/edit/delete, role Management/Project read-only, duplikat 409, link tab baru; kode & build PASS, **verifikasi visual belum ada** — masuk TD-03); status produksi migration `0037`/`0038`.

## 7. Catatan Preview Dokumen (L — 17 Desember 2026, sudah di `6a0667a`)

**Status.** `IMPLEMENTED BUT NOT FULLY VERIFIED` — static checks + test + build PASS; **verifikasi browser belum dijalankan (TD-03)**.

**Cakupan.**
- `OfficePageView.tsx`: `MAX_PREVIEW_BYTES` 5 MB → 50 MB; pesan error ikut "Batas pratinjau adalah 50 MB.".
- `file-type.ts`: `.ppt` legacy (CFB; sebelumnya dipetakan `ppt` → gagal parse dengan `@web-ppt/core` yang hanya untuk PPTX/ZIP) → `unsupported`; `.pptx` tetap `ppt`.
- Aset PDF.js: `public/pdfjs/wasm/` disalin dari `node_modules/pdfjs-dist/wasm/` (15 file: 4 wasm + 2 fallback JS + 8 LICENSE + helper JS); `public/pdfjs/iccs/` disalin (2 file). `public/pdfjs/pdf.worker.min.mjs`, `standard_fonts/`, `LICENSE_FOXIT`, `LICENSE_LIBERATION` tidak disentuh.
- `DocumentPreviewDialog.tsx`: `wasmUrl: "/pdfjs/wasm/"` dan `iccUrl: "/pdfjs/iccs/"` di `pdfjs.getDocument(...)` (`iccUrl` tersedia di pdfjs-dist 6.5.438).
- Test baru `src/components/preview/file-type.test.ts` (7 test).
- Preview + watermark NIP existing tidak diubah.

**Tujuan.** Word/Excel/PPT > 5 MB tidak lagi gagal preview; `.ppt` legacy jadi pesan ramah "Preview tidak tersedia"; PDF dengan gambar JPEG2000/JBIG2 bisa dirender.

**Verifikasi.** Static checks + build PASS (test saat pass 407/82; terkini 410/410, 83 suite); `DL-2026-12-17-02`. **Pending:** verifikasi manual browser (TD-03).
