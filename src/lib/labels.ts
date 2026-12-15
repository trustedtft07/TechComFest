import type { AidClaimStatus, AidClaimerRole, AuditorDecision, ConditionStatus, GapRuleCode, MilestoneStage } from "@/types";

export const GAP_RULE_LABELS: Record<GapRuleCode, string> = {
  BUDGET_PHYSICAL_GAP: "Celah dana dibanding fisik",
  SCHEDULE_OVERRUN: "Lewat tenggat kontrak",
  CITIZEN_CONSENSUS_NEGATIVE: "Laporan warga di radius proyek",
  POST_HANDOVER_DECAY: "Rusak dini setelah serah terima",
  AID_DEFICIT_OR_TAMPERING: "Bantuan kurang atau dipotong",
  UNIT_COST_OUTLIER: "Harga satuan di atas patokan",
};

export const CONDITION_LABELS: Record<ConditionStatus, string> = {
  matches_spec: "Sesuai spek",
  delayed: "Progres lambat",
  poor_quality: "Kualitas buruk",
  stalled_or_missing: "Mangkrak",
};

export const MILESTONE_LABELS: Record<MilestoneStage, string> = {
  stage_0: "Tahap 0%",
  stage_50: "Tahap 50%",
  stage_100: "Tahap 100%",
  post_handover: "Setelah serah terima",
  distribution_batch: "Penyaluran bantuan",
};

export const REQUIRED_MILESTONES = {
  infrastructure: ["stage_0", "stage_50", "stage_100", "post_handover"],
  aid: ["distribution_batch"],
} as const satisfies Record<string, readonly MilestoneStage[]>;

export const AUDITOR_DECISION_LABELS: Record<AuditorDecision, string> = {
  pending: "Menunggu peninjauan",
  accepted: "Terverifikasi wajar",
  revision_required: "Instruksi perbaikan",
  escalated: "Rekomendasi audit lanjutan",
};

export const PROGRAM_STATUS_BY_DECISION: Record<AuditorDecision, string> = {
  pending: "Menunggu peninjauan auditor",
  accepted: "Terverifikasi wajar",
  revision_required: "Menunggu bukti perbaikan",
  escalated: "Dalam audit lanjutan",
};

export const AID_CLAIM_LABELS: Record<AidClaimStatus, string> = {
  unclaimed: "Belum diklaim",
  received_intact: "Diterima utuh",
  received_incomplete: "Isi kurang",
  not_received: "Belum diterima",
};

export const CLAIMER_ROLE_LABELS: Record<AidClaimerRole, string> = {
  recipient: "Penerima langsung",
  community_rep: "Perwakilan RT atau kelompok",
};

export const STAGE_CHOICES: Record<"infrastructure" | "aid", { value: MilestoneStage; label: string }[]> = {
  infrastructure: [
    { value: "stage_0", label: "0% awal" },
    { value: "stage_50", label: "50% pengerjaan" },
    { value: "stage_100", label: "100% serah" },
    { value: "post_handover", label: "Pasca-serah" },
  ],
  aid: [{ value: "distribution_batch", label: "Penyaluran bantuan" }],
};

export const AUDITOR_DECISION_HINTS: Record<Exclude<AuditorDecision, "pending">, string> = {
  accepted: "Klarifikasi dan bukti lapangan diterima",
  revision_required: "Wajib perbaikan fisik atau penyesuaian termin",
  escalated: "Eskalasi pemeriksaan khusus Inspektorat",
};

export const GAP_RULE_SHORT_LABELS: Record<GapRuleCode, string> = {
  BUDGET_PHYSICAL_GAP: "Celah dana",
  SCHEDULE_OVERRUN: "Telat jadwal",
  CITIZEN_CONSENSUS_NEGATIVE: "Laporan warga",
  POST_HANDOVER_DECAY: "Rusak dini",
  AID_DEFICIT_OR_TAMPERING: "Defisit bantuan",
  UNIT_COST_OUTLIER: "Harga di atas patokan",
};
