"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field, FIELD_CONTROL } from "@/components/ui/Field";
import { PhotoDropzone } from "@/components/ui/PhotoDropzone";
import { requestJson, uploadProofPhoto } from "@/lib/api-client";
import { cn } from "@/lib/cn";
import { readDeviceCoordinates } from "@/lib/device-location";
import { cleanDisplayName, formatCoordinates, formatRupiah } from "@/lib/format";
import { MILESTONE_LABELS, STAGE_CHOICES } from "@/lib/labels";
import type { MilestoneStage, ProgramSummaryDto } from "@/types";
import { useToast } from "@/components/ui/Toast";

type ProgressUpdateFormProps = {
  programs: ProgramSummaryDto[];
  selectedId: string;
  onSelect: (programId: string) => void;
  onSaved: () => void;
};

function parseStrictDigits(text: string): number | null {
  const digits = text.replace(/\D/g, "");
  if (!digits) return null;
  const value = Number(digits);
  return Number.isSafeInteger(value) ? value : null;
}

function ProgressFields({
  program,
  onSaved,
}: {
  program: ProgramSummaryDto;
  onSaved: () => void;
}) {
  const [stage, setStage] = useState<MilestoneStage | null>(null);
  const [progressPct, setProgressPct] = useState(
    String(Math.round(program.officialProgressPct)),
  );
  const [disbursedInput, setDisbursedInput] = useState(
    Math.round(program.budgetDisbursed).toLocaleString("id-ID"),
  );
  const [photo, setPhoto] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [message, setMessageState] = useState<string | null>(null);
  const toast = useToast();

  function setMessage(text: string | null) {
    setMessageState(text);
    if (text) toast({ tone: "error", title: "Progres belum tersimpan", text });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!stage) return setMessage("Pilih tahap dokumentasi terlebih dulu.");
    if (!progressPct.trim()) return setMessage("Isi progres fisik baru terlebih dulu.");
    const progress = Number(progressPct);
    if (!Number.isFinite(progress) || progress < 0 || progress > 100) {
      return setMessage("Progres fisik harus 0 sampai 100.");
    }
    const disbursed = parseStrictDigits(disbursedInput);
    if (disbursed === null) {
      return setMessage("Isi pencairan kumulatif terlebih dulu.");
    }
    if (disbursed < 0 || disbursed > program.budgetAllocated) {
      return setMessage(
        `Pencairan kumulatif harus antara Rp 0 dan ${formatRupiah(program.budgetAllocated)}.`,
      );
    }
    if (!photo) return setMessage("Unggah foto progres sebagai bukti.");

    setStatus("sending");
    setMessage(null);
    try {
      const { latitude, longitude } = await readDeviceCoordinates(program);
      const { photoUrl, photoHash } = await uploadProofPhoto(
        photo,
        `${new Date().toLocaleString("id-ID")} | ${formatCoordinates(latitude, longitude)} | ${program.code}`,
      );
      const updateRes = await requestJson<{
        evaluation?: { score: number };
      }>(`/api/programs/${program.id}/updates`, {
        method: "POST",
        json: {
          milestoneStage: stage,
          reportedProgressPct: progress,
          note: `${MILESTONE_LABELS[stage]}: progres fisik ${progress}%, dana cair ${formatRupiah(disbursed)}.`,
          photoUrl,
          photoHash,
          latitude,
          longitude,
        },
      });
      let latestScore = updateRes.evaluation?.score ?? null;
      if (disbursed !== Math.round(program.budgetDisbursed)) {
        const patched = await requestJson<{ program?: { realityGapScore: number } }>(
          `/api/programs/${program.id}`,
          {
            method: "PATCH",
            json: { budgetDisbursed: disbursed },
          },
        );
        if (patched.program) latestScore = patched.program.realityGapScore;
      }
      setStatus("done");
      toast({
        tone: "success",
        title: "Progres fisik diperbarui",
        text:
          latestScore !== null
            ? `Pembaruan tercatat di jejak audit publik. Skor celah kini ${Math.round(latestScore)}/100.`
            : "Pembaruan tercatat di jejak audit publik.",
      });
      onSaved();
    } catch (error) {
      setStatus("idle");
      setMessage(
        error instanceof Error
          ? error.message
          : "Pembaruan gagal disimpan. Coba lagi.",
      );
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-base font-bold text-teks">
          Tahap dokumentasi
        </legend>
        <div className="flex flex-wrap gap-2.5">
          {STAGE_CHOICES[program.programType].map(({ value, label }) => (
            <label
              key={value}
              className={cn(
                "flex min-h-11 cursor-pointer items-center rounded-xl border-[1.5px] px-4 text-base font-semibold focus-within:ring-2 focus-within:ring-biru-utama focus-within:ring-offset-2",
                stage === value
                  ? "border-biru-utama bg-biru-utama text-white"
                  : "border-garis-tegas bg-white text-biru-tua",
              )}
            >
              <input
                type="radio"
                name="tahap"
                value={value}
                checked={stage === value}
                onChange={() => setStage(value)}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid items-start gap-4 sm:grid-cols-2">
        <Field label="Progres fisik baru (%)">
          <input
            type="number"
            min={0}
            max={100}
            inputMode="numeric"
            value={progressPct}
            onChange={(event) => setProgressPct(event.target.value)}
            className={FIELD_CONTROL}
          />
          <span className="text-xs text-teks-redup">Rentang 0 sampai 100%</span>
        </Field>
        <Field label="Pencairan kumulatif (Rp)">
          <input
            type="text"
            inputMode="numeric"
            value={disbursedInput}
            onChange={(event) => {
              const digits = event.target.value.replace(/\D/g, "");
              setDisbursedInput(digits ? Number(digits).toLocaleString("id-ID") : "");
            }}
            className={cn(FIELD_CONTROL, "tabular-nums")}
          />
          <span className="text-xs tabular-nums text-teks-redup">
            Maks. {formatRupiah(program.budgetAllocated)}
          </span>
        </Field>
      </div>

      <PhotoDropzone
        id="foto-progres"
        title="Unggah foto progres berkoordinat"
        hint="JPG, PNG, atau WebP, maksimal 3 MB. Lokasi dicatat otomatis."
        onChange={setPhoto}
      />

      {message && (
        <p role="alert" className="text-[15px] font-semibold text-bata">
          {message}
        </p>
      )}
      {status === "done" ? (
        <p
          role="status"
          className="rounded-xl bg-biru-muda px-4 py-3.5 text-[15px] font-semibold text-biru-utama"
        >
          Progres tersimpan di jejak audit publik dan skor program sudah
          dihitung ulang.
        </p>
      ) : (
        <Button
          type="submit"
          disabled={status === "sending"}
          className="w-full rounded-[14px] py-4 text-[17px] font-bold"
        >
          {status === "sending" ? "Menyimpan..." : "Simpan pembaruan progres"}
        </Button>
      )}
    </form>
  );
}

export function ProgressUpdateForm({
  programs,
  selectedId,
  onSelect,
  onSaved,
}: ProgressUpdateFormProps) {
  const program = programs.find(({ id }) => id === selectedId) ?? programs[0];

  return (
    <div
      id="unggah-progres"
      className="flex min-w-0 scroll-mt-28 flex-col gap-5 rounded-[28px] border-[1.5px] border-garis-tegas bg-white p-6 sm:p-9"
    >
      <h3 className="font-serif text-[26px] leading-[1.2] font-bold text-biru-tua">
        Unggah progres fisik bertahap
      </h3>
      {program ? (
        <>
          <Field label="Program terpilih">
            <select
              value={program.id}
              onChange={(event) => onSelect(event.target.value)}
              className={FIELD_CONTROL}
            >
              {programs.map(({ id, code, title }) => (
                <option key={id} value={id}>
                  {code}, {cleanDisplayName(title)}
                </option>
              ))}
            </select>
          </Field>
          <ProgressFields
            key={program.id}
            program={program}
            onSaved={onSaved}
          />
        </>
      ) : (
        <p className="text-[17px] text-teks-redup">
          Instansimu belum memiliki program yang bisa diperbarui.
        </p>
      )}
    </div>
  );
}
