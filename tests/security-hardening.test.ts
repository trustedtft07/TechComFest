import { describe, expect, it } from "vitest";
import { canManageAgencyProgram } from "@/lib/auth";
import { assertSameOrigin, isSafeEntityId, parseJsonBody } from "@/lib/http";
import { checkRateLimit, resetRateLimitStore } from "@/lib/rate-limit";
import { evaluateRealityGap } from "@/lib/reality-gap";
import {
  createProgramSchema,
  csvImportRowSchema,
  demoSwitchSchema,
  safePhotoUrlSchema,
} from "@/lib/validators";
import { SEED_AGENCIES, SEED_PROGRAMS } from "../prisma/seed-data";

describe("security validators (URL, XSS, CSV formula injection)", () => {
  it("hanya mengizinkan photoUrl lokal resmi dan menolak javascript:/external URL", () => {
    expect(
      safePhotoUrlSchema.safeParse("/api/uploads/550e8400-e29b-41d4-a716-446655440000.webp").success
    ).toBe(true);
    expect(safePhotoUrlSchema.safeParse("/placeholders/infra-progress.svg").success).toBe(true);

    expect(safePhotoUrlSchema.safeParse("javascript:alert(1)").success).toBe(false);
    expect(safePhotoUrlSchema.safeParse("https://evil.example/tracker.png").success).toBe(false);
    expect(safePhotoUrlSchema.safeParse("data:image/svg+xml,<svg/>").success).toBe(false);
    expect(safePhotoUrlSchema.safeParse("/api/uploads/../../.env").success).toBe(false);
  });

  it("menolak CSV formula injection pada field teks impor dan form", () => {
    const formulaRow = csvImportRowSchema.safeParse({
      code: "INF-999",
      agencyName: "=cmd|' /C calc'!A0",
      title: "Proyek Uji Formula",
      programType: "infrastructure",
      category: "Jalan",
      targetSpec: "Aspal 100 m",
      targetVolume: "100",
      unitLabel: "meter",
      unitCostBenchmark: "1000000",
      budgetAllocated: "100000000",
      budgetDisbursed: "50000000",
      officialProgressPct: "50",
      contractorOrDistributor: "CV Uji",
      regionName: "Desa Uji",
      latitude: "-7.05",
      longitude: "110.43",
      startDate: "2026-09-01",
      endDate: "2026-12-20",
    });
    expect(formulaRow.success).toBe(false);

    const badCreate = createProgramSchema.safeParse({
      code: "+EVIL",
      agencyId: "agency-pu-nusantara",
      title: "Judul Normal",
      programType: "infrastructure",
      category: "Jalan",
      description: "Deskripsi cukup panjang untuk uji",
      targetSpec: "Aspal 100 m",
      targetVolume: 100,
      unitLabel: "meter",
      unitCostBenchmark: 1_000_000,
      budgetAllocated: 100_000_000,
      budgetDisbursed: 50_000_000,
      contractorOrDistributor: "CV Uji",
      regionName: "Desa Uji",
      latitude: -7.05,
      longitude: 110.43,
      startDate: "2026-09-01",
      endDate: "2026-12-20",
    });
    expect(badCreate.success).toBe(false);

    const nullByteCreate = createProgramSchema.safeParse({
      code: "INF-001",
      agencyId: "agency-pu-nusantara",
      title: "Judul\u0000Berbahaya",
      programType: "infrastructure",
      category: "Jalan",
      description: "Deskripsi cukup panjang untuk uji",
      targetSpec: "Aspal 100 m",
      targetVolume: 100,
      unitLabel: "meter",
      unitCostBenchmark: 1_000_000,
      budgetAllocated: 100_000_000,
      budgetDisbursed: 50_000_000,
      contractorOrDistributor: "CV Uji",
      regionName: "Desa Uji",
      latitude: -7.05,
      longitude: 110.43,
      startDate: "2026-09-01",
      endDate: "2026-12-20",
    });
    expect(nullByteCreate.success).toBe(false);

    expect(isSafeEntityId("prog-infra-stalled-02")).toBe(true);
    expect(isSafeEntityId("../etc/passwd")).toBe(false);
    expect(isSafeEntityId("abc; DROP TABLE")).toBe(false);
  });
});

describe("CSRF Origin guard & rate limiter", () => {
  it("menolak request lintas origin dan mengizinkan host yang cocok atau localhost dev", () => {
    const evilReq = new Request("https://saksidana.example.com/api/programs", {
      method: "POST",
      headers: {
        host: "saksidana.example.com",
        origin: "https://attacker.example",
      },
    });
    expect(assertSameOrigin(evilReq)?.status).toBe(403);

    const sameReq = new Request("https://saksidana.example.com/api/programs", {
      method: "POST",
      headers: {
        host: "saksidana.example.com",
        origin: "https://saksidana.example.com",
      },
    });
    expect(assertSameOrigin(sameReq)).toBeNull();

    const devProxyReq = new Request("https://saksidana.example.com/api/programs", {
      method: "POST",
      headers: {
        host: "saksidana.example.com",
        origin: "http://localhost:3000",
      },
    });
    expect(assertSameOrigin(devProxyReq)).toBeNull();

    const crossSiteFetchReq = new Request("https://saksidana.example.com/api/programs", {
      method: "POST",
      headers: {
        host: "saksidana.example.com",
        "sec-fetch-site": "cross-site",
      },
    });
    expect(assertSameOrigin(crossSiteFetchReq)?.status).toBe(403);

    const evilRefererReq = new Request("https://saksidana.example.com/api/programs", {
      method: "POST",
      headers: {
        host: "saksidana.example.com",
        referer: "https://attacker.example/csrf.html",
      },
    });
    expect(assertSameOrigin(evilRefererReq)?.status).toBe(403);

    const prevEnv = process.env.NODE_ENV;
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    try {
      const prodLocalhostReq = new Request("https://saksidana.example.com/api/programs", {
        method: "POST",
        headers: {
          host: "saksidana.example.com",
          origin: "http://localhost:3000",
        },
      });
      expect(assertSameOrigin(prodLocalhostReq)?.status).toBe(403);
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv;
    }
  });

  it("menolak payload JSON di atas 1 MB walau tanpa header content-length dan menerapkan fail-closed RBAC OPD", async () => {
    const oversizedBody = JSON.stringify({ role: "citizen", pad: "x".repeat(1_050_000) });
    const req = new Request("https://saksidana.example.com/api/auth/demo-switch", {
      method: "POST",
      body: oversizedBody,
    });
    const parsed = await parseJsonBody(req, demoSwitchSchema);
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) {
      expect(parsed.response.status).toBe(413);
    }

    expect(
      canManageAgencyProgram(
        {
          id: "u1",
          name: "OPD Tanpa Instansi",
          email: "x@saksidana.simulasi",
          role: "agency_admin",
          agencyId: null,
          agencyName: null,
        },
        "agency-pu-nusantara"
      )
    ).toBe(false);

    expect(
      canManageAgencyProgram(
        {
          id: "u2",
          name: "OPD PU",
          email: "pu@saksidana.simulasi",
          role: "agency_admin",
          agencyId: "agency-pu-nusantara",
          agencyName: "Dinas PU",
        },
        "agency-pu-nusantara"
      )
    ).toBe(true);
  });

  it("membatasi percobaan berlebih per IP dengan sliding window", () => {
    resetRateLimitStore();
    const baseTime = 1_700_000_000_000;

    for (let i = 0; i < 10; i += 1) {
      expect(checkRateLimit("10.0.0.1", "authLogin", baseTime + i * 1000).allowed).toBe(true);
    }

    const blocked = checkRateLimit("10.0.0.1", "authLogin", baseTime + 11_000);
    expect(blocked.allowed).toBe(false);
    if (!blocked.allowed) {
      expect(blocked.retryAfterSec).toBeGreaterThan(0);
    }

    const afterWindow = checkRateLimit("10.0.0.1", "authLogin", baseTime + 16 * 60 * 1000);
    expect(afterWindow.allowed).toBe(true);
  });
});

describe("48-program seed dataset integrity", () => {
  it("memiliki tepat 48 program unik, 6 instansi, tanpa duplikasi kode/QR, dan sebaran status seimbang", () => {
    expect(SEED_AGENCIES).toHaveLength(6);
    expect(SEED_PROGRAMS).toHaveLength(48);

    const codes = new Set(SEED_PROGRAMS.map((p) => p.code));
    expect(codes.size).toBe(48);

    const claimCodes = new Set<string>();
    for (const p of SEED_PROGRAMS) {
      for (const a of p.aidPackages ?? []) {
        expect(claimCodes.has(a.claimCode)).toBe(false);
        claimCodes.add(a.claimCode);
      }
    }
    expect(claimCodes.size).toBeGreaterThan(150);

    const evalNow = new Date("2026-12-12T12:00:00Z");
    const counts = { verified: 0, needs_review: 0, anomaly: 0 };

    for (const p of SEED_PROGRAMS) {
      const ev = evaluateRealityGap({
        programType: p.programType,
        targetVolume: p.targetVolume,
        unitLabel: p.unitLabel,
        unitCostBenchmark: p.unitCostBenchmark,
        budgetAllocated: p.budgetAllocated,
        budgetDisbursed: p.budgetDisbursed,
        officialProgressPct: p.officialProgressPct,
        startDate: p.startDate,
        endDate: p.endDate,
        handoverDate: p.handoverDate,
        officialUpdates: p.updates.map((u) => ({ createdAt: u.createdAt })),
        citizenVerifications: p.verifications.map((v) => ({
          userId: v.userId,
          conditionStatus: v.conditionStatus,
          isWithinRadius: true,
          createdAt: v.createdAt,
        })),
        aidDistributions: (p.aidPackages ?? []).map((a) => ({
          claimStatus: a.claimStatus,
        })),
        now: evalNow,
      });
      counts[ev.status] += 1;

      if (p.code === "INF-2026-011") {
        expect(ev.status).toBe("needs_review");
      }
    }

    expect(counts.verified).toBeGreaterThanOrEqual(20);
    expect(counts.needs_review).toBeGreaterThanOrEqual(8);
    expect(counts.anomaly).toBeGreaterThanOrEqual(12);
  });
});
