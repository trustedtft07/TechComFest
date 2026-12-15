"use client";

import { useState, type FormEvent } from "react";
import { Crosshair, UploadSimple, WarningCircle } from "@phosphor-icons/react";
import { EvidencePhotoField } from "@/components/governance/EvidencePhotoField";
import { MILESTONE_STAGE_LABELS } from "@/components/governance/StatusBadge";
import { apiRequest } from "@/lib/api-client";
import { officialUpdateSchema } from "@/lib/validators";
import type { MilestoneStage, ProgramSummaryDto } from "@/types";

interface ProgressUpdateFormProps {
  programs: ProgramSummaryDto[];
  defaultProgramId?: string;
  onSuccess: (programId: string) => void;
}

const MILESTONE_PROGRESS_DEFAULTS: Record<MilestoneStage, string> = {
  stage_0: "0",
  stage_50: "50",
  stage_100: "100",
  post_handover: "100",
  distribution_batch: "100",
};

export function ProgressUpdateForm({
  programs,
  defaultProgramId,
  onSuccess,
}: ProgressUpdateFormProps) {
  const initialProgram =
    programs.find((item) => item.id === defaultProgramId) ?? programs[0] ?? null;

  const [programId, setProgramId] = useState<string>(initialProgram?.id ?? "");
  const [milestoneStage, setMilestoneStage] = useState<MilestoneStage>("stage_50");
  const [reportedProgressPct, setReportedProgressPct] = useState<string>("50");
  const [note, setNote] = useState<string>("");
  const [photoUrl, setPhotoUrl] = useState<string>("/placeholders/infra-progress.svg");
  const [photoHash, setPhotoHash] = useState<string | undefined>(undefined);
  const [latitude, setLatitude] = useState<string>(
    initialProgram ? String(initialProgram.latitude) : "-7.0525"
  );
  const [longitude, setLongitude] = useState<string>(
    initialProgram ? String(initialProgram.longitude) : "110.4352"
  );

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  function handleProgramSelect(nextId: string) {
    setProgramId(nextId);
    const chosen = programs.find((item) => item.id === nextId);
    if (!chosen) return;
    setLatitude(String(chosen.latitude));
    setLongitude(String(chosen.longitude));
    setErrorMessage(null);
  }

  function handleMilestoneSelect(nextStage: MilestoneStage) {
    setMilestoneStage(nextStage);
    setReportedProgressPct(MILESTONE_PROGRESS_DEFAULTS[nextStage]);
  }

  function handleCaptureGps() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setErrorMessage("Browser tidak mendukung pembacaan GPS perangkat.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude.toFixed(6));
        setLongitude(position.coords.longitude.toFixed(6));
        setErrorMessage(null);
      },
      () => {
        setErrorMessage(
          "Gagal membaca GPS perangkat (pastikan izin lokasi aktif dan memakai HTTPS/localhost)."
        );
      }
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!programId) {
      setErrorMessage("Pilih program yang akan diperbarui progres fisiknya.");
      return;
    }

    const parsed = officialUpdateSchema.safeParse({
      milestoneStage,
      reportedProgressPct: Number(reportedProgressPct),
      note,
      photoUrl,
      photoHash,
      latitude: Number(latitude),
      longitude: Number(longitude),
    });

    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const field = issue?.path.join(".") || "input";
      setErrorMessage(`${field}: ${issue?.message ?? "Periksa kembali isian progres."}`);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await apiRequest<{
        evaluation: { score: number };
      }>(`/api/programs/${encodeURIComponent(programId)}/updates`, {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      setSuccessMessage(
        `Pembaruan progres tersimpan. Skor Reality Gap terbaru: ${result.evaluation.score}/100.`
      );
      setNote("");
      onSuccess(programId);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Gagal menyimpan laporan progres resmi."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (programs.length === 0) {
    return (
      <section
        aria-labelledby="progress-update-heading"
        className="rounded-xl border border-slate-200 bg-white p-6"
      >
        <h2 id="progress-update-heading" className="text-lg font-semibold text-slate-900">
          Unggah Progres Fisik Berkala (0%-100%)
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Belum ada program yang tersedia untuk diperbarui progresnya. Tambahkan program baru
          terlebih dahulu.
        </p>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="progress-update-heading"
      className="rounded-xl border border-slate-200 bg-white p-6"
    >
      <h2 id="progress-update-heading" className="text-lg font-semibold text-slate-900">
        Unggah Progres Fisik Berkala (0%-100%)
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Catat dokumentasi resmi tahap pengerjaan atau serah terima beserta koordinat dan foto
        bukti agar langsung tampil di Evidence Timeline publik.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="upd-program" className="block text-sm font-medium text-slate-800">
            Program Sasaran
          </label>
          <select
            id="upd-program"
            value={programId}
            onChange={(event) => handleProgramSelect(event.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          >
            {programs.map((program) => (
              <option key={program.id} value={program.id}>
                [{program.code}] {program.title} (Progres: {program.officialProgressPct}%)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="upd-stage" className="block text-sm font-medium text-slate-800">
            Tahapan Progres
          </label>
          <select
            id="upd-stage"
            value={milestoneStage}
            onChange={(event) => handleMilestoneSelect(event.target.value as MilestoneStage)}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          >
            {(Object.keys(MILESTONE_STAGE_LABELS) as MilestoneStage[]).map((stage) => (
              <option key={stage} value={stage}>
                {MILESTONE_STAGE_LABELS[stage]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="upd-pct" className="block text-sm font-medium text-slate-800">
            Persentase Progres Fisik (%)
          </label>
          <input
            id="upd-pct"
            type="number"
            required
            min={0}
            max={100}
            value={reportedProgressPct}
            onChange={(event) => setReportedProgressPct(event.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums"
          />
        </div>

        <div>
          <label htmlFor="upd-lat" className="block text-sm font-medium text-slate-800">
            Latitude Lokasi Dokumentasi
          </label>
          <input
            id="upd-lat"
            type="number"
            step="any"
            required
            value={latitude}
            onChange={(event) => setLatitude(event.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums"
          />
        </div>

        <div>
          <label htmlFor="upd-lng" className="block text-sm font-medium text-slate-800">
            Longitude Lokasi Dokumentasi
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              id="upd-lng"
              type="number"
              step="any"
              required
              value={longitude}
              onChange={(event) => setLongitude(event.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums"
            />
            <button
              type="button"
              onClick={handleCaptureGps}
              aria-label="Ambil koordinat GPS perangkat"
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
            >
              <Crosshair size={16} weight="bold" aria-hidden="true" />
              <span>GPS</span>
            </button>
          </div>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="upd-note" className="block text-sm font-medium text-slate-800">
            Catatan Lapangan Resmi OPD
          </label>
          <textarea
            id="upd-note"
            required
            minLength={5}
            maxLength={1000}
            rows={3}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Contoh: Pengecoran saluran segmen STA 0+000 s.d. 0+250 selesai sesuai dimensi rencana."
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          />
        </div>

        <div className="sm:col-span-2">
          <EvidencePhotoField
            idPrefix="upd-photo"
            label="Foto Bukti Progres"
            photoUrl={photoUrl}
            photoHash={photoHash}
            required
            onChange={(next) => {
              setPhotoUrl(next.photoUrl);
              setPhotoHash(next.photoHash);
            }}
          />
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="sm:col-span-2 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
          >
            <WarningCircle size={18} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        {successMessage ? (
          <div
            role="status"
            className="sm:col-span-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
          >
            {successMessage}
          </div>
        ) : null}

        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-900 disabled:opacity-60"
          >
            <UploadSimple size={18} weight="bold" aria-hidden="true" />
            <span>{isSubmitting ? "Mengirim Progres..." : "Simpan Laporan Progres"}</span>
          </button>
        </div>
      </form>
    </section>
  );
}
