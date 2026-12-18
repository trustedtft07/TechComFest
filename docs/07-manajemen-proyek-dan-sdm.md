# 07. Perencanaan Proyek, Pembagian Kerja, dan Alur Git

Dokumen ini merangkum metodologi pengembangan perangkat lunak (SDLC), rincian paket kerja (*Work Breakdown Structure*), jadwal pengerjaan **6-18 Desember 2026** menuju batas pengumpulan **Techcomfest 2027**, struktur peran tim 3 orang, serta tata kelola repositori Git.

---

## 1. Metode Pengembangan (SDLC)

Pengembangan **SaksiDana** menggunakan pendekatan **Iterative & Incremental Agile** selama periode **6-18 Desember 2026** yang dibagi ke dalam fase analisis-desain (6-11 Desember) dan fase implementasi-integrasi-pengujian (12-18 Desember). Pemilihan metode ini didasarkan pada:
- Kebutuhan mematangkan perancangan masalah SDG 16, skema data, dan sistem desain Figma sebelum menulis kode agar pekerjaan paralel tiga orang berjalan tanpa revisi arsitektur besar.
- Kebutuhan mendapatkan versi berjalan (*working increment*) sejak awal fase coding agar fitur yang bergantung pada HTTPS nyata (GPS dan kamera pemindai QR) dapat diuji sedini mungkin di ponsel.

---

## 2. Work Breakdown Structure (WBS) dan Linimasa Pengerjaan

| Fase | Tanggal | Paket Kerja Utama (WBS) | Keluaran (Deliverable) |
| :--- | :--- | :--- | :--- |
| **Fase 1: Riset, Konsep, & Analisis Kebutuhan** | 6-8 Des 2026 | Studi rulebook & sub-tema SDG 16, pemetaan celah platform transparansi eksisting, penyusunan konsep 2 pilar (Infrastruktur & Bantuan), perumusan SRS (`FR-01` s.d. `FR-15`, `NFR-01` s.d. `NFR-08`), dan perancangan 6 aturan *Reality Gap Engine*. | Dokumen konsep, spesifikasi kebutuhan (SRS), daftar aktor RBAC, dan rumus penilaian risiko. |
| **Fase 2: Perancangan Data, Arsitektur, & UI/UX** | 9-11 Des 2026 | Perancangan ERD 8 entitas PostgreSQL, kontrak REST API, penentuan tech stack self-hosted gratis, penyusunan panduan sistem desain non-template, dan perancangan prototipe antarmuka desktop serta mobile di Figma. | Rancangan ERD & kamus data, spesifikasi kontrak API, sistem desain visual, dan prototipe Figma. |
| **Fase 3: Fondasi Repo, Backend, & Engine** | 12-13 Des 2026 | Inisialisasi monorepo Next.js + Prisma (`12 Des`), implementasi skema PostgreSQL + seed 48 program, 6 aturan *Reality Gap Engine* + rumus Haversine, autentikasi JWT + Google OAuth 2.0 PKCE, seluruh REST API, unit test Vitest, serta deploy awal Docker + Cloudflare Tunnel (HTTPS). | `schema.prisma`, `seed.ts`, `reality-gap.ts`, `geo.ts`, `auth.ts`, `src/app/api/**`, `docs/API-CONTRACT.md`, dan server staging HTTPS aktif. |
| **Fase 4: Portal Publik, Aksi Warga, & Panel Tata Kelola** | 14-16 Des 2026 | Slicing UI desktop & mobile, Beranda, Jelajah & Peta Leaflet dengan pin SVG kustom, Detail Program (*Evidence Timeline* & *Unit Cost Benchmark*), verifikasi GPS + watermark Canvas + SHA-256, Klaim Bantuan QR (`html5-qrcode`), Panel OPD, Panel Auditor (antrean prioritas & impor CSV/JSON), Rapor Instansi (Recharts), dan sinkronisasi Figma `Techcomfest v2`. | Seluruh 12 halaman web, `tests/governance-tools.test.ts`, pemenuhan kontras WCAG AA, dan kesiapan integrasi branch fitur. |
| **Fase 5: Integrasi, Hardening, QA, & Pengumpulan** | 17-18 Des 2026 | Merge PR #1 & PR #2 ke `main`, audit keamanan (CSP, COOP/CORP, *magic-byte*, upload sandbox, RBAC), perbaikan layout 12 halaman & animasi ringan, konsolidasi dokumentasi RPL (`docs/`), uji HP fisik, reset seed database, perekaman video demo 1080p, dan pengumpulan 3 tautan resmi sebelum `18 Des 2026 23.59 WIB`. | Build produksi stabil (`typecheck`, `lint`, 41/41 unit test lulus), repo GitHub publik, video demo Google Drive (akses viewer), dan submit portal lomba. |

---

## 3. Struktur Pembagian Kerja Tim (3 Orang)

| Peran | Kepemilikan Modul & Direktori | Tanggung Jawab Utama |
| :--- | :--- | :--- |
| **Anggota 1 — Backend, Basis Data, Engine, & Infrastruktur** | `prisma/**`, `src/lib/{db,auth,google-oauth,reality-gap,geo,uploads,rate-limit,validators}.ts`, `src/app/api/**`, `Dockerfile`, `docker-compose.yml` | Merancang skema PostgreSQL dan seed data, membangun 20 endpoint REST API dan 6 aturan *Reality Gap Engine*, menjaga keamanan server/OAuth/upload, serta mengelola server produksi, domain, dan Cloudflare Tunnel. |
| **Anggota 2 — Design System, Portal Publik, & Aksi Warga** | Panduan sistem desain, prototipe Figma, `src/app/globals.css`, `src/components/ui/**`, `src/components/layout/**`, `src/app/{page,jelajah,programs,klaim,masuk,dokumen,panduan}/**`, `src/lib/image-proof.ts` | Menyusun sistem desain non-template, merancang UI/UX desktop & mobile di Figma, membangun portal publik, peta Leaflet interaktif, *Evidence Timeline*, form verifikasi GPS + watermark Canvas, dan pemindai QR bantuan. |
| **Anggota 3 — Panel Tata Kelola, Scorecard, QA, & Publikasi** | `src/app/{opd,auditor,scorecard}/**`, `src/components/{opd,auditor,scorecard}/**`, `src/lib/{csv-import,qr-batch,scorecard}.ts`, `tests/governance-tools.test.ts`, `README.md` | Membangun Panel OPD, Panel Auditor, fitur impor massal CSV/JSON, generator cetak QR, Rapor Instansi (Recharts), memimpin pengujian *click-through*, menyusun `README.md`, dan memproduksi video demo. |

---

## 4. Alur Version Control (Git Workflow) dan Standar Kualitas

### 4.1 Strategi Branching
Repositori menerapkan pola *Feature Branch* berbasis monorepo tunggal agar tiga anggota dapat bekerja paralel tanpa saling menimpa:

```mermaid
flowchart LR
    M0(["main: init monorepo"]) --> B1["feat/infra-backend-engine\nSchema, Engine, API, OAuth"]
    B1 --> M1(["main: backend siap"])
    M1 --> B2["feat/design-system-public-ui\nDesign System, Portal Publik, Peta"]
    B2 --> B3["feat/opd-auditor-scorecard\nPanel OPD, Auditor, CSV, QR"]
    B3 --> B2M["Merge ke feat/design-system-public-ui"]
    B2 --> B2M
    B2M --> M2(["main: rilis produksi & deploy"])
```

- **`main`:** Cabang rilis stabil yang selalu siap bangun (`npm run build`) dan menjadi sumber langsung deployment ke server produksi.
- **`feat/infra-backend-engine`:** Pengembangan skema Prisma, *Reality Gap Engine*, autentikasi, dan endpoint API.
- **`feat/design-system-public-ui`:** Pengembangan sistem desain, halaman publik, peta interaktif, dan sinkronisasi Figma.
- **`feat/opd-auditor-scorecard`:** Pengembangan Panel OPD, Panel Auditor, utilitas impor CSV, batch QR, dan Rapor Instansi.

### 4.2 Gerbang Kualitas Sebelum Merge & Deploy (Definition of Done)
Setiap perubahan fitur wajib melewati pemeriksaan berikut sebelum digabung ke `main`:
1. `npm run typecheck` lulus tanpa galat tipe TypeScript.
2. `npx eslint . --max-warnings 0` lulus tanpa peringatan maupun variabel/impor tidak terpakai.
3. `npm test` seluruh unit test Vitest (41/41) lulus.
4. `npm run build` selesai bersih untuk mode standalone produksi.
5. Audit `.gitignore` dan `git diff --staged` memastikan nol kredensial, berkas `.env`, atau kunci rahasia yang ikut masuk ke riwayat Git.
