import { prisma } from "@/lib/db";
import { jsonOk } from "@/lib/http";
import { roundOneDecimal } from "@/lib/program-service";
import type { AgencyScorecardDto } from "@/types";

export async function GET() {
  const agencies = await prisma.agency.findMany({
    include: {
      programs: {
        include: {
          gapAlerts: { select: { ruleCode: true } },
        },
      },
      clarifications: {
        select: { auditorDecision: true },
      },
    },
    orderBy: { name: "asc" },
  });

  const scorecard: AgencyScorecardDto[] = agencies
    .map((agency) => {
      const totalPrograms = agency.programs.length;
      let verifiedCount = 0;
      let needsReviewCount = 0;
      let anomalyCount = 0;
      let postHandoverDecayCount = 0;
      let scoreSum = 0;

      for (const program of agency.programs) {
        scoreSum += program.realityGapScore;
        if (program.verificationStatus === "verified") verifiedCount += 1;
        else if (program.verificationStatus === "needs_review") needsReviewCount += 1;
        else anomalyCount += 1;

        if (program.gapAlerts.some((a) => a.ruleCode === "POST_HANDOVER_DECAY")) {
          postHandoverDecayCount += 1;
        }
      }

      const clarificationResolvedCount = agency.clarifications.filter(
        (c) => c.auditorDecision !== "pending"
      ).length;

      return {
        agencyId: agency.id,
        agencyName: agency.name,
        region: agency.region,
        agencyType: agency.agencyType,
        totalPrograms,
        verifiedCount,
        needsReviewCount,
        anomalyCount,
        postHandoverDecayCount,
        clarificationTotal: agency.clarifications.length,
        clarificationResolvedCount,
        averageGapScore:
          totalPrograms > 0 ? roundOneDecimal(scoreSum / totalPrograms) : 0,
      };
    })
    .sort((a, b) => a.averageGapScore - b.averageGapScore);

  return jsonOk({ scorecard });
}
