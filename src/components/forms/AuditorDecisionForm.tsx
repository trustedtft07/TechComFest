"use client";

import { useState, type FormEvent } from "react";
import { Gavel, WarningCircle } from "@phosphor-icons/react";
import { AUDITOR_DECISION_META } from "@/components/governance/StatusBadge";
import { apiRequest } from "@/lib/api-client";
import { auditorDecisionSchema } from "@/lib/validators";
import type { AuditorDecision, ClarificationDto } from "@/types";

type FinalDecisionChoice = Exclude<AuditorDecision, "pending">;

const DECISION_CHOICES: FinalDecisionChoice[] = [
  "accepted",
  "revision_required",
  "escalated",
];

interface AuditorDecisionFormProps {
  clarificationId: string;
  initialDecision: AuditorDecision;
  initialNote?: string | null;
  disabled?: boolean;
  onSuccess: (updated: ClarificationDto) => void;
}

export function AuditorDecisionForm({
  clarificationId,
  initialDecision,
  initialNote,
  disabled = false,
  onSuccess,
}: AuditorDecisionFormProps) {
  const defaultChoice: FinalDecisionChoice =
    initialDecision === "pending" ? "revision_required" : initialDecision;

  const [decision, setDecision] = useState<FinalDecisionChoice>(defaultChoice);
  const [auditorNote, setAuditorNote] = useState<string>(initialNote ?? "");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const parsed = auditorDecisionSchema.safeParse({
      auditorDecision: decision,
      auditorNote,
    });

    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setErrorMessage(issue?.message ?? "Periksa kembali pilihan keputusan dan catatan auditor.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await apiRequest<{ clarification: ClarificationDto }>(
        `/api/clarifications/${encodeURIComponent(clarificationId)}`,
        {
          method: "PATCH",
          body: JSON.stringify(parsed.data),
        }
      );
      setSuccessMessage(
        `Keputusan "${AUDITOR_DECISION_META[response.clarification.auditorDecision].label}" tersimpan.`
      );
      onSuccess(response.clarification);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Gagal menyimpan keputusan verifikasi audit."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-3 space-y-3 rounded-lg border border-slate-200 bg-white p-3.5"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`decision-${clarificationId}`}
            className="block text-xs font-medium text-slate-800"
          >
            Tetapkan Keputusan Verifikasi Audit
          </label>
          <select
            id={`decision-${clarificationId}`}
            disabled={disabled || isSubmitting}
            value={decision}
            onChange={(event) => setDecision(event.target.value as FinalDecisionChoice)}
            className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 disabled:bg-slate-100"
          >
            {DECISION_CHOICES.map((choice) => (
              <option key={choice} value={choice}>
                {AUDITOR_DECISION_META[choice].label}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor={`note-${clarificationId}`}
            className="block text-xs font-medium text-slate-800"
          >
            Catatan Resmi Auditor (min. 5 karakter)
          </label>
          <textarea
            id={`note-${clarificationId}`}
            required
            minLength={5}
            maxLength={1000}
            rows={2}
            disabled={disabled || isSubmitting}
            value={auditorNote}
            onChange={(event) => setAuditorNote(event.target.value)}
            placeholder="Contoh: Jadwalkan pemeriksaan fisik lapangan bersama PPK dan lampirkan berita acara uji mutu."
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 disabled:bg-slate-100"
          />
        </div>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900"
        >
          <WarningCircle size={15} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {successMessage ? (
        <div
          role="status"
          className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900"
        >
          {successMessage}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={disabled || isSubmitting}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-800 px-4 py-2 text-xs font-medium text-white hover:bg-teal-900 disabled:opacity-60"
      >
        <Gavel size={16} weight="bold" aria-hidden="true" />
        <span>{isSubmitting ? "Menyimpan Keputusan..." : "Simpan Keputusan Audit"}</span>
      </button>
    </form>
  );
}
