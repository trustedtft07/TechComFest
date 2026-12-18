"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field, FIELD_CONTROL } from "@/components/ui/Field";
import { PhotoDropzone } from "@/components/ui/PhotoDropzone";
import { requestJson, uploadProofPhoto } from "@/lib/api-client";
import { cleanDisplayName } from "@/lib/format";
import type { ClarificationQueueItemDto, ProgramSummaryDto } from "@/types";
import { useToast } from "@/components/ui/Toast";

type ClarificationFormProps = {
  programs: ProgramSummaryDto[];
  latestByProgram: ReadonlyMap<string, ClarificationQueueItemDto>;
  selectedId: string;
  onSelect: (programId: string) => void;
  onSaved: () => void;
};

function ClarificationFields({
  program,
  latest,
  onSaved,
}: {
  program: ProgramSummaryDto;
  latest: ClarificationQueueItemDto | undefined;
  onSaved: () => void;
}) {
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [message, setMessageState] = useState<string | null>(null);
  const toast = useToast();

  function setMessage(text: string | null) {
    setMessageState(text);
    if (text)
      toast({ tone: "error", title: "Klarifikasi belum terkirim", text });
  }
  const instruction =
    latest?.auditorNote ?? "Instruksi perbaikan dari Inspektorat.";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (note.trim().length < 10)
      return setMessage("Tulis penjelasan resmi minimal 10 karakter.");

    setStatus("sending");
    setMessage(null);
    try {
      const evidence = photo
        ? await uploadProofPhoto(
            photo,
            `${new Date().toLocaleString("id-ID")} | ${program.code} | bukti perbaikan`,
          )
        : null;
      await requestJson("/api/clarifications", {
        method: "POST",
        json: {
          programId: program.id,
          responseNote: note.trim(),
          evidencePhotoUrl: evidence?.photoUrl,
        },
      });
      setStatus("done");
      toast({
        tone: "info",
        title: "Klarifikasi dikirim, menunggu auditor",
        text: "Jawabanmu tercatat di jejak audit publik.",
      });
      onSaved();
    } catch (error) {
      setStatus("idle");
      setMessage(
        error instanceof Error
          ? error.message
          : "Klarifikasi gagal dikirim. Coba lagi.",
      );
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="flex items-center gap-3 rounded-[14px] bg-anomali-latar px-[18px] py-3.5">
        <span
          aria-hidden
          className="flex size-7 shrink-0 items-center justify-center rounded-full bg-bata text-[17px] font-extrabold text-white"
        >
          !
        </span>
        <p className="text-base leading-normal font-bold text-bata">
          {program.code}, skor {Math.round(program.realityGapScore)}.{" "}
          {instruction}
        </p>
      </div>
      <Field label="Penjelasan tertulis dan rencana tindak lanjut">
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={4}
          maxLength={2000}
          placeholder="Tuliskan penjelasan resmi dan target penyelesaian perbaikan."
          className={`${FIELD_CONTROL} resize-none`}
        />
      </Field>
      <PhotoDropzone
        id="foto-perbaikan"
        title="Lampirkan foto bukti perbaikan"
        hint="Atau berita acara. JPG, PNG, WebP, maksimal 3 MB."
        onChange={setPhoto}
      />
      <p className="text-base text-teks-redup">
        Tersimpan permanen di jejak audit publik dan diteruskan ke Panel
        Auditor.
      </p>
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
          Klarifikasi terkirim dan sudah masuk antrean Panel Auditor.
        </p>
      ) : (
        <Button
          type="submit"
          disabled={status === "sending"}
          className="w-full rounded-[14px] py-4 text-[17px] font-bold"
        >
          {status === "sending"
            ? "Mengirim..."
            : "Kirim klarifikasi ke jejak audit"}
        </Button>
      )}
    </form>
  );
}

export function ClarificationForm({
  programs,
  latestByProgram,
  selectedId,
  onSelect,
  onSaved,
}: ClarificationFormProps) {
  const program = programs.find(({ id }) => id === selectedId) ?? programs[0];
  const [sent, setSent] = useState(false);

  function handleSaved() {
    setSent(true);
    onSaved();
  }

  return (
    <div
      id="klarifikasi"
      className="flex min-w-0 scroll-mt-28 flex-col gap-5 rounded-tl-[28px] rounded-tr-[48px] rounded-br-[28px] rounded-bl-[28px] border-[1.5px] border-garis-tegas bg-white p-5 sm:rounded-tr-[76px] sm:p-9 sm:pr-10"
    >
      <h3 className="font-serif text-[26px] leading-[1.2] font-bold text-biru-tua">
        Klarifikasi resmi dan bukti perbaikan
      </h3>
      {program ? (
        <>
          {programs.length > 1 && (
            <Field label="Program yang dijawab">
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
          )}
          <ClarificationFields
            key={program.id}
            program={program}
            latest={latestByProgram.get(program.id)}
            onSaved={handleSaved}
          />
        </>
      ) : (
        <p className="text-[17px] leading-normal text-teks-redup">
          {sent
            ? "Klarifikasi terkirim dan sudah masuk antrean Panel Auditor."
            : "Tidak ada program yang menunggu klarifikasi. Temuan baru dari Inspektorat akan muncul di sini."}
        </p>
      )}
    </div>
  );
}
