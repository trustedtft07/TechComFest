# 05. Perancangan Antarmuka (Sitemap, Wireflow, dan Sistem Desain)

Dokumen ini mendokumentasikan arsitektur informasi (sitemap), alur navigasi antarlayar (*wireflow*), sistem desain visual (*design tokens*, tipografi, warna, responsivitas), serta prinsip aksesibilitas yang diterapkan pada antarmuka **SaksiDana** (selaras dengan prototipe Figma halaman `Techcomfest v2` dan implementasi `src/app/globals.css`).

---

## 1. Sitemap dan Struktur Informasi (12 Halaman)

```mermaid
flowchart TD
    Root["SaksiDana (/)"]

    subgraph Publik["Portal Publik (Akses Terbuka)"]
        Home["/ — Beranda\nRingkasan dampak, pencarian, sorotan anomali, 3 besar rapor"]
        Explore["/jelajah — Jelajah & Peta\nPeta Leaflet, filter kategori/status/OPD, daftar program"]
        Detail["/programs/[id] — Detail Program\nAnggaran vs fisik, Unit Cost, Evidence Timeline, form verifikasi"]
        ProgDoc["/programs/[id]/dokumen — Ringkasan Cetak Program\nTampilan ramah cetak (@media print)"]
        Claim["/klaim — Klaim Bantuan QR\nJalur pindai QR & input kode terpisah, ringkasan lengket, monitor distribusi"]
        Score["/scorecard — Rapor Instansi\nPodium #1-#3, grafik Recharts, tabel rekam jejak OPD"]
        Docs["/dokumen — Direktori Dokumen Program\nDaftar arsip ringkas seluruh program"]
        Guide["/panduan — Panduan Penggunaan\nPenjelasan 6 aturan deteksi & alur verifikasi"]
        Login["/masuk — Autentikasi\nTab Warga (Google OAuth) & Instansi/Auditor, Mode Demo"]
    end

    subgraph PanelOPD["Area Instansi (Role: agency_admin / auditor)"]
        OPD["/opd — Panel OPD\nDaftar program, update progres, generator QR, klarifikasi"]
        OPDNew["/opd/program/baru — Tambah Program Baru\nForm pendaftaran program + validasi Zod"]
    end

    subgraph PanelAuditor["Area Pengawasan (Role: auditor)"]
        Audit["/auditor — Panel Auditor\nAntrean prioritas skor tertinggi, putusan audit, impor CSV/JSON"]
    end

    Root --> Home
    Root --> Explore
    Root --> Claim
    Root --> Score
    Root --> Docs
    Root --> Guide
    Root --> Login
    Explore --> Detail
    Home --> Detail
    Detail --> ProgDoc
    Docs --> ProgDoc
    Login --> OPD
    Login --> Audit
    OPD --> OPDNew
    OPD --> Detail
    Audit --> Detail
```

### Struktur Navigasi Adaptif Per Peran
- **Header Desktop (Sticky):**
  - Saat belum login atau login sebagai `citizen`: menampilkan 4 tautan utama (`Beranda`, `Jelajah & Peta`, `Klaim Bantuan`, `Rapor Instansi`) dan tombol `Masuk` / status akun agar navigasi publik tetap bersih.
  - Saat login sebagai `agency_admin` atau `auditor`: secara dinamis menampilkan tautan `Panel OPD` atau `Panel Auditor` di baris header yang sama (tetap satu baris di lebar `1024px` hingga `1440px`).
- **Navigasi Mobile (`< 1024px`):**
  - Menggunakan tombol menu yang membuka *side drawer* parsial (tidak menutup penuh layar dengan lapisan berat), menampilkan tautan panel hanya sesuai peran yang aktif (`Panel OPD` untuk `agency_admin`, `Panel Auditor` untuk `auditor`), dapat ditutup lewat klik luar atau tombol `Escape`, dan otomatis menutup saat tautan navigasi diklik.
- **Footer:**
  - Memuat kolom `Halaman` (tautan publik) dan kolom `Panel & Lainnya` (`Dokumen Program`, `Panduan`, `Panel OPD`, `Panel Auditor`). Jika pengguna belum memiliki peran yang sesuai saat membuka `/opd` atau `/auditor`, komponen `RoleGate` mengarahkan dengan aman ke `/masuk`.

---

## 2. Alur Layar Utama (Wireflow)

### 2.1 Alur Warga Menemukan dan Memverifikasi Proyek
```mermaid
flowchart LR
    A["Beranda (/)\nCari desa / klik Proyek di sekitarku"] --> B["Jelajah & Peta (/jelajah)\nFilter status Anomali & pilih pin peta"]
    B --> C["Detail Program (/programs/[id])\nBandingkan foto OPD vs warga & cek Unit Cost"]
    C --> D{"Sudah login?"}
    D -- Belum --> E["Masuk (/masuk)\nLanjut dengan Google (PKCE)"]
    E --> C
    D -- Sudah --> F["Form Verifikasi Lapangan\nAmbil GPS + foto watermark + kirim"]
    F --> G["Skor & Evidence Timeline\nDiperbarui seketika"]
```

### 2.2 Alur Penerima Mengonfirmasi Paket Bantuan
```mermaid
flowchart LR
    A["Scan QR di paket / buka /klaim"] --> B["Lookup Kode (?code=SKD-...)\nTampil isi standar paket & nama tersamar"]
    B --> C["Pilih Peran & Status Paket\nUtuh / Isi Kurang / Belum Diterima"]
    C --> D["Kirim Konfirmasi (+ Foto Opsional)"]
    D --> E["Tampil skor celah baru &\nMonitor distribusi diperbarui"]
```

---

## 3. Sistem Desain (Design Tokens)

Sistem desain dibangun orisinal tanpa template komersial, mengutamakan gaya editorial data publik yang tenang, lega, dan berkontras tinggi.

### 3.1 Palet Warna Implementasi (`src/app/globals.css`)
| Token CSS | Kode Hex | Peran Visual & Kontras |
| :--- | :--- | :--- |
| `--color-biru-tua` | `#173f40` | Permukaan hero gelap, podium rapor, footer, tombol utama. |
| `--color-biru-indigo` | `#1f5051` | Variasi gelap untuk interaksi hover dan panel sekunder. |
| `--color-biru-utama` | `#2b6b6b` | Aksen primer interaktif, indikator tab aktif, ring fokus keyboard. |
| `--color-biru-logo` | `#1e4d52` | Latar monogram kotak `SD` di header dan footer. |
| `--color-biru-langit` | `#cfe1e5` | Garis tepi halus dan permukaan aksen terang. |
| `--color-biru-muda` | `#e6eff1` | Latar badge netral dan elemen penyorot ringan. |
| `--color-teks` | `#14282f` | Teks utama berkontras tinggi di atas latar putih/`#f4f7fa` (WCAG AAA). |
| `--color-teks-redup` | `#566a71` | Label sekunder dan metadata pendukung (WCAG AA). |
| `--color-latar` | `#f4f7fa` | Latar halaman sekunder dan permukaan kartu terang. |
| `--color-garis` | `#e0e6eb` | Garis pembatas kartu dan pemisah tabel. |
| `--color-kunyit` / `--color-kunyit-tua` | `#dac08c` / `#9a7228` | Penanda status *Perlu Cek Lapangan* dan sorotan peringkat `#1` (dipasangkan dengan teks gelap `#173f40` agar memenuhi kontras WCAG AA). |
| `--color-bata` / `--color-anomali-latar` | `#9e3f29` / `#fceae8` | Penanda status *Anomali Wujud* dan peringatan kritis (rasio kontras >= 4,5:1). |

### 3.2 Tipografi
- **Teks Antarmuka & Data:** `Source Sans 3` (`400, 500, 600, 700, 800`) dimuat melalui `next/font/google` dengan `display: "swap"`.
- **Judul Editorial & Peringkat:** `Source Serif 4` (`700` normal dan italic) untuk tajuk utama, angka statistik besar, serta nomor peringkat `#1`, `#2`, `#3` tanpa badge kaku.
- **Angka Anggaran & Tabel:** Menerapkan `tabular-nums` pada seluruh nominal Rupiah, persentase, dan skor agar deret angka sejajar lurus saat dibandingkan.

### 3.3 Responsivitas, Gerakan, dan Aksesibilitas
| Aspek | Standar yang Diterapkan |
| :--- | :--- |
| **Breakpoint Uji** | Mobile kecil `360px`, mobile standar `390px` (referensi frame `M2` Figma), tablet/laptop `1024px`, dan desktop `1440px` tanpa *horizontal overflow*. |
| **Target Sentuh** | Seluruh tombol aksi, tautan navigasi mobile, dan input utama memiliki tinggi minimal `44px` (`min-h-11`). |
| **Navigasi Keyboard** | Fokus terlihat jelas via `:focus-visible` (`2px solid #2b6b6b`), dukungan `focus-within` / `peer-focus-visible` untuk input kustom, serta primitif Radix UI (`Dialog`, `Select`, `Tabs`) untuk ARIA dan penutupan lewat `Escape`. |
| **State Antarmuka Wajib** | Setiap tampilan data menyediakan **Loading state** (kerangka tanpa lonjakan tata letak), **Empty state** (penjelasan + aksi berikutnya), dan **Error state** (penyebab + tombol "Coba lagi"). |
| **Animasi Ringan** | Transisi hanya memakai `transform` dan `opacity` (`Reveal` via `IntersectionObserver`, `animate-fade-up`, `animate-podium`, `animate-drawer`), hover lift dibatasi pada `@media (hover: hover)`, serta dinonaktifkan otomatis saat `prefers-reduced-motion: reduce` dan `@media print`. |
| **Referensi Prototipe** | Desain visual lengkap desktop dan mobile tersimpan pada berkas Figma `Mahasiswa-Penasaran` halaman **`Techcomfest v2`** sebagai acuan slicing dan sinkronisasi antarmuka. |
