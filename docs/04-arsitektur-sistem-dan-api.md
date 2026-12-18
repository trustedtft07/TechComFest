# 04. Perancangan Arsitektur Sistem dan Spesifikasi REST API

Dokumen ini menjelaskan arsitektur perangkat lunak (*Software Design Document / SDD*), topologi deployment, pembagian modul internal, kontrak seluruh endpoint REST API, serta kontrol keamanan pada **SaksiDana**.

---

## 1. Arsitektur Sistem dan Deployment

SaksiDana memakai pola **Modular Monolith** berbasis **Next.js 16 App Router** (TypeScript) dalam satu repository. Frontend (Server Components + Client Components), Route Handlers REST API, dan mesin domain (*Reality Gap Engine*, validasi Haversine, utilitas keamanan) berada dalam satu proses aplikasi sehingga terbebas dari masalah CORS, memudahkan transaksi database langsung, serta menjaga kontrak tipe tetap sinkron.

```mermaid
flowchart LR
    subgraph Client["Perangkat Pengguna (Desktop & Mobile)"]
        Browser["Browser Web (HTTPS)\nReact 19 + Leaflet + Canvas + QR Scanner"]
    end

    subgraph Edge["Jaringan Publik"]
        CF["Cloudflare Edge + TLS HTTPS"]
    end

    subgraph Server["Server Produksi (Docker Compose)"]
        Tunnel["Container: cloudflared\nOutbound Tunnel"]
        subgraph App["Container: Next.js Standalone (127.0.0.1:3100)"]
            UI["Layer Presentasi\nApp Router Pages & UI"]
            API["Layer API\n20 Route Handlers + Auth + Rate Limit"]
            Domain["Layer Domain\nReality Gap Engine, Haversine, Zod, Upload Guard"]
            Prisma["Prisma Client ORM"]
        end
        PG[("Container: PostgreSQL 16\nVolume: pgdata")]
        Vol[("Disk Volume Persisten\nstorage/uploads")]
    end

    Google["Google OAuth 2.0"]
    Tiles["Tile Peta (OpenStreetMap)"]

    Browser <--> CF
    Browser -.-> Tiles
    CF <--> Tunnel
    Tunnel <--> UI
    Tunnel <--> API
    UI --> API
    API --> Domain
    Domain --> Prisma
    Prisma <--> PG
    Domain <--> Vol
    API <--> Google
```

### Karakteristik Topologi Deployment
- **Isolasi jaringan internal:** PostgreSQL hanya mendengarkan jaringan internal Docker dan tidak mengekspos port ke internet publik.
- **HTTPS penuh tanpa buka port router:** `cloudflared` membangun koneksi keluar terenkripsi menuju Cloudflare Edge sehingga fitur browser yang mewajibkan *secure context* (`Geolocation API` dan kamera pemindai QR) bekerja langsung di ponsel.
- **Ketahanan restart:** Seluruh kontainer (`app`, `postgres`, `tunnel`) memakai `restart: unless-stopped` dengan volume persisten untuk basis data dan foto bukti lapangan.

---

## 2. Arsitektur Modul Internal

```mermaid
flowchart TD
    subgraph AppLayer["src/app/ (Routing & Transport)"]
        Pages["12 Halaman Publik & Panel\n/, /jelajah, /programs/[id], /klaim, /scorecard, /dokumen, /panduan, /masuk, /opd, /auditor"]
        Routes["20 Route Handlers\nsrc/app/api/**"]
    end

    subgraph CompLayer["src/components/ (Presentasi)"]
        Layout["Layout: SiteHeader, SiteFooter, RoleSwitcher, RoleGate"]
        PublicUI["Publik: ProgramMap, EvidenceTimeline, VerificationForm, ClaimFlow, ScorecardHero"]
        GovUI["Panel: OpdPanel, ProgressUpdateForm, AidBatchGenerator, AuditorPanel, BulkImport"]
        Primitives["UI Primitif: Button, Dialog, Tabs, Toast, Reveal"]
    end

    subgraph LibLayer["src/lib/ (Logika Domain & Utilitas)"]
        Core["reality-gap.ts, geo.ts, scorecard.ts, program-service.ts"]
        Sec["auth.ts, google-oauth.ts, rate-limit.ts, uploads.ts, validators.ts, navigation.ts"]
        Tools["image-proof.ts, csv-import.ts, qr-batch.ts, aid-claim.ts"]
        DB["db.ts (Prisma Singleton)"]
    end

    Pages --> CompLayer
    CompLayer --> Routes
    Pages --> Core
    Routes --> Sec
    Routes --> Core
    Routes --> DB
    Core --> DB
    CompLayer --> Tools
```

---

## 3. Spesifikasi Kontrak REST API (20 Route Handler / 24 Operasi)

Seluruh endpoint mengembalikan respons berformat JSON (kecuali `GET /api/uploads/[filename]` yang mengembalikan biner gambar dan endpoint OAuth yang melakukan HTTP `302 Redirect`). Validasi masukan menggunakan skema **Zod** (`src/lib/validators.ts`). Rincian payload tiap endpoint juga terdokumentasi di [`API-CONTRACT.md`](API-CONTRACT.md).

### 3.1 Kesehatan Sistem & Data Referensi
| Method & Path | Akses | Rate Limit | Fungsi & Respons Utama |
| :--- | :--- | :--- | :--- |
| `GET /api/health` | Publik | - | Mengecek status aplikasi dan koneksi PostgreSQL (`200 OK` / `503 Service Unavailable`). |
| `GET /api/agencies` | Publik | - | Mengembalikan daftar instansi OPD terdaftar beserta jumlah programnya. |
| `GET /api/scorecard` | Publik | - | Menghitung dan mengembalikan peringkat instansi, persentase kesesuaian, kasus rusak dini, dan rasio klarifikasi. |

### 3.2 Autentikasi dan Sesi
| Method & Path | Akses | Rate Limit | Fungsi & Respons Utama |
| :--- | :--- | :--- | :--- |
| `GET /api/auth/me` | Publik | - | Mengembalikan data sesi pengguna aktif (`user`), `googleAuthEnabled`, serta `demoModeEnabled`. |
| `POST /api/auth/login` | Publik | `authLogin` (10/15m per IP) & `authLoginAccount` (10/15m per email) | Memverifikasi `email` & `password`, menetapkan cookie JWT `HttpOnly`, mengembalikan `user`. Error: `401`, `429`. |
| `POST /api/auth/logout` | Publik | - | Menghapus cookie `saksidana_session` (`maxAge: 0`). |
| `GET /api/auth/google` | Publik | `googleAuth` (20/10m) | Memulai alur Google OAuth 2.0 PKCE (`S256`), menyimpan cookie `state` + `verifier`, redirect ke Google. |
| `GET /api/auth/google/callback` | Publik | `googleAuth` (20/10m) | Memverifikasi callback Google, menolak akun non-`citizen` (`google_role_restricted`), membuat/menautkan akun warga, dan menetapkan sesi. |
| `POST /api/auth/demo-switch` | Publik (khusus `DEMO_MODE=true`) | `demoSwitch` (40/1m) | Berpindah cepat ke akun seed sesuai `role` (`citizen`, `agency_admin`, `auditor`) untuk keperluan uji juri. |

### 3.3 Program, Progres Resmi, dan Verifikasi Warga
| Method & Path | Akses | Rate Limit | Fungsi & Respons Utama |
| :--- | :--- | :--- | :--- |
| `GET /api/programs` | Publik | - | Mengambil daftar program beserta ringkasan metrik. Mendukung query `search`, `type`, `status`, `category`, `agencyId`, dan `sort`. |
| `POST /api/programs` | `agency_admin`, `auditor` | `writeMutation` (45/10m) | Mendaftarkan program baru, memvalidasi tanggal & anggaran, lalu menghitung skor celah awal (`201`). Admin OPD dibatasi pada `agencyId` sendiri (`403`). |
| `GET /api/programs/[id]` | Publik | - | Mengambil detail lengkap program: `officialUpdates`, `citizenVerifications`, `aidDistributions` (tersamar), `gapAlerts`, `clarifications`, dan `actualUnitCost`. |
| `PATCH /api/programs/[id]` | `agency_admin` (milik sendiri), `auditor` | `writeMutation` (45/10m) | Memperbarui data anggaran/progres/jadwal program dan menghitung ulang skor *Reality Gap*. |
| `POST /api/programs/[id]/updates` | `agency_admin` (milik sendiri), `auditor` | `writeMutation` (45/10m) | Menambahkan dokumentasi progres resmi bertahap (`OfficialUpdate`), memperbarui pencairan & progres program, serta mengevaluasi ulang skor (`201`). |
| `POST /api/programs/[id]/verifications` | `citizen` | `writeMutation` (45/10m) | Menyimpan laporan lapangan warga, menghitung jarak Haversine & `isWithinRadius`, mengecek duplikasi `photoHash` (`409`), lalu mengevaluasi ulang skor (`201`). |

### 3.4 Bantuan Fisik (QR & Klaim)
| Method & Path | Akses | Rate Limit | Fungsi & Respons Utama |
| :--- | :--- | :--- | :--- |
| `GET /api/aid/claim` | Publik | `aidLookup` (60/10m) | Tanpa `?code`: mengembalikan daftar kode contoh demo & statistik. Dengan `?code=...`: mencari paket bantuan tersamar (`200` / `404`). |
| `POST /api/aid/claim` | Tamu (kode valid) atau `citizen` | `aidClaim` (20/10m) | Mencatat konfirmasi penerimaan (`received_intact`, `received_incomplete`, `not_received`), menolak klaim ulang (`409`), dan mengembalikan skor *Reality Gap* terbaru. |
| `POST /api/aid/batch` | `agency_admin` (milik sendiri), `auditor` | `writeMutation` (45/10m) | Membuat batch kode/QR bantuan unik untuk program bertipe `aid` (`201`). |

### 3.5 Klarifikasi, Impor Massal, dan Unggahan Foto
| Method & Path | Akses | Rate Limit | Fungsi & Respons Utama |
| :--- | :--- | :--- | :--- |
| `GET /api/clarifications` | `agency_admin`, `auditor` | - | Mengambil antrean klarifikasi (dapat difilter per `decision`). |
| `POST /api/clarifications` | `agency_admin` (milik sendiri), `auditor` | `writeMutation` (45/10m) | Mengajukan klarifikasi resmi OPD dengan status awal `pending` (`201`). |
| `PATCH /api/clarifications/[id]` | `auditor` | `writeMutation` (45/10m) | Menetapkan keputusan audit (`accepted`, `revision_required`, `escalated`) beserta `auditorNote`, `reviewedById`, dan `reviewedAt`. |
| `POST /api/import` | `auditor` | `writeMutation` (45/10m) | Mengimpor banyak program sekaligus dari payload `{ csv }` (maks 500 KB) atau `{ rows: [...] }` (maks 100 baris), memvalidasi tiap baris dengan Zod, menyimpan ke database, dan menghitung skor awal masing-masing program. |
| `POST /api/uploads` | Terautentikasi atau `claimCode` `unclaimed` valid | `upload` (25/10m) | Memvalidasi ukuran <= 3 MB, MIME + *magic bytes* (JPG/PNG/WebP), menolak hash SHA-256 duplikat (`409`), menyimpan file dengan nama UUID ke `storage/uploads`. |
| `GET /api/uploads/[filename]` | Publik | - | Memvalidasi pola nama file UUID (`SAFE_FILENAME_PATTERN`) untuk mencegah *path traversal*, lalu melayani berkas gambar dengan header `CSP: default-src 'none'; sandbox`. |

---

## 4. Arsitektur Keamanan Aplikasi

| Lapisan | Ancaman yang Dimigasi | Mekanisme Implementasi |
| :--- | :--- | :--- |
| **Autentikasi & Sesi** | *Credential stuffing*, *timing attack*, pencurian sesi XSS, *privilege escalation* via OAuth | `bcryptjs` cost 10 + `DUMMY_BCRYPT_HASH` *constant-time*; JWT `HS256` di cookie `HttpOnly`, `SameSite=Lax`, `Secure`; Google OAuth 2.0 PKCE (`S256`) dikunci khusus peran `citizen`. |
| **Otorisasi (RBAC)** | IDOR / manipulasi program milik instansi lain | Helper `hasRole` dan `canManageAgencyProgram` pada setiap route mutasi; validasi kesesuaian `user.agencyId === program.agencyId`. |
| **Redirect & Navigasi** | *Open Redirect* pasca-login | Fungsi `sanitizeNextPath` (klien & server) menolak protokol eksternal, `//`, backslash `\`, karakter kontrol, dan memverifikasi origin lewat `new URL`. |
| **Unggahan Berkas** | *File spoofing*, *path traversal*, XSS via SVG/HTML, foto daur ulang | Pemeriksaan *magic bytes* biner (hanya JPEG/PNG/WebP), batas 3 MB, penamaan ulang `randomUUID()`, regex ketat `SAFE_FILENAME_PATTERN`, header `CSP: default-src 'none'; sandbox`, dan pengecekan SHA-256 file mentah sebelum watermark. |
| **Impor & Ekspor CSV** | *CSV Formula Injection* (DDE/Excel) | `Papa.unparse(..., { escapeFormulae: true })` saat ekspor batch QR dan sanitasi/validasi Zod saat impor CSV/JSON. |
| **CSRF & Payload** | *Cross-Site Request Forgery* & *payload flooding* | Pengecekan header `Origin` & `Sec-Fetch-Site` pada seluruh endpoint mutasi (`POST`, `PATCH`) dan batas ukuran body JSON maksimal 1 MB. |
| **HTTP Headers & Cache** | Clickjacking, MIME sniffing, kebocoran cache privat | `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `CSP`, `HSTS`, `COOP`, `CORP`, `Permissions-Policy`, serta `Cache-Control: no-store, private` pada endpoint auth, klarifikasi, dan klaim bantuan. |
| **Rate Limiting** | Brute force login & spam laporan | Pembatasan laju *sliding window* in-memory (`src/lib/rate-limit.ts`) berdasarkan `cf-connecting-ip` / `x-forwarded-for` dengan 8 bucket terpisah dan pembersihan otomatis (`MAX_STORE_KEYS = 2.000`). |
