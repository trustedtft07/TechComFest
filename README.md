# SaksiDana

Platform pemantauan publik untuk menguji kesesuaian pencairan anggaran daerah terhadap wujud fisik proyek dan penyaluran bantuan sosial di lapangan. Dikembangkan untuk Techcomfest 2027 dengan fokus **SDG 16 (Smart Governance & Public Service)**.

- **Aplikasi Live:** https://saksidana.ahmadandhikaharirie.my.id
- **Dokumentasi RPL (SRS, UML, ERD, Arsitektur API, Test Plan):** [`docs/README.md`](docs/README.md)

> **Catatan Cakupan Data:** Angka anggaran, foto bukti, nama instansi, kontraktor, dan kode kupon bantuan pada isian awal repositori ini disiapkan sebagai contoh operasional untuk demonstrasi alur kerja, bukan data resmi pemerintah.

## Masalah dan Pendekatan

Data pencairan anggaran sering tersedia secara administratif, tetapi warga sulit mengecek apakah wujud fisik proyek atau isi paket bantuan di lapangan benar-benar sesuai dengan dana yang sudah dicairkan. SaksiDana menghubungkan tiga pihak dalam satu jejak audit terbuka:

1. **Warga (Publik):** Menjelajahi proyek pada peta interaktif (`/jelajah`), membandingkan dokumentasi resmi OPD terhadap bukti lapangan (`/programs/[id]`), mengirim verifikasi foto ber-GPS dan watermark otomatis, serta memindai/memasukkan kode QR kupon bantuan (`/klaim`) untuk mengonfirmasi keutuhan paket tanpa mengekspos NIK.
2. **Admin OPD (`/opd`):** Mendaftarkan program baru (`/opd/program/baru`), mengunggah progres fisik bertahap dengan foto berkoordinat, mencetak dan mengekspor CSV batch kartu QR bantuan, serta mengirim klarifikasi resmi terhadap program yang ditandai anomali.
3. **Auditor Inspektorat (`/auditor`):** Memeriksa antrean prioritas berdasarkan skor celah tertinggi, menetapkan keputusan verifikasi audit (*Terverifikasi Wajar*, *Instruksi Perbaikan*, atau *Rekomendasi Audit Lanjutan*), dan mengimpor program secara massal dari CSV/JSON dengan pratinjau validasi Zod serta prediksi skor celah.

Seluruh instansi juga dirangkum secara terbuka di **Rapor Instansi (`/scorecard`)** dengan perbandingan kesesuaian realisasi, kasus rusak dini pasca-serah terima, dan kecepatan tindak lanjut klarifikasi.

## Arsitektur dan Tech Stack

- **Framework:** Next.js 16 (App Router, TypeScript) dan React 19
- **Styling & Aksesibilitas:** Tailwind CSS v4, Radix UI (`Dialog`, `Select`, `Tabs`), Phosphor Icons
- **Database & ORM:** PostgreSQL + Prisma 6
- **Peta, Grafik, & Utilitas:** Leaflet + `react-leaflet` (CartoDB Positron / OpenStreetMap), Recharts, `html5-qrcode`, `qrcode`, `papaparse`, Zod
- **Autentikasi & Keamanan:** Session cookie HttpOnly bertanda tangan JWT (`jose`), hashing kata sandi `bcryptjs`, Google OAuth 2.0 PKCE khusus peran warga, rate limiting in-memory per IP, anti-duplikasi foto berbasis SHA-256 file mentah, validasi path upload, serta proteksi CSV Formula Injection saat impor dan ekspor.
- **Pengujian:** Vitest (`tests/`), ESLint, TypeScript `tsc --noEmit`, dan skrip uji API live (`scripts/verify-live-api.mjs`).

## 6 Aturan Reality Gap Engine

Mesin deteksi di [`src/lib/reality-gap.ts`](src/lib/reality-gap.ts) menghitung skor celah realisasi **0-100** secara otomatis setiap kali data program, progres OPD, laporan warga, atau klaim bantuan berubah:

| Kode Aturan | Kondisi Pemicu | Bobot Skor |
| :--- | :--- | :---: |
| `BUDGET_PHYSICAL_GAP` | Dana cair >= 80% sementara progres fisik < 40% (tinggi), atau dana cair >= 60% dengan selisih >= 40 poin (sedang). | 45 / 30 |
| `SCHEDULE_OVERRUN` | Melewati tanggal selesai > 14 hari (tinggi), melewati 1-14 hari (sedang), atau tidak ada pembaruan resmi > 30 hari saat progres < 100%. | 30 / 20 / 25 |
| `CITIZEN_CONSENSUS_NEGATIVE` | Minimal 3 warga berbeda (tinggi) atau 2 warga berbeda (sedang) di dalam radius proyek melaporkan kondisi rusak/mangkrak. | 40 / 20 |
| `POST_HANDOVER_DECAY` | Laporan kerusakan terverifikasi di dalam radius dalam 180 hari setelah serah terima 100% (>= 2 laporan tinggi, 1 laporan sedang). | 45 / 30 |
| `AID_DEFICIT_OR_TAMPERING` | Dana bantuan cair >= 80% tetapi konfirmasi terima < 50%, dan/atau >= 20% responden (min. 2 paket) melapor isi dipotong/tidak diterima. | 40 / 45 / 70 |
| `UNIT_COST_OUTLIER` | Biaya satuan aktual melampaui >= 150% patokan daerah (tinggi) atau > 125% patokan daerah (sedang). | 35 / 25 |

Status verifikasi diturunkan dari total skor (maksimal 100):
- `0-29`: **verified** (Selaras / Terbukti Nyata)
- `30-64`: **needs_review** (Perlu Cek Lapangan)
- `65-100`: **anomaly** (Anomali Wujud - Wajib Klarifikasi)

## Menjalankan Secara Lokal

### Prasyarat
- Node.js 20+ dan npm
- PostgreSQL 15+ (atau Docker Compose), **atau** URL server staging lewat `DEV_API_PROXY_URL` untuk pengembangan frontend tanpa database lokal.

### 1. Mode Lokal Penuh (PostgreSQL + Prisma)

```bash
cp .env.example .env
npm install
npm run db:generate
npm run db:push
npm run db:seed
npm run dev
```

Buka `http://localhost:3000`.

### 2. Mode Proxy Frontend (Tanpa PostgreSQL Lokal)

Salin `.env.example` ke `.env`, isi `DEV_API_PROXY_URL` mengarah ke URL server staging, lalu jalankan:

```bash
npm install
npm run dev
```

### 3. Mode Docker Compose

```bash
docker compose up -d --build
```

Aplikasi akan berjalan di port yang dikonfigurasi pada `docker-compose.yml` lengkap dengan PostgreSQL dan volume persisten untuk unggahan foto (`storage/uploads`).

## Akun dan Peran Demo

Untuk kemudahan pengujian juri, aplikasi menyediakan **1-Klik Demo Role Switcher** (saat `DEMO_MODE=true`) pada halaman `/masuk` maupun tombol peran mengambang di pojok layar.

Jika ingin masuk manual melalui form surel dan kata sandi di `/masuk`, gunakan akun hasil `npm run db:seed` berikut dengan kata sandi yang diatur di variabel lingkungan `SEED_DEMO_PASSWORD` (lihat `.env.example` dan [`prisma/seed.ts`](prisma/seed.ts)):

| Peran | Surel | Akses Utama |
| :--- | :--- | :--- |
| Warga (`citizen`) | `warga@saksidana.simulasi` | Verifikasi lapangan GPS + foto, klaim QR bantuan, atau masuk lewat Google OAuth |
| Admin OPD (`agency_admin`) | `opd@saksidana.simulasi` | Panel OPD (`/opd`), tambah program (`/opd/program/baru`), update progres, batch QR, klarifikasi |
| Auditor (`auditor`) | `auditor@saksidana.simulasi` | Panel Auditor (`/auditor`), antrean prioritas, keputusan klarifikasi, impor massal CSV/JSON |

Contoh berkas impor siap uji tersedia di [`public/samples/program-impor-demo.csv`](public/samples/program-impor-demo.csv) dan [`public/samples/apbd-sirup-pemda-2026.csv`](public/samples/apbd-sirup-pemda-2026.csv).

## Dokumentasi Teknis (RPL)

Dokumentasi perancangan perangkat lunak tersedia di direktori [`docs/`](docs/README.md):
- [`docs/01-analisis-kebutuhan-srs.md`](docs/01-analisis-kebutuhan-srs.md) — Spesifikasi kebutuhan (SRS), aktor RBAC, dan aturan bisnis
- [`docs/02-diagram-uml-dan-alur.md`](docs/02-diagram-uml-dan-alur.md) — Use Case, Activity, Sequence, State Diagram, dan Flowchart
- [`docs/03-perancangan-basis-data-erd.md`](docs/03-perancangan-basis-data-erd.md) — ERD 8 entitas, daftar enum, dan kamus data PostgreSQL
- [`docs/04-arsitektur-sistem-dan-api.md`](docs/04-arsitektur-sistem-dan-api.md) — Arsitektur sistem, deployment, kontrak REST API, dan keamanan
- [`docs/05-perancangan-antarmuka-dan-sitemap.md`](docs/05-perancangan-antarmuka-dan-sitemap.md) — Sitemap 12 halaman, wireflow, design tokens, dan aksesibilitas
- [`docs/06-rencana-pengujian-dan-kualitas.md`](docs/06-rencana-pengujian-dan-kualitas.md) — Strategi uji, 24 kasus uji *Black-Box*, dan mitigasi risiko
- [`docs/07-manajemen-proyek-dan-sdm.md`](docs/07-manajemen-proyek-dan-sdm.md) — WBS sprint, pembagian tim, dan alur Git
- [`docs/API-CONTRACT.md`](docs/API-CONTRACT.md) — Ringkasan kontrak payload endpoint REST API

## Perintah Verifikasi

```bash
npm run typecheck          # Cek tipe TypeScript (tsc --noEmit)
npx eslint . --max-warnings 0  # Linting tanpa peringatan
npm test                   # Jalankan seluruh unit test Vitest
npm run build              # Build produksi Next.js
npm run verify:live        # Uji end-to-end kontrak API terhadap server berjalan
```
