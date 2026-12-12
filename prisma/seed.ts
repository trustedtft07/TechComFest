import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { checkProjectRadius } from "../src/lib/geo";
import { evaluateRealityGap } from "../src/lib/reality-gap";
import { SEED_AGENCIES, SEED_PROGRAMS, SEED_USERS } from "./seed-data";

const prisma = new PrismaClient();

// Placeholder non-produksi agar data simulasi dapat diuji langsung lewat login maupun Demo Role Switcher.
const DEMO_PASSWORD_SEED = process.env.SEED_DEMO_PASSWORD || "SaksidanaDemo#2026";

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD_SEED, 10);

  for (const agency of SEED_AGENCIES) {
    await prisma.agency.upsert({
      where: { id: agency.id },
      update: agency,
      create: agency,
    });
  }

  for (const user of SEED_USERS) {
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

  const evalReferenceNow = new Date("2026-12-12T12:00:00Z");

  if (process.env.SEED_CLEAN === "true") {
    const seededCodes = SEED_PROGRAMS.map((p) => p.code);
    await prisma.program.deleteMany({
      where: { code: { notIn: seededCodes } },
    });
    await prisma.agency.deleteMany({
      where: { id: { notIn: SEED_AGENCIES.map((a) => a.id) } },
    });
  }

  for (const item of SEED_PROGRAMS) {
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

  console.log(
    `Seed selesai: ${SEED_AGENCIES.length} instansi, ${SEED_USERS.length} akun demo, ${SEED_PROGRAMS.length} program simulasi.`
  );
}

main()
  .catch((error) => {
    console.error("Seed gagal:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
