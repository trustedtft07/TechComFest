# Kontrak REST API Saksidana

Panduan cepat 20 Route Handler (24 operasi REST API) backend untuk Anggota 2 (Portal Publik, Peta, Aksi Warga) dan Anggota 3 (Panel OPD, Panel Auditor, Scorecard). Seluruh tipe TypeScript berada di `src/types/index.ts` dan skema validasi di `src/lib/validators.ts`.

## Cara Pakai Tanpa Install Database (Anggota 2 & 3)

1. Salin `.env.example` menjadi `.env`.
2. Aktifkan `DEV_API_PROXY_URL` mengarah ke URL HTTPS server dari Anggota 1.
3. Jalankan `npm install` lalu `npm run dev` dan buka `http://localhost:3000`.
4. Panggil seluruh endpoint di kode frontend memakai path relatif `fetch("/api/...")` dengan cookie sesi otomatis ikut terkirim (same-origin).

## Ringkasan Keamanan yang Aktif di API

* Semua endpoint mutasi (`POST`, `PATCH`) memeriksa header `Origin` & `Sec-Fetch-Site` (perlindungan CSRF), membatasi payload JSON maks 1 MB, dan menerapkan *rate limit* per IP (`429 Too Many Requests` + `Retry-After`).
* `POST /api/auth/demo-switch` dapat dinonaktifkan pada deployment non-demo via `DEMO_MODE=false`.
* `POST /api/uploads` mewajibkan sesi login **atau** menyertakan field `claimCode` yang valid dan masih berstatus `unclaimed` (mencegah spam file anonim).
* Field `photoUrl` / `proofPhotoUrl` / `evidencePhotoUrl` hanya menerima path lokal hasil `/api/uploads/...`, `/placeholders/...`, atau `/demo-photos/...`.
* Semua input teks menolak awalan karakter formula CSV (`=`, `+`, `@`).

---

## Daftar Endpoint

### 1. Kesehatan Sistem & Autentikasi
| Method | Endpoint | Akses | Keterangan |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Publik | Cek status server & koneksi PostgreSQL (`{ ok, service, database, timestamp }`). |
| `GET` | `/api/auth/me` | Publik | Mengembalikan `{ user: SessionUser \| null, googleAuthEnabled: boolean, demoModeEnabled: boolean }` dari cookie JWT HttpOnly. |
| `GET` | `/api/auth/google` | Publik | Mulai login Google OAuth 2.0 **khusus peran `citizen`** (opsional `?next=/path` lokal). Jika gagal/ditolak, redirect kembali dengan `?authError=...`. |
| `GET` | `/api/auth/google/callback` | Callback Google | Redirect URI OAuth dari Google (didaftarkan di Google Cloud Console). |
| `POST` | `/api/auth/demo-switch` | Publik | 1-klik pindah peran demo untuk juri. Body: `{ "role": "citizen" \| "agency_admin" \| "auditor" }`. |
| `POST` | `/api/auth/login` | Publik | Login email & kata sandi. Body: `{ "email", "password" }`. |
| `POST` | `/api/auth/logout` | Publik | Menghapus cookie sesi aktif. |

Catatan tombol Login Google di UI: tampilkan tombol `<a href="/api/auth/google?next=...">` hanya ketika `GET /api/auth/me` mengembalikan `googleAuthEnabled: true`. Kemungkinan nilai query `?authError=` saat redirect balik: `google_not_configured`, `google_cancelled`, `google_state_invalid`, `google_token_exchange_failed`, `google_token_invalid`, `google_role_restricted` (akun OPD/Auditor ditolak masuk lewat Google), `google_account_conflict`.

### 2. Data Publik, Peta, & Scorecard
| Method | Endpoint | Akses | Keterangan |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/agencies` | Publik | Daftar seluruh instansi (`{ agencies: AgencyDto[] }`) untuk dropdown filter & form OPD. |
| `GET` | `/api/programs` | Publik | Mengembalikan `{ overview: PublicImpactOverviewDto, programs: ProgramSummaryDto[] }`. Query opsional: `type` (`infrastructure`\|`aid`), `status` (`verified`\|`needs_review`\|`anomaly`), `category`, `agencyId`, `region`, `search`, `sort` (`gap_desc`\|`budget_desc`\|`recent`). |
| `GET` | `/api/programs/[id]` | Publik | Detail lengkap program (`{ program: ProgramDetailDto }` termasuk `officialUpdates`, `citizenVerifications`, `aidDistributions` tersamarkan, `gapAlerts`, `clarifications`). |
| `GET` | `/api/scorecard` | Publik | Rapor akuntabilitas tiap instansi (`{ scorecard: AgencyScorecardDto[] }`). |

### 3. Aksi Warga & Penerima Bantuan
| Method | Endpoint | Akses | Keterangan |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/uploads` | Login atau `claimCode` valid | `multipart/form-data` dengan field `file` (JPG/PNG/WebP maks 3 MB, cek magic bytes + tolak duplikat `SHA-256`), plus opsional `claimCode` bila penerima belum login. Mengembalikan `{ photoUrl, photoHash, sizeBytes }`. |
| `GET` | `/api/uploads/[filename]` | Publik | Menyajikan foto bukti yang tersimpan di volume server. |
| `POST` | `/api/programs/[id]/verifications` | `citizen` | Kirim verifikasi lapangan warga (`conditionStatus`, `comment`, `photoUrl`, `photoHash`, `latitude`, `longitude`, `isSimulatedLocation`). Menghitung jarak Haversine & memperbarui skor *Reality Gap*. |
| `GET` | `/api/aid/claim` | Publik | Tanpa query: mengembalikan 5 sampel `claimCode` demo yang belum diklaim. Dengan `?code=SKD-...`: mengembalikan info paket dan status klaimnya. |
| `POST` | `/api/aid/claim` | Tamu (kode unik) atau `citizen` | Konfirmasi penerimaan bantuan (`claimCode`, `claimStatus`, `qualityNote?`, `proofPhotoUrl?`, `proofPhotoHash?`, `claimedByRole`). Menolak klaim ganda (`409`) dan memperbarui skor *Reality Gap*. |

### 4. Panel OPD & Panel Auditor
| Method | Endpoint | Akses | Keterangan |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/programs` | `agency_admin`, `auditor` | Tambah program baru dan langsung menghitung skor *Reality Gap* awal. |
| `PATCH` | `/api/programs/[id]` | `agency_admin` (milik OPD), `auditor` | Perbarui `title`, `description`, `budgetDisbursed`, `officialProgressPct`, atau `handoverDate`. |
| `POST` | `/api/programs/[id]/updates` | `agency_admin` (milik OPD), `auditor` | Unggah progres resmi (`stage_0`, `stage_50`, `stage_100`, `post_handover`, `distribution_batch`) beserta foto bukti. |
| `POST` | `/api/aid/batch` | `agency_admin` (milik OPD), `auditor` | Membuat batch kode klaim QR baru (`programId`, `regionSubarea`, `expectedPackageSpec`, `count` maks 200) tanpa karakter ambigu (`0/O/1/I/L`). |
| `GET` | `/api/clarifications` | `agency_admin`, `auditor` | Antrean klarifikasi (`{ clarifications: ClarificationQueueItemDto[] }`), filter opsional `?decision=pending\|accepted\|revision_required\|escalated`. |
| `POST` | `/api/clarifications` | `agency_admin` (milik OPD), `auditor` | Kirim klarifikasi resmi & bukti foto perbaikan ke *audit trail*. |
| `PATCH` | `/api/clarifications/[id]` | `auditor` | Tetapkan keputusan audit (`accepted`, `revision_required`, `escalated`) + `auditorNote`. |
| `POST` | `/api/import` | `auditor` | Impor massal program (`{ csv: string }` maks 500 KB atau `{ rows: [...] }` maks 100 baris) dan langsung dipindai *Reality Gap Engine*. Contoh CSV tersedia di `/samples/program-impor-demo.csv`. |
