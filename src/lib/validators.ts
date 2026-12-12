import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid."),
  password: z.string().min(6, "Kata sandi minimal 6 karakter."),
});

export const demoSwitchSchema = z.object({
  role: z.enum(["citizen", "agency_admin", "auditor"]),
});

export const createProgramSchema = z.object({
  code: z.string().trim().min(3).max(40),
  agencyId: z.string().trim().min(1),
  title: z.string().trim().min(5).max(160),
  programType: z.enum(["infrastructure", "aid"]),
  category: z.string().trim().min(2).max(60),
  description: z.string().trim().min(10).max(2000),
  targetSpec: z.string().trim().min(5).max(300),
  targetVolume: z.number().positive(),
  unitLabel: z.string().trim().min(1).max(30),
  unitCostBenchmark: z.number().positive(),
  budgetAllocated: z.number().positive(),
  budgetDisbursed: z.number().min(0),
  officialProgressPct: z.number().min(0).max(100).default(0),
  contractorOrDistributor: z.string().trim().min(2).max(160),
  regionName: z.string().trim().min(2).max(120),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  radiusMeters: z.number().int().min(50).max(5000).default(250),
  startDate: z.string().datetime({ offset: true }).or(z.string().min(8)),
  endDate: z.string().datetime({ offset: true }).or(z.string().min(8)),
  isSimulated: z.boolean().default(true),
});

export const updateProgramSchema = z.object({
  title: z.string().trim().min(5).max(160).optional(),
  description: z.string().trim().min(10).max(2000).optional(),
  budgetDisbursed: z.number().min(0).optional(),
  officialProgressPct: z.number().min(0).max(100).optional(),
  handoverDate: z.string().datetime({ offset: true }).or(z.string().min(8)).nullable().optional(),
});

export const officialUpdateSchema = z.object({
  milestoneStage: z.enum([
    "stage_0",
    "stage_50",
    "stage_100",
    "post_handover",
    "distribution_batch",
  ]),
  reportedProgressPct: z.number().min(0).max(100),
  note: z.string().trim().min(5).max(1000),
  photoUrl: z.string().trim().min(1),
  photoHash: z.string().trim().min(16).max(128).optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export const citizenVerificationSchema = z.object({
  conditionStatus: z.enum([
    "matches_spec",
    "delayed",
    "poor_quality",
    "stalled_or_missing",
  ]),
  comment: z.string().trim().min(5).max(1000),
  photoUrl: z.string().trim().min(1),
  photoHash: z.string().trim().min(16).max(128).optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  isSimulatedLocation: z.boolean().default(false),
});

export const aidBatchCreateSchema = z.object({
  programId: z.string().trim().min(1),
  regionSubarea: z.string().trim().min(2).max(120),
  expectedPackageSpec: z.string().trim().min(3).max(300),
  count: z.number().int().min(1).max(200),
});

export const aidClaimSchema = z.object({
  claimCode: z.string().trim().min(4).max(64),
  claimStatus: z.enum(["received_intact", "received_incomplete", "not_received"]),
  qualityNote: z.string().trim().max(500).optional(),
  proofPhotoUrl: z.string().trim().min(1).optional(),
  proofPhotoHash: z.string().trim().min(16).max(128).optional(),
  claimedByRole: z.enum(["recipient", "community_rep"]).default("recipient"),
});

export const clarificationSubmitSchema = z.object({
  programId: z.string().trim().min(1),
  responseNote: z.string().trim().min(10).max(2000),
  evidencePhotoUrl: z.string().trim().min(1).optional(),
});

export const auditorDecisionSchema = z.object({
  auditorDecision: z.enum(["accepted", "revision_required", "escalated"]),
  auditorNote: z.string().trim().min(5).max(1000),
});

export const csvImportRowSchema = z.object({
  code: z.string().trim().min(3).max(40),
  agencyName: z.string().trim().min(2).max(160),
  agencyRegion: z.string().trim().min(2).max(120).default("Kabupaten Nusantara"),
  title: z.string().trim().min(5).max(160),
  programType: z.enum(["infrastructure", "aid"]),
  category: z.string().trim().min(2).max(60),
  description: z.string().trim().min(5).max(2000).default("Program impor dataset simulasi"),
  targetSpec: z.string().trim().min(3).max(300),
  targetVolume: z.coerce.number().positive(),
  unitLabel: z.string().trim().min(1).max(30),
  unitCostBenchmark: z.coerce.number().positive(),
  budgetAllocated: z.coerce.number().positive(),
  budgetDisbursed: z.coerce.number().min(0),
  officialProgressPct: z.coerce.number().min(0).max(100),
  contractorOrDistributor: z.string().trim().min(2).max(160),
  regionName: z.string().trim().min(2).max(120),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  startDate: z.string().min(8),
  endDate: z.string().min(8),
});

export const importPayloadSchema = z.union([
  z.object({
    csv: z.string().trim().min(10, "Isi CSV tidak boleh kosong."),
  }),
  z.object({
    rows: z.array(csvImportRowSchema).min(1, "Minimal 1 baris program untuk diimpor."),
  }),
]);
