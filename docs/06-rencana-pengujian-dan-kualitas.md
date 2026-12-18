# 06. Rencana Pengujian Perangkat Lunak dan Manajemen Risiko

Dokumen ini merinci strategi pengujian (*Software Test Plan*), cakupan pengujian otomatis yang tersedia pada repositori, matriks kasus uji *Black-Box*, serta analisis risiko dan mitigasinya.

---

## 1. Strategi dan Tingkatan Pengujian

| Tingkat Pengujian | Alat / Metode | Tujuan Verifikasi |
| :--- | :--- | :--- |
| **Static Analysis & Type Check** | `tsc --noEmit`, `eslint . --max-warnings 0` | Menjamin konsistensi tipe TypeScript antara Prisma, API, dan UI serta mencegah kode mati atau bug sintaks. |
| **Unit Testing** | Vitest (`npm test`) | Menguji 6 aturan *Reality Gap Engine*, rumus Haversine, helper keamanan, sanitasi redirect, pembatasan RBAC rute, parsing klaim bantuan, validasi CSV/QR, dan perhitungan rapor instansi (41 kasus uji otomatis di 8 berkas). |
| **API Integration / Contract Test** | Skrip `npm run verify:live` (`scripts/verify-live-api.mjs`) | Menguji alur API end-to-end terhadap server berjalan (health check, auth, RBAC, mutasi, dan respons HTTP). |
| **Black-Box Functional Testing** | Pengujian skenario manual & browser headless | Memverifikasi setiap kebutuhan fungsional (`FR-01` s.d. `FR-15`) sesuai perspektif Tamu, Warga, Admin OPD, dan Auditor. |
| **Security & Hardening Test** | `tests/security-hardening.test.ts` + inspeksi header HTTP | Menguji ketahanan terhadap *open redirect*, *path traversal*, *magic-byte spoofing*, duplikasi foto SHA-256, *CSV Formula Injection*, rate limiting, dan header CSP/HSTS. |
| **Responsive & Cross-Device UAT** | Uji viewport `360px`, `390px`, `1024px`, `1440px` + perangkat HP HTTPS | Memastikan nol *horizontal overflow*, keterbacaan kontras WCAG AA, kamera pemindai QR, dan akses GPS nyata di ponsel. |

---

## 2. Cakupan Pengujian Otomatis (`tests/`)

| Berkas Uji | Modul yang Diuji | Fokus Skenario |
| :--- | :--- | :--- |
| `tests/reality-gap.test.ts` | `src/lib/reality-gap.ts`, `src/lib/geo.ts` | Keenam aturan deteksi (ambang batas sedang & tinggi), batas skor maksimal 100, klasifikasi status, dan akurasi jarak Haversine dalam/luar radius. |
| `tests/aid-claim.test.ts` | `src/lib/aid-claim.ts` | Ekstraksi kode klaim dari URL QR maupun teks mentah, penanganan format kode berawalan angka, dan guard URL tak valid. |
| `tests/google-oauth.test.ts` | `src/lib/google-oauth.ts`, `src/lib/navigation.ts` | Pembuatan PKCE challenge, sanitasi `nextPath` terhadap *open redirect* (`//`, `\`, URL eksternal, karakter kontrol). |
| `tests/governance-tools.test.ts` | `src/lib/csv-import.ts`, `src/lib/qr-batch.ts` | Format impor CSV & JSON `{ rows: [...] }`, validasi `endDate >= startDate` dan `budgetDisbursed <= budgetAllocated`, proteksi *CSV Formula Injection* saat impor/ekspor, serta format tanggal aman `NaN`. |
| `tests/scorecard.test.ts` | `src/lib/scorecard.ts` | Pengurutan peringkat instansi, persentase kesesuaian program, dan agregasi kasus rusak dini. |
| `tests/backend-helpers.test.ts` | `src/lib/uploads.ts`, `src/lib/rate-limit.ts` | Deteksi *magic bytes* JPEG/PNG/WebP, batas 3 MB, validasi regex nama file UUID, dan jendela rate limiting per bucket. |
| `tests/rbac-routes.test.ts` | `src/lib/navigation.ts`, endpoint warga & `/api/auth/me` | Pembatasan aksi warga (`/api/programs/[id]/verifications` & `/api/aid/claim`) agar menolak tamu/peran internal sesuai RBAC serta konsistensi flag `/api/auth/me`. |
| `tests/security-hardening.test.ts` | Auth, Upload, & Sanitasi | Pengujian regresi kontrol keamanan lintas endpoint sensitif. |

---

## 3. Matriks Kasus Uji Black-Box (Test Cases)

| ID | Acuan | Skenario Pengujian | Masukan / Prasyarat | Hasil yang Diharapkan |
| :--- | :--- | :--- | :--- | :--- |
| **TC-01** | FR-01, NFR-01 | Login valid dengan surel & kata sandi | Surel & sandi akun `opd@saksidana.simulasi` di `/masuk` | HTTP `200`, cookie `saksidana_session` (`HttpOnly`) terpasang, diarahkan ke `/opd`. |
| **TC-02** | FR-01, NFR-02 | Login dengan kata sandi salah berulang (>10x) | 11 percobaan gagal dalam 15 menit dari IP/akun sama | Respons `401` untuk 10 percobaan pertama, lalu `429 Too Many Requests` dengan `retryAfterSec`. |
| **TC-03** | FR-01 | Proteksi Open Redirect pasca-login | Akses `/masuk?next=https://evil.example` atau `/masuk?next=//evil.example` | `sanitizeNextPath` menolak target eksternal dan mengalihkan ke jalur internal aman (`/`). |
| **TC-04** | FR-01 | Pembatasan peran pada Google OAuth | Login Google memakai email akun `agency_admin` atau `auditor` | Ditolak dan diarahkan ke `/masuk?authError=google_role_restricted` dengan pesan jelas. |
| **TC-05** | FR-02 | Pergantian peran 1-klik Mode Demo | Klik peran `Auditor` pada widget pengalih peran saat `DEMO_MODE=true` | Sesi berubah ke `auditor`, header menampilkan `Panel Auditor`, dan klik ulang mengarahkan ke `/auditor`. |
| **TC-06** | FR-03 | Pemuatan Beranda & konsistensi metrik | Buka `/` sebagai Tamu | Total pagu, jumlah program, daftar anomali terurut berdasarkan `realityGapScore`, dan 3 besar rapor tampil tanpa error console. |
| **TC-07** | FR-04 | Filter & pencarian di Jelajah Peta | Buka `/jelajah`, filter tipe `aid` + status `anomaly` | Penanda peta SVG dan daftar kartu hanya menampilkan program bantuan berstatus anomali. |
| **TC-08** | FR-05 | Tampilan Detail Program & Unit Cost | Buka `/programs/[id]` untuk program dengan biaya satuan tinggi | Menampilkan `actualUnitCost` vs `unitCostBenchmark`, penjelasan tiap `GapAlert`, serta *Evidence Timeline* foto OPD vs warga. |
| **TC-09** | FR-06 | Kirim verifikasi lapangan di dalam radius | Login `citizen`, unggah foto JPG < 3 MB, koordinat dalam `radiusMeters`, kondisi `poor_quality` | Foto di-watermark, `POST /api/uploads` mengembalikan `201`, `isWithinRadius = true`, laporan tampil di timeline, skor dievaluasi ulang. |
| **TC-10** | FR-06, NFR-02 | Penolakan foto duplikat | Unggah ulang berkas gambar mentah identik yang sudah pernah dikirim | Server membandingkan SHA-256 byte mentah dan mengembalikan `409 Conflict` tanpa menyimpan laporan. |
| **TC-11** | NFR-02 | Penolakan file bukan gambar (spoofing) | Unggah file teks/HTML yang diganti ekstensi `.jpg` | `detectImageMimeFromBytes` menolak *magic bytes* tidak cocok dengan HTTP `400`. |
| **TC-12** | FR-06 | Verifikasi lapangan di luar radius | Koordinat pelapor lebih jauh dari `program.radiusMeters` | Laporan tersimpan dengan `isWithinRadius = false` dan tidak dihitung dalam pemicu `CITIZEN_CONSENSUS_NEGATIVE`. |
| **TC-13** | FR-07 | Klaim bantuan via QR / kode valid | Buka `/klaim?code=SKD-...`, pilih `received_incomplete`, kirim | Status kupon berubah, nama penerima tetap tersamar (`recipientMasked`), respons memuat skor celah terbaru. |
| **TC-14** | FR-07 | Penolakan klaim ulang kode yang sama | Kirim ulang `POST /api/aid/claim` pada kode yang sudah diklaim | Server menolak dengan `409 Conflict`. |
| **TC-15** | FR-08 | Deteksi Rusak Dini (`POST_HANDOVER_DECAY`) | Program progres 100% dengan `handoverDate` < 180 hari menerima laporan rusak dalam radius | Memicu peringatan `POST_HANDOVER_DECAY` (+30 atau +45) dan status berubah dari hijau (`verified`). |
| **TC-16** | FR-09 | Rapor Instansi & grafik perbandingan | Buka `/scorecard` di desktop `1440px` dan mobile `360px` | Podium `#1-#3` tampil dengan gradasi halus di desktop, kartu kontras tinggi di mobile, dan grafik Recharts tampil tanpa overflow. |
| **TC-17** | FR-10 | Validasi form Tambah Program OPD | Login `agency_admin`, isi `endDate < startDate` atau `budgetDisbursed > budgetAllocated` | Form menolak sebelum kirim API dan menampilkan pesan kesalahan bahasa Indonesia yang jelas. |
| **TC-18** | FR-10 | Pembatasan akses lintas instansi (IDOR) | Login `agency_admin` Instansi A, coba `POST /api/programs/[id_instansi_B]/updates` | Server menolak dengan HTTP `403 Forbidden`. |
| **TC-19** | FR-11 | Pembuatan batch QR & proteksi ekspor CSV | Login `agency_admin`, buat 5 kode QR bantuan dengan catatan berawalan `=SUM(A1)` lalu ekspor CSV | Kartu QR tampil untuk dicetak dan sel berbahaya pada CSV ter-escape aman oleh `escapeFormulae: true`. |
| **TC-20** | FR-12, FR-13 | Siklus klarifikasi OPD -> keputusan Auditor | OPD kirim klarifikasi (`pending`), lalu Auditor ubah ke `revision_required` | Klarifikasi tercatat dengan `reviewedById`, `reviewedAt`, dan `auditorNote`; tampil di detail program. |
| **TC-21** | FR-13 | Akses tidak sah ke endpoint keputusan audit | Login `agency_admin`, panggil `PATCH /api/clarifications/[id]` | Server menolak dengan HTTP `403 Forbidden`. |
| **TC-22** | FR-14 | Impor massal CSV/JSON oleh Auditor | Unggah `public/samples/apbd-sirup-pemda-2026.csv` di `/auditor` | Pratinjau Zod menampilkan validasi tiap baris dan prediksi skor, lalu seluruh baris valid tersimpan ke database. |
| **TC-23** | FR-15 | Mode cetak dokumen program | Buka `/programs/[id]/dokumen` lalu jalankan *Print Preview* | Header, footer, dan widget peran otomatis tersembunyi; isi ringkasan tercetak utuh tanpa elemen terpotong. |
| **TC-24** | NFR-05 | Uji responsivitas 360px & navigasi keyboard | Buka seluruh halaman publik pada lebar `360px` dan navigasikan memakai `Tab`/`Enter`/`Escape` | Nol *horizontal overflow*, tombol minimal `44px`, fokus selalu terlihat, dan drawer mobile menutup dengan `Escape`. |

---

## 4. Manajemen Risiko dan Mitigasi

| Kategori | Risiko | Dampak | Strategi Mitigasi |
| :--- | :--- | :---: | :--- |
| **Data** | Belum tersedianya API real-time resmi APBD/SIPD untuk semua daerah | Sedang | Menyediakan *seed dataset* realistis mengikuti struktur APBD/SiRUP serta fitur Impor CSV/JSON agar instansi atau penguji dapat memasukkan data baru kapan saja. |
| **Integritas Laporan** | Laporan palsu, spam, atau unggahan foto lama berulang | Tinggi | Validasi jarak Haversine, watermark otomatis waktu/koordinat di Canvas, pengecekan hash SHA-256 berkas asli, aturan konsensus minimal 2-3 pelapor unik, rate limiting, dan hak klarifikasi terbuka bagi OPD. |
| **Privasi** | Kebocoran data pribadi penerima bantuan sosial | Tinggi | Tidak menyimpan maupun mengekspos NIK, nomor HP, atau alamat rumah lengkap; publik hanya melihat `recipientMasked`, `regionSubarea`, dan rasio agregat. |
| **Kesenjangan Akses** | Penerima bantuan di wilayah pelosok tidak memiliki ponsel pintar | Sedang | Mendukung peran perwakilan kelompok (`community_rep`: pengurus RT/RW, Gapoktan, kader posyandu) saat konfirmasi paket bantuan. |
| **Operasional / Hosting** | Gangguan listrik atau internet pada server mandiri selama masa penilaian | Tinggi | Mengaktifkan `restart: unless-stopped` pada seluruh kontainer Docker, memantau `/api/health`, serta menyiapkan opsi migrasi cloud (Vercel + PostgreSQL terkelola) apabila dibutuhkan ketersediaan 24/7. |
| **OAuth Produksi** | Google OAuth Consent Screen masih berstatus *Testing* sehingga pengguna publik ditolak | Tinggi | Memublikasikan OAuth Consent Screen ke status *In production* sebelum masa uji publik dan tetap menyediakan alur login email/demo sebagai cadangan. |
