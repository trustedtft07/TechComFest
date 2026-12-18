# 01. Spesifikasi Kebutuhan Perangkat Lunak (SKPL / SRS)

**Nama Sistem:** SaksiDana (Platform Pemantauan Anggaran dan Verifikasi Wujud Nyata)
**Konteks Proyek:** Techcomfest 2027 — Web Application Competition (Sub-Tema 1: Smart Governance & Public Service, SDG 16)
**Versi Dokumen:** 1.0
**Acuan Standar:** IEEE 830 / ISO/IEC/IEEE 29148 (disesuaikan untuk skala pengembangan tim ringkas)

---

## 1. Pendahuluan

### 1.1 Latar Belakang dan Rumusan Masalah
Laporan serapan anggaran pemerintah daerah sering menampilkan realisasi administratif hingga 100%, namun masyarakat di lapangan tidak memiliki saluran terstruktur untuk mencocokkan nilai anggaran keluar terhadap wujud fisik proyek atau keutuhan paket bantuan yang diterima. Masalah yang sering berulang terbagi dua:

1. **Infrastruktur fisik:** pengerjaan jalan, jembatan, saluran irigasi, atau rehabilitasi fasilitas publik yang mangkrak, jauh tertinggal dari pencairan dana, melebihi patokan biaya satuan wajar, atau rusak dini dalam hitungan bulan setelah serah terima 100%.
2. **Bantuan fisik kepada warga:** bantuan pangan, bibit/pupuk, alsintan, atau paket usaha yang anggarannya sudah cair tetapi penyalurannya minim konfirmasi, isinya berkurang, atau kualitasnya tidak sesuai standar.

Portal publik yang ada saat ini cenderung terpisah antara laporan serapan makro (APBD/SIKD), proses lelang (LPSE/SiRUP), dan kanal aduan umum (SP4N-LAPOR!). Belum ada sistem yang menautkan langsung pagu dan pencairan anggaran, spesifikasi fisik, koordinat lokasi, dokumentasi bertahap, serta verifikasi lapangan warga dalam satu jejak audit terbuka.

### 1.2 Tujuan Sistem
SaksiDana dirancang untuk:
1. Membuka data program infrastruktur dan bantuan fisik secara terukur hingga level lokasi, biaya satuan, dan progres fisik.
2. Melibatkan warga di sekitar lokasi proyek dan penerima bantuan sebagai verifikator lapangan melalui bukti foto ber-GPS dan kode QR kupon bantuan tanpa membuka data pribadi penerima (NIK/nomor telepon).
3. Mendeteksi indikasi kesenjangan realisasi secara otomatis dan deterministik melalui 6 aturan *Reality Gap Engine* (skor 0-100).
4. Menyediakan alur kerja tindak lanjut yang jelas bagi Admin OPD (pembaruan progres, pencetakan QR, klarifikasi) dan Auditor Inspektorat (antrean prioritas anomali, impor data massal, penetapan keputusan audit).

### 1.3 Ruang Lingkup dan Batasan Sistem
- **Cakupan sistem:** Aplikasi web responsif (desktop dan mobile) yang mencakup Portal Publik, Panel OPD, Panel Auditor, Rapor Instansi (*Accountability Scorecard*), dan REST API terpadu dalam satu monorepo Next.js + PostgreSQL.
- **Di luar cakupan (Out of Scope):**
  - Integrasi langsung ke sistem transaksi perbankan daerah atau API tertutup kementerian (diganti dengan fitur impor data massal CSV/JSON yang mengikuti format APBD/SiRUP serta dataset awal).
  - Penyimpanan dan publikasi data kependudukan sensitif (NIK, KK, nomor HP, alamat rumah lengkap).
  - Penetapan status hukum pidana (sistem menggunakan label objektif berbasis indikator: *Selaras*, *Perlu Cek Lapangan*, dan *Anomali Wujud*).
- **Asumsi operasional:**
  - Aplikasi disajikan melalui HTTPS penuh agar `Geolocation API` dan akses kamera browser (`html5-qrcode`) berfungsi di perangkat seluler.
  - Akun instansi (`agency_admin`) dan auditor (`auditor`) disediakan secara terbatas oleh administrator sistem (tidak dibuka registrasi mandiri demi integritas data).

---

## 2. Profil Stakeholder dan Hak Akses (RBAC)

### 2.1 Daftar Aktor
| Aktor | Peran di Sistem (`UserRole`) | Deskripsi Singkat |
| :--- | :--- | :--- |
| **Pengunjung Publik (Tamu)** | Tanpa sesi login | Membaca seluruh data publik, peta program, bukti lapangan, dokumen ringkas, panduan, dan rapor instansi. |
| **Warga / Penerima Bantuan** | `citizen` | Masuk melalui Google OAuth 2.0 (PKCE) atau akun terdaftar untuk mengirim laporan verifikasi lapangan ber-GPS dan memindai/mengklaim kode QR bantuan. |
| **Admin OPD / Instansi** | `agency_admin` | Mengelola program milik instansinya sendiri: menambah program baru, memperbarui progres fisik & pencairan, mencetak batch QR bantuan, dan mengirim klarifikasi resmi atas temuan anomali. |
| **Auditor Inspektorat** | `auditor` | Memantau seluruh program lintas instansi melalui antrean prioritas skor tertinggi, mengimpor data program massal (CSV/JSON), serta memverifikasi dan memutus klarifikasi dari OPD. |

### 2.2 Matriks Kontrol Akses (RBAC)
| Kemampuan / Sumber Daya | Tamu | `citizen` | `agency_admin` | `auditor` |
| :--- | :---: | :---: | :---: | :---: |
| Lihat Beranda, Jelajah Peta, Detail Program, Dokumen, Rapor, Panduan | Ya | Ya | Ya | Ya |
| Cek status kode bantuan (`GET /api/aid/claim`) | Ya | Ya | Ya | Ya |
| Klaim / konfirmasi penerimaan paket bantuan (`POST /api/aid/claim`) | Ya (dengan kode unik) | Ya | Tidak | Tidak |
| Kirim verifikasi lapangan GPS + foto (`POST /api/programs/:id/verifications`) | Tidak | Ya | Tidak | Tidak |
| Unggah file foto bukti (`POST /api/uploads`) | Tidak (kecuali lewat alur klaim ber-token/kode) | Ya | Ya | Ya |
| Tambah program baru (`POST /api/programs`) | Tidak | Tidak | Ya (instansi sendiri) | Ya (semua instansi) |
| Ubah data program / unggah progres resmi (`PATCH /api/programs/:id`, `POST /api/programs/:id/updates`) | Tidak | Tidak | Ya (instansi sendiri) | Ya |
| Buat batch kode/QR bantuan (`POST /api/aid/batch`) | Tidak | Tidak | Ya (program instansi sendiri) | Ya |
| Ajukan klarifikasi OPD (`POST /api/clarifications`) | Tidak | Tidak | Ya (program instansi sendiri) | Ya |
| Tinjau & putuskan klarifikasi (`PATCH /api/clarifications/:id`) | Tidak | Tidak | Tidak | Ya |
| Impor program massal CSV/JSON (`POST /api/import`) | Tidak | Tidak | Tidak | Ya |
| Akses Panel OPD (`/opd`, `/opd/program/baru`) | Tidak | Tidak | Ya | Ya |
| Akses Panel Auditor (`/auditor`) | Tidak | Tidak | Tidak | Ya |

---

## 3. Kebutuhan Fungsional (Functional Requirements)

Prioritas menggunakan metode MoSCoW (`Must` = wajib pada rilis utama, `Should` = penting untuk kelengkapan pengalaman uji).

| Kode | Kategori | Deskripsi Kebutuhan Fungsional | Prioritas | Kriteria Penerimaan |
| :--- | :--- | :--- | :---: | :--- |
| **FR-01** | Autentikasi & Sesi | Sistem mendukung login surel + kata sandi untuk semua peran, login Google OAuth 2.0 (PKCE) khusus peran `citizen` (auto-provision warga baru), logout, serta pemeriksaan sesi aktif (`GET /api/auth/me`). | Must | Sesi disimpan dalam HttpOnly JWT cookie; akun non-warga tidak dapat mengambil alih lewat Google OAuth; redirect pasca-login menolak URL eksternal (*open redirect*). |
| **FR-02** | Mode Uji Juri | Saat `DEMO_MODE=true`, sistem menyediakan pergantian peran 1-klik (`citizen`, `agency_admin`, `auditor`) di halaman `/masuk` dan widget pengalih peran. | Should | Sesi langsung berubah sesuai peran terpilih dan navigasi mengarahkan ke halaman panel yang sesuai tanpa error. |
| **FR-03** | Ringkasan Publik (Beranda) | Sistem menampilkan agregat total pagu dipantau, jumlah program infrastruktur dan bantuan, daftar program anomali prioritas, dan ringkasan 3 besar rapor instansi. | Must | Angka agregat dihitung langsung dari database tanpa duplikasi kueri N+1 dan tampil rapi di layar 360px hingga 1440px. |
| **FR-04** | Jelajah & Peta Interaktif | Sistem menyediakan halaman `/jelajah` berisi peta interaktif Leaflet dengan penanda SVG berbeda untuk infrastruktur vs bantuan serta 3 warna status, dilengkapi pencarian teks dan filter tipe, status, kategori, instansi, dan urutan skor. | Must | Filter memperbarui daftar dan penanda peta secara konsisten; tombol lokasi perangkat menangani browser tanpa dukungan Geolocation secara aman. |
| **FR-05** | Detail Program & Evidence Timeline | Halaman `/programs/[id]` menampilkan rincian anggaran, persentase pencairan vs progres fisik, perbandingan biaya satuan (*actualUnitCost* vs *unitCostBenchmark*), daftar aturan anomali yang aktif beserta penjelasannya, serta lini masa perbandingan foto resmi OPD vs foto warga. | Must | Seluruh metrik dan penjelasan aturan tampil akurat sesuai hasil `evaluateRealityGap`. |
| **FR-06** | Verifikasi Lapangan Warga | Pengguna terautentikasi dapat mengirim laporan kondisi proyek (`matches_spec`, `delayed`, `poor_quality`, `stalled_or_missing`) dengan koordinat GPS (atau simulasi demo dalam/luar radius) dan foto bukti ber-watermark otomatis (waktu, koordinat, kode proyek). | Must | Sistem menghitung jarak Haversine terhadap titik proyek, menandai `isWithinRadius`, menolak foto duplikat berdasarkan SHA-256 file mentah (`409 Conflict`), dan langsung menghitung ulang skor celah program. |
| **FR-07** | Konfirmasi Penerimaan Bantuan (QR) | Halaman `/klaim` mendukung pemindaian QR lewat kamera perangkat maupun input manual kode klaim (termasuk query `?code=...`) untuk mencatat status paket (`received_intact`, `received_incomplete`, `not_received`) oleh penerima atau perwakilan kelompok. | Must | Kode valid hanya bisa diklaim sekali; identitas penerima tetap disamarkan (`recipientMasked`); skor celah program bantuan langsung diperbarui sesudah klaim. |
| **FR-08** | Mesin Deteksi Celah Realisasi | Sistem menjalankan 6 aturan deteksi deterministik secara otomatis setiap kali program dibuat, diimpor, diperbarui progresnya, diverifikasi warga, atau diklaim bantuannya. | Must | Menghasilkan skor `0-100`, status (`verified`, `needs_review`, `anomaly`), dan daftar `GapAlert` yang tersimpan konsisten di database dalam satu transaksi. |
| **FR-09** | Rapor Instansi (Scorecard) | Halaman `/scorecard` memeringkat seluruh instansi berdasarkan persentase kesesuaian program, menampilkan podium 3 teratas, grafik perbandingan visual, jumlah kasus rusak dini, dan rekap tindak lanjut klarifikasi. | Must | Peringkat terhitung dinamis dari seluruh data program dan klarifikasi tiap instansi. |
| **FR-10** | Manajemen Program & Progres OPD | Admin OPD dapat mendaftarkan program baru (`/opd/program/baru`) serta mengunggah pembaruan progres bertahap (`stage_0`, `stage_50`, `stage_100`, `post_handover`, `distribution_batch`) beserta realisasi pencairan dana dan foto berkoordinat. | Must | Validasi menolak `budgetDisbursed > budgetAllocated`, `endDate < startDate`, dan koordinat tidak valid sebelum berkas foto diunggah; Admin OPD hanya dapat mengubah program milik instansinya. |
| **FR-11** | Generator Batch QR Bantuan | Admin OPD dapat menghasilkan batch kode/QR klaim bantuan baru untuk program bertipe `aid`, menampilkan pratinjau kartu cetak, dan mengekspor daftar kode ke berkas CSV. | Must | Kode unik tidak memakai karakter ambigu; ekspor CSV melindungi sel dari *CSV Formula Injection* (`escapeFormulae: true`). |
| **FR-12** | Klarifikasi OPD & Jejak Audit | Admin OPD dapat mengajukan klarifikasi tertulis dan foto tindak lanjut untuk program yang memiliki catatan anomali atau perlu tinjauan. | Must | Klarifikasi tersimpan permanen di tabel `clarifications` dengan status awal `pending` dan tampil pada halaman detail program serta antrean auditor. |
| **FR-13** | Panel Auditor & Keputusan Audit | Auditor dapat melihat antrean prioritas program diurutkan dari skor celah tertinggi, membuka detail program, serta menetapkan keputusan klarifikasi (`accepted`, `revision_required`, `escalated`) disertai catatan auditor. | Must | Keputusan auditor tersimpan bersama `reviewedById` dan `reviewedAt`; hanya peran `auditor` yang diizinkan memanggil endpoint keputusan. |
| **FR-14** | Impor Data Massal (CSV/JSON) | Auditor dapat mengunggah file CSV atau JSON berisi daftar program baru, memeriksa pratinjau validasi Zod beserta prediksi skor awal di klien, lalu menyimpannya secara massal ke server. | Must | Mendukung format CSV standar maupun JSON `{ rows: [...] }` / array; baris cacat dilaporkan spesifik per nomor baris tanpa merusak baris lain. |
| **FR-15** | Direktori Dokumen & Panduan | Sistem menyediakan halaman ringkasan dokumen program (`/dokumen`, `/programs/[id]/dokumen`) yang ramah cetak (`@media print`) serta halaman panduan penggunaan (`/panduan`). | Should | Halaman cetak menyembunyikan header, footer, dan widget peran secara otomatis. |

---

## 4. Kebutuhan Non-Fungsional (Non-Functional Requirements)

| Kode | Atribut Kualitas | Spesifikasi Terukur |
| :--- | :--- | :--- |
| **NFR-01** | **Keamanan Autentikasi & Sesi** | Password di-hash menggunakan `bcryptjs` (cost 10) dengan perbandingan *constant-time* (`DUMMY_BCRYPT_HASH` saat akun tanpa password); sesi memakai JWT `HS256` dengan masa berlaku 7 hari pada cookie `HttpOnly`, `SameSite=Lax`, dan `Secure` di produksi; `JWT_SECRET` minimal 32 karakter. |
| **NFR-02** | **Keamanan Aplikasi Web** | Seluruh respons mengirim header keamanan (`Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `COOP`, `CORP`, `HSTS`, `Permissions-Policy`). Endpoint sensitif memiliki rate limiting per IP dan per akun. File upload divalidasi dengan pemeriksaan *magic bytes* (JPEG/PNG/WebP), ukuran maks 3 MB, penamaan ulang UUID acak, dan disajikan dengan header `CSP: default-src 'none'; sandbox`. |
| **NFR-03** | **Privasi Data (Minimisasi PII)** | Data pribadi penerima bantuan (NIK, telepon, alamat detail) tidak pernah disimpan pada tabel publik maupun dikirim melalui respons API publik; hanya inisial tersamar (`recipientMasked`) dan sub-wilayah (`regionSubarea`) yang ditampilkan. |
| **NFR-04** | **Kinerja & Ringan di Mobile** | Gambar utama terkompresi; aset statis (`/images/*`, `/demo-photos/*`, `/icons/*`) dilayani dengan `Cache-Control: public, max-age=2592000, stale-while-revalidate=31536000`; animasi hanya memakai properti GPU-composited (`transform`, `opacity`) tanpa pustaka animasi eksternal berat; efek `backdrop-blur` dinonaktifkan di layar kecil. |
| **NFR-05** | **Responsivitas & Aksesibilitas** | Nol *horizontal overflow* mulai lebar `360px` (mobile) hingga `1440px+` (desktop); kontras teks memenuhi WCAG AA (>= 4,5:1 teks normal, >= 3:1 teks besar/grafik); target sentuh tombol minimal `44px`; navigasi keyboard lengkap (`focus-visible`); menghormati `prefers-reduced-motion: reduce`; angka anggaran memakai `tabular-nums`. |
| **NFR-06** | **Reliabilitas & Ketersediaan** | Kontainer aplikasi, PostgreSQL, dan Cloudflare Tunnel dikonfigurasi dengan `restart: unless-stopped` dan volume persisten (`pgdata`, `storage/uploads`) agar data dan foto tetap utuh saat server restart. Endpoint `GET /api/health` memeriksa konektivitas database. |
| **NFR-07** | **Kejelasan & Keterlacakan Logika** | Seluruh penghitungan skor *Reality Gap* bersifat deterministik (input sama selalu menghasilkan skor dan daftar peringatan yang sama), diuji secara otomatis dengan unit test Vitest, dan dapat diaudit langsung dari kode sumber. |
| **NFR-08** | **Kompatibilitas Browser** | Berjalan normal pada peramban modern desktop dan mobile (Chrome, Edge, Safari, Firefox) dengan dukungan degradasi aman apabila perangkat tidak menyediakan Geolocation atau kamera. |

---

## 5. Spesifikasi Aturan Bisnis (Business Rules)

### 5.1 Enam Aturan *Reality Gap Engine* (`src/lib/reality-gap.ts`)
Skor total adalah penjumlahan bobot seluruh peringatan aktif dengan batas atas `100` (`min(100, sum(scoreWeight))`):

| Kode Aturan | Kondisi Pemicu Tingkat Tinggi (*High*) | Kondisi Pemicu Tingkat Sedang (*Medium*) | Bobot |
| :--- | :--- | :--- | :---: |
| `BUDGET_PHYSICAL_GAP` | Dana cair >= 80% dan progres fisik < 40%. | Dana cair >= 60% dan selisih `(cair% - fisik%) >= 40` poin. | 45 / 30 |
| `SCHEDULE_OVERRUN` | Belum 100% dan melewati `endDate` > 14 hari. | Belum 100% dan lewat 1-14 hari (bobot 20), atau belum ada pembaruan resmi > 30 hari (bobot 25). | 30 / 20 / 25 |
| `CITIZEN_CONSENSUS_NEGATIVE` | >= 3 pengguna unik di dalam radius melapor `poor_quality` atau `stalled_or_missing`. | Tepat 2 pengguna unik di dalam radius melapor `poor_quality` atau `stalled_or_missing`. | 40 / 20 |
| `POST_HANDOVER_DECAY` | Progres 100% dan terdapat >= 2 laporan kerusakan di dalam radius dalam 180 hari sejak `handoverDate` (atau `endDate`). | Progres 100% dan terdapat 1 laporan kerusakan di dalam radius dalam 180 hari pasca-serah terima. | 45 / 30 |
| `AID_DEFICIT_OR_TAMPERING` | Khusus `aid`: defisit (cair >= 80% & konfirmasi < 50%) DAN penyimpangan (>= 20% responden & min. 2 paket bermasalah) -> bobot 70; atau hanya penyimpangan -> bobot 45. | Khusus `aid`: hanya defisit penerimaan -> bobot 40. | 70 / 45 / 40 |
| `UNIT_COST_OUTLIER` | `(budgetAllocated / targetVolume) / unitCostBenchmark >= 1,50` (>= 150%). | Rasio biaya satuan `> 1,25` (> 125% hingga < 150%). | 35 / 25 |

### 5.2 Klasifikasi Status Verifikasi
- `0 - 29` -> **`verified`** (Selaras / Terbukti Nyata)
- `30 - 64` -> **`needs_review`** (Perlu Cek Lapangan)
- `65 - 100` -> **`anomaly`** (Anomali Wujud — Wajib Klarifikasi)

### 5.3 Validasi Radius Lokasi (Haversine)
Jarak antara koordinat pelapor dan koordinat proyek dihitung memakai rumus Haversine dengan jari-jari bumi `6.371.000` meter. Laporan dianggap berada di dalam radius (`isWithinRadius = true`) apabila `distanceMeters <= program.radiusMeters` (default `250` meter). Laporan di luar radius tetap dicatat sebagai referensi publik, namun tidak memicu aturan konsensus maupun rusak dini untuk mencegah manipulasi jarak jauh.

### 5.4 Anti-Duplikasi Bukti Foto
Hash SHA-256 dihitung di klien dari byte berkas gambar asli sebelum stempel watermark ditambahkan, lalu dikirim ke server dan diperiksa terhadap kolom `photoHash` pada `official_updates`, `citizen_verifications`, dan `aid_distributions`. Jika hash sudah pernah dipakai, server menolak dengan kode HTTP `409 Conflict`.
