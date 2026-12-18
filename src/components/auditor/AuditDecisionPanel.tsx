"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field, FIELD_CONTROL } from "@/components/ui/Field";
import type { QueueItem } from "@/components/auditor/AuditQueue";
import { requestJson } from "@/lib/api-client";
import { cn } from "@/lib/cn";
import { formatAlertExplanation, formatDate } from "@/lib/format";
import { AUDITOR_DECISION_HINTS, AUDITOR_DECISION_LABELS } from "@/lib/labels";
import { daysSince, resolveProgramPhoto } from "@/lib/program-view";
import type { AuditorDecision } from "@/types";
import { useToast } from "@/components/ui/Toast";

type Decision = Exclude<AuditorDecision, "pending">;

const DECISIONS = Object.keys(AUDITOR_DECISION_HINTS) as Decision[];

function DecisionForm({
  item,
  onSaved,
  nextClarifiedProgramId,
  onSelectProgram,
}: {
  item: QueueItem;
  onSaved: () => void;
  nextClarifiedProgramId?: string | null;
  onSelectProgram?: (programId: string) => void;
}) {
  const { latest, alerts } = item;
  const [decision, setDecision] = useState<Decision | null>(
    latest && latest.auditorDecision !== "pending"
      ? latest.auditorDecision
      : null,
  );
  const [note, setNote] = useState(latest?.auditorNote ?? "");
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [message, setMessageState] = useState<string | null>(null);
  const toast = useToast();

  function setMessage(text: string | null) {
    setMessageState(text);
    if (text)
      toast({ tone: "error", title: "Keputusan belum tersimpan", text });
  }
  const topAlert = [...alerts].sort((a, b) => b.scoreWeight - a.scoreWeight)[0];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!latest) return;
    if (!decision) return setMessage("Pilih status verifikasi terlebih dulu.");
    if (note.trim().length < 5)
      return setMessage("Tulis catatan auditor minimal 5 karakter.");

    setStatus("sending");
    setMessage(null);
    try {
      await requestJson(`/api/clarifications/${latest.id}`, {
        method: "PATCH",
        json: { auditorDecision: decision, auditorNote: note.trim() },
      });
      setStatus("done");
      toast({
        tone: "success",
        title: "Keputusan audit disimpan",
        text: "Status program diperbarui sesuai keputusanmu.",
      });
      onSaved();
    } catch (error) {
      setStatus("idle");
      setMessage(
        error instanceof Error
          ? error.message
          : "Keputusan gagal disimpan. Coba lagi.",
      );
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2 rounded-2xl bg-latar p-5 text-base">
        {latest ? (
          <>
            <p className="font-bold text-biru-tua">
              Klarifikasi OPD, {formatDate(latest.createdAt, "long")}
            </p>
            <p className="leading-[1.45] text-teks">{latest.responseNote}</p>
            {latest.evidencePhotoUrl && (
              <a
                href={resolveProgramPhoto(latest.evidencePhotoUrl, item.program)}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-biru-utama underline"
              >
                Lihat foto bukti perbaikan
              </a>
            )}
          </>
        ) : (
          <div className="flex flex-col items-start gap-3">
            <p className="leading-[1.45] text-teks-redup">
              OPD belum mengirim klarifikasi. Keputusan audit baru aktif setelah
              jawaban resmi masuk.
            </p>
            {nextClarifiedProgramId && onSelectProgram && (
              <Button
                variant="outline"
                onClick={() => onSelectProgram(nextClarifiedProgramId)}
                className="min-h-10 bg-white px-4 py-2 text-sm"
              >
                Buka kasus yang sudah diklarifikasi
              </Button>
            )}
          </div>
        )}
      </div>

      <fieldset
        disabled={!latest}
        className={cn(
          "flex flex-col gap-3.5",
          !latest && "opacity-55",
        )}
      >
        <legend className="mb-3.5 text-[17px] font-bold text-teks">
          Tetapkan status verifikasi
        </legend>
        {DECISIONS.map((value) => {
          const checked = decision === value;
          return (
            <label
              key={value}
              className={cn(
                "flex items-center gap-3.5 rounded-2xl px-[18px] py-4 focus-within:ring-2 focus-within:ring-biru-utama focus-within:ring-offset-2",
                latest ? "cursor-pointer" : "cursor-not-allowed",
                checked
                  ? "border-[2.5px] border-biru-utama bg-biru-muda"
                  : "border-[1.5px] border-garis-tegas bg-white",
              )}
            >
              <input
                type="radio"
                name="keputusan"
                value={value}
                checked={checked}
                onChange={() => setDecision(value)}
                className="sr-only"
              />
              <span
                aria-hidden
                className={cn(
                  "size-6 shrink-0 rounded-full border-2",
                  checked
                    ? "border-biru-utama bg-biru-utama shadow-[inset_0_0_0_4px_#e6eff1]"
                    : "border-garis-tegas bg-white",
                )}
              />
              <span className="flex min-w-0 flex-col gap-[3px]">
                <span className="text-[17px] font-bold text-biru-tua">
                  {AUDITOR_DECISION_LABELS[value]}
                </span>
                <span className="text-[15px] leading-normal text-teks-redup">
                  {AUDITOR_DECISION_HINTS[value]}
                </span>
              </span>
            </label>
          );
        })}
      </fieldset>

      {topAlert && (
        <p className="rounded-[14px] bg-anomali-latar px-4 py-3.5 text-[15px] leading-[1.45] font-medium text-bata">
          {formatAlertExplanation(
            topAlert.explanation,
            topAlert.ruleCode === "SCHEDULE_OVERRUN" &&
              item.program.officialProgressPct < 100
              ? Math.max(0, daysSince(item.program.endDate))
              : undefined,
          )}
        </p>
      )}

      <Field label="Catatan auditor" className="flex-1">
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={3}
          maxLength={1000}
          disabled={!latest}
          placeholder="Tulis dasar keputusan agar tercatat di jejak audit publik."
          className={`${FIELD_CONTROL} min-h-24 flex-1 resize-none disabled:cursor-not-allowed disabled:opacity-60`}
        />
      </Field>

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
          Keputusan tersimpan di jejak audit publik dan status program
          diperbarui.
        </p>
      ) : (
        <Button
          type="submit"
          disabled={!latest || status === "sending"}
          className="w-full rounded-[14px] py-4 text-[17px] font-bold"
        >
          {status === "sending" ? "Menyimpan..." : "Simpan keputusan audit"}
        </Button>
      )}
    </form>
  );
}

export function AuditDecisionPanel({
  item,
  onSaved,
  nextClarifiedProgramId,
  onSelectProgram,
}: {
  item: QueueItem | null;
  onSaved: () => void;
  nextClarifiedProgramId?: string | null;
  onSelectProgram?: (programId: string) => void;
}) {
  return (
    <aside className="flex flex-col gap-5 rounded-tl-[28px] rounded-tr-[56px] rounded-br-[28px] rounded-bl-[28px] border-[1.5px] border-garis-tegas bg-white p-6 sm:rounded-tr-[80px] sm:p-[34px] sm:pr-10 lg:sticky lg:top-28 lg:max-h-[calc(100vh-8rem)] lg:w-[470px] lg:shrink-0 lg:self-start lg:overflow-y-auto">
      {item ? (
        <div key={item.program.id} className="animate-fade-in flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <span className="font-serif text-4xl font-bold text-biru-utama">
              #{item.rank}
            </span>
            <h2 className="min-w-0 flex-1 font-serif text-[22px] leading-[1.25] font-bold text-biru-tua">
              Keputusan audit {item.program.code}
            </h2>
          </div>
          <DecisionForm
            item={item}
            onSaved={onSaved}
            nextClarifiedProgramId={nextClarifiedProgramId}
            onSelectProgram={onSelectProgram}
          />
        </div>
      ) : (
        <p className="text-[17px] leading-normal text-teks-redup">
          Pilih kasus dari antrean untuk menetapkan keputusan audit.
        </p>
      )}
    </aside>
  );
}
