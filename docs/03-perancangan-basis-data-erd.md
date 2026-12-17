# 03. Perancangan Basis Data (ERD, Skema Relasional, dan Kamus Data)

Basis data **SaksiDana** menggunakan **PostgreSQL 16** yang dikelola melalui **Prisma ORM 6** (`prisma/schema.prisma`). Skema dirancang dalam bentuk Normal Form ke-3 (3NF) dengan delapan entitas inti yang memisahkan data master instansi, identitas pengguna, program publik, bukti resmi OPD, verifikasi lapangan warga, distribusi kupon bantuan, hasil deteksi anomali, dan jejak klarifikasi audit.

---

## 1. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    agencies {
        string id PK
        string name
        string region
        string agency_type
        datetime created_at
    }

    users {
        string id PK
        string name
        string email UK
        string password_hash
        string google_sub UK
        enum role
        string agency_id FK
        datetime created_at
    }

    programs {
        string id PK
        string code UK
        string agency_id FK
        string title
        enum program_type
        string category
        string description
        string target_spec
        float target_volume
        string unit_label
        float unit_cost_benchmark
        float budget_allocated
        float budget_disbursed
        float disbursement_pct
        float official_progress_pct
        string contractor_or_distributor
        string region_name
        float latitude
        float longitude
        int radius_meters
        datetime start_date
        datetime end_date
        datetime handover_date
        int reality_gap_score
        enum verification_status
        boolean is_simulated
        datetime created_at
        datetime updated_at
    }

    official_updates {
        string id PK
        string program_id FK
        enum milestone_stage
        float reported_progress_pct
        string note
        string photo_url
        string photo_hash
        float latitude
        float longitude
        string created_by_id FK
        datetime created_at
    }

    citizen_verifications {
        string id PK
        string program_id FK
        string user_id FK
        enum condition_status
        string comment
        string photo_url
        string photo_hash
        float latitude
        float longitude
        float distance_meters
        boolean is_within_radius
        boolean is_simulated_location
        datetime created_at
    }

    aid_distributions {
        string id PK
        string program_id FK
        string claim_code UK
        string region_subarea
        string recipient_masked
        string expected_package_spec
        enum claim_status
        string quality_note
        string proof_photo_url
        string proof_photo_hash
        enum claimed_by_role
        datetime claimed_at
        datetime created_at
    }

    gap_alerts {
        string id PK
        string program_id FK
        enum rule_code
        enum severity
        int score_weight
        string explanation
        datetime detected_at
    }

    clarifications {
        string id PK
        string program_id FK
        string agency_id FK
        string submitted_by_id FK
        string response_note
        string evidence_photo_url
        enum auditor_decision
        string auditor_note
        string reviewed_by_id FK
        datetime created_at
        datetime reviewed_at
    }

    agencies ||--o{ users : "memiliki_admin"
    agencies ||--o{ programs : "menanggung_jawab"
    agencies ||--o{ clarifications : "mengajukan"
    programs ||--o{ official_updates : "memiliki_progres"
    programs ||--o{ citizen_verifications : "diverifikasi_oleh"
    programs ||--o{ aid_distributions : "menyalurkan_paket"
    programs ||--o{ gap_alerts : "memicu_peringatan"
    programs ||--o{ clarifications : "diklarifikasi"
    users ||--o{ official_updates : "mengunggah"
    users ||--o{ citizen_verifications : "melaporkan"
    users ||--o{ clarifications : "mengirim"
    users ||--o{ clarifications : "meninjau"
```

---

## 2. Definisi Enum

| Nama Enum | Nilai yang Diizinkan | Keterangan |
| :--- | :--- | :--- |
| `UserRole` | `citizen`, `agency_admin`, `auditor` | Pembagian peran pengguna pada sistem RBAC. |
| `ProgramType` | `infrastructure`, `aid` | Dua pilar utama: proyek infrastruktur fisik atau bantuan fisik ke warga. |
| `VerificationStatus` | `verified`, `needs_review`, `anomaly` | Status ringkas hasil klasifikasi skor *Reality Gap*. |
| `MilestoneStage` | `stage_0`, `stage_50`, `stage_100`, `post_handover`, `distribution_batch` | Tahap dokumentasi resmi yang diunggah Admin OPD. |
| `ConditionStatus` | `matches_spec`, `delayed`, `poor_quality`, `stalled_or_missing` | Penilaian kondisi lapangan yang dikirim warga. |
| `AidClaimStatus` | `unclaimed`, `received_intact`, `received_incomplete`, `not_received` | Status konfirmasi penerimaan paket bantuan. |
| `AidClaimerRole` | `recipient`, `community_rep` | Penerima langsung atau perwakilan kelompok (RT/RW, Gapoktan, kader). |
| `GapRuleCode` | `BUDGET_PHYSICAL_GAP`, `SCHEDULE_OVERRUN`, `CITIZEN_CONSENSUS_NEGATIVE`, `POST_HANDOVER_DECAY`, `AID_DEFICIT_OR_TAMPERING`, `UNIT_COST_OUTLIER` | Enam kode aturan deteksi *Reality Gap Engine*. |
| `AlertSeverity` | `low`, `medium`, `high` | Tingkat keparahan peringatan yang terpicu. |
| `AuditorDecision` | `pending`, `accepted`, `revision_required`, `escalated` | Status putusan audit atas klarifikasi OPD. |

---

## 3. Kamus Data (Data Dictionary)

### 3.1 Tabel `agencies`
Menyimpan daftar instansi pemerintah (OPD, dinas, atau pemerintah desa) yang bertanggung jawab atas program.

| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` (`cuid`) | `PRIMARY KEY` | Identitas unik instansi. |
| `name` | `TEXT` | `NOT NULL` | Nama resmi instansi (mis. Dinas Pekerjaan Umum). |
| `region` | `TEXT` | `NOT NULL` | Wilayah administratif instansi. |
| `agency_type` | `TEXT` | `NOT NULL` | Klasifikasi instansi (mis. Dinas, Pemerintah Desa). |
| `created_at` | `TIMESTAMP` | `DEFAULT now()` | Waktu pencatatan data instansi. |

### 3.2 Tabel `users`
Menyimpan akun pengguna seluruh peran. Kolom `password_hash` bersifat *nullable* untuk mendukung akun warga yang dibuat otomatis lewat Google OAuth.

| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` (`cuid`) | `PRIMARY KEY` | Identitas unik pengguna. |
| `name` | `TEXT` | `NOT NULL` | Nama tampilan pengguna. |
| `email` | `TEXT` | `UNIQUE, NOT NULL` | Surel login pengguna. |
| `password_hash` | `TEXT` | `NULL` | Hash kata sandi `bcryptjs` (kosong untuk akun khusus Google OAuth). |
| `google_sub` | `TEXT` | `UNIQUE, NULL` | Subject identifier unik dari Google OAuth 2.0. |
| `role` | `UserRole` | `DEFAULT 'citizen'` | Peran akses (`citizen`, `agency_admin`, `auditor`). |
| `agency_id` | `TEXT` | `FK -> agencies.id (ON DELETE SET NULL)` | Relasi instansi khusus peran `agency_admin`. |
| `created_at` | `TIMESTAMP` | `DEFAULT now()` | Waktu pendaftaran akun. |

**Indeks:** `users(role)`, unik pada `email` dan `google_sub`.

### 3.3 Tabel `programs`
Entitas pusat yang menyimpan anggaran, target spesifikasi, koordinat lokasi, progres resmi, dan skor *Reality Gap* terbaru.

| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` (`cuid`) | `PRIMARY KEY` | Identitas unik program. |
| `code` | `TEXT` | `UNIQUE, NOT NULL` | Kode unik program (mis. `PRG-2026-001`). |
| `agency_id` | `TEXT` | `FK -> agencies.id (ON DELETE CASCADE)` | Instansi penanggung jawab. |
| `title` | `TEXT` | `NOT NULL` | Judul program infrastruktur atau bantuan. |
| `program_type` | `ProgramType` | `NOT NULL` | `infrastructure` atau `aid`. |
| `category` | `TEXT` | `NOT NULL` | Kategori sektor (Jalan & Jembatan, Irigasi, Pendidikan, Bantuan Pangan, dll.). |
| `description` | `TEXT` | `NOT NULL` | Uraian ringkas kegiatan dan manfaat program. |
| `target_spec` | `TEXT` | `NOT NULL` | Spesifikasi fisik atau standar isi paket bantuan. |
| `target_volume` | `DOUBLE PRECISION` | `NOT NULL` | Kuantitas target (meter, ruang, unit, atau paket). |
| `unit_label` | `TEXT` | `NOT NULL` | Satuan volume (`meter`, `paket`, `unit`, dll.). |
| `unit_cost_benchmark` | `DOUBLE PRECISION` | `NOT NULL` | Patokan biaya satuan wajar daerah (Rupiah). |
| `budget_allocated` | `DOUBLE PRECISION` | `NOT NULL` | Pagu anggaran dialokasikan (Rupiah). |
| `budget_disbursed` | `DOUBLE PRECISION` | `NOT NULL` | Dana yang sudah dicairkan (Rupiah). |
| `disbursement_pct` | `DOUBLE PRECISION` | `NOT NULL` | Persentase pencairan (`budget_disbursed / budget_allocated * 100`). |
| `official_progress_pct` | `DOUBLE PRECISION` | `DEFAULT 0` | Persentase progres fisik resmi terakhir (`0-100`). |
| `contractor_or_distributor` | `TEXT` | `NOT NULL` | Nama pelaksana kontrak atau penyalur bantuan. |
| `region_name` | `TEXT` | `NOT NULL` | Lokasi desa/kecamatan/kabupaten. |
| `latitude` | `DOUBLE PRECISION` | `NOT NULL` | Garis lintang titik proyek. |
| `longitude` | `DOUBLE PRECISION` | `NOT NULL` | Garis bujur titik proyek. |
| `radius_meters` | `INTEGER` | `DEFAULT 250` | Radius validasi GPS warga (meter). |
| `start_date` | `TIMESTAMP` | `NOT NULL` | Tanggal mulai pelaksanaan. |
| `end_date` | `TIMESTAMP` | `NOT NULL` | Target tanggal selesai kontrak. |
| `handover_date` | `TIMESTAMP` | `NULL` | Tanggal serah terima 100% (acuan aturan `POST_HANDOVER_DECAY`). |
| `reality_gap_score` | `INTEGER` | `DEFAULT 0` | Skor celah realisasi terkini (`0-100`). |
| `verification_status` | `VerificationStatus` | `DEFAULT 'verified'` | Status hasil evaluasi terkini. |
| `is_simulated` | `BOOLEAN` | `DEFAULT true` | Penanda apakah data berasal dari dataset awal. |
| `created_at` / `updated_at` | `TIMESTAMP` | `NOT NULL` | Stempel waktu pembuatan dan pembaruan terakhir. |

**Indeks:** `programs(program_type, verification_status)`, `programs(agency_id)`, `programs(reality_gap_score)`.

### 3.4 Tabel `official_updates`
Riwayat dokumentasi progres fisik resmi yang diunggah Admin OPD.

| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` (`cuid`) | `PRIMARY KEY` | Identitas pembaruan resmi. |
| `program_id` | `TEXT` | `FK -> programs.id (ON DELETE CASCADE)` | Program terkait. |
| `milestone_stage` | `MilestoneStage` | `NOT NULL` | Tahap progres (`stage_0` s.d. `distribution_batch`). |
| `reported_progress_pct` | `DOUBLE PRECISION` | `NOT NULL` | Progres fisik yang dilaporkan pada tahap tersebut. |
| `note` | `TEXT` | `NOT NULL` | Catatan pelaksana/OPD. |
| `photo_url` | `TEXT` | `NOT NULL` | Path foto bukti di `/api/uploads/...` atau aset statis. |
| `photo_hash` | `TEXT` | `NULL` | Hash SHA-256 berkas foto asli (deteksi duplikasi). |
| `latitude` / `longitude` | `DOUBLE PRECISION` | `NOT NULL` | Koordinat pengambilan dokumentasi resmi. |
| `created_by_id` | `TEXT` | `FK -> users.id (ON DELETE RESTRICT)` | Admin OPD pengunggah. |
| `created_at` | `TIMESTAMP` | `DEFAULT now()` | Waktu unggah. |

**Indeks:** `official_updates(program_id, created_at)`, `official_updates(photo_hash)`.

### 3.5 Tabel `citizen_verifications`
Riwayat laporan verifikasi lapangan warga beserta jarak Haversine terhadap lokasi program.

| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` (`cuid`) | `PRIMARY KEY` | Identitas laporan warga. |
| `program_id` | `TEXT` | `FK -> programs.id (ON DELETE CASCADE)` | Program yang diverifikasi. |
| `user_id` | `TEXT` | `FK -> users.id (ON DELETE CASCADE)` | Akun warga pelapor. |
| `condition_status` | `ConditionStatus` | `NOT NULL` | Kondisi aktual di lapangan. |
| `comment` | `TEXT` | `NOT NULL` | Catatan pengamatan warga. |
| `photo_url` | `TEXT` | `NOT NULL` | Path foto lapangan ber-watermark. |
| `photo_hash` | `TEXT` | `NULL` | Hash SHA-256 berkas foto mentah untuk anti-duplikasi. |
| `latitude` / `longitude` | `DOUBLE PRECISION` | `NOT NULL` | Koordinat pelapor. |
| `distance_meters` | `DOUBLE PRECISION` | `NOT NULL` | Jarak Haversine dari titik program (meter). |
| `is_within_radius` | `BOOLEAN` | `NOT NULL` | `true` jika `distance_meters <= program.radius_meters`. |
| `is_simulated_location` | `BOOLEAN` | `DEFAULT false` | Penanda apakah koordinat memakai opsi simulasi demo. |
| `created_at` | `TIMESTAMP` | `DEFAULT now()` | Waktu kirim laporan. |

**Indeks:** `citizen_verifications(program_id, created_at)`, `citizen_verifications(photo_hash)`.

### 3.6 Tabel `aid_distributions`
Daftar kupon / paket bantuan fisik dengan identitas penerima tersamar.

| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` (`cuid`) | `PRIMARY KEY` | Identitas unik paket bantuan. |
| `program_id` | `TEXT` | `FK -> programs.id (ON DELETE CASCADE)` | Program bantuan terkait. |
| `claim_code` | `TEXT` | `UNIQUE, NOT NULL` | Kode unik kupon/QR (mis. `SKD-...`). |
| `region_subarea` | `TEXT` | `NOT NULL` | Sub-wilayah penyaluran (dusun/RT/RW). |
| `recipient_masked` | `TEXT` | `NOT NULL` | Nama tersamar penerima (tanpa NIK/HP). |
| `expected_package_spec` | `TEXT` | `NOT NULL` | Rincian isi standar yang seharusnya diterima. |
| `claim_status` | `AidClaimStatus` | `DEFAULT 'unclaimed'` | Status penerimaan paket. |
| `quality_note` | `TEXT` | `NULL` | Catatan keluhan isi/kualitas jika tidak utuh. |
| `proof_photo_url` | `TEXT` | `NULL` | Foto bukti penerimaan (opsional). |
| `proof_photo_hash` | `TEXT` | `NULL` | Hash SHA-256 foto bukti klaim. |
| `claimed_by_role` | `AidClaimerRole` | `NULL` | Penerima langsung atau perwakilan kelompok. |
| `claimed_at` | `TIMESTAMP` | `NULL` | Waktu konfirmasi klaim. |
| `created_at` | `TIMESTAMP` | `DEFAULT now()` | Waktu pembuatan kupon. |

**Indeks:** `aid_distributions(program_id, claim_status)`, `aid_distributions(proof_photo_hash)`, unik pada `claim_code`.

### 3.7 Tabel `gap_alerts`
Menyimpan hasil aturan *Reality Gap Engine* yang sedang aktif pada suatu program sehingga publik dapat melihat alasan skor secara transparan.

| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` (`cuid`) | `PRIMARY KEY` | Identitas peringatan. |
| `program_id` | `TEXT` | `FK -> programs.id (ON DELETE CASCADE)` | Program yang memicu peringatan. |
| `rule_code` | `GapRuleCode` | `NOT NULL` | Kode aturan dari 6 aturan deteksi. |
| `severity` | `AlertSeverity` | `NOT NULL` | Tingkat keparahan (`low`, `medium`, `high`). |
| `score_weight` | `INTEGER` | `NOT NULL` | Bobot poin kontribusi aturan terhadap skor total. |
| `explanation` | `TEXT` | `NOT NULL` | Kalimat penjelasan angka pembanding yang dapat dibaca warga. |
| `detected_at` | `TIMESTAMP` | `DEFAULT now()` | Waktu evaluasi aturan. |

**Indeks:** `gap_alerts(program_id)`.

### 3.8 Tabel `clarifications`
Jejak audit permanen antara klarifikasi resmi Admin OPD dan keputusan verifikasi Auditor Inspektorat.

| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` (`cuid`) | `PRIMARY KEY` | Identitas klarifikasi. |
| `program_id` | `TEXT` | `FK -> programs.id (ON DELETE CASCADE)` | Program yang diklarifikasi. |
| `agency_id` | `TEXT` | `FK -> agencies.id (ON DELETE CASCADE)` | Instansi pengirim klarifikasi. |
| `submitted_by_id` | `TEXT` | `FK -> users.id (ON DELETE RESTRICT)` | Akun Admin OPD pengirim. |
| `response_note` | `TEXT` | `NOT NULL` | Penjelasan resmi dan rencana perbaikan OPD. |
| `evidence_photo_url` | `TEXT` | `NULL` | Bukti foto tindak lanjut perbaikan (opsional). |
| `auditor_decision` | `AuditorDecision` | `DEFAULT 'pending'` | Putusan auditor atas klarifikasi. |
| `auditor_note` | `TEXT` | `NULL` | Catatan pemeriksaan dari auditor. |
| `reviewed_by_id` | `TEXT` | `FK -> users.id (ON DELETE SET NULL)` | Akun Auditor yang memutus. |
| `created_at` | `TIMESTAMP` | `DEFAULT now()` | Waktu pengajuan klarifikasi. |
| `reviewed_at` | `TIMESTAMP` | `NULL` | Waktu penetapan keputusan auditor. |

**Indeks:** `clarifications(program_id, created_at)`, `clarifications(auditor_decision)`.

---

## 4. Keputusan Teknis Basis Data

1. **Tipe `DOUBLE PRECISION` untuk nominal anggaran:** Nilai pagu proyek daerah dapat melampaui batas maksimum `INT4` PostgreSQL (`Rp 2.147.483.647`). Penggunaan `Float` (`DOUBLE PRECISION`) mencegah *integer overflow* sekaligus menghindari kendala serialisasi `BigInt` pada JSON standar JavaScript.
2. **Integritas referensial selektif:** Relasi anak milik program (`official_updates`, `citizen_verifications`, `aid_distributions`, `gap_alerts`, `clarifications`) memakai `ON DELETE CASCADE`, sedangkan referensi pengunggah resmi (`created_by_id`, `submitted_by_id`) memakai `ON DELETE RESTRICT` agar rekam jejak akuntabilitas tidak terhapus diam-diam.
3. **Indeks anti-duplikasi lintas tabel:** Kolom `photo_hash` diindeks pada tiga tabel bukti (`official_updates`, `citizen_verifications`, `aid_distributions`) agar pemeriksaan foto daur ulang saat unggah berlangsung cepat.
