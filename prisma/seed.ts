import { PrismaClient, type ProgramType } from "@prisma/client";
import bcrypt from "bcryptjs";
import { checkProjectRadius } from "../src/lib/geo";
import { evaluateRealityGap } from "../src/lib/reality-gap";

const prisma = new PrismaClient();

// Placeholder non-produksi agar data simulasi dapat diuji langsung lewat login maupun Demo Role Switcher.
const DEMO_PASSWORD_SEED = process.env.SEED_DEMO_PASSWORD || "SaksidanaDemo#2026";

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD_SEED, 10);

  const agencies = [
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
  ];

  for (const agency of agencies) {
    await prisma.agency.upsert({
      where: { id: agency.id },
      update: agency,
      create: agency,
    });
  }

  const users = [
    {
      id: "user-citizen-demo",
      name: "Warga Pengawas Utama (Simulasi)",
      email: "warga@saksidana.simulasi",
      role: "citizen" as const,
      agencyId: null,
    },
    {
      id: "user-citizen-2",
      name: "Warga Saksi Wilayah 2 (Simulasi)",
      email: "warga2@saksidana.simulasi",
      role: "citizen" as const,
      agencyId: null,
    },
    {
      id: "user-citizen-3",
      name: "Warga Saksi Wilayah 3 (Simulasi)",
      email: "warga3@saksidana.simulasi",
      role: "citizen" as const,
      agencyId: null,
    },
    {
      id: "user-opd-demo",
      name: "Admin OPD Pelaksana (Simulasi)",
      email: "opd@saksidana.simulasi",
      role: "agency_admin" as const,
      agencyId: "agency-pu-nusantara",
    },
    {
      id: "user-auditor-demo",
      name: "Auditor Inspektorat Daerah (Simulasi)",
      email: "auditor@saksidana.simulasi",
      role: "auditor" as const,
      agencyId: null,
    },
  ];

  for (const user of users) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: {
        name: user.name,
        role: user.role,
        agencyId: user.agencyId,
      },
      create: {
        id: user.id,
        name: user.name,
        email: user.email,
        passwordHash,
        role: user.role,
        agencyId: user.agencyId,
      },
    });
  }

  const seededPrograms: Array<{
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
    updates: Array<{
      milestoneStage: "stage_0" | "stage_50" | "stage_100" | "post_handover" | "distribution_batch";
      reportedProgressPct: number;
      note: string;
      photoUrl: string;
      createdAt: Date;
    }>;
    verifications: Array<{
      userId: string;
      conditionStatus: "matches_spec" | "delayed" | "poor_quality" | "stalled_or_missing";
      comment: string;
      photoUrl: string;
      latitude: number;
      longitude: number;
      createdAt: Date;
    }>;
    aidPackages?: Array<{
      claimCode: string;
      regionSubarea: string;
      recipientMasked: string;
      expectedPackageSpec: string;
      claimStatus: "unclaimed" | "received_intact" | "received_incomplete" | "not_received";
      qualityNote: string | null;
      proofPhotoUrl: string | null;
      claimedByRole: "recipient" | "community_rep" | null;
      claimedAt: Date | null;
    }>;
    clarification?: {
      responseNote: string;
      evidencePhotoUrl: string;
      auditorDecision: "pending" | "accepted" | "revision_required" | "escalated";
      auditorNote: string | null;
      createdAt: Date;
      reviewedAt: Date | null;
    };
  }> = [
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
      startDate: new Date("2026-07-01T00:00:00Z"),
      endDate: new Date("2026-10-30T00:00:00Z"),
      handoverDate: new Date("2026-10-28T00:00:00Z"),
      updates: [
        {
          milestoneStage: "stage_0",
          reportedProgressPct: 0,
          note: "Kondisi awal rangka atap lapuk sebelum pembongkaran.",
          photoUrl: "/placeholders/infra-progress.svg",
          createdAt: new Date("2026-07-03T08:00:00Z"),
        },
        {
          milestoneStage: "stage_50",
          reportedProgressPct: 55,
          note: "Pemasangan rangka baja ringan dan plester dinding selesai.",
          photoUrl: "/placeholders/infra-progress.svg",
          createdAt: new Date("2026-09-01T09:00:00Z"),
        },
        {
          milestoneStage: "stage_100",
          reportedProgressPct: 100,
          note: "Serah terima selesai, seluruh kelas sudah dipakai kegiatan belajar.",
          photoUrl: "/placeholders/infra-progress.svg",
          createdAt: new Date("2026-10-28T10:00:00Z"),
        },
      ],
      verifications: [
        {
          userId: "user-citizen-demo",
          conditionStatus: "matches_spec",
          comment: "Enam ruang kelas sudah digunakan siswa, atap dan lantai rapi.",
          photoUrl: "/placeholders/infra-progress.svg",
          latitude: -7.0487,
          longitude: 110.4287,
          createdAt: new Date("2026-11-15T10:00:00Z"),
        },
        {
          userId: "user-citizen-2",
          conditionStatus: "matches_spec",
          comment: "Toilet dan plafon berfungsi baik saat dicek wali murid.",
          photoUrl: "/placeholders/infra-progress.svg",
          latitude: -7.0486,
          longitude: 110.4284,
          createdAt: new Date("2026-11-20T14:00:00Z"),
        },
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
      startDate: new Date("2026-08-01T00:00:00Z"),
      endDate: new Date("2026-11-20T00:00:00Z"),
      handoverDate: null,
      updates: [
        {
          milestoneStage: "stage_0",
          reportedProgressPct: 25,
          note: "Pekerjaan perataan badan jalan dan pemadatan batu pecah awal.",
          photoUrl: "/placeholders/infra-progress.svg",
          createdAt: new Date("2026-09-25T09:00:00Z"),
        },
      ],
      verifications: [
        {
          userId: "user-citizen-demo",
          conditionStatus: "stalled_or_missing",
          comment: "Sudah lewat jadwal November namun jalan masih berupa tanah dan batu lepas.",
          photoUrl: "/placeholders/infra-stalled.svg",
          latitude: -7.0563,
          longitude: 110.4412,
          createdAt: new Date("2026-12-03T08:30:00Z"),
        },
        {
          userId: "user-citizen-2",
          conditionStatus: "stalled_or_missing",
          comment: "Tidak ada alat berat di lokasi sejak pertengahan Oktober.",
          photoUrl: "/placeholders/infra-stalled.svg",
          latitude: -7.0558,
          longitude: 110.4408,
          createdAt: new Date("2026-12-05T11:15:00Z"),
        },
        {
          userId: "user-citizen-3",
          conditionStatus: "poor_quality",
          comment: "Becek saat hujan dan belum ada pengaspalan sama sekali.",
          photoUrl: "/placeholders/infra-stalled.svg",
          latitude: -7.0561,
          longitude: 110.4414,
          createdAt: new Date("2026-12-07T16:00:00Z"),
        },
      ],
      clarification: {
        responseNote:
          "Keterlambatan pengaspalan disebabkan antrean pasokan aspal dari AMP; penjadwalan ulang pengerjaan dimulai minggu ketiga Desember.",
        evidencePhotoUrl: "/placeholders/infra-progress.svg",
        auditorDecision: "revision_required",
        auditorNote:
          "Pencairan dana 90% tidak sebanding dengan progres fisik 25%. Wajib lampirkan bukti pengaspalan riil atau pengembalian termin.",
        createdAt: new Date("2026-12-09T10:00:00Z"),
        reviewedAt: new Date("2026-12-10T15:30:00Z"),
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
      startDate: new Date("2026-05-10T00:00:00Z"),
      endDate: new Date("2026-09-10T00:00:00Z"),
      handoverDate: new Date("2026-09-10T00:00:00Z"),
      updates: [
        {
          milestoneStage: "stage_100",
          reportedProgressPct: 100,
          note: "Pekerjaan pasangan batu sepanjang 600 m selesai 100% dan diserahterimakan.",
          photoUrl: "/placeholders/infra-progress.svg",
          createdAt: new Date("2026-09-10T11:00:00Z"),
        },
      ],
      verifications: [
        {
          userId: "user-citizen-demo",
          conditionStatus: "poor_quality",
          comment: "Baru 3 bulan dipakai sudah retak di dua titik sepanjang 30 meter.",
          photoUrl: "/placeholders/infra-decay.svg",
          latitude: -7.0642,
          longitude: 110.4192,
          createdAt: new Date("2026-12-01T09:00:00Z"),
        },
        {
          userId: "user-citizen-2",
          conditionStatus: "poor_quality",
          comment: "Adukan semen mudah rontok dan dinding saluran jebol saat debit hujan naik.",
          photoUrl: "/placeholders/infra-decay.svg",
          latitude: -7.0638,
          longitude: 110.4188,
          createdAt: new Date("2026-12-04T13:20:00Z"),
        },
        {
          userId: "user-citizen-3",
          conditionStatus: "poor_quality",
          comment: "Air merembes keluar ke jalan tani karena dasar saluran pecah.",
          photoUrl: "/placeholders/infra-decay.svg",
          latitude: -7.0641,
          longitude: 110.4194,
          createdAt: new Date("2026-12-06T08:45:00Z"),
        },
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
        "Penyaluran 20 paket contoh representatif (skala demo dari batch 200 paket) berisi beras 10 kg, minyak 2 L, dan benih padi unggul.",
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
      startDate: new Date("2026-10-15T00:00:00Z"),
      endDate: new Date("2026-12-20T00:00:00Z"),
      handoverDate: null,
      updates: [
        {
          milestoneStage: "distribution_batch",
          reportedProgressPct: 100,
          note: "Seluruh paket bantuan diserahkan ke titik distribusi desa.",
          photoUrl: "/placeholders/aid-package.svg",
          createdAt: new Date("2026-11-25T09:00:00Z"),
        },
      ],
      verifications: [],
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
          claimedAt: new Date("2026-12-01T10:00:00Z"),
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
          claimedAt: new Date("2026-12-03T11:30:00Z"),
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
          claimedAt: new Date("2026-12-04T15:00:00Z"),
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
      startDate: new Date("2026-08-15T00:00:00Z"),
      endDate: new Date("2026-11-15T00:00:00Z"),
      handoverDate: new Date("2026-11-12T00:00:00Z"),
      updates: [
        {
          milestoneStage: "stage_100",
          reportedProgressPct: 100,
          note: "40 unit terpasang dan menyala normal pada uji beban malam.",
          photoUrl: "/placeholders/infra-progress.svg",
          createdAt: new Date("2026-11-12T19:00:00Z"),
        },
      ],
      verifications: [
        {
          userId: "user-citizen-demo",
          conditionStatus: "matches_spec",
          comment: "Lampu sepanjang jalur pasar hingga perempatan menyala terang setiap malam.",
          photoUrl: "/placeholders/infra-progress.svg",
          latitude: -7.0391,
          longitude: 110.4332,
          createdAt: new Date("2026-12-02T20:15:00Z"),
        },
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
      startDate: new Date("2026-09-01T00:00:00Z"),
      endDate: new Date("2026-11-10T00:00:00Z"),
      handoverDate: new Date("2026-11-08T00:00:00Z"),
      updates: [
        {
          milestoneStage: "distribution_batch",
          reportedProgressPct: 100,
          note: "Seluruh 10 paket alat diterima oleh ketua kelompok UMKM.",
          photoUrl: "/placeholders/aid-package.svg",
          createdAt: new Date("2026-11-08T13:00:00Z"),
        },
      ],
      verifications: [],
      aidPackages: [
        ...Array.from({ length: 8 }, (_, idx) => ({
          claimCode: `SKD-UMKM-0${idx + 1}`,
          regionSubarea: `Kelompok Usaha 0${idx + 1} Kec. Karya Baru`,
          recipientMasked: `Kelompok UMKM-${idx + 1}`,
          expectedPackageSpec: "1 vacuum sealer + 1 timbangan digital",
          claimStatus: "received_intact" as const,
          qualityNote: "Mesin bekerja normal saat uji coba.",
          proofPhotoUrl: "/placeholders/aid-package.svg",
          claimedByRole: "community_rep" as const,
          claimedAt: new Date("2026-11-12T10:00:00Z"),
        })),
        ...Array.from({ length: 2 }, (_, idx) => ({
          claimCode: `SKD-UMKM-${idx + 9}`,
          regionSubarea: `Kelompok Usaha 0${idx + 9} Kec. Karya Baru`,
          recipientMasked: `Kelompok UMKM-${idx + 9}`,
          expectedPackageSpec: "1 vacuum sealer + 1 timbangan digital",
          claimStatus: "unclaimed" as const,
          qualityNote: null,
          proofPhotoUrl: null,
          claimedByRole: null,
          claimedAt: null,
        })),
      ],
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
      startDate: new Date("2026-09-20T00:00:00Z"),
      endDate: new Date("2026-12-28T00:00:00Z"),
      handoverDate: null,
      updates: [
        {
          milestoneStage: "stage_50",
          reportedProgressPct: 60,
          note: "Pengeboran titik pertama selesai, titik kedua sedang pemasangan pipa casing.",
          photoUrl: "/placeholders/infra-progress.svg",
          createdAt: new Date("2026-11-28T10:00:00Z"),
        },
      ],
      verifications: [
        {
          userId: "user-citizen-demo",
          conditionStatus: "delayed",
          comment: "Sumur pertama sudah keluar air tetapi tandon belum dipasang.",
          photoUrl: "/placeholders/infra-progress.svg",
          latitude: -7.0691,
          longitude: 110.4372,
          createdAt: new Date("2026-12-06T09:30:00Z"),
        },
      ],
    },
    {
      id: "prog-aid-rtlh-08",
      code: "AID-2026-008",
      agencyId: "agency-pu-nusantara",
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
      startDate: new Date("2026-10-01T00:00:00Z"),
      endDate: new Date("2026-12-25T00:00:00Z"),
      handoverDate: null,
      updates: [
        {
          milestoneStage: "distribution_batch",
          reportedProgressPct: 75,
          note: "Material tahap pertama dikirim ke 9 rumah penerima.",
          photoUrl: "/placeholders/aid-package.svg",
          createdAt: new Date("2026-11-29T14:00:00Z"),
        },
      ],
      verifications: [],
      aidPackages: [
        ...Array.from({ length: 6 }, (_, idx) => ({
          claimCode: `SKD-RTLH-0${idx + 1}`,
          regionSubarea: `RW 0${(idx % 3) + 1} Kec. Sumber Jaya`,
          recipientMasked: `Keluarga R-${idx + 1}`,
          expectedPackageSpec: "Paket material bedah rumah standar Rp 20 jt",
          claimStatus: "received_intact" as const,
          qualityNote: "Material sesuai daftar nota pengiriman.",
          proofPhotoUrl: "/placeholders/aid-package.svg",
          claimedByRole: "recipient" as const,
          claimedAt: new Date("2026-12-02T11:00:00Z"),
        })),
        ...Array.from({ length: 6 }, (_, idx) => ({
          claimCode: `SKD-RTLH-${String(idx + 7).padStart(2, "0")}`,
          regionSubarea: `RW 0${(idx % 3) + 1} Kec. Sumber Jaya`,
          recipientMasked: `Keluarga R-${idx + 7}`,
          expectedPackageSpec: "Paket material bedah rumah standar Rp 20 jt",
          claimStatus: "unclaimed" as const,
          qualityNote: null,
          proofPhotoUrl: null,
          claimedByRole: null,
          claimedAt: null,
        })),
      ],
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
      startDate: new Date("2026-06-15T00:00:00Z"),
      endDate: new Date("2026-10-15T00:00:00Z"),
      handoverDate: new Date("2026-10-12T00:00:00Z"),
      updates: [
        {
          milestoneStage: "stage_100",
          reportedProgressPct: 100,
          note: "Renovasi selesai dan layanan KIA beroperasi penuh.",
          photoUrl: "/placeholders/infra-progress.svg",
          createdAt: new Date("2026-10-12T09:00:00Z"),
        },
      ],
      verifications: [
        {
          userId: "user-citizen-demo",
          conditionStatus: "matches_spec",
          comment: "Ruang pemeriksaan rapi, atap tidak bocor, ruang tunggu nyaman.",
          photoUrl: "/placeholders/infra-progress.svg",
          latitude: -7.0346,
          longitude: 110.4436,
          createdAt: new Date("2026-11-18T10:00:00Z"),
        },
      ],
      clarification: {
        responseNote:
          "Penyesuaian minor pemasangan ramp kursi roda telah ditambahkan sesuai masukan kader kesehatan.",
        evidencePhotoUrl: "/placeholders/infra-progress.svg",
        auditorDecision: "accepted",
        auditorNote: "Verifikasi lapangan sesuai dan kelengkapan aksesibilitas telah dipenuhi.",
        createdAt: new Date("2026-11-01T08:00:00Z"),
        reviewedAt: new Date("2026-11-04T14:00:00Z"),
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
      regionName: "Dusun Timur",
      latitude: -7.0615,
      longitude: 110.451,
      startDate: new Date("2026-06-01T00:00:00Z"),
      endDate: new Date("2026-10-20T00:00:00Z"),
      handoverDate: new Date("2026-10-19T00:00:00Z"),
      updates: [
        {
          milestoneStage: "stage_100",
          reportedProgressPct: 100,
          note: "Uji beban kendaraan roda empat lulus dan jembatan dibuka untuk umum.",
          photoUrl: "/placeholders/infra-progress.svg",
          createdAt: new Date("2026-10-19T14:00:00Z"),
        },
      ],
      verifications: [
        {
          userId: "user-citizen-2",
          conditionStatus: "matches_spec",
          comment: "Jembatan kokoh, pagar pengaman terpasang di kedua sisi.",
          photoUrl: "/placeholders/infra-progress.svg",
          latitude: -7.0616,
          longitude: 110.4512,
          createdAt: new Date("2026-11-22T15:30:00Z"),
        },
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
      startDate: new Date("2026-08-10T00:00:00Z"),
      endDate: new Date("2026-12-02T00:00:00Z"),
      handoverDate: null,
      updates: [
        {
          milestoneStage: "stage_50",
          reportedProgressPct: 65,
          note: "Pemasangan rangka atap selesai, tinggal finishing saluran dan paving.",
          photoUrl: "/placeholders/infra-progress.svg",
          createdAt: new Date("2026-11-05T10:00:00Z"),
        },
      ],
      verifications: [
        {
          userId: "user-citizen-demo",
          conditionStatus: "delayed",
          comment: "Paving area bongkar muat belum selesai meski jadwal awal sudah lewat.",
          photoUrl: "/placeholders/infra-progress.svg",
          latitude: -7.0416,
          longitude: 110.4272,
          createdAt: new Date("2026-12-08T09:00:00Z"),
        },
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
      startDate: new Date("2026-08-20T00:00:00Z"),
      endDate: new Date("2026-12-05T00:00:00Z"),
      handoverDate: null,
      updates: [
        {
          milestoneStage: "stage_0",
          reportedProgressPct: 30,
          note: "Pondasi dan kolom beton berdiri.",
          photoUrl: "/placeholders/infra-stalled.svg",
          createdAt: new Date("2026-10-20T11:00:00Z"),
        },
      ],
      verifications: [
        {
          userId: "user-citizen-demo",
          conditionStatus: "stalled_or_missing",
          comment: "Pekerjaan berhenti pada tahap tiang beton dan tidak ada tukang selama 3 minggu.",
          photoUrl: "/placeholders/infra-stalled.svg",
          latitude: -7.0456,
          longitude: 110.4534,
          createdAt: new Date("2026-12-06T10:00:00Z"),
        },
        {
          userId: "user-citizen-2",
          conditionStatus: "stalled_or_missing",
          comment: "Belum ada dinding maupun atap padahal dana sudah cair besar.",
          photoUrl: "/placeholders/infra-stalled.svg",
          latitude: -7.0454,
          longitude: 110.4537,
          createdAt: new Date("2026-12-07T13:00:00Z"),
        },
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
      startDate: new Date("2026-06-10T00:00:00Z"),
      endDate: new Date("2026-10-05T00:00:00Z"),
      handoverDate: new Date("2026-10-02T00:00:00Z"),
      updates: [
        {
          milestoneStage: "stage_100",
          reportedProgressPct: 100,
          note: "Pengecoran selesai 750 meter dan diserahterimakan.",
          photoUrl: "/placeholders/infra-progress.svg",
          createdAt: new Date("2026-10-02T15:00:00Z"),
        },
      ],
      verifications: [
        {
          userId: "user-citizen-demo",
          conditionStatus: "poor_quality",
          comment: "Permukaan beton sudah terkelupas dan pecah di bagian tikungan dalam 2 bulan.",
          photoUrl: "/placeholders/infra-decay.svg",
          latitude: -7.0676,
          longitude: 110.4247,
          createdAt: new Date("2026-12-03T07:45:00Z"),
        },
        {
          userId: "user-citizen-3",
          conditionStatus: "poor_quality",
          comment: "Ketebalan beton di tepi jalan terlihat tipis dan mulai patah.",
          photoUrl: "/placeholders/infra-decay.svg",
          latitude: -7.0674,
          longitude: 110.4244,
          createdAt: new Date("2026-12-06T09:10:00Z"),
        },
      ],
      clarification: {
        responseNote:
          "Tim teknis telah mensurvei titik beton retak dan menjadwalkan penambalan garansi pemeliharaan dari kontraktor.",
        evidencePhotoUrl: "/placeholders/infra-decay.svg",
        auditorDecision: "pending",
        auditorNote: null,
        createdAt: new Date("2026-12-11T10:30:00Z"),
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
      startDate: new Date("2026-10-10T00:00:00Z"),
      endDate: new Date("2026-12-10T00:00:00Z"),
      handoverDate: new Date("2026-12-05T00:00:00Z"),
      updates: [
        {
          milestoneStage: "distribution_batch",
          reportedProgressPct: 100,
          note: "Paket gizi disalurkan melalui posyandu setempat.",
          photoUrl: "/placeholders/aid-package.svg",
          createdAt: new Date("2026-12-05T10:00:00Z"),
        },
      ],
      verifications: [],
      aidPackages: [
        ...Array.from({ length: 9 }, (_, idx) => ({
          claimCode: `SKD-GIZI-0${idx + 1}`,
          regionSubarea: `Posyandu Melati 0${(idx % 3) + 1}`,
          recipientMasked: `Keluarga G-${idx + 1}`,
          expectedPackageSpec: "Telur 2 kg + Susu 2 kotak + Biskuit PMT + Vitamin",
          claimStatus: "received_intact" as const,
          qualityNote: "Barang utuh dan tanggal kedaluwarsa masih panjang.",
          proofPhotoUrl: "/placeholders/aid-package.svg",
          claimedByRole: "recipient" as const,
          claimedAt: new Date("2026-12-06T09:00:00Z"),
        })),
        {
          claimCode: "SKD-GIZI-10",
          regionSubarea: "Posyandu Melati 03",
          recipientMasked: "Keluarga G-10",
          expectedPackageSpec: "Telur 2 kg + Susu 2 kotak + Biskuit PMT + Vitamin",
          claimStatus: "unclaimed" as const,
          qualityNote: null,
          proofPhotoUrl: null,
          claimedByRole: null,
          claimedAt: null,
        },
      ],
    },
    {
      id: "prog-aid-review-15",
      code: "AID-2026-015",
      agencyId: "agency-sosial-nusantara",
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
      startDate: new Date("2026-10-15T00:00:00Z"),
      endDate: new Date("2026-12-24T00:00:00Z"),
      handoverDate: null,
      updates: [
        {
          milestoneStage: "distribution_batch",
          reportedProgressPct: 80,
          note: "Pengiriman bibit dan pakan tahap awal ke 8 kelompok.",
          photoUrl: "/placeholders/aid-package.svg",
          createdAt: new Date("2026-12-01T11:00:00Z"),
        },
      ],
      verifications: [],
      aidPackages: [
        ...Array.from({ length: 4 }, (_, idx) => ({
          claimCode: `SKD-IKAN-0${idx + 1}`,
          regionSubarea: `Dusun Lembah 0${idx + 1}`,
          recipientMasked: `Pokdakan I-${idx + 1}`,
          expectedPackageSpec: "2.000 bibit lele + 50 kg pakan pelet",
          claimStatus: "received_intact" as const,
          qualityNote: "Bibit hidup sehat dan pakan lengkap.",
          proofPhotoUrl: "/placeholders/aid-package.svg",
          claimedByRole: "community_rep" as const,
          claimedAt: new Date("2026-12-04T10:00:00Z"),
        })),
        ...Array.from({ length: 6 }, (_, idx) => ({
          claimCode: `SKD-IKAN-${String(idx + 5).padStart(2, "0")}`,
          regionSubarea: `Dusun Lembah 0${(idx % 4) + 1}`,
          recipientMasked: `Pokdakan I-${idx + 5}`,
          expectedPackageSpec: "2.000 bibit lele + 50 kg pakan pelet",
          claimStatus: "unclaimed" as const,
          qualityNote: null,
          proofPhotoUrl: null,
          claimedByRole: null,
          claimedAt: null,
        })),
      ],
    },
    {
      id: "prog-aid-anomaly-16",
      code: "AID-2026-016",
      agencyId: "agency-sosial-nusantara",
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
      startDate: new Date("2026-09-10T00:00:00Z"),
      endDate: new Date("2026-11-30T00:00:00Z"),
      handoverDate: new Date("2026-11-28T00:00:00Z"),
      updates: [
        {
          milestoneStage: "distribution_batch",
          reportedProgressPct: 100,
          note: "8 unit pompa air telah dikirimkan ke pengurus kecamatan.",
          photoUrl: "/placeholders/aid-package.svg",
          createdAt: new Date("2026-11-28T13:00:00Z"),
        },
      ],
      verifications: [],
      aidPackages: [
        {
          claimCode: "SKD-ALSN-01",
          regionSubarea: "Gapoktan Harapan 01",
          recipientMasked: "Gapoktan A-1",
          expectedPackageSpec: "Pompa diesel 3 inci + 20 m selang",
          claimStatus: "received_intact",
          qualityNote: "Mesin dan selang diterima lengkap.",
          proofPhotoUrl: "/placeholders/aid-package.svg",
          claimedByRole: "community_rep",
          claimedAt: new Date("2026-12-01T11:00:00Z"),
        },
        {
          claimCode: "SKD-ALSN-02",
          regionSubarea: "Gapoktan Harapan 02",
          recipientMasked: "Gapoktan A-2",
          expectedPackageSpec: "Pompa diesel 3 inci + 20 m selang",
          claimStatus: "received_incomplete",
          qualityNote: "Mesin diterima namun selang tidak disertakan dan kapasitas hanya 2 inci.",
          proofPhotoUrl: "/placeholders/aid-package.svg",
          claimedByRole: "community_rep",
          claimedAt: new Date("2026-12-02T14:00:00Z"),
        },
        {
          claimCode: "SKD-ALSN-03",
          regionSubarea: "Gapoktan Harapan 03",
          recipientMasked: "Gapoktan A-3",
          expectedPackageSpec: "Pompa diesel 3 inci + 20 m selang",
          claimStatus: "not_received",
          qualityNote: "Unit belum sampai ke kelompok meski berita acara distribusi tercatat selesai.",
          proofPhotoUrl: null,
          claimedByRole: "community_rep",
          claimedAt: new Date("2026-12-04T09:00:00Z"),
        },
        ...Array.from({ length: 5 }, (_, idx) => ({
          claimCode: `SKD-ALSN-0${idx + 4}`,
          regionSubarea: `Gapoktan Harapan 0${idx + 4}`,
          recipientMasked: `Gapoktan A-${idx + 4}`,
          expectedPackageSpec: "Pompa diesel 3 inci + 20 m selang",
          claimStatus: "unclaimed" as const,
          qualityNote: null,
          proofPhotoUrl: null,
          claimedByRole: null,
          claimedAt: null,
        })),
      ],
      clarification: {
        responseNote:
          "Sebagian unit masih tertahan di gudang penyalur menunggu kelengkapan aksesori selang.",
        evidencePhotoUrl: "/placeholders/aid-package.svg",
        auditorDecision: "escalated",
        auditorNote:
          "Biaya satuan melampaui 150% patokan wajar disertai laporan penurunan spesifikasi. Direkomendasikan audit investigatif.",
        createdAt: new Date("2026-12-08T10:00:00Z"),
        reviewedAt: new Date("2026-12-10T16:00:00Z"),
      },
    },
  ];

  const evalReferenceNow = new Date("2026-12-12T12:00:00Z");

  if (process.env.SEED_CLEAN === "true") {
    const seededCodes = seededPrograms.map((p) => p.code);
    await prisma.program.deleteMany({
      where: { code: { notIn: seededCodes } },
    });
    await prisma.agency.deleteMany({
      where: { id: { notIn: agencies.map((a) => a.id) } },
    });
  }

  for (const item of seededPrograms) {
    const disbursementPct =
      item.budgetAllocated > 0
        ? Math.round((item.budgetDisbursed / item.budgetAllocated) * 1000) / 10
        : 0;

    const mappedVerifications = item.verifications.map((v) => {
      const geo = checkProjectRadius(item.latitude, item.longitude, v.latitude, v.longitude, 250);
      return {
        ...v,
        distanceMeters: geo.distanceMeters,
        isWithinRadius: geo.isWithinRadius,
      };
    });

    const evaluation = evaluateRealityGap({
      programType: item.programType,
      targetVolume: item.targetVolume,
      unitLabel: item.unitLabel,
      unitCostBenchmark: item.unitCostBenchmark,
      budgetAllocated: item.budgetAllocated,
      budgetDisbursed: item.budgetDisbursed,
      officialProgressPct: item.officialProgressPct,
      startDate: item.startDate,
      endDate: item.endDate,
      handoverDate: item.handoverDate,
      officialUpdates: item.updates.map((u) => ({ createdAt: u.createdAt })),
      citizenVerifications: mappedVerifications.map((v) => ({
        userId: v.userId,
        conditionStatus: v.conditionStatus,
        isWithinRadius: v.isWithinRadius,
        createdAt: v.createdAt,
      })),
      aidDistributions: (item.aidPackages ?? []).map((a) => ({
        claimStatus: a.claimStatus,
      })),
      now: evalReferenceNow,
    });

    const savedProgram = await prisma.program.upsert({
      where: { code: item.code },
      update: {
        agencyId: item.agencyId,
        title: item.title,
        programType: item.programType,
        category: item.category,
        description: item.description,
        targetSpec: item.targetSpec,
        targetVolume: item.targetVolume,
        unitLabel: item.unitLabel,
        unitCostBenchmark: item.unitCostBenchmark,
        budgetAllocated: item.budgetAllocated,
        budgetDisbursed: item.budgetDisbursed,
        disbursementPct,
        officialProgressPct: item.officialProgressPct,
        contractorOrDistributor: item.contractorOrDistributor,
        regionName: item.regionName,
        latitude: item.latitude,
        longitude: item.longitude,
        startDate: item.startDate,
        endDate: item.endDate,
        handoverDate: item.handoverDate,
        realityGapScore: evaluation.score,
        verificationStatus: evaluation.status,
        isSimulated: true,
      },
      create: {
        id: item.id,
        code: item.code,
        agencyId: item.agencyId,
        title: item.title,
        programType: item.programType,
        category: item.category,
        description: item.description,
        targetSpec: item.targetSpec,
        targetVolume: item.targetVolume,
        unitLabel: item.unitLabel,
        unitCostBenchmark: item.unitCostBenchmark,
        budgetAllocated: item.budgetAllocated,
        budgetDisbursed: item.budgetDisbursed,
        disbursementPct,
        officialProgressPct: item.officialProgressPct,
        contractorOrDistributor: item.contractorOrDistributor,
        regionName: item.regionName,
        latitude: item.latitude,
        longitude: item.longitude,
        startDate: item.startDate,
        endDate: item.endDate,
        handoverDate: item.handoverDate,
        realityGapScore: evaluation.score,
        verificationStatus: evaluation.status,
        isSimulated: true,
      },
    });

    const programId = savedProgram.id;

    await prisma.officialUpdate.deleteMany({ where: { programId } });
    if (item.updates.length > 0) {
      await prisma.officialUpdate.createMany({
        data: item.updates.map((u) => ({
          programId,
          milestoneStage: u.milestoneStage,
          reportedProgressPct: u.reportedProgressPct,
          note: u.note,
          photoUrl: u.photoUrl,
          latitude: item.latitude,
          longitude: item.longitude,
          createdById: "user-opd-demo",
          createdAt: u.createdAt,
        })),
      });
    }

    await prisma.citizenVerification.deleteMany({ where: { programId } });
    if (mappedVerifications.length > 0) {
      await prisma.citizenVerification.createMany({
        data: mappedVerifications.map((v) => ({
          programId,
          userId: v.userId,
          conditionStatus: v.conditionStatus,
          comment: v.comment,
          photoUrl: v.photoUrl,
          latitude: v.latitude,
          longitude: v.longitude,
          distanceMeters: v.distanceMeters,
          isWithinRadius: v.isWithinRadius,
          isSimulatedLocation: true,
          createdAt: v.createdAt,
        })),
      });
    }

    await prisma.aidDistribution.deleteMany({ where: { programId } });
    if (item.aidPackages && item.aidPackages.length > 0) {
      await prisma.aidDistribution.createMany({
        data: item.aidPackages.map((a) => ({
          programId,
          claimCode: a.claimCode,
          regionSubarea: a.regionSubarea,
          recipientMasked: a.recipientMasked,
          expectedPackageSpec: a.expectedPackageSpec,
          claimStatus: a.claimStatus,
          qualityNote: a.qualityNote,
          proofPhotoUrl: a.proofPhotoUrl,
          claimedByRole: a.claimedByRole,
          claimedAt: a.claimedAt,
        })),
      });
    }

    await prisma.gapAlert.deleteMany({ where: { programId } });
    if (evaluation.alerts.length > 0) {
      await prisma.gapAlert.createMany({
        data: evaluation.alerts.map((alert) => ({
          programId,
          ruleCode: alert.ruleCode,
          severity: alert.severity,
          scoreWeight: alert.scoreWeight,
          explanation: alert.explanation,
          detectedAt: evalReferenceNow,
        })),
      });
    }

    await prisma.clarification.deleteMany({ where: { programId } });
    if (item.clarification) {
      await prisma.clarification.create({
        data: {
          programId,
          agencyId: item.agencyId,
          submittedById: "user-opd-demo",
          responseNote: item.clarification.responseNote,
          evidencePhotoUrl: item.clarification.evidencePhotoUrl,
          auditorDecision: item.clarification.auditorDecision,
          auditorNote: item.clarification.auditorNote,
          reviewedById: item.clarification.reviewedAt ? "user-auditor-demo" : null,
          createdAt: item.clarification.createdAt,
          reviewedAt: item.clarification.reviewedAt,
        },
      });
    }
  }

  console.log(`Seed selesai: ${agencies.length} instansi, ${users.length} akun demo, ${seededPrograms.length} program simulasi.`);
}

main()
  .catch((error) => {
    console.error("Seed gagal:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
