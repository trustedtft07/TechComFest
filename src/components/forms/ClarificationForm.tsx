"use client";

import { useState, type FormEvent } from "react";
import { ClipboardText, WarningCircle } from "@phosphor-icons/react";
import { EvidencePhotoField } from "@/components/governance/EvidencePhotoField";
import { apiRequest } from "@/lib/api-client";
import { VERIFICATION_STATUS_LABELS } from "@/lib/format";
import { clarificationSubmitSchema } from "@/lib/validators";
import type { ClarificationDto, ProgramSummaryDto } from "@/types";

interface ClarificationFormProps {
  programs: ProgramSummaryDto[];
  defaultProgramId?: string;
  onSuccess: () => void;
}

export function ClarificationForm({
  programs,
  defaultProgramId,
  onSuccess,
}: ClarificationFormProps) {
  const orderedPrograms = [...programs].sort(
    (left, right) => right.realityGapScore - left.realityGapScore
  );
  const initialProgram =
    orderedPrograms.find((item) => item.id === defaultProgramId) ?? orderedPrograms[0] ?? null;

  const [programId, setProgramId] = useState<string>(initialProgram?.id ?? "");
  const [responseNote, setResponseNote] = useState<string>("");
  const [evidencePhotoUrl, setEvidencePhotoUrl] = useState<string>("");
  const [photoHash, setPhotoHash] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const parsed = clarificationSubmitSchema.safeParse({
      programId,
      responseNote,
      evidencePhotoUrl: evidencePhotoUrl || undefined,
    });

    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const field = issue?.path.join(".") || "input";
      setErrorMessage(`${field}: ${issue?.message ?? "Periksa kembali isian klarifikasi."}`);
      return;
    }

    setIsSubmitting(true);
    try {
      await apiRequest<{ clarification: ClarificationDto }>("/api/clarifications", {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      setResponseNote("");
      setEvidencePhotoUrl("");
      setPhotoHash(undefined);
      setSuccessMessage(
        "Klarifikasi resmi berhasil dikirim dan tercatat permanen di antrean review auditor."
      );
      onSuccess();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Gagal mengirim klarifikasi resmi."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (orderedPrograms.length === 0) {
    return (
      <section
        aria-labelledby="clarification-form-heading"
        className="rounded-xl border border-slate-200 bg-white p-6"
      >
        <h2 id="clarification-form-heading" className="text-lg font-semibold text-slate-900">
          Kirim Klarifikasi & Bukti Perbaikan Resmi
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Belum ada program yang membutuhkan klarifikasi dari instansi aktif.
        </p>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="clarification-form-heading"
      className="rounded-xl border border-slate-200 bg-white p-6"
    >
      <h2 id="clarification-form-heading" className="text-lg font-semibold text-slate-900">
        Kirim Klarifikasi & Bukti Perbaikan Resmi
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Respons resmi OPD tersimpan permanen pada jejak audit publik dan diteruskan ke Panel
        Auditor untuk verifikasi keputusan.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label htmlFor="clarif-program" className="block text-sm font-medium text-slate-800">
            Program yang Diklarifikasi
          </label>
          <select
            id="clarif-program"
            value={programId}
            onChange={(event) => setProgramId(event.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          >
            {orderedPrograms.map((program) => (
              <option key={program.id} value={program.id}>
                [{program.code}] {program.title} —{" "}
                {VERIFICATION_STATUS_LABELS[program.verificationStatus]} ({program.realityGapScore}
                /100)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="clarif-note" className="block text-sm font-medium text-slate-800">
            Penjelasan Resmi & Rencana Tindak Lanjut
          </label>
          <textarea
            id="clarif-note"
            required
            minLength={10}
            maxLength={2000}
            rows={4}
            value={responseNote}
            onChange={(event) => setResponseNote(event.target.value)}
            placeholder="Contoh: Tim teknis telah turun meninjau bagian saluran yang retak dan menjadwalkan perbaikan ulang bersama pelaksana."
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          />
        </div>

        <EvidencePhotoField
          idPrefix="clarif-photo"
          label="Foto Bukti Tindak Lanjut"
          photoUrl={evidencePhotoUrl}
          photoHash={photoHash}
          onChange={(next) => {
            setEvidencePhotoUrl(next.photoUrl);
            setPhotoHash(next.photoHash);
          }}
        />

        {errorMessage ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
          >
            <WarningCircle size={18} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        {successMessage ? (
          <div
            role="status"
            className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
          >
            {successMessage}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-900 disabled:opacity-60"
        >
          <ClipboardText size={18} weight="bold" aria-hidden="true" />
          <span>{isSubmitting ? "Mengirim Klarifikasi..." : "Kirim Klarifikasi ke Audit Trail"}</span>
        </button>
      </form>
    </section>
  );
}
