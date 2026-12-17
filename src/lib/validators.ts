import { z } from "zod";

const SAFE_PHOTO_PATH_PATTERN =
  /^\/(api\/uploads\/[0-9a-f-]{36}\.(jpg|webp|png)|placeholders\/[a-z0-9-]+\.(svg|jpg|webp|png)|demo-photos\/[a-z0-9-]+\.(jpg|webp|png))$/i;

export const CLAIM_CODE_PATTERN = /^[A-Z0-9-]{4,64}$/;

const CSV_FORMULA_PREFIX = /^[=+@\t\r]/;
const DISALLOWED_CONTROL_CHARS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

function noFormulaInjection(value: string): boolean {
  return !CSV_FORMULA_PREFIX.test(value);
}

function noControlChars(value: string): boolean {
  return !DISALLOWED_CONTROL_CHARS.test(value);
}

export const safePhotoUrlSchema = z
  .string()
  .trim()
  .regex(
    SAFE_PHOTO_PATH_PATTERN,
    "URL foto harus berasal dari endpoint upload resmi aplikasi."
  );

function safeString(min: number, max: number) {
  return z
    .string()
    .trim()
    .min(min)
    .max(max)
    .refine(noControlChars, "Teks mengandung karakter kontrol yang tidak diizinkan.")
    .refine(noFormulaInjection, "Teks tidak boleh diawali karakter formula (=, +, @).");
}

export const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid.").max(160),
  password: z.string().min(6, "Kata sandi minimal 6 karakter.").max(128),
});

export const demoSwitchSchema = z.object({
  role: z.enum(["citizen", "agency_admin", "auditor"]),
});

export const createProgramSchema = z.object({
  code: safeString(3, 40),
  agencyId: safeString(1, 80),
  title: safeString(5, 160),
  programType: z.enum(["infrastructure", "aid"]),
  category: safeString(2, 60),
  description: safeString(10, 2000),
  targetSpec: safeString(5, 300),
  targetVolume: z.number().positive(),
  unitLabel: safeString(1, 30),
  unitCostBenchmark: z.number().positive(),
  budgetAllocated: z.number().positive(),
  budgetDisbursed: z.number().min(0),
  officialProgressPct: z.number().min(0).max(100).default(0),
  contractorOrDistributor: safeString(2, 160),
  regionName: safeString(2, 120),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  radiusMeters: z.number().int().min(50).max(5000).default(250),
  startDate: z.string().trim().min(8).max(40),
  endDate: z.string().trim().min(8).max(40),
  isSimulated: z.boolean().default(true),
});

export const updateProgramSchema = z.object({
  title: safeString(5, 160).optional(),
  description: safeString(10, 2000).optional(),
  budgetDisbursed: z.number().min(0).optional(),
  officialProgressPct: z.number().min(0).max(100).optional(),
  handoverDate: z.string().trim().min(8).max(40).nullable().optional(),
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
  note: safeString(5, 1000),
  photoUrl: safePhotoUrlSchema,
  photoHash: z
    .string()
    .trim()
    .regex(/^[a-f0-9]{64}$/i, "Format hash SHA-256 tidak valid.")
    .optional(),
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
  comment: safeString(5, 1000),
  photoUrl: safePhotoUrlSchema,
  photoHash: z
    .string()
    .trim()
    .regex(/^[a-f0-9]{64}$/i, "Format hash SHA-256 tidak valid.")
    .optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  isSimulatedLocation: z.boolean().default(false),
});

export const aidBatchCreateSchema = z.object({
  programId: safeString(1, 80),
  regionSubarea: safeString(2, 120),
  expectedPackageSpec: safeString(3, 300),
  count: z.number().int().min(1).max(200),
});

export const aidClaimSchema = z.object({
  claimCode: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .pipe(
      z
        .string()
        .regex(
          CLAIM_CODE_PATTERN,
          "Format kode klaim harus 4-64 karakter (huruf, angka, atau tanda hubung)."
        )
    ),
  claimStatus: z.enum(["received_intact", "received_incomplete", "not_received"]),
  qualityNote: safeString(1, 500).optional(),
  proofPhotoUrl: safePhotoUrlSchema.optional(),
  proofPhotoHash: z
    .string()
    .trim()
    .regex(/^[a-f0-9]{64}$/i, "Format hash SHA-256 tidak valid.")
    .optional(),
  claimedByRole: z.enum(["recipient", "community_rep"]).default("recipient"),
});

export const clarificationSubmitSchema = z.object({
  programId: safeString(1, 80),
  responseNote: safeString(10, 2000),
  evidencePhotoUrl: safePhotoUrlSchema.optional(),
});

export const auditorDecisionSchema = z.object({
  auditorDecision: z.enum(["accepted", "revision_required", "escalated"]),
  auditorNote: safeString(5, 1000),
});

export const csvImportRowSchema = z.object({
  code: safeString(3, 40),
  agencyName: safeString(2, 160),
  agencyRegion: safeString(2, 120).default("Kabupaten Nusantara"),
  title: safeString(5, 160),
  programType: z.enum(["infrastructure", "aid"]),
  category: safeString(2, 60),
  description: safeString(5, 2000).default("Program hasil impor data"),
  targetSpec: safeString(3, 300),
  targetVolume: z.coerce.number().positive(),
  unitLabel: safeString(1, 30),
  unitCostBenchmark: z.coerce.number().positive(),
  budgetAllocated: z.coerce.number().positive(),
  budgetDisbursed: z.coerce.number().min(0),
  officialProgressPct: z.coerce.number().min(0).max(100),
  contractorOrDistributor: safeString(2, 160),
  regionName: safeString(2, 120),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  startDate: z.string().trim().min(8).max(40),
  endDate: z.string().trim().min(8).max(40),
});

export const importPayloadSchema = z.union([
  z.object({
    csv: z
      .string()
      .trim()
      .min(10, "Isi CSV tidak boleh kosong.")
      .max(500_000, "Ukuran teks CSV maksimal 500 KB per unggahan."),
  }),
  z.object({
    rows: z
      .array(csvImportRowSchema)
      .min(1, "Minimal 1 baris program untuk diimpor.")
      .max(100, "Maksimal 100 baris program per sekali impor."),
  }),
]);
