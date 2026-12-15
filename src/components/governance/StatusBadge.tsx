import { VERIFICATION_STATUS_LABELS } from "@/lib/format";
import type {
  AlertSeverity,
  AuditorDecision,
  MilestoneStage,
  VerificationStatus,
} from "@/types";

const STATUS_STYLE_MAP: Record<VerificationStatus, string> = {
  verified: "bg-emerald-50 text-emerald-900 border-emerald-200",
  needs_review: "bg-amber-50 text-amber-900 border-amber-200",
  anomaly: "bg-rose-50 text-rose-900 border-rose-200",
};

const SEVERITY_STYLE_MAP: Record<AlertSeverity, { label: string; classes: string }> = {
  low: {
    label: "Rendah",
    classes: "bg-slate-100 text-slate-800 border-slate-200",
  },
  medium: {
    label: "Sedang",
    classes: "bg-amber-50 text-amber-900 border-amber-200",
  },
  high: {
    label: "Tinggi",
    classes: "bg-rose-50 text-rose-900 border-rose-200",
  },
};

export const AUDITOR_DECISION_META: Record<
  AuditorDecision,
  { label: string; classes: string }
> = {
  pending: {
    label: "Menunggu Review Auditor",
    classes: "bg-amber-50 text-amber-900 border-amber-200",
  },
  accepted: {
    label: "Terverifikasi Wajar",
    classes: "bg-emerald-50 text-emerald-900 border-emerald-200",
  },
  revision_required: {
    label: "Instruksi Perbaikan",
    classes: "bg-orange-50 text-orange-900 border-orange-200",
  },
  escalated: {
    label: "Rekomendasi Audit Lanjutan",
    classes: "bg-rose-50 text-rose-900 border-rose-200",
  },
};

export const MILESTONE_STAGE_LABELS: Record<MilestoneStage, string> = {
  stage_0: "Tahap 0% (Kondisi Awal)",
  stage_50: "Tahap 50% (Pengerjaan)",
  stage_100: "Tahap 100% (Serah Terima)",
  post_handover: "Pantauan Pasca-Serah Terima",
  distribution_batch: "Batch Penyaluran Bantuan",
};

export function VerificationStatusBadge({
  status,
  score,
}: {
  status: VerificationStatus;
  score?: number;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${STATUS_STYLE_MAP[status]}`}
    >
      <span>{VERIFICATION_STATUS_LABELS[status]}</span>
      {typeof score === "number" ? (
        <span className="font-semibold tabular-nums">({score}/100)</span>
      ) : null}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: AlertSeverity }) {
  const meta = SEVERITY_STYLE_MAP[severity];
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${meta.classes}`}
    >
      {meta.label}
    </span>
  );
}

export function AuditorDecisionBadge({ decision }: { decision: AuditorDecision }) {
  const meta = AUDITOR_DECISION_META[decision];
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium ${meta.classes}`}
    >
      {meta.label}
    </span>
  );
}
