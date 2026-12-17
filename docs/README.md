# Dokumentasi Rekayasa Perangkat Lunak (RPL) — SaksiDana

Folder ini berisi kumpulan dokumen standar Rekayasa Perangkat Lunak yang umumnya disusun sebelum dan selama pengembangan aplikasi web. Seluruh isi diselaraskan langsung dengan arsitektur, skema basis data, endpoint API, aturan bisnis, dan antarmuka **SaksiDana** (*Techcomfest 2027 — Sub-Tema 1: Smart Governance & Public Service, SDG 16*).

---

## Daftar Dokumen

| No | Berkas | Fokus Utama |
| :---: | :--- | :--- |
| 01 | [`01-analisis-kebutuhan-srs.md`](01-analisis-kebutuhan-srs.md) | SKPL / SRS (IEEE 830): masalah, batasan, aktor & RBAC, kebutuhan fungsional (`FR-01` s.d. `FR-15`), non-fungsional (`NFR-01` s.d. `NFR-08`), dan aturan bisnis 6 modul *Reality Gap Engine*. |
| 02 | [`02-diagram-uml-dan-alur.md`](02-diagram-uml-dan-alur.md) | Pemodelan UML (Mermaid): Use Case Diagram + spesifikasi skenario, Activity Diagram, Sequence Diagram, State Diagram, dan Flowchart algoritma deteksi. |
| 03 | [`03-perancangan-basis-data-erd.md`](03-perancangan-basis-data-erd.md) | Perancangan Basis Data: Entity-Relationship Diagram (8 tabel), daftar 10 enum, kamus data lengkap tipe & indeks PostgreSQL, serta alasan teknis skema. |
| 04 | [`04-arsitektur-sistem-dan-api.md`](04-arsitektur-sistem-dan-api.md) | Software Design Document (SDD): diagram arsitektur & deployment Docker + Cloudflare Tunnel, arsitektur modul, spesifikasi kontrak 24 operasi REST API, dan lapisan keamanan. |
| 05 | [`05-perancangan-antarmuka-dan-sitemap.md`](05-perancangan-antarmuka-dan-sitemap.md) | Perancangan Antarmuka (UI/UX): sitemap 12 halaman, navigasi adaptif per peran, wireflow utama, design tokens warna & tipografi, serta standar aksesibilitas WCAG AA. |
| 06 | [`06-rencana-pengujian-dan-kualitas.md`](06-rencana-pengujian-dan-kualitas.md) | Test Plan & Manajemen Risiko: strategi pengujian bertingkat, pemetaan 7 berkas uji Vitest (37 test), matriks 24 kasus uji *Black-Box* (`TC-01` s.d. `TC-24`), serta mitigasi risiko. |
| 07 | [`07-manajemen-proyek-dan-sdm.md`](07-manajemen-proyek-dan-sdm.md) | Perencanaan Proyek: metode Iterative Agile (6-18 Desember 2026), WBS, pembagian peran tim 3 orang, strategi branching Git, dan *Definition of Done*. |
| - | [`API-CONTRACT.md`](API-CONTRACT.md) | Panduan ringkas kontrak payload endpoint REST API untuk integrasi frontend-backend. |

---

## Matriks Keterlacakan (Requirements Traceability Matrix)

Tabel berikut menghubungkan kebutuhan fungsional pada tahap analisis hingga desain data, endpoint API, halaman UI, dan kasus pengujiannya:

| Kebutuhan (SRS) | Use Case | Tabel Basis Data Utama | Endpoint API | Halaman UI | Kasus Uji |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **FR-01, FR-02** Autentikasi, OAuth, Demo | UC-03 | `users`, `agencies` | `/api/auth/{login,logout,me,google,demo-switch}` | `/masuk` | `TC-01` s.d. `TC-05` |
| **FR-03, FR-04** Beranda & Jelajah Peta | UC-01 | `programs`, `agencies`, `gap_alerts` | `GET /api/programs`, `GET /api/agencies` | `/`, `/jelajah` | `TC-06`, `TC-07` |
| **FR-05** Detail & Evidence Timeline | UC-01 | `programs`, `official_updates`, `citizen_verifications`, `gap_alerts` | `GET /api/programs/[id]` | `/programs/[id]` | `TC-08` |
| **FR-06** Verifikasi Lapangan GPS + Foto | UC-04, UC-11 | `citizen_verifications`, `programs`, `gap_alerts` | `POST /api/uploads`, `POST /api/programs/[id]/verifications` | `/programs/[id]` | `TC-09` s.d. `TC-12` |
| **FR-07** Konfirmasi Bantuan QR | UC-05, UC-11 | `aid_distributions`, `programs`, `gap_alerts` | `GET/POST /api/aid/claim` | `/klaim` | `TC-13`, `TC-14` |
| **FR-08** Reality Gap Engine (6 Aturan) | UC-11 | `programs`, `gap_alerts` | Dipicu otomatis di seluruh mutasi program/klaim/laporan | Semua tampilan skor | `TC-15`, `reality-gap.test.ts` |
| **FR-09** Rapor Instansi (Scorecard) | UC-02 | `agencies`, `programs`, `clarifications` | `GET /api/scorecard` | `/scorecard` | `TC-16`, `scorecard.test.ts` |
| **FR-10, FR-11** Panel OPD & Batch QR | UC-06, UC-07 | `programs`, `official_updates`, `aid_distributions` | `POST /api/programs`, `POST /api/programs/[id]/updates`, `POST /api/aid/batch` | `/opd`, `/opd/program/baru` | `TC-17`, `TC-18`, `TC-19` |
| **FR-12, FR-13** Klarifikasi & Putusan Audit | UC-08, UC-09 | `clarifications`, `programs` | `GET/POST /api/clarifications`, `PATCH /api/clarifications/[id]` | `/opd`, `/auditor` | `TC-20`, `TC-21` |
| **FR-14** Impor Massal CSV/JSON | UC-10, UC-11 | `programs`, `gap_alerts` | `POST /api/import` | `/auditor` | `TC-22`, `governance-tools.test.ts` |
| **FR-15** Direktori Dokumen & Panduan | UC-02 | `programs`, `agencies` | `GET /api/programs`, `GET /api/programs/[id]` | `/dokumen`, `/programs/[id]/dokumen`, `/panduan` | `TC-23`, `TC-24` |
