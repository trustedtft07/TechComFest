import type { ProgramType } from "@prisma/client";

export interface SeedAgency {
  id: string;
  name: string;
  region: string;
  agencyType: string;
}

export interface SeedUser {
  id: string;
  name: string;
  email: string;
  role: "citizen" | "agency_admin" | "auditor";
  agencyId: string | null;
}

export interface SeedUpdate {
  milestoneStage: "stage_0" | "stage_50" | "stage_100" | "post_handover" | "distribution_batch";
  reportedProgressPct: number;
  note: string;
  photoUrl: string;
  createdAt: Date;
}

export interface SeedVerification {
  userId: string;
  conditionStatus: "matches_spec" | "delayed" | "poor_quality" | "stalled_or_missing";
  comment: string;
  photoUrl: string;
  latitude: number;
  longitude: number;
  createdAt: Date;
}

export interface SeedAidPackage {
  claimCode: string;
  regionSubarea: string;
  recipientMasked: string;
  expectedPackageSpec: string;
  claimStatus: "unclaimed" | "received_intact" | "received_incomplete" | "not_received";
  qualityNote: string | null;
  proofPhotoUrl: string | null;
  claimedByRole: "recipient" | "community_rep" | null;
  claimedAt: Date | null;
}

export interface SeedClarification {
  responseNote: string;
  evidencePhotoUrl: string;
  auditorDecision: "pending" | "accepted" | "revision_required" | "escalated";
  auditorNote: string | null;
  createdAt: Date;
  reviewedAt: Date | null;
}

export interface SeedProgram {
  id: string;
  code: string;
  agencyId: string;
  title: string;
  programType: ProgramType;
  category: string;
  description: string;
  targetSpec: string;
  targetVolume: number;
  unitLabel: string;
  unitCostBenchmark: number;
  budgetAllocated: number;
  budgetDisbursed: number;
  officialProgressPct: number;
  contractorOrDistributor: string;
  regionName: string;
  latitude: number;
  longitude: number;
  startDate: Date;
  endDate: Date;
  handoverDate: Date | null;
  updates: SeedUpdate[];
  verifications: SeedVerification[];
  aidPackages?: SeedAidPackage[];
  clarification?: SeedClarification;
}

export const SEED_AGENCIES: SeedAgency[] = [
  {
    id: "agency-pu-nusantara",
    name: "Dinas Pekerjaan Umum Kab. Nusantara [Simulasi]",
    region: "Kabupaten Nusantara",
    agencyType: "OPD Teknis",
  },
  {
    id: "agency-sosial-nusantara",
    name: "Dinas Sosial & Pemberdayaan Desa [Simulasi]",
    region: "Kabupaten Nusantara",
    agencyType: "OPD Sosial",
  },
  {
    id: "agency-dikbud-nusantara",
    name: "Dinas Pendidikan & Sarana Sekolah [Simulasi]",
    region: "Kabupaten Nusantara",
    agencyType: "OPD Layanan Dasar",
  },
  {
    id: "agency-dinkes-nusantara",
    name: "Dinas Kesehatan & Gizi Masyarakat [Simulasi]",
    region: "Kabupaten Nusantara",
    agencyType: "OPD Kesehatan",
  },
  {
    id: "agency-pertanian-nusantara",
    name: "Dinas Pertanian & Ketahanan Pangan [Simulasi]",
    region: "Kabupaten Nusantara",
    agencyType: "OPD Pangan",
  },
  {
    id: "agency-perkim-nusantara",
    name: "Dinas Perumahan & Kawasan Permukiman [Simulasi]",
    region: "Kabupaten Nusantara",
    agencyType: "OPD Permukiman",
  },
];

export const SEED_USERS: SeedUser[] = [
  {
    id: "user-citizen-demo",
    name: "Warga Pengawas Utama (Simulasi)",
    email: "warga@saksidana.simulasi",
    role: "citizen",
    agencyId: null,
  },
  {
    id: "user-citizen-2",
    name: "Warga Saksi Wilayah 2 (Simulasi)",
    email: "warga2@saksidana.simulasi",
    role: "citizen",
    agencyId: null,
  },
  {
    id: "user-citizen-3",
    name: "Warga Saksi Wilayah 3 (Simulasi)",
    email: "warga3@saksidana.simulasi",
    role: "citizen",
    agencyId: null,
  },
  {
    id: "user-citizen-4",
    name: "Warga Saksi Wilayah 4 (Simulasi)",
    email: "warga4@saksidana.simulasi",
    role: "citizen",
    agencyId: null,
  },
  {
    id: "user-opd-demo",
    name: "Admin OPD Pelaksana (Simulasi)",
    email: "opd@saksidana.simulasi",
    role: "agency_admin",
    agencyId: "agency-pu-nusantara",
  },
  {
    id: "user-auditor-demo",
    name: "Auditor Inspektorat Daerah (Simulasi)",
    email: "auditor@saksidana.simulasi",
    role: "auditor",
    agencyId: null,
  },
];

function d(iso: string): Date {
  return new Date(`${iso}T09:00:00Z`);
}

function buildAidBatch(params: {
  prefix: string;
  regionSubarea: string;
  spec: string;
  intact: number;
  incomplete: number;
  notReceived: number;
  unclaimed: number;
  incompleteNote?: string;
}): SeedAidPackage[] {
  const packages: SeedAidPackage[] = [];
  let seq = 1;

  const pushItems = (
    count: number,
    status: SeedAidPackage["claimStatus"],
    note: string | null,
    role: SeedAidPackage["claimedByRole"]
  ) => {
    for (let i = 0; i < count; i += 1) {
      const num = String(seq).padStart(2, "0");
      packages.push({
        claimCode: `SKD-${params.prefix}-${num}`,
        regionSubarea: `${params.regionSubarea} RT 0${((seq - 1) % 4) + 1}`,
        recipientMasked: `Penerima ${params.prefix}-${num}`,
        expectedPackageSpec: params.spec,
        claimStatus: status,
        qualityNote: note,
        proofPhotoUrl: status === "unclaimed" || status === "not_received" ? null : "/placeholders/aid-package.svg",
        claimedByRole: role,
        claimedAt: status === "unclaimed" ? null : d("2026-12-03"),
      });
      seq += 1;
    }
  };

  pushItems(params.intact, "received_intact", "Isi paket diterima lengkap sesuai daftar.", "recipient");
  pushItems(
    params.incomplete,
    "received_incomplete",
    params.incompleteNote ?? "Sebagian komponen paket berkurang dari standar yang diumumkan.",
    "community_rep"
  );
  pushItems(
    params.notReceived,
    "not_received",
    "Tercatat dalam berita acara penyaluran namun barang belum sampai ke penerima.",
    "recipient"
  );
  pushItems(params.unclaimed, "unclaimed", null, null);

  return packages;
}

function buildStandardUpdates(
  progressPct: number,
  startIso: string,
  endIso: string,
  programType: ProgramType,
  stalled = false
): SeedUpdate[] {
  if (programType === "aid") {
    return [
      {
        milestoneStage: "distribution_batch",
        reportedProgressPct: progressPct,
        note: `Penyaluran batch bantuan dilaporkan mencapai ${progressPct}% ke titik distribusi wilayah.`,
        photoUrl: "/placeholders/aid-package.svg",
        createdAt: d(endIso),
      },
    ];
  }

  const updates: SeedUpdate[] = [
    {
      milestoneStage: "stage_0",
      reportedProgressPct: Math.min(progressPct, 15),
      note: "Dokumentasi kondisi awal lokasi dan persiapan material tahap pertama.",
      photoUrl: stalled ? "/placeholders/infra-stalled.svg" : "/placeholders/infra-progress.svg",
      createdAt: d(startIso),
    },
  ];

  if (progressPct >= 50) {
    updates.push({
      milestoneStage: "stage_50",
      reportedProgressPct: Math.min(progressPct, 60),
      note: "Pekerjaan struktur utama melewati separuh target volume kontrak.",
      photoUrl: "/placeholders/infra-progress.svg",
      createdAt: d("2026-10-05"),
    });
  }

  if (progressPct >= 100) {
    updates.push({
      milestoneStage: "stage_100",
      reportedProgressPct: 100,
      note: "Pekerjaan fisik dilaporkan selesai 100% dan berita acara serah terima diterbitkan.",
      photoUrl: "/placeholders/infra-progress.svg",
      createdAt: d(endIso),
    });
  }

  return updates;
}

function makeNearbyReport(
  userId: string,
  lat: number,
  lng: number,
  conditionStatus: SeedVerification["conditionStatus"],
  comment: string,
  photoUrl: string,
  createdIso: string,
  offset = 0.0002
): SeedVerification {
  return {
    userId,
    conditionStatus,
    comment,
    photoUrl,
    latitude: lat + offset,
    longitude: lng + offset,
    createdAt: d(createdIso),
  };
}

// 16 program unggulan utama (termasuk seluruh perbaikan dari audit dataset awal).
const FLAGSHIP_PROGRAMS: SeedProgram[] = [
  {
    id: "prog-infra-ok-01",
    code: "INF-2026-001",
    agencyId: "agency-dikbud-nusantara",
    title: "Rehabilitasi 6 Ruang Kelas SDN Karya Baru 02 [Simulasi]",
    programType: "infrastructure",
    category: "Pendidikan",
    description:
      "Perbaikan atap baja ringan, plafon, lantai keramik, dan sanitasi sekolah untuk 6 ruang belajar.",
    targetSpec: "Rehabilitasi total 6 ruang kelas ukuran 7x8 meter beserta sanitasi",
    targetVolume: 6,
    unitLabel: "ruang",
    unitCostBenchmark: 120_000_000,
    budgetAllocated: 710_000_000,
    budgetDisbursed: 710_000_000,
    officialProgressPct: 100,
    contractorOrDistributor: "CV Mandiri Konstruksi [Simulasi]",
    regionName: "Kec. Karya Baru",
    latitude: -7.0485,
    longitude: 110.4285,
    startDate: d("2026-07-01"),
    endDate: d("2026-10-30"),
    handoverDate: d("2026-10-28"),
    updates: buildStandardUpdates(100, "2026-07-03", "2026-10-28", "infrastructure"),
    verifications: [
      makeNearbyReport(
        "user-citizen-demo",
        -7.0485,
        110.4285,
        "matches_spec",
        "Enam ruang kelas sudah digunakan siswa, atap dan lantai rapi.",
        "/placeholders/infra-progress.svg",
        "2026-11-15",
        0.0002
      ),
      makeNearbyReport(
        "user-citizen-2",
        -7.0485,
        110.4285,
        "matches_spec",
        "Toilet dan plafon berfungsi baik saat dicek wali murid.",
        "/placeholders/infra-progress.svg",
        "2026-11-20",
        -0.0001
      ),
    ],
  },
  {
    id: "prog-infra-stalled-02",
    code: "INF-2026-002",
    agencyId: "agency-pu-nusantara",
    title: "Pengaspalan Hotmix Ruas Jalan Desa Harapan [Simulasi]",
    programType: "infrastructure",
    category: "Jalan & Jembatan",
    description:
      "Peningkatan jalan penghubung sentra pertanian Desa Harapan sepanjang 1.200 meter lebar 4 meter.",
    targetSpec: "Aspal hotmix AC-WC ketebalan 4 cm sepanjang 1.200 meter",
    targetVolume: 1200,
    unitLabel: "meter",
    unitCostBenchmark: 1_000_000,
    budgetAllocated: 1_200_000_000,
    budgetDisbursed: 1_080_000_000,
    officialProgressPct: 25,
    contractorOrDistributor: "PT Jalan Sejahtera [Simulasi]",
    regionName: "Desa Harapan",
    latitude: -7.056,
    longitude: 110.441,
    startDate: d("2026-08-01"),
    endDate: d("2026-11-20"),
    handoverDate: null,
    updates: [
      {
        milestoneStage: "stage_0",
        reportedProgressPct: 10,
        note: "Pembersihan bahu jalan dan pematokan segmen awal 1.200 meter.",
        photoUrl: "/placeholders/infra-progress.svg",
        createdAt: d("2026-08-12"),
      },
      {
        milestoneStage: "stage_50",
        reportedProgressPct: 25,
        note: "Pekerjaan perataan badan jalan dan pemadatan batu pecah awal; pengaspalan menunggu jadwal alat.",
        photoUrl: "/placeholders/infra-stalled.svg",
        createdAt: d("2026-09-25"),
      },
    ],
    verifications: [
      makeNearbyReport(
        "user-citizen-demo",
        -7.056,
        110.441,
        "stalled_or_missing",
        "Sudah lewat jadwal November namun jalan masih berupa tanah dan batu lepas.",
        "/placeholders/infra-stalled.svg",
        "2026-12-03",
        0.0003
      ),
      makeNearbyReport(
        "user-citizen-2",
        -7.056,
        110.441,
        "stalled_or_missing",
        "Tidak ada alat berat di lokasi sejak pertengahan Oktober.",
        "/placeholders/infra-stalled.svg",
        "2026-12-05",
        -0.0002
      ),
      makeNearbyReport(
        "user-citizen-3",
        -7.056,
        110.441,
        "poor_quality",
        "Becek saat hujan dan belum ada pengaspalan sama sekali.",
        "/placeholders/infra-stalled.svg",
        "2026-12-07",
        0.0001
      ),
    ],
    clarification: {
      responseNote:
        "Keterlambatan pengaspalan disebabkan antrean pasokan aspal dari AMP; penjadwalan ulang pengerjaan dimulai minggu ketiga Desember.",
      evidencePhotoUrl: "/placeholders/infra-progress.svg",
      auditorDecision: "revision_required",
      auditorNote:
        "Pencairan dana 90% tidak sebanding dengan progres fisik 25%. Wajib lampirkan bukti pengaspalan riil atau pengembalian termin.",
      createdAt: d("2026-12-09"),
      reviewedAt: d("2026-12-10"),
    },
  },
  {
    id: "prog-infra-decay-03",
    code: "INF-2026-003",
    agencyId: "agency-pu-nusantara",
    title: "Pembangunan Saluran Irigasi Sekunder Tani Makmur [Simulasi]",
    programType: "infrastructure",
    category: "Irigasi & Drainase",
    description:
      "Pembangunan pasangan batu kali dan betonisasi saluran irigasi pengairan 80 hektare sawah.",
    targetSpec: "Saluran pasangan batu kali sepanjang 600 meter",
    targetVolume: 600,
    unitLabel: "meter",
    unitCostBenchmark: 750_000,
    budgetAllocated: 465_000_000,
    budgetDisbursed: 465_000_000,
    officialProgressPct: 100,
    contractorOrDistributor: "CV Tirta Abadi [Simulasi]",
    regionName: "Desa Tani Makmur",
    latitude: -7.064,
    longitude: 110.419,
    startDate: d("2026-05-10"),
    endDate: d("2026-09-10"),
    handoverDate: d("2026-09-10"),
    updates: [
      {
        milestoneStage: "stage_0",
        reportedProgressPct: 0,
        note: "Penggalian alur saluran irigasi lama sepanjang 600 meter.",
        photoUrl: "/placeholders/infra-progress.svg",
        createdAt: d("2026-05-15"),
      },
      {
        milestoneStage: "stage_50",
        reportedProgressPct: 55,
        note: "Pemasangan dinding batu kali segmen hulu selesai 330 meter.",
        photoUrl: "/placeholders/infra-progress.svg",
        createdAt: d("2026-07-12"),
      },
      {
        milestoneStage: "stage_100",
        reportedProgressPct: 100,
        note: "Pekerjaan pasangan batu sepanjang 600 m selesai 100% dan diserahterimakan.",
        photoUrl: "/placeholders/infra-progress.svg",
        createdAt: d("2026-09-10"),
      },
    ],
    verifications: [
      makeNearbyReport(
        "user-citizen-demo",
        -7.064,
        110.419,
        "poor_quality",
        "Baru 3 bulan dipakai sudah retak di dua titik sepanjang 30 meter.",
        "/placeholders/infra-decay.svg",
        "2026-12-01",
        0.0002
      ),
      makeNearbyReport(
        "user-citizen-2",
        -7.064,
        110.419,
        "poor_quality",
        "Adukan semen mudah rontok dan dinding saluran jebol saat debit hujan naik.",
        "/placeholders/infra-decay.svg",
        "2026-12-04",
        -0.0002
      ),
      makeNearbyReport(
        "user-citizen-3",
        -7.064,
        110.419,
        "poor_quality",
        "Air merembes keluar ke jalan tani karena dasar saluran pecah.",
        "/placeholders/infra-decay.svg",
        "2026-12-06",
        0.0001
      ),
    ],
  },
  {
    id: "prog-aid-tamper-04",
    code: "AID-2026-004",
    agencyId: "agency-sosial-nusantara",
    title: "Penyaluran Paket Pangan & Bibit Kelompok Tani [Simulasi]",
    programType: "aid",
    category: "Bantuan Pangan & Pertanian",
    description:
      "Penyaluran 20 paket contoh representatif berisi beras 10 kg, minyak 2 L, dan benih padi unggul.",
    targetSpec: "Beras 10 kg + Minyak goreng 2 L + Benih padi bersertifikat 5 kg per paket",
    targetVolume: 20,
    unitLabel: "paket",
    unitCostBenchmark: 350_000,
    budgetAllocated: 7_200_000,
    budgetDisbursed: 7_200_000,
    officialProgressPct: 100,
    contractorOrDistributor: "Koperasi Distribusi Pangan [Simulasi]",
    regionName: "Desa Mekar Sari",
    latitude: -7.042,
    longitude: 110.449,
    startDate: d("2026-10-15"),
    endDate: d("2026-12-20"),
    handoverDate: null,
    updates: buildStandardUpdates(100, "2026-10-20", "2026-11-25", "aid"),
    verifications: [
      makeNearbyReport(
        "user-citizen-demo",
        -7.042,
        110.449,
        "poor_quality",
        "Pantauan lingkungan RW 02: paket beras beberapa warga ditimbang kurang dari 10 kg dan benih belum dibagikan.",
        "/placeholders/aid-package.svg",
        "2026-12-05",
        0.0002
      ),
    ],
    aidPackages: [
      ...Array.from({ length: 4 }, (_, idx) => ({
        claimCode: `SKD-DEMO-OK0${idx + 1}`,
        regionSubarea: `RT 0${idx + 1} / RW 01 Desa Mekar Sari`,
        recipientMasked: `Warga P-${idx + 1} (RT 0${idx + 1})`,
        expectedPackageSpec: "Beras 10 kg + Minyak 2 L + Benih 5 kg",
        claimStatus: "received_intact" as const,
        qualityNote: "Isi paket lengkap sesuai daftar.",
        proofPhotoUrl: "/placeholders/aid-package.svg",
        claimedByRole: "recipient" as const,
        claimedAt: d("2026-12-01"),
      })),
      ...Array.from({ length: 3 }, (_, idx) => ({
        claimCode: `SKD-DEMO-KRG0${idx + 1}`,
        regionSubarea: `RT 0${idx + 5} / RW 02 Desa Mekar Sari`,
        recipientMasked: `Warga K-${idx + 1} (RT 0${idx + 5})`,
        expectedPackageSpec: "Beras 10 kg + Minyak 2 L + Benih 5 kg",
        claimStatus: "received_incomplete" as const,
        qualityNote: "Beras hanya sekitar 7 kg dan benih padi tidak ada di dalam paket.",
        proofPhotoUrl: "/placeholders/aid-package.svg",
        claimedByRole: "community_rep" as const,
        claimedAt: d("2026-12-03"),
      })),
      {
        claimCode: "SKD-DEMO-BLM01",
        regionSubarea: "RT 08 / RW 02 Desa Mekar Sari",
        recipientMasked: "Warga B-1 (RT 08)",
        expectedPackageSpec: "Beras 10 kg + Minyak 2 L + Benih 5 kg",
        claimStatus: "not_received",
        qualityNote: "Tercatat sudah disalurkan namun keluarga penerima belum menerima barang.",
        proofPhotoUrl: null,
        claimedByRole: "recipient",
        claimedAt: d("2026-12-04"),
      },
      ...Array.from({ length: 12 }, (_, idx) => ({
        claimCode: `SKD-CLAIM-${String(idx + 1).padStart(3, "0")}`,
        regionSubarea: `RT ${(idx % 4) + 1} / RW 03 Desa Mekar Sari`,
        recipientMasked: `Penerima S-${idx + 1}`,
        expectedPackageSpec: "Beras 10 kg + Minyak 2 L + Benih 5 kg",
        claimStatus: "unclaimed" as const,
        qualityNote: null,
        proofPhotoUrl: null,
        claimedByRole: null,
        claimedAt: null,
      })),
    ],
  },
  {
    id: "prog-infra-ok-05",
    code: "INF-2026-005",
    agencyId: "agency-pu-nusantara",
    title: "Pemasangan 40 Titik PJU Tenaga Surya Jalan Lingkar [Simulasi]",
    programType: "infrastructure",
    category: "Penerangan & Energi",
    description: "Pemasangan 40 tiang lampu penerangan jalan umum tenaga surya.",
    targetSpec: "40 unit tiang PJU LED 60W + panel surya dan baterai lithium",
    targetVolume: 40,
    unitLabel: "unit",
    unitCostBenchmark: 11_000_000,
    budgetAllocated: 432_000_000,
    budgetDisbursed: 432_000_000,
    officialProgressPct: 100,
    contractorOrDistributor: "CV Cahaya Nusantara [Simulasi]",
    regionName: "Kec. Sumber Jaya",
    latitude: -7.039,
    longitude: 110.433,
    startDate: d("2026-08-15"),
    endDate: d("2026-11-15"),
    handoverDate: d("2026-11-12"),
    updates: buildStandardUpdates(100, "2026-08-18", "2026-11-12", "infrastructure"),
    verifications: [
      makeNearbyReport(
        "user-citizen-demo",
        -7.039,
        110.433,
        "matches_spec",
        "Lampu sepanjang jalur pasar hingga perempatan menyala terang setiap malam.",
        "/placeholders/infra-progress.svg",
        "2026-12-02",
        0.0001
      ),
    ],
  },
  {
    id: "prog-aid-ok-06",
    code: "AID-2026-006",
    agencyId: "agency-sosial-nusantara",
    title: "Bantuan Peralatan Produksi 10 Kelompok UMKM Olahan [Simulasi]",
    programType: "aid",
    category: "Peralatan UMKM",
    description: "Penyaluran paket alat pengemasan vakum dan timbangan digital untuk kelompok UMKM.",
    targetSpec: "1 unit vacuum sealer industri + 1 timbangan digital 30 kg per kelompok",
    targetVolume: 10,
    unitLabel: "paket",
    unitCostBenchmark: 4_500_000,
    budgetAllocated: 44_500_000,
    budgetDisbursed: 44_500_000,
    officialProgressPct: 100,
    contractorOrDistributor: "PT Mitra Alat Usaha [Simulasi]",
    regionName: "Kec. Karya Baru",
    latitude: -7.051,
    longitude: 110.422,
    startDate: d("2026-09-01"),
    endDate: d("2026-11-10"),
    handoverDate: d("2026-11-08"),
    updates: buildStandardUpdates(100, "2026-09-05", "2026-11-08", "aid"),
    verifications: [
      makeNearbyReport(
        "user-citizen-2",
        -7.051,
        110.422,
        "matches_spec",
        "Alat vakum sudah dipakai kelompok keripik desa untuk pengemasan.",
        "/placeholders/aid-package.svg",
        "2026-11-25",
        0.0001
      ),
    ],
    aidPackages: buildAidBatch({
      prefix: "UMKM",
      regionSubarea: "Kec. Karya Baru",
      spec: "1 vacuum sealer + 1 timbangan digital",
      intact: 8,
      incomplete: 0,
      notReceived: 0,
      unclaimed: 2,
    }),
  },
  {
    id: "prog-infra-cost-07",
    code: "INF-2026-007",
    agencyId: "agency-dikbud-nusantara",
    title: "Pembangunan Sumur Bor Air Bersih & Tandon Desa Lembah [Simulasi]",
    programType: "infrastructure",
    category: "Air Bersih & Sanitasi",
    description: "Pengeboran sumur dalam 60 meter beserta pompa submersible dan menara tandon 5.000 L.",
    targetSpec: "2 unit paket sumur bor 60 m lengkap dengan menara tandon 5.000 L",
    targetVolume: 2,
    unitLabel: "unit",
    unitCostBenchmark: 85_000_000,
    budgetAllocated: 270_000_000,
    budgetDisbursed: 216_000_000,
    officialProgressPct: 60,
    contractorOrDistributor: "CV Sumber Tirta [Simulasi]",
    regionName: "Desa Lembah",
    latitude: -7.069,
    longitude: 110.437,
    startDate: d("2026-09-20"),
    endDate: d("2026-12-28"),
    handoverDate: null,
    updates: buildStandardUpdates(60, "2026-09-25", "2026-11-28", "infrastructure"),
    verifications: [
      makeNearbyReport(
        "user-citizen-demo",
        -7.069,
        110.437,
        "delayed",
        "Sumur pertama sudah keluar air tetapi tandon belum dipasang.",
        "/placeholders/infra-progress.svg",
        "2026-12-06",
        0.0001
      ),
    ],
  },
  {
    id: "prog-aid-rtlh-08",
    code: "AID-2026-008",
    agencyId: "agency-perkim-nusantara",
    title: "Bantuan Material Bedah Rumah Tidak Layak Huni (RTLH) [Simulasi]",
    programType: "aid",
    category: "Perumahan Rakyat",
    description: "Bantuan material bangunan (semen, bata ringan, seng, kayu) untuk 12 keluarga sasaran.",
    targetSpec: "Paket material standar bedah rumah senilai Rp 20 jt per unit",
    targetVolume: 12,
    unitLabel: "unit",
    unitCostBenchmark: 20_000_000,
    budgetAllocated: 240_000_000,
    budgetDisbursed: 192_000_000,
    officialProgressPct: 75,
    contractorOrDistributor: "TB Karya Bangunan [Simulasi]",
    regionName: "Kec. Sumber Jaya",
    latitude: -7.044,
    longitude: 110.415,
    startDate: d("2026-10-01"),
    endDate: d("2026-12-25"),
    handoverDate: null,
    updates: buildStandardUpdates(75, "2026-10-10", "2026-11-29", "aid"),
    verifications: [],
    aidPackages: buildAidBatch({
      prefix: "RTLH",
      regionSubarea: "Kec. Sumber Jaya",
      spec: "Paket material bedah rumah standar Rp 20 jt",
      intact: 6,
      incomplete: 0,
      notReceived: 0,
      unclaimed: 6,
    }),
  },
  {
    id: "prog-infra-ok-09",
    code: "INF-2026-009",
    agencyId: "agency-dinkes-nusantara",
    title: "Rehabilitasi Puskesmas Pembantu Desa Suka Damai [Simulasi]",
    programType: "infrastructure",
    category: "Kesehatan",
    description:
      "Perbaikan ruang pemeriksaan umum, ruang KIA, instalasi listrik, dan ruang tunggu pasien.",
    targetSpec: "Renovasi bangunan puskesmas pembantu seluas 180 m2",
    targetVolume: 180,
    unitLabel: "m2",
    unitCostBenchmark: 2_800_000,
    budgetAllocated: 495_000_000,
    budgetDisbursed: 495_000_000,
    officialProgressPct: 100,
    contractorOrDistributor: "CV Medika Bangun [Simulasi]",
    regionName: "Desa Suka Damai",
    latitude: -7.0345,
    longitude: 110.4435,
    startDate: d("2026-06-15"),
    endDate: d("2026-10-15"),
    handoverDate: d("2026-10-12"),
    updates: buildStandardUpdates(100, "2026-06-20", "2026-10-12", "infrastructure"),
    verifications: [
      makeNearbyReport(
        "user-citizen-demo",
        -7.0345,
        110.4435,
        "matches_spec",
        "Ruang pemeriksaan rapi, atap tidak bocor, ruang tunggu nyaman.",
        "/placeholders/infra-progress.svg",
        "2026-11-18",
        0.0001
      ),
    ],
    clarification: {
      responseNote:
        "Penyesuaian minor pemasangan ramp kursi roda telah ditambahkan sesuai masukan kader kesehatan.",
      evidencePhotoUrl: "/placeholders/infra-progress.svg",
      auditorDecision: "accepted",
      auditorNote: "Verifikasi lapangan sesuai dan kelengkapan aksesibilitas telah dipenuhi.",
      createdAt: d("2026-11-01"),
      reviewedAt: d("2026-11-04"),
    },
  },
  {
    id: "prog-infra-ok-10",
    code: "INF-2026-010",
    agencyId: "agency-pu-nusantara",
    title: "Pembangunan Jembatan Penghubung Dusun Timur [Simulasi]",
    programType: "infrastructure",
    category: "Jalan & Jembatan",
    description:
      "Pembangunan jembatan beton bertulang bentang 18 meter penghubung jalur sekolah dan pasar.",
    targetSpec: "Jembatan beton bertulang bentang 18 meter lebar 4,5 meter",
    targetVolume: 18,
    unitLabel: "meter",
    unitCostBenchmark: 35_000_000,
    budgetAllocated: 620_000_000,
    budgetDisbursed: 620_000_000,
    officialProgressPct: 100,
    contractorOrDistributor: "PT Karya Infrastruktur [Simulasi]",
    regionName: "Desa Suka Damai",
    latitude: -7.0615,
    longitude: 110.451,
    startDate: d("2026-06-01"),
    endDate: d("2026-10-20"),
    handoverDate: d("2026-10-19"),
    updates: buildStandardUpdates(100, "2026-06-05", "2026-10-19", "infrastructure"),
    verifications: [
      makeNearbyReport(
        "user-citizen-2",
        -7.0615,
        110.451,
        "matches_spec",
        "Jembatan kokoh, pagar pengaman terpasang di kedua sisi.",
        "/placeholders/infra-progress.svg",
        "2026-11-22",
        0.0001
      ),
    ],
  },
  {
    id: "prog-infra-review-11",
    code: "INF-2026-011",
    agencyId: "agency-pu-nusantara",
    title: "Renovasi Los Pasar Rakyat Kec. Sumber Jaya [Simulasi]",
    programType: "infrastructure",
    category: "Fasilitas Umum",
    description:
      "Perbaikan atap los pedagang basah, saluran air limbah pasar, dan paving area bongkar muat.",
    targetSpec: "Renovasi 400 m2 los pasar dan drainase lingkungan pasar",
    targetVolume: 400,
    unitLabel: "m2",
    unitCostBenchmark: 1_500_000,
    budgetAllocated: 610_000_000,
    budgetDisbursed: 457_500_000,
    officialProgressPct: 65,
    contractorOrDistributor: "CV Bina Sarana [Simulasi]",
    regionName: "Kec. Sumber Jaya",
    latitude: -7.0415,
    longitude: 110.427,
    startDate: d("2026-08-10"),
    endDate: d("2026-11-22"),
    handoverDate: null,
    updates: buildStandardUpdates(65, "2026-08-15", "2026-11-05", "infrastructure"),
    verifications: [
      makeNearbyReport(
        "user-citizen-demo",
        -7.0415,
        110.427,
        "delayed",
        "Paving area bongkar muat belum selesai meski jadwal November sudah lewat 3 minggu.",
        "/placeholders/infra-progress.svg",
        "2026-12-08",
        0.0001
      ),
    ],
  },
  {
    id: "prog-infra-anomaly-12",
    code: "INF-2026-012",
    agencyId: "agency-dinkes-nusantara",
    title: "Pembangunan Gedung Posyandu Terpadu RW 04 [Simulasi]",
    programType: "infrastructure",
    category: "Kesehatan",
    description:
      "Pembangunan gedung baru posyandu balita dan lansia lengkap dengan ruang laktasi.",
    targetSpec: "Bangunan permanen 100 m2 dengan fasilitas air bersih",
    targetVolume: 100,
    unitLabel: "m2",
    unitCostBenchmark: 3_500_000,
    budgetAllocated: 560_000_000,
    budgetDisbursed: 476_000_000,
    officialProgressPct: 30,
    contractorOrDistributor: "PT Karya Sehat Abadi [Simulasi]",
    regionName: "Desa Mekar Sari",
    latitude: -7.0455,
    longitude: 110.4535,
    startDate: d("2026-08-20"),
    endDate: d("2026-11-24"),
    handoverDate: null,
    updates: [
      {
        milestoneStage: "stage_0",
        reportedProgressPct: 10,
        note: "Pematangan lahan dan galian pondasi awal.",
        photoUrl: "/placeholders/infra-progress.svg",
        createdAt: d("2026-08-25"),
      },
      {
        milestoneStage: "stage_50",
        reportedProgressPct: 30,
        note: "Pondasi dan kolom beton berdiri.",
        photoUrl: "/placeholders/infra-stalled.svg",
        createdAt: d("2026-10-20"),
      },
    ],
    verifications: [
      makeNearbyReport(
        "user-citizen-demo",
        -7.0455,
        110.4535,
        "stalled_or_missing",
        "Pekerjaan berhenti pada tahap tiang beton dan tidak ada tukang selama 3 minggu.",
        "/placeholders/infra-stalled.svg",
        "2026-12-06",
        0.0001
      ),
      makeNearbyReport(
        "user-citizen-2",
        -7.0455,
        110.4535,
        "stalled_or_missing",
        "Belum ada dinding maupun atap padahal dana sudah cair besar.",
        "/placeholders/infra-stalled.svg",
        "2026-12-07",
        -0.0001
      ),
    ],
  },
  {
    id: "prog-infra-decay-13",
    code: "INF-2026-013",
    agencyId: "agency-pu-nusantara",
    title: "Betonisasi Jalan Usaha Tani Blok Utara [Simulasi]",
    programType: "infrastructure",
    category: "Jalan & Jembatan",
    description:
      "Pengecoran jalan beton rabat sepanjang 750 meter untuk akses angkut hasil panen.",
    targetSpec: "Rabat beton mutu K-250 sepanjang 750 meter lebar 3 meter",
    targetVolume: 750,
    unitLabel: "meter",
    unitCostBenchmark: 650_000,
    budgetAllocated: 485_000_000,
    budgetDisbursed: 485_000_000,
    officialProgressPct: 100,
    contractorOrDistributor: "CV Beton Jaya [Simulasi]",
    regionName: "Desa Tani Makmur",
    latitude: -7.0675,
    longitude: 110.4245,
    startDate: d("2026-06-10"),
    endDate: d("2026-10-05"),
    handoverDate: d("2026-10-02"),
    updates: buildStandardUpdates(100, "2026-06-14", "2026-10-02", "infrastructure"),
    verifications: [
      makeNearbyReport(
        "user-citizen-demo",
        -7.0675,
        110.4245,
        "poor_quality",
        "Permukaan beton sudah terkelupas dan pecah di bagian tikungan dalam 2 bulan.",
        "/placeholders/infra-decay.svg",
        "2026-12-03",
        0.0001
      ),
      makeNearbyReport(
        "user-citizen-3",
        -7.0675,
        110.4245,
        "poor_quality",
        "Ketebalan beton di tepi jalan terlihat tipis dan mulai patah.",
        "/placeholders/infra-decay.svg",
        "2026-12-06",
        -0.0001
      ),
    ],
    clarification: {
      responseNote:
        "Tim teknis telah mensurvei titik beton retak dan menjadwalkan penambalan garansi pemeliharaan dari kontraktor.",
      evidencePhotoUrl: "/placeholders/infra-decay.svg",
      auditorDecision: "pending",
      auditorNote: null,
      createdAt: d("2026-12-11"),
      reviewedAt: null,
    },
  },
  {
    id: "prog-aid-ok-14",
    code: "AID-2026-014",
    agencyId: "agency-dinkes-nusantara",
    title: "Penyaluran Paket Gizi Balita & Ibu Hamil [Simulasi]",
    programType: "aid",
    category: "Gizi & Penanganan Stunting",
    description:
      "Penyaluran paket makanan tambahan protein hewani, susu ibu hamil, dan vitamin untuk 10 keluarga prioritas.",
    targetSpec: "Telur 2 kg + Susu ibu hamil 2 kotak + Biskuit PMT + Multivitamin",
    targetVolume: 10,
    unitLabel: "paket",
    unitCostBenchmark: 280_000,
    budgetAllocated: 2_750_000,
    budgetDisbursed: 2_750_000,
    officialProgressPct: 100,
    contractorOrDistributor: "Kader Posyandu Kec. Karya Baru [Simulasi]",
    regionName: "Kec. Karya Baru",
    latitude: -7.0498,
    longitude: 110.4328,
    startDate: d("2026-10-10"),
    endDate: d("2026-12-10"),
    handoverDate: d("2026-12-05"),
    updates: buildStandardUpdates(100, "2026-10-15", "2026-12-05", "aid"),
    verifications: [],
    aidPackages: buildAidBatch({
      prefix: "GIZI",
      regionSubarea: "Posyandu Melati",
      spec: "Telur 2 kg + Susu 2 kotak + Biskuit PMT + Vitamin",
      intact: 9,
      incomplete: 0,
      notReceived: 0,
      unclaimed: 1,
    }),
  },
  {
    id: "prog-aid-review-15",
    code: "AID-2026-015",
    agencyId: "agency-pertanian-nusantara",
    title: "Bantuan Bibit Ikan Lele & Pakan Kelompok Pembudidaya [Simulasi]",
    programType: "aid",
    category: "Bantuan Pangan & Pertanian",
    description:
      "Penyaluran 10 paket bibit lele 2.000 ekor dan pakan 50 kg untuk kelompok pembudidaya desa.",
    targetSpec: "2.000 ekor bibit lele ukuran 7-9 cm + 50 kg pakan pelet per paket",
    targetVolume: 10,
    unitLabel: "paket",
    unitCostBenchmark: 1_400_000,
    budgetAllocated: 14_000_000,
    budgetDisbursed: 11_900_000,
    officialProgressPct: 80,
    contractorOrDistributor: "CV Mina Sentosa [Simulasi]",
    regionName: "Desa Lembah",
    latitude: -7.0715,
    longitude: 110.431,
    startDate: d("2026-10-15"),
    endDate: d("2026-12-24"),
    handoverDate: null,
    updates: buildStandardUpdates(80, "2026-10-20", "2026-12-01", "aid"),
    verifications: [],
    aidPackages: buildAidBatch({
      prefix: "IKAN",
      regionSubarea: "Dusun Lembah",
      spec: "2.000 bibit lele + 50 kg pakan pelet",
      intact: 4,
      incomplete: 0,
      notReceived: 0,
      unclaimed: 6,
    }),
  },
  {
    id: "prog-aid-anomaly-16",
    code: "AID-2026-016",
    agencyId: "agency-pertanian-nusantara",
    title: "Bantuan Mesin Pompa Air & Alsintan Gapoktan [Simulasi]",
    programType: "aid",
    category: "Bantuan Pangan & Pertanian",
    description:
      "Pengadaan dan penyaluran 8 paket mesin pompa air diesel 3 inci beserta selang untuk Gapoktan.",
    targetSpec: "1 unit mesin pompa diesel 3 inci + 20 meter selang hisap/buang per paket",
    targetVolume: 8,
    unitLabel: "paket",
    unitCostBenchmark: 6_500_000,
    budgetAllocated: 80_600_000,
    budgetDisbursed: 80_600_000,
    officialProgressPct: 100,
    contractorOrDistributor: "PT Agro Mesin Nusantara [Simulasi]",
    regionName: "Desa Harapan",
    latitude: -7.0585,
    longitude: 110.4465,
    startDate: d("2026-09-10"),
    endDate: d("2026-11-30"),
    handoverDate: d("2026-11-28"),
    updates: buildStandardUpdates(100, "2026-09-15", "2026-11-28", "aid"),
    verifications: [
      makeNearbyReport(
        "user-citizen-2",
        -7.0585,
        110.4465,
        "poor_quality",
        "Cek lingkungan Gapoktan Harapan: pompa yang datang kapasitas 2 inci, bukan 3 inci sesuai papan informasi.",
        "/placeholders/aid-package.svg",
        "2026-12-05",
        0.0002
      ),
    ],
    aidPackages: buildAidBatch({
      prefix: "ALSN",
      regionSubarea: "Gapoktan Harapan",
      spec: "Pompa diesel 3 inci + 20 m selang",
      intact: 1,
      incomplete: 1,
      notReceived: 1,
      unclaimed: 5,
      incompleteNote: "Mesin diterima namun selang tidak disertakan dan kapasitas hanya 2 inci.",
    }),
    clarification: {
      responseNote:
        "Sebagian unit masih tertahan di gudang penyalur menunggu kelengkapan aksesori selang.",
      evidencePhotoUrl: "/placeholders/aid-package.svg",
      auditorDecision: "escalated",
      auditorNote:
        "Biaya satuan melampaui 150% patokan wajar disertai laporan penurunan spesifikasi. Direkomendasikan audit investigatif.",
      createdAt: d("2026-12-08"),
      reviewedAt: d("2026-12-10"),
    },
  },
];

// 32 program tambahan unik (20 infrastruktur + 12 bantuan) agar total menjadi 48 program (3x lipat).
const EXPANDED_INFRA_SPECS: Array<{
  num: number;
  agencyId: string;
  title: string;
  category: string;
  spec: string;
  volume: number;
  unit: string;
  benchmark: number;
  allocated: number;
  disbursed: number;
  progress: number;
  contractor: string;
  region: string;
  lat: number;
  lng: number;
  start: string;
  end: string;
  handover: string | null;
  profile: "ok" | "review_overdue" | "review_cost" | "anomaly_stalled" | "anomaly_decay";
  clarifDecision?: SeedClarification["auditorDecision"];
}> = [
  {
    num: 17,
    agencyId: "agency-pu-nusantara",
    title: "Peningkatan Jalan Poros Kecamatan Pesisir Timur [Simulasi]",
    category: "Jalan & Jembatan",
    spec: "Aspal lapen dan bahu jalan cor sepanjang 950 meter",
    volume: 950,
    unit: "meter",
    benchmark: 900_000,
    allocated: 840_000_000,
    disbursed: 840_000_000,
    progress: 100,
    contractor: "PT Pesisir Konstruksi [Simulasi]",
    region: "Kec. Pesisir Timur",
    lat: -7.0225,
    lng: 110.468,
    start: "2026-06-15",
    end: "2026-10-20",
    handover: "2026-10-18",
    profile: "ok",
  },
  {
    num: 18,
    agencyId: "agency-dikbud-nusantara",
    title: "Pembangunan Perpustakaan & Lab Komputer SMPN 3 Nusantara [Simulasi]",
    category: "Pendidikan",
    spec: "Ruang baca dan lab komputer 160 m2 lengkap dengan instalasi jaringan",
    volume: 160,
    unit: "m2",
    benchmark: 3_200_000,
    allocated: 505_000_000,
    disbursed: 505_000_000,
    progress: 100,
    contractor: "CV Cerdas Karya [Simulasi]",
    region: "Kec. Karya Baru",
    lat: -7.031,
    lng: 110.411,
    start: "2026-05-20",
    end: "2026-10-10",
    handover: "2026-10-08",
    profile: "ok",
  },
  {
    num: 19,
    agencyId: "agency-perkim-nusantara",
    title: "Pembangunan IPAL Komunal 50 Sambungan Rumah RW 07 [Simulasi]",
    category: "Air Bersih & Sanitasi",
    spec: "Bak pengolah limbah biofilter + pipa jaringan 50 rumah",
    volume: 50,
    unit: "sambungan",
    benchmark: 7_500_000,
    allocated: 370_000_000,
    disbursed: 370_000_000,
    progress: 100,
    contractor: "CV Sanitasi Bersih [Simulasi]",
    region: "Kec. Sumber Jaya",
    lat: -7.027,
    lng: 110.436,
    start: "2026-07-05",
    end: "2026-11-05",
    handover: "2026-11-02",
    profile: "ok",
  },
  {
    num: 20,
    agencyId: "agency-dinkes-nusantara",
    title: "Pengadaan Ruang Rawat Bersalin Puskesmas Pesisir Timur [Simulasi]",
    category: "Kesehatan",
    spec: "Pembangunan gedung bersalin 140 m2 dengan ruang nifas 6 tempat tidur",
    volume: 140,
    unit: "m2",
    benchmark: 3_400_000,
    allocated: 472_000_000,
    disbursed: 472_000_000,
    progress: 100,
    contractor: "PT Graha Husada [Simulasi]",
    region: "Kec. Pesisir Timur",
    lat: -7.0185,
    lng: 110.474,
    start: "2026-06-01",
    end: "2026-10-25",
    handover: "2026-10-22",
    profile: "ok",
  },
  {
    num: 21,
    agencyId: "agency-pertanian-nusantara",
    title: "Pembangunan Embung Penampung Air Hujan Desa Lembah [Simulasi]",
    category: "Irigasi & Drainase",
    spec: "Embung geomembran kapasitas 4.500 m3 untuk irigasi musim kemarau",
    volume: 4500,
    unit: "m3",
    benchmark: 140_000,
    allocated: 615_000_000,
    disbursed: 615_000_000,
    progress: 100,
    contractor: "CV Tirta Agraria [Simulasi]",
    region: "Desa Lembah",
    lat: -7.084,
    lng: 110.422,
    start: "2026-05-15",
    end: "2026-09-30",
    handover: "2026-09-28",
    profile: "ok",
  },
  {
    num: 22,
    agencyId: "agency-pu-nusantara",
    title: "Normalisasi & Tanggul Sungai Kali Tengah Segmen 2 [Simulasi]",
    category: "Irigasi & Drainase",
    spec: "Bronjong batu penahan tebing sepanjang 420 meter",
    volume: 420,
    unit: "meter",
    benchmark: 1_250_000,
    allocated: 520_000_000,
    disbursed: 520_000_000,
    progress: 100,
    contractor: "PT Sungai Aman [Simulasi]",
    region: "Desa Suka Damai",
    lat: -7.024,
    lng: 110.452,
    start: "2026-06-10",
    end: "2026-10-15",
    handover: "2026-10-14",
    profile: "ok",
  },
  {
    num: 23,
    agencyId: "agency-perkim-nusantara",
    title: "Penataan Taman Bermain & Drainase Lingkungan RW 05 [Simulasi]",
    category: "Fasilitas Umum",
    spec: "Paving taman 600 m2, saluran u-ditch 200 m, dan lampu taman",
    volume: 600,
    unit: "m2",
    benchmark: 480_000,
    allocated: 285_000_000,
    disbursed: 285_000_000,
    progress: 100,
    contractor: "CV Taman Asri [Simulasi]",
    region: "Kec. Karya Baru",
    lat: -7.053,
    lng: 110.402,
    start: "2026-07-15",
    end: "2026-11-01",
    handover: "2026-10-30",
    profile: "ok",
  },
  {
    num: 24,
    agencyId: "agency-dikbud-nusantara",
    title: "Pembangunan Jamban Sehat & Tempat Cuci Tangan 5 SD Negeri [Simulasi]",
    category: "Air Bersih & Sanitasi",
    spec: "5 unit blok sanitasi sekolah masing-masing 4 bilik dan tangki septik",
    volume: 5,
    unit: "unit",
    benchmark: 68_000_000,
    allocated: 335_000_000,
    disbursed: 335_000_000,
    progress: 100,
    contractor: "CV Karya Edukasi [Simulasi]",
    region: "Desa Harapan",
    lat: -7.062,
    lng: 110.464,
    start: "2026-07-10",
    end: "2026-10-28",
    handover: "2026-10-26",
    profile: "ok",
  },
  {
    num: 25,
    agencyId: "agency-pu-nusantara",
    title: "Pemasangan 35 Titik PJU Jalur Nelayan Pesisir Timur [Simulasi]",
    category: "Penerangan & Energi",
    spec: "35 unit tiang PJU galvanis tahan korosi + lampu LED 60W",
    volume: 35,
    unit: "unit",
    benchmark: 11_500_000,
    allocated: 398_000_000,
    disbursed: 398_000_000,
    progress: 100,
    contractor: "CV Cahaya Pesisir [Simulasi]",
    region: "Kec. Pesisir Timur",
    lat: -7.015,
    lng: 110.483,
    start: "2026-08-01",
    end: "2026-11-12",
    handover: "2026-11-10",
    profile: "ok",
  },
  {
    num: 26,
    agencyId: "agency-pertanian-nusantara",
    title: "Pembangunan Gudang Pengering Gabah & RMU Desa Tani Makmur [Simulasi]",
    category: "Fasilitas Umum",
    spec: "Gudang baja ringan 250 m2 + lantai jemur beton 400 m2",
    volume: 250,
    unit: "m2",
    benchmark: 2_200_000,
    allocated: 540_000_000,
    disbursed: 540_000_000,
    progress: 100,
    contractor: "PT Lumbung Konstruksi [Simulasi]",
    region: "Desa Tani Makmur",
    lat: -7.078,
    lng: 110.408,
    start: "2026-06-20",
    end: "2026-10-30",
    handover: "2026-10-28",
    profile: "ok",
  },
  {
    num: 27,
    agencyId: "agency-perkim-nusantara",
    title: "Pembangunan Pamsimas Jaringan Pipa Air Bersih Dusun Barat [Simulasi]",
    category: "Air Bersih & Sanitasi",
    spec: "Jaringan pipa HDPE 2.400 meter + menara reservoir 12 m3",
    volume: 2400,
    unit: "meter",
    benchmark: 190_000,
    allocated: 455_000_000,
    disbursed: 360_000_000,
    progress: 70,
    contractor: "CV Pipa Nusantara [Simulasi]",
    region: "Desa Lembah",
    lat: -7.089,
    lng: 110.443,
    start: "2026-08-05",
    end: "2026-11-20",
    handover: null,
    profile: "review_overdue",
  },
  {
    num: 28,
    agencyId: "agency-dikbud-nusantara",
    title: "Rehabilitasi Atap & Plafon SDN Mekar Sari 03 [Simulasi]",
    category: "Pendidikan",
    spec: "Penggantian kuda-kuda baja ringan dan plafon 4 ruang kelas",
    volume: 4,
    unit: "ruang",
    benchmark: 95_000_000,
    allocated: 380_000_000,
    disbursed: 266_000_000,
    progress: 60,
    contractor: "CV Karya Pelajar [Simulasi]",
    region: "Desa Mekar Sari",
    lat: -7.036,
    lng: 110.461,
    start: "2026-08-15",
    end: "2026-11-24",
    handover: null,
    profile: "review_overdue",
    clarifDecision: "pending",
  },
  {
    num: 29,
    agencyId: "agency-dinkes-nusantara",
    title: "Pembangunan Instalasi Pengolah Limbah Medis Puskesmas Induk [Simulasi]",
    category: "Kesehatan",
    spec: "1 unit IPAL medis kapasitas 3 m3/hari lengkap dengan ruang kontrol",
    volume: 1,
    unit: "unit",
    benchmark: 220_000_000,
    allocated: 300_000_000,
    disbursed: 210_000_000,
    progress: 70,
    contractor: "PT Medis Lingkungan [Simulasi]",
    region: "Kec. Sumber Jaya",
    lat: -7.032,
    lng: 110.421,
    start: "2026-09-10",
    end: "2026-12-26",
    handover: null,
    profile: "review_cost",
  },
  {
    num: 30,
    agencyId: "agency-pu-nusantara",
    title: "Pembangunan Box Culvert & Gorong-Gorong Akses Desa Harapan [Simulasi]",
    category: "Irigasi & Drainase",
    spec: "Box culvert beton pracetak 2x2 m sepanjang 24 meter",
    volume: 24,
    unit: "meter",
    benchmark: 14_000_000,
    allocated: 455_000_000,
    disbursed: 318_500_000,
    progress: 65,
    contractor: "CV Gorong Jaya [Simulasi]",
    region: "Desa Harapan",
    lat: -7.051,
    lng: 110.467,
    start: "2026-09-15",
    end: "2026-12-28",
    handover: null,
    profile: "review_cost",
  },
  {
    num: 31,
    agencyId: "agency-perkim-nusantara",
    title: "Pavingisasi Gang Permukiman Padat RW 09 [Simulasi]",
    category: "Jalan & Jembatan",
    spec: "Paving block K-300 seluas 1.800 m2 dan kanstin tepi",
    volume: 1800,
    unit: "m2",
    benchmark: 210_000,
    allocated: 375_000_000,
    disbursed: 300_000_000,
    progress: 65,
    contractor: "CV Permukiman Sejahtera [Simulasi]",
    region: "Kec. Karya Baru",
    lat: -7.058,
    lng: 110.395,
    start: "2026-08-10",
    end: "2026-11-23",
    handover: null,
    profile: "review_overdue",
  },
  {
    num: 32,
    agencyId: "agency-pu-nusantara",
    title: "Pelebaran Ruas Jalan Penghubung Lembah - Tani Makmur [Simulasi]",
    category: "Jalan & Jembatan",
    spec: "Pelebaran jalan aspal 1.000 meter + saluran tepi beton",
    volume: 1000,
    unit: "meter",
    benchmark: 1_100_000,
    allocated: 1_150_000_000,
    disbursed: 977_500_000,
    progress: 20,
    contractor: "PT Aspal Abadi [Simulasi]",
    region: "Desa Lembah",
    lat: -7.095,
    lng: 110.415,
    start: "2026-07-20",
    end: "2026-11-15",
    handover: null,
    profile: "anomaly_stalled",
    clarifDecision: "pending",
  },
  {
    num: 33,
    agencyId: "agency-perkim-nusantara",
    title: "Pembangunan Gedung Balai Warga & Evakuasi Pesisir Timur [Simulasi]",
    category: "Fasilitas Umum",
    spec: "Gedung serbaguna tahan banjir 220 m2 dengan lantai panggung",
    volume: 220,
    unit: "m2",
    benchmark: 3_000_000,
    allocated: 920_000_000,
    disbursed: 782_000_000,
    progress: 30,
    contractor: "PT Konstruksi Pesisir [Simulasi]",
    region: "Kec. Pesisir Timur",
    lat: -7.012,
    lng: 110.462,
    start: "2026-07-25",
    end: "2026-11-18",
    handover: null,
    profile: "anomaly_stalled",
    clarifDecision: "revision_required",
  },
  {
    num: 34,
    agencyId: "agency-pertanian-nusantara",
    title: "Pembangunan Bendung Kecil & Pintu Air Blok Selatan [Simulasi]",
    category: "Irigasi & Drainase",
    spec: "Bendung pasangan batu 1 unit + 3 pintu air baja pengatur debit",
    volume: 1,
    unit: "unit",
    benchmark: 420_000_000,
    allocated: 440_000_000,
    disbursed: 440_000_000,
    progress: 100,
    contractor: "CV Bendung Makmur [Simulasi]",
    region: "Desa Tani Makmur",
    lat: -7.082,
    lng: 110.401,
    start: "2026-05-05",
    end: "2026-09-18",
    handover: "2026-09-15",
    profile: "anomaly_decay",
  },
  {
    num: 35,
    agencyId: "agency-pu-nusantara",
    title: "Pengaspalan Jalan Lingkungan Desa Suka Damai [Simulasi]",
    category: "Jalan & Jembatan",
    spec: "Aspal sand sheet sepanjang 800 meter lebar 3,5 meter",
    volume: 800,
    unit: "meter",
    benchmark: 700_000,
    allocated: 565_000_000,
    disbursed: 565_000_000,
    progress: 100,
    contractor: "CV Aspal Nusantara [Simulasi]",
    region: "Desa Suka Damai",
    lat: -7.028,
    lng: 110.449,
    start: "2026-06-01",
    end: "2026-09-25",
    handover: "2026-09-22",
    profile: "anomaly_decay",
    clarifDecision: "pending",
  },
  {
    num: 36,
    agencyId: "agency-dikbud-nusantara",
    title: "Pembangunan Pagar & Drainase Halaman SMPN 5 Sumber Jaya [Simulasi]",
    category: "Pendidikan",
    spec: "Pagar tembok keliling 240 meter + saluran pembuangan hujan",
    volume: 240,
    unit: "meter",
    benchmark: 1_200_000,
    allocated: 460_000_000,
    disbursed: 391_000_000,
    progress: 25,
    contractor: "CV Bangun Sekolah [Simulasi]",
    region: "Kec. Sumber Jaya",
    lat: -7.037,
    lng: 110.409,
    start: "2026-08-01",
    end: "2026-11-19",
    handover: null,
    profile: "anomaly_stalled",
    clarifDecision: "escalated",
  },
];

const EXPANDED_AID_SPECS: Array<{
  num: number;
  prefix: string;
  agencyId: string;
  title: string;
  category: string;
  spec: string;
  volume: number;
  benchmark: number;
  allocated: number;
  disbursed: number;
  progress: number;
  distributor: string;
  region: string;
  lat: number;
  lng: number;
  intact: number;
  incomplete: number;
  notReceived: number;
  unclaimed: number;
  spotCheckComment?: string;
  clarifDecision?: SeedClarification["auditorDecision"];
}> = [
  {
    num: 17,
    prefix: "SBS1",
    agencyId: "agency-sosial-nusantara",
    title: "Penyaluran Bantuan Sembako Lansia Tunggal Desa Suka Damai [Simulasi]",
    category: "Bantuan Pangan & Pertanian",
    spec: "Beras 10 kg + Minyak 2 L + Telur 1 kg + Susu lansia",
    volume: 10,
    benchmark: 320_000,
    allocated: 3_150_000,
    disbursed: 3_150_000,
    progress: 100,
    distributor: "Karang Taruna Suka Damai [Simulasi]",
    region: "Desa Suka Damai",
    lat: -7.029,
    lng: 110.456,
    intact: 8,
    incomplete: 0,
    notReceived: 0,
    unclaimed: 2,
  },
  {
    num: 18,
    prefix: "SKL1",
    agencyId: "agency-dikbud-nusantara",
    title: "Bantuan Perlengkapan Sekolah & Seragam Siswa Kurang Mampu [Simulasi]",
    category: "Pendidikan",
    spec: "Tas sekolah + 2 stel seragam + sepatu + paket alat tulis",
    volume: 10,
    benchmark: 550_000,
    allocated: 5_400_000,
    disbursed: 5_400_000,
    progress: 100,
    distributor: "Koperasi Pendidikan Nusantara [Simulasi]",
    region: "Kec. Karya Baru",
    lat: -7.055,
    lng: 110.417,
    intact: 9,
    incomplete: 0,
    notReceived: 0,
    unclaimed: 1,
  },
  {
    num: 19,
    prefix: "JRG1",
    agencyId: "agency-pertanian-nusantara",
    title: "Bantuan Jaring Tangkap & Coolbox Nelayan Pesisir Timur [Simulasi]",
    category: "Peralatan UMKM",
    spec: "1 set jaring ramah lingkungan + 1 coolbox fiber 100 L",
    volume: 8,
    benchmark: 2_600_000,
    allocated: 20_500_000,
    disbursed: 20_500_000,
    progress: 100,
    distributor: "Koperasi Nelayan Timur [Simulasi]",
    region: "Kec. Pesisir Timur",
    lat: -7.016,
    lng: 110.479,
    intact: 7,
    incomplete: 0,
    notReceived: 0,
    unclaimed: 1,
  },
  {
    num: 20,
    prefix: "DIS1",
    agencyId: "agency-dinkes-nusantara",
    title: "Bantuan Kursi Roda & Alat Bantu Dengar Penyandang Disabilitas [Simulasi]",
    category: "Kesehatan",
    spec: "1 unit kursi roda lipat standar medis atau alat bantu dengar",
    volume: 8,
    benchmark: 1_900_000,
    allocated: 15_000_000,
    disbursed: 15_000_000,
    progress: 100,
    distributor: "Unit Layanan Inklusi Dinkes [Simulasi]",
    region: "Kec. Sumber Jaya",
    lat: -7.035,
    lng: 110.428,
    intact: 7,
    incomplete: 0,
    notReceived: 0,
    unclaimed: 1,
  },
  {
    num: 21,
    prefix: "KMB1",
    agencyId: "agency-pertanian-nusantara",
    title: "Bantuan Bibit Kambing Unggul Kelompok Ternak Desa Lembah [Simulasi]",
    category: "Bantuan Pangan & Pertanian",
    spec: "2 ekor bibit kambing betina produktif + paket vitamin ternak",
    volume: 8,
    benchmark: 4_800_000,
    allocated: 38_000_000,
    disbursed: 38_000_000,
    progress: 100,
    distributor: "CV Ternak Mandiri [Simulasi]",
    region: "Desa Lembah",
    lat: -7.079,
    lng: 110.436,
    intact: 6,
    incomplete: 0,
    notReceived: 0,
    unclaimed: 2,
  },
  {
    num: 22,
    prefix: "JHT1",
    agencyId: "agency-sosial-nusantara",
    title: "Bantuan Mesin Jahit & Obras UMKM Konveksi Perempuan [Simulasi]",
    category: "Peralatan UMKM",
    spec: "1 unit mesin jahit high-speed + aksesoris jahit lengkap",
    volume: 8,
    benchmark: 3_800_000,
    allocated: 30_000_000,
    disbursed: 30_000_000,
    progress: 100,
    distributor: "PT Kreasi Usaha Desa [Simulasi]",
    region: "Desa Mekar Sari",
    lat: -7.047,
    lng: 110.459,
    intact: 7,
    incomplete: 0,
    notReceived: 0,
    unclaimed: 1,
  },
  {
    num: 23,
    prefix: "PPK1",
    agencyId: "agency-pertanian-nusantara",
    title: "Penyaluran Pupuk Organik & Benih Cabai Desa Harapan [Simulasi]",
    category: "Bantuan Pangan & Pertanian",
    spec: "Pupuk organik 100 kg + Benih cabai unggul 5 sachet + mulsa",
    volume: 10,
    benchmark: 950_000,
    allocated: 9_400_000,
    disbursed: 8_460_000,
    progress: 90,
    distributor: "Koperasi Tani Harapan [Simulasi]",
    region: "Desa Harapan",
    lat: -7.061,
    lng: 110.453,
    intact: 4,
    incomplete: 0,
    notReceived: 0,
    unclaimed: 6,
  },
  {
    num: 24,
    prefix: "RTL2",
    agencyId: "agency-perkim-nusantara",
    title: "Bantuan Material Sanitasi & Tangki Septik Keluarga Miskin [Simulasi]",
    category: "Perumahan Rakyat",
    spec: "Kloset jongkok keramik + bio-septik 800 L + pipa PVC + semen",
    volume: 10,
    benchmark: 4_200_000,
    allocated: 42_000_000,
    disbursed: 37_800_000,
    progress: 85,
    distributor: "TB Sumber Rejeki [Simulasi]",
    region: "Desa Tani Makmur",
    lat: -7.074,
    lng: 110.414,
    intact: 3,
    incomplete: 1,
    notReceived: 0,
    unclaimed: 6,
  },
  {
    num: 25,
    prefix: "GRB1",
    agencyId: "agency-sosial-nusantara",
    title: "Bantuan Gerobak Dagang & Kompor UMKM Kuliner [Simulasi]",
    category: "Peralatan UMKM",
    spec: "1 unit gerobak aluminium ukuran 150 cm + kompor gas 2 tungku",
    volume: 10,
    benchmark: 3_600_000,
    allocated: 48_000_000,
    disbursed: 43_200_000,
    progress: 90,
    distributor: "CV Logam Karya [Simulasi]",
    region: "Kec. Sumber Jaya",
    lat: -7.043,
    lng: 110.405,
    intact: 6,
    incomplete: 0,
    notReceived: 0,
    unclaimed: 4,
  },
  {
    num: 26,
    prefix: "PMT2",
    agencyId: "agency-dinkes-nusantara",
    title: "Penyaluran Paket Tambahan Gizi Balita Stunting Pesisir Timur [Simulasi]",
    category: "Gizi & Penanganan Stunting",
    spec: "Telur 3 kg + Ikan olahan 2 kg + Susu balita 3 kotak + Vitamin",
    volume: 10,
    benchmark: 350_000,
    allocated: 3_500_000,
    disbursed: 3_500_000,
    progress: 100,
    distributor: "CV Gizi Nusantara [Simulasi]",
    region: "Kec. Pesisir Timur",
    lat: -7.021,
    lng: 110.471,
    intact: 2,
    incomplete: 2,
    notReceived: 1,
    unclaimed: 5,
    spotCheckComment: "Kader posyandu mencatat susu kotak hanya diberikan 1 kotak dari janji 3 kotak.",
    clarifDecision: "pending",
  },
  {
    num: 27,
    prefix: "RTL3",
    agencyId: "agency-perkim-nusantara",
    title: "Bantuan Material Bedah Rumah Tahap II Desa Lembah [Simulasi]",
    category: "Perumahan Rakyat",
    spec: "Paket material semen 40 zak, bata ringan 6 m3, atap galvalum",
    volume: 10,
    benchmark: 20_000_000,
    allocated: 275_000_000,
    disbursed: 261_250_000,
    progress: 95,
    distributor: "PT Material Bersama [Simulasi]",
    region: "Desa Lembah",
    lat: -7.091,
    lng: 110.429,
    intact: 2,
    incomplete: 2,
    notReceived: 1,
    unclaimed: 5,
    spotCheckComment: "Semen yang diturunkan di 3 rumah hanya 25 zak dan sebagian penerima belum menerima atap.",
    clarifDecision: "revision_required",
  },
  {
    num: 28,
    prefix: "BNH2",
    agencyId: "agency-pertanian-nusantara",
    title: "Bantuan Hand Sprayer Elektrik & Benih Padi Sawah Tadah Hujan [Simulasi]",
    category: "Bantuan Pangan & Pertanian",
    spec: "1 sprayer elektrik 16 L + 25 kg benih padi inbrida per kelompok",
    volume: 10,
    benchmark: 1_200_000,
    allocated: 18_500_000,
    disbursed: 18_500_000,
    progress: 100,
    distributor: "CV Sarana Tani [Simulasi]",
    region: "Desa Tani Makmur",
    lat: -7.073,
    lng: 110.427,
    intact: 2,
    incomplete: 2,
    notReceived: 1,
    unclaimed: 5,
    spotCheckComment: "Beberapa kelompok menerima sprayer manual bukan elektrik dan baterai tidak tersedia.",
  },
];

function expandInfraPrograms(): SeedProgram[] {
  return EXPANDED_INFRA_SPECS.map((item) => {
    const code = `INF-2026-${String(item.num).padStart(3, "0")}`;
    const verifications: SeedVerification[] = [];

    if (item.profile === "ok") {
      verifications.push(
        makeNearbyReport(
          "user-citizen-demo",
          item.lat,
          item.lng,
          "matches_spec",
          "Hasil fisik di lapangan sudah selesai dan dipakai warga sesuai papan proyek.",
          "/placeholders/infra-progress.svg",
          "2026-11-24",
          0.0001
        )
      );
    } else if (item.profile === "review_overdue") {
      verifications.push(
        makeNearbyReport(
          "user-citizen-2",
          item.lat,
          item.lng,
          "delayed",
          "Pekerjaan masih berjalan namun melewati jadwal selesai yang tertera.",
          "/placeholders/infra-progress.svg",
          "2026-12-06",
          0.0001
        )
      );
    } else if (item.profile === "anomaly_stalled") {
      verifications.push(
        makeNearbyReport(
          "user-citizen-demo",
          item.lat,
          item.lng,
          "stalled_or_missing",
          "Pekerjaan terhenti dan tidak ada aktivitas pekerja di lokasi selama beberapa pekan.",
          "/placeholders/infra-stalled.svg",
          "2026-12-04",
          0.0002
        ),
        makeNearbyReport(
          "user-citizen-2",
          item.lat,
          item.lng,
          "stalled_or_missing",
          "Baru sebagian kecil pekerjaan fisik terlihat meski dana cair di atas 80%.",
          "/placeholders/infra-stalled.svg",
          "2026-12-06",
          -0.0001
        ),
        makeNearbyReport(
          "user-citizen-4",
          item.lat,
          item.lng,
          "poor_quality",
          "Material terbengkalai di pinggir lokasi dan mengganggu aktivitas warga.",
          "/placeholders/infra-stalled.svg",
          "2026-12-08",
          0.0001
        )
      );
    } else if (item.profile === "anomaly_decay") {
      verifications.push(
        makeNearbyReport(
          "user-citizen-demo",
          item.lat,
          item.lng,
          "poor_quality",
          "Kondisi bangunan sudah retak dan mengelupas kurang dari 3 bulan pasca-serah terima.",
          "/placeholders/infra-decay.svg",
          "2026-12-02",
          0.0001
        ),
        makeNearbyReport(
          "user-citizen-3",
          item.lat,
          item.lng,
          "poor_quality",
          "Beberapa bagian rusak parah saat hujan deras pekan lalu.",
          "/placeholders/infra-decay.svg",
          "2026-12-05",
          -0.0001
        ),
        makeNearbyReport(
          "user-citizen-4",
          item.lat,
          item.lng,
          "poor_quality",
          "Perlu perbaikan segera dari pelaksana sebelum kerusakan makin meluas.",
          "/placeholders/infra-decay.svg",
          "2026-12-07",
          0.0002
        )
      );
    }

    const clarification: SeedClarification | undefined = item.clarifDecision
      ? {
          responseNote:
            "OPD telah memanggil kontraktor pelaksana dan menyiapkan jadwal perbaikan lapangan beserta berita acara resmi.",
          evidencePhotoUrl:
            item.profile === "anomaly_decay"
              ? "/placeholders/infra-decay.svg"
              : "/placeholders/infra-progress.svg",
          auditorDecision: item.clarifDecision,
          auditorNote:
            item.clarifDecision === "pending"
              ? null
              : "Auditor telah mencatat hasil evaluasi lapangan dan meminta dokumen bukti fisik lanjutan.",
          createdAt: d("2026-12-09"),
          reviewedAt: item.clarifDecision === "pending" ? null : d("2026-12-11"),
        }
      : undefined;

    return {
      id: `prog-infra-${String(item.num).padStart(2, "0")}`,
      code,
      agencyId: item.agencyId,
      title: item.title,
      programType: "infrastructure",
      category: item.category,
      description: `${item.spec} untuk menunjang akses layanan masyarakat di ${item.region}.`,
      targetSpec: item.spec,
      targetVolume: item.volume,
      unitLabel: item.unit,
      unitCostBenchmark: item.benchmark,
      budgetAllocated: item.allocated,
      budgetDisbursed: item.disbursed,
      officialProgressPct: item.progress,
      contractorOrDistributor: item.contractor,
      regionName: item.region,
      latitude: item.lat,
      longitude: item.lng,
      startDate: d(item.start),
      endDate: d(item.end),
      handoverDate: item.handover ? d(item.handover) : null,
      updates: buildStandardUpdates(
        item.progress,
        item.start,
        item.handover ?? "2026-10-20",
        "infrastructure",
        item.profile === "anomaly_stalled"
      ),
      verifications,
      clarification,
    };
  });
}

function expandAidPrograms(): SeedProgram[] {
  return EXPANDED_AID_SPECS.map((item) => {
    const code = `AID-2026-${String(item.num).padStart(3, "0")}`;
    const verifications: SeedVerification[] = item.spotCheckComment
      ? [
          makeNearbyReport(
            "user-citizen-3",
            item.lat,
            item.lng,
            "poor_quality",
            item.spotCheckComment,
            "/placeholders/aid-package.svg",
            "2026-12-06",
            0.0001
          ),
        ]
      : [];

    const clarification: SeedClarification | undefined = item.clarifDecision
      ? {
          responseNote:
            "OPD melakukan verifikasi ulang gudang penyalur dan menjadwalkan penggantian kekurangan paket penerima.",
          evidencePhotoUrl: "/placeholders/aid-package.svg",
          auditorDecision: item.clarifDecision,
          auditorNote:
            item.clarifDecision === "pending"
              ? null
              : "Wajib unggah tanda terima susulan untuk paket yang dilaporkan belum utuh.",
          createdAt: d("2026-12-09"),
          reviewedAt: item.clarifDecision === "pending" ? null : d("2026-12-11"),
        }
      : undefined;

    return {
      id: `prog-aid-${String(item.num).padStart(2, "0")}`,
      code,
      agencyId: item.agencyId,
      title: item.title,
      programType: "aid",
      category: item.category,
      description: `Penyaluran ${item.volume} paket bantuan fisik (${item.spec}) bagi penerima manfaat di ${item.region}.`,
      targetSpec: item.spec,
      targetVolume: item.volume,
      unitLabel: "paket",
      unitCostBenchmark: item.benchmark,
      budgetAllocated: item.allocated,
      budgetDisbursed: item.disbursed,
      officialProgressPct: item.progress,
      contractorOrDistributor: item.distributor,
      regionName: item.region,
      latitude: item.lat,
      longitude: item.lng,
      startDate: d("2026-10-01"),
      endDate: d("2026-12-22"),
      handoverDate: item.progress >= 100 ? d("2026-11-28") : null,
      updates: buildStandardUpdates(item.progress, "2026-10-05", "2026-11-28", "aid"),
      verifications,
      aidPackages: buildAidBatch({
        prefix: item.prefix,
        regionSubarea: item.region,
        spec: item.spec,
        intact: item.intact,
        incomplete: item.incomplete,
        notReceived: item.notReceived,
        unclaimed: item.unclaimed,
      }),
      clarification,
    };
  });
}

export const SEED_PROGRAMS: SeedProgram[] = [
  ...FLAGSHIP_PROGRAMS,
  ...expandInfraPrograms(),
  ...expandAidPrograms(),
];
