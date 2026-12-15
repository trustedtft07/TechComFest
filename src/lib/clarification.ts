import type { ClarificationQueueItemDto, ProgramSummaryDto } from "@/types";

export function latestClarificationByProgram(
  clarifications: ClarificationQueueItemDto[]
): Map<string, ClarificationQueueItemDto> {
  const latest = new Map<string, ClarificationQueueItemDto>();
  for (const item of clarifications) {
    const current = latest.get(item.program.id);
    if (!current || item.createdAt > current.createdAt) latest.set(item.program.id, item);
  }
  return latest;
}

export function needsClarification(
  program: Pick<ProgramSummaryDto, "verificationStatus">,
  latest: ClarificationQueueItemDto | undefined
): boolean {
  if (program.verificationStatus === "verified") return false;
  return !latest || latest.auditorDecision === "revision_required";
}
