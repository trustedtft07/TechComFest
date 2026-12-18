# 02. Pemodelan Sistem (Diagram UML dan Alur Proses)

Dokumen ini memodelkan perilaku dan interaksi sistem **SaksiDana** menggunakan notasi UML (Use Case, Activity, Sequence, State) serta Flowchart algoritma utama sebelum dan selama pembangunan aplikasi.

---

## 1. Use Case Diagram

```mermaid
flowchart LR
    Tamu["Pengunjung Publik"]
    Warga["Warga (citizen)"]
    OPD["Admin OPD (agency_admin)"]
    Auditor["Auditor Inspektorat (auditor)"]
    Google["Google OAuth 2.0"]

    subgraph SaksiDana["Sistem Web SaksiDana"]
        UC1(["UC-01: Jelajah Peta & Detail Program"])
        UC2(["UC-02: Lihat Rapor Instansi & Dokumen"])
        UC3(["UC-03: Autentikasi & Kelola Sesi"])
        UC4(["UC-04: Kirim Verifikasi Lapangan GPS + Foto"])
        UC5(["UC-05: Klaim & Konfirmasi Bantuan QR"])
        UC6(["UC-06: Kelola Program & Progres Fisik"])
        UC7(["UC-07: Cetak & Ekspor Batch QR Bantuan"])
        UC8(["UC-08: Ajukan Klarifikasi Anomali"])
        UC9(["UC-09: Tinjau Antrean & Putuskan Audit"])
        UC10(["UC-10: Impor Massal Program CSV/JSON"])
        UC11(["UC-11: Hitung Skor Reality Gap"])
    end

    Tamu --> UC1
    Tamu --> UC2
    Tamu --> UC5

    Warga --> UC1
    Warga --> UC2
    Warga --> UC3
    Warga --> UC4
    Warga --> UC5

    OPD --> UC3
    OPD --> UC6
    OPD --> UC7
    OPD --> UC8

    Auditor --> UC3
    Auditor --> UC6
    Auditor --> UC9
    Auditor --> UC10

    UC3 -.-> Google
    UC4 -.->|include| UC11
    UC5 -.->|include| UC11
    UC6 -.->|include| UC11
    UC10 -.->|include| UC11
```

### 1.1 Spesifikasi Use Case Inti

#### UC-03: Autentikasi dan Kelola Sesi
- **Aktor:** Warga, Admin OPD, Auditor (eksternal: Google OAuth 2.0).
- **Prasyarat:** Pengguna membuka `/masuk` atau menekan tombol pengalih peran (saat `DEMO_MODE=true`).
- **Alur Utama (Surel & Kata Sandi):**
  1. Pengguna memasukkan surel dan kata sandi, lalu mengirim ke `POST /api/auth/login`.
  2. Sistem mengecek batas laju (*rate limit*) per IP dan per akun.
  3. Sistem memverifikasi kecocokan hash `bcryptjs` (menggunakan *dummy hash* jika pengguna tidak memiliki kata sandi lokal agar waktu respons konstan).
  4. Sistem menandatangani JWT (`HS256`, 7 hari), menetapkan cookie `HttpOnly`, lalu mengarahkan pengguna ke path tujuan yang sudah disanitasi (`sanitizeNextPath`).
- **Alur Alternatif (Google OAuth PKCE untuk Warga):**
  1. Warga menekan "Lanjut dengan Google" (`GET /api/auth/google`).
  2. Sistem membuat `state` dan `code_verifier` PKCE (`S256`), menyimpannya di cookie sementara, lalu mengalihkan ke Google.
  3. Pada `GET /api/auth/google/callback`, sistem menukar `code` dengan token, memverifikasi klaim `sub` dan `email`, menolak akun jika email terdaftar sebagai `agency_admin` atau `auditor` (`google_role_restricted`), atau membuat akun `citizen` baru secara otomatis.
- **Pascakondisi:** Cookie sesi `saksidana_session` aktif; navigasi header menyesuaikan peran.

#### UC-04: Kirim Verifikasi Lapangan Infrastruktur (GPS + Foto)
- **Aktor:** Warga (`citizen`).
- **Prasyarat:** Pengguna terautentikasi sebagai `citizen` dan membuka halaman `/programs/[id]`.
- **Alur Utama:**
  1. Pengguna memilih kondisi lapangan (`matches_spec`, `delayed`, `poor_quality`, `stalled_or_missing`) dan menulis catatan singkat.
  2. Pengguna mengambil lokasi GPS perangkat (atau memilih simulasi koordinat dalam/luar radius saat demo).
  3. Pengguna memilih foto lapangan; browser menghitung SHA-256 dari byte asli file mentah, mengompresi foto, dan membubuhkan watermark tanggal, koordinat, serta kode proyek via HTML5 Canvas.
  4. Browser mengunggah foto ke `POST /api/uploads` (validasi MIME, *magic bytes*, ukuran <= 3 MB, dan cek duplikasi `photoHash`).
  5. Browser mengirim laporan ke `POST /api/programs/[id]/verifications`.
  6. Server menghitung jarak Haversine, menyimpan `CitizenVerification`, lalu memicu evaluasi ulang *Reality Gap Engine* dalam satu transaksi database.
- **Alur Alternatif:**
  - Foto identik sudah pernah diunggah -> server mengembalikan `409 Conflict` dan menolak penyimpanan.
  - Koordinat berada di luar radius proyek -> laporan tetap tersimpan dengan `isWithinRadius = false`, namun tidak dihitung pada aturan konsensus negatif maupun rusak dini.
- **Pascakondisi:** Laporan tampil di *Evidence Timeline* dan skor program diperbarui.

#### UC-05: Klaim dan Konfirmasi Bantuan QR
- **Aktor:** Penerima Bantuan / Perwakilan Kelompok (Tamu tanpa sesi atau `citizen`).
- **Prasyarat:** Pengguna memiliki kode klaim (mis. `SKD-...`) atau memindai QR di halaman `/klaim`.
- **Alur Utama:**
  1. Pengguna memindai QR lewat kamera (`html5-qrcode`) atau mengetik kode klaim.
  2. Sistem memanggil `GET /api/aid/claim?code=...` untuk menampilkan rincian program, standar isi paket, dan nama penerima tersamar (`recipientMasked`).
  3. Pengguna memilih peran pengklaim (`recipient` atau `community_rep`), status penerimaan (`received_intact`, `received_incomplete`, `not_received`), catatan kualitas, serta foto opsional.
  4. Sistem memproses `POST /api/aid/claim`, mengubah `claimStatus` dan `claimedAt`, lalu memicu penghitungan ulang *Reality Gap Engine* untuk program bantuan tersebut.
- **Alur Alternatif:**
  - Kode tidak ditemukan -> `404 Not Found`.
  - Kode sudah pernah diklaim sebelumnya -> `409 Conflict`.
- **Pascakondisi:** Rasio distribusi paket dan skor celah program bantuan diperbarui seketika.

#### UC-06 & UC-08: Kelola Program, Progres Fisik, dan Klarifikasi OPD
- **Aktor:** Admin OPD (`agency_admin`) atau Auditor (`auditor`).
- **Prasyarat:** Pengguna login dengan peran sesuai; Admin OPD hanya dapat mengakses program milik `agencyId`-nya.
- **Alur Utama:**
  1. Admin OPD membuka `/opd/program/baru` untuk menambah program baru (`POST /api/programs`), atau memilih program di `/opd` untuk mengirim progres (`POST /api/programs/[id]/updates`) dengan validasi `0 <= budgetDisbursed <= budgetAllocated`.
  2. Untuk program bantuan, Admin OPD membuat batch kode/QR baru (`POST /api/aid/batch`) lalu mencetak kartu atau mengekspor CSV aman formula.
  3. Untuk program berstatus `needs_review` atau `anomaly`, Admin OPD mengirim klarifikasi resmi (`POST /api/clarifications`).
- **Pascakondisi:** Progres fisik, batch bantuan, atau klarifikasi `pending` tersimpan dan skor celah dihitung ulang.

#### UC-09 & UC-10: Keputusan Audit dan Impor Massal CSV/JSON
- **Aktor:** Auditor Inspektorat (`auditor`).
- **Prasyarat:** Pengguna login sebagai `auditor` dan membuka `/auditor`.
- **Alur Utama:**
  1. Sistem menampilkan antrean prioritas program diurutkan berdasarkan `realityGapScore` tertinggi.
  2. Auditor membuka klarifikasi berstatus `pending`, memeriksa bukti, lalu mengirim keputusan (`accepted`, `revision_required`, atau `escalated`) melalui `PATCH /api/clarifications/[id]`.
  3. Pada tab impor, Auditor memilih berkas CSV atau JSON; klien memvalidasi tiap baris dengan Zod dan memprediksi skor celah awal sebelum dikirim ke `POST /api/import`.
- **Pascakondisi:** Keputusan audit tercatat permanen di `clarifications` dan seluruh program baru hasil impor masuk ke peta publik beserta hasil evaluasi skornya.

---

## 2. Activity Diagram

### 2.1 Aktivitas Verifikasi Lapangan Infrastruktur oleh Warga

```mermaid
flowchart TD
    Start(["Mulai: Buka Halaman Detail Program"]) --> CekLogin{"Sudah login?"}
    CekLogin -- Tidak --> KeLogin["Arahkan ke /masuk?next=/programs/id"]
    KeLogin --> Selesai(["Selesai"])
    CekLogin -- Ya --> IsiForm["Pilih kondisi lapangan & tulis catatan"]
    IsiForm --> AmbilGPS["Ambil koordinat GPS perangkat atau simulasi demo"]
    AmbilGPS --> PilihFoto["Pilih / ambil foto bukti lapangan"]
    PilihFoto --> HashCanvas["Hitung SHA-256 byte asli & tempel watermark Canvas"]
    HashCanvas --> UploadAPI["Unggah foto ke POST /api/uploads"]
    UploadAPI --> CekFoto{"Valid & bukan duplikat?"}
    CekFoto -- Tidak --> ErrFoto["Tampilkan pesan error (400 / 409)"]
    ErrFoto --> PilihFoto
    CekFoto -- Ya --> KirimVerif["Kirim ke POST /api/programs/id/verifications"]
    KirimVerif --> Haversine["Server hitung jarak Haversine vs radiusMeters"]
    Haversine --> SimpanDB["Simpan CitizenVerification di PostgreSQL"]
    SimpanDB --> HitungGap["Jalankan ulang Reality Gap Engine (6 aturan)"]
    HitungGap --> UpdateUI["Perbarui skor, status, & Evidence Timeline"]
    UpdateUI --> Selesai
```

### 2.2 Aktivitas Klarifikasi OPD hingga Keputusan Auditor

```mermaid
flowchart TD
    Start(["Program berstatus Perlu Cek / Anomali"]) --> OPDBuka["Admin OPD buka Panel OPD (/opd)"]
    OPDBuka --> TulisKlarif["Tulis penjelasan klarifikasi & unggah foto perbaikan"]
    TulisKlarif --> SimpanPending["Simpan klarifikasi dengan status pending"]
    SimpanPending --> AntreanAuditor["Muncul di antrean Panel Auditor (/auditor)"]
    AntreanAuditor --> Tinjau["Auditor cek Evidence Timeline, Unit Cost, & klarifikasi"]
    Tinjau --> PilihPutusan{"Keputusan Auditor"}
    PilihPutusan -- Terverifikasi Wajar --> Acc["Status: accepted"]
    PilihPutusan -- Instruksi Perbaikan --> Rev["Status: revision_required"]
    PilihPutusan -- Audit Lanjutan --> Esc["Status: escalated"]
    Acc --> CatatAudit["Catat reviewedById, reviewedAt, & auditorNote"]
    Rev --> CatatAudit
    Esc --> CatatAudit
    CatatAudit --> TampilPublik["Jejak keputusan tampil terbuka di detail program & rapor"]
    TampilPublik --> End(["Selesai"])
```

---

## 3. Sequence Diagram

### 3.1 Sequence Diagram: Unggah Foto Bukti & Verifikasi Lapangan

```mermaid
sequenceDiagram
    actor Warga
    participant UI as Browser (VerificationForm + Canvas)
    participant UploadAPI as POST /api/uploads
    participant VerifAPI as POST /api/programs/[id]/verifications
    participant Engine as RealityGapEngine + Geo
    participant DB as PostgreSQL (Prisma)
    participant Disk as Storage (storage/uploads)

    Warga->>UI: Pilih foto, lokasi GPS, & kondisi
    UI->>UI: Hitung SHA-256 byte mentah & kompresi + watermark Canvas
    UI->>UploadAPI: Multipart FormData (file + rawPhotoHash)
    UploadAPI->>UploadAPI: Cek sesi, rate limit, ukuran <= 3MB, & magic bytes
    UploadAPI->>DB: Cek apakah photoHash sudah terdaftar
    alt Hash duplikat ditemukan
        DB-->>UploadAPI: Ditemukan
        UploadAPI-->>UI: 409 Conflict (Foto sudah pernah dipakai)
    else Foto valid dan unik
        UploadAPI->>Disk: Simpan file dengan nama UUID acak
        UploadAPI-->>UI: 201 Created (photoUrl, photoHash)
        UI->>VerifAPI: JSON (conditionStatus, comment, lat, lng, photoUrl, photoHash)
        VerifAPI->>VerifAPI: Validasi Zod & cek rate limit
        VerifAPI->>Engine: checkProjectRadius(programLat, programLng, lat, lng, radiusMeters)
        Engine-->>VerifAPI: distanceMeters, isWithinRadius
        VerifAPI->>DB: Transaksi: insert CitizenVerification
        VerifAPI->>Engine: evaluateRealityGap(dataProgramTerbaru)
        Engine-->>VerifAPI: score, status, alerts[]
        VerifAPI->>DB: Update Program & ganti GapAlert dalam transaksi
        DB-->>VerifAPI: Sukses
        VerifAPI-->>UI: 201 Created (verification, updatedScore, updatedStatus)
        UI-->>Warga: Tampilkan notifikasi sukses & segarkan Evidence Timeline
    end
```

### 3.2 Sequence Diagram: Login Google OAuth 2.0 (PKCE)

```mermaid
sequenceDiagram
    actor Warga
    participant UI as Browser (/masuk)
    participant AuthStart as GET /api/auth/google
    participant Google as Google OAuth 2.0
    participant Callback as GET /api/auth/google/callback
    participant DB as PostgreSQL (Prisma)

    Warga->>UI: Klik "Lanjut dengan Google"
    UI->>AuthStart: Request dengan parameter ?next=...
    AuthStart->>AuthStart: Sanitasi nextPath, buat state & PKCE verifier/challenge
    AuthStart-->>UI: Set cookie state+verifier, 302 Redirect ke Google
    UI->>Google: Persetujuan akun Google
    Google-->>UI: 302 Redirect ke /api/auth/google/callback?code=...&state=...
    UI->>Callback: Kirim code, state, dan cookie sementara
    Callback->>Callback: Verifikasi state cocok & tukar code + code_verifier ke Google
    Google-->>Callback: id_token / profil (sub, email, name)
    Callback->>DB: Cari user berdasarkan googleSub atau email
    alt Email terdaftar sebagai agency_admin atau auditor
        Callback-->>UI: 302 Redirect ke /masuk?authError=google_role_restricted
    else Akun warga baru atau sudah ada
        Callback->>DB: Create atau link akun dengan role citizen
        Callback->>Callback: Sign JWT HS256 & set cookie saksidana_session (HttpOnly)
        Callback-->>UI: 302 Redirect ke nextPath aman
    end
```

---

## 4. State Diagram

### 4.1 Siklus Status Verifikasi Program (`VerificationStatus`)

```mermaid
stateDiagram-v2
    [*] --> verified: Skor awal 0-29
    [*] --> needs_review: Skor awal 30-64
    [*] --> anomaly: Skor awal 65-100

    verified --> needs_review: Skor naik ke 30-64 (jadwal mundur / laporan awal)
    verified --> anomaly: Skor melonjak >= 65 (anomali ganda / rusak dini)
    needs_review --> verified: Skor turun ke 0-29 (progres & bukti terpenuhi)
    needs_review --> anomaly: Skor naik >= 65 (konsensus warga / defisit bantuan)
    anomaly --> needs_review: Skor turun ke 30-64 (sebagian celah teratasi)
    anomaly --> verified: Skor turun ke 0-29 (seluruh pemicu selesai)
```

### 4.2 Siklus Status Paket Bantuan (`AidClaimStatus`) dan Klarifikasi (`AuditorDecision`)

```mermaid
stateDiagram-v2
    state "Siklus Paket Bantuan" as Aid {
        [*] --> unclaimed: Batch QR dibuat OPD
        unclaimed --> received_intact: Konfirmasi diterima utuh
        unclaimed --> received_incomplete: Konfirmasi isi kurang / rusak
        unclaimed --> not_received: Konfirmasi barang belum diterima
    }

    state "Siklus Klarifikasi OPD" as Clarif {
        [*] --> pending: OPD mengirim klarifikasi
        pending --> accepted: Auditor nyatakan terverifikasi wajar
        pending --> revision_required: Auditor beri instruksi perbaikan
        pending --> escalated: Auditor rekomendasikan audit lanjutan
    }
```

---

## 5. Flowchart Algoritma *Reality Gap Engine*

```mermaid
flowchart TD
    A(["Mulai: evaluateRealityGap(input)"]) --> B["Inisialisasi alerts = [] dan hitung disbursementPct"]
    B --> C{"Aturan 1: Cair >= 80% & Fisik < 40% atau selisih >= 40?"}
    C -- Ya --> C1["Tambah BUDGET_PHYSICAL_GAP (+45 atau +30)"]
    C -- Tidak --> D
    C1 --> D{"Aturan 2: Progres < 100% & lewat jadwal / tidak update > 30 hari?"}
    D -- Ya --> D1["Tambah SCHEDULE_OVERRUN (+30, +20, atau +25)"]
    D -- Tidak --> E
    D1 --> E{"Aturan 3: >= 2 pelapor unik dalam radius lapor rusak/mangkrak?"}
    E -- Ya --> E1["Tambah CITIZEN_CONSENSUS_NEGATIVE (+40 jika >=3, +20 jika 2)"]
    E -- Tidak --> F
    E1 --> F{"Aturan 4: Selesai 100% & laporan rusak dalam radius <= 180 hari?"}
    F -- Ya --> F1["Tambah POST_HANDOVER_DECAY (+45 jika >=2, +30 jika 1)"]
    F -- Tidak --> G
    F1 --> G{"Aturan 5: Tipe aid & defisit konfirmasi / isi dipotong >= 20%?"}
    G -- Ya --> G1["Tambah AID_DEFICIT_OR_TAMPERING (+70, +45, atau +40)"]
    G -- Tidak --> H
    G1 --> H{"Aturan 6: Biaya satuan aktual > 125% patokan daerah?"}
    H -- Ya --> H1["Tambah UNIT_COST_OUTLIER (+35 jika >=150%, +25 jika >125%)"]
    H -- Tidak --> I
    H1 --> I["score = min(100, total scoreWeight alerts)"]
    I --> J{"Tentukan Status Verifikasi"}
    J -- "score >= 65" --> S1["status = anomaly"]
    J -- "30 <= score <= 64" --> S2["status = needs_review"]
    J -- "score < 30" --> S3["status = verified"]
    S1 --> Z(["Kembalikan { score, status, alerts }"])
    S2 --> Z
    S3 --> Z
```
