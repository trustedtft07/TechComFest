export type UserRole = "citizen" | "agency_admin" | "auditor";

export type ProgramType = "infrastructure" | "aid";

export type VerificationStatus = "verified" | "needs_review" | "anomaly";

export type MilestoneStage =
  | "stage_0"
  | "stage_50"
  | "stage_100"
  | "post_handover"
  | "distribution_batch";

export type ConditionStatus =
  | "matches_spec"
  | "delayed"
  | "poor_quality"
  | "stalled_or_missing";

export type AidClaimStatus =
  | "unclaimed"
  | "received_intact"
  | "received_incomplete"
  | "not_received";

export type AidClaimerRole = "recipient" | "community_rep";

export type GapRuleCode =
  | "BUDGET_PHYSICAL_GAP"
  | "SCHEDULE_OVERRUN"
  | "CITIZEN_CONSENSUS_NEGATIVE"
  | "POST_HANDOVER_DECAY"
  | "AID_DEFICIT_OR_TAMPERING"
  | "UNIT_COST_OUTLIER";

export type AlertSeverity = "low" | "medium" | "high";

export type AuditorDecision =
  | "pending"
  | "accepted"
  | "revision_required"
  | "escalated";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  agencyId: string | null;
  agencyName: string | null;
}

export interface AgencyDto {
  id: string;
  name: string;
  region: string;
  agencyType: string;
}

export interface GapAlertDto {
  id: string;
  ruleCode: GapRuleCode;
  severity: AlertSeverity;
  scoreWeight: number;
  explanation: string;
  detectedAt: string;
}

export interface OfficialUpdateDto {
  id: string;
  milestoneStage: MilestoneStage;
  reportedProgressPct: number;
  note: string;
  photoUrl: string;
  latitude: number;
  longitude: number;
  createdByName: string;
  createdAt: string;
}

export interface CitizenVerificationDto {
  id: string;
  conditionStatus: ConditionStatus;
  comment: string;
  photoUrl: string;
  latitude: number;
  longitude: number;
  distanceMeters: number;
  isWithinRadius: boolean;
  isSimulatedLocation: boolean;
  reporterName: string;
  createdAt: string;
}

export interface AidSummaryDto {
  totalPackages: number;
  unclaimedCount: number;
  receivedIntactCount: number;
  receivedIncompleteCount: number;
  notReceivedCount: number;
  confirmedPct: number;
  tamperedRatePct: number;
}

export interface AidDistributionPublicDto {
  id: string;
  claimCode: string;
  regionSubarea: string;
  recipientMasked: string;
  expectedPackageSpec: string;
  claimStatus: AidClaimStatus;
  qualityNote: string | null;
  proofPhotoUrl: string | null;
  claimedByRole: AidClaimerRole | null;
  claimedAt: string | null;
}

export interface ClarificationDto {
  id: string;
  responseNote: string;
  evidencePhotoUrl: string | null;
  auditorDecision: AuditorDecision;
  auditorNote: string | null;
  submittedByName: string;
  reviewedByName: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

export interface ClarificationQueueItemDto extends ClarificationDto {
  program: {
    id: string;
    code: string;
    title: string;
    realityGapScore: number;
    verificationStatus: VerificationStatus;
  };
  agency: {
    id: string;
    name: string;
  };
}

export interface ProgramSummaryDto {
  id: string;
  code: string;
  title: string;
  programType: ProgramType;
  category: string;
  targetSpec: string;
  targetVolume: number;
  unitLabel: string;
  unitCostBenchmark: number;
  actualUnitCost: number;
  budgetAllocated: number;
  budgetDisbursed: number;
  disbursementPct: number;
  officialProgressPct: number;
  contractorOrDistributor: string;
  regionName: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  startDate: string;
  endDate: string;
  handoverDate: string | null;
  realityGapScore: number;
  verificationStatus: VerificationStatus;
  isSimulated: boolean;
  agency: AgencyDto;
  alertCount: number;
  citizenReportCount: number;
  latestPhotoUrl: string | null;
  latestUpdateAt: string | null;
  aidSummary: AidSummaryDto | null;
}

export interface ProgramDetailDto extends ProgramSummaryDto {
  description: string;
  officialUpdates: OfficialUpdateDto[];
  citizenVerifications: CitizenVerificationDto[];
  aidDistributions: AidDistributionPublicDto[];
  gapAlerts: GapAlertDto[];
  clarifications: ClarificationDto[];
}

export interface PublicImpactOverviewDto {
  totalPrograms: number;
  infrastructureCount: number;
  aidCount: number;
  totalBudgetAllocated: number;
  totalBudgetDisbursed: number;
  verifiedCount: number;
  needsReviewCount: number;
  anomalyCount: number;
  followUpCoveragePct: number;
}

export interface AgencyScorecardDto {
  agencyId: string;
  agencyName: string;
  region: string;
  agencyType: string;
  totalPrograms: number;
  verifiedCount: number;
  needsReviewCount: number;
  anomalyCount: number;
  postHandoverDecayCount: number;
  clarificationTotal: number;
  clarificationResolvedCount: number;
  averageGapScore: number;
}

export interface ApiErrorResponse {
  error: string;
  details?: string[];
}

export interface ProgramListResponse {
  overview: PublicImpactOverviewDto;
  programs: ProgramSummaryDto[];
}

export interface ProgramDetailResponse {
  program: ProgramDetailDto;
}

export interface ScorecardResponse {
  scorecard: AgencyScorecardDto[];
}

export interface SampleClaimCodeDto {
  claimCode: string;
  regionSubarea: string;
  expectedPackageSpec: string;
  program: { id: string; title: string };
}

export interface AidClaimLookupDto extends AidDistributionPublicDto {
  program: { id: string; code: string; title: string; regionName: string };
}

export interface ClarificationListResponse {
  clarifications: ClarificationQueueItemDto[];
}

export interface ImportResponse {
  importedCount: number;
  updatedCount: number;
  programs: ProgramSummaryDto[];
}

export interface AidBatchCodeDto {
  claimCode: string;
  regionSubarea: string;
  recipientMasked: string;
  expectedPackageSpec: string;
}

export interface AidBatchResponse {
  createdCount: number;
  distributions: AidBatchCodeDto[];
}
