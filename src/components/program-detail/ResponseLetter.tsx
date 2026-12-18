"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { DownloadSimple, FileText, Paperclip, X } from "@phosphor-icons/react";
import Image from "next/image";
import { Button } from "@/components/ui/Button";

export type ResponseLetterData = {
  agencyName: string;
  programCode: string;
  programTitle: string;
  sentAt: string;
  body: string;
  submittedBy: string;
  evidenceUrl: string | null;
};

function letterText({
  agencyName,
  programCode,
  programTitle,
  sentAt,
  body,
  submittedBy,
}: ResponseLetterData): string {
  const date = new Date(sentAt).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return [
    `SURAT TANGGAPAN RESMI`,
    `Dari: ${agencyName}`,
    `Tanggal: ${date}`,
    `Program: ${programCode} - ${programTitle}`,
    "",
    body,
    "",
    `Dikirim oleh: ${submittedBy}`,
    "Ringkasan klarifikasi resmi dari jejak audit publik SaksiDana.",
  ].join("\n");
}

function downloadLetter(letter: ResponseLetterData) {
  const url = URL.createObjectURL(
    new Blob([letterText(letter)], { type: "text/plain;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `surat-tanggapan-${letter.programCode}.txt`;
  link.click();
  URL.revokeObjectURL(url);
}

export function ResponseLetter({ letter }: { letter: ResponseLetterData }) {
  const date = new Date(letter.sentAt).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <Dialog.Root>
      <Dialog.Trigger className="flex min-h-11 items-center gap-2 rounded-xl border-[1.5px] border-biru-utama px-4 text-[15px] font-semibold text-biru-utama hover:bg-biru-muda">
        <FileText size={16} weight="bold" aria-hidden="true" /> Buka surat
        tanggapan
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="animate-overlay fixed inset-0 z-[1300] bg-biru-tua/70 backdrop-blur-sm" />
        <Dialog.Content className="animate-dialog fixed top-1/2 left-1/2 z-[1301] flex max-h-[90vh] w-[min(640px,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-3xl bg-white shadow-2xl focus:outline-none">
          <div className="flex items-center gap-3 bg-biru-utama px-6 py-4 text-white">
            <span className="flex size-10 items-center justify-center rounded-xl bg-kunyit text-biru-tua">
              <FileText size={22} weight="bold" aria-hidden="true" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
              <Dialog.Title className="font-serif text-lg font-bold">
                Surat tanggapan resmi
              </Dialog.Title>
              <Dialog.Description className="truncate text-xs text-white/80">
                {letter.programCode} - {letter.programTitle}
              </Dialog.Description>
            </div>
            <Dialog.Close
              aria-label="Tutup surat"
              className="flex size-9 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
            >
              <X size={16} weight="bold" />
            </Dialog.Close>
          </div>
          <div className="flex flex-1 flex-col gap-5 overflow-y-auto bg-[#fffdf7] px-7 py-6">
            <div className="flex flex-wrap justify-between gap-4 border-b border-garis pb-4">
              <div>
                <p className="text-[10px] font-bold tracking-[1.2px] text-teks-redup uppercase">
                  Dari
                </p>
                <p className="font-bold text-biru-tua">{letter.agencyName}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold tracking-[1.2px] text-teks-redup uppercase">
                  Tanggal surat
                </p>
                <p className="font-bold text-biru-tua">{date}</p>
              </div>
            </div>
            <p className="font-serif text-lg font-bold text-biru-tua">
              Perihal: Tanggapan atas klarifikasi {letter.programCode}
            </p>
            <p className="text-base leading-relaxed whitespace-pre-line text-teks">
              {letter.body}
            </p>
            <p className="text-sm text-teks-redup">
              Dikirim oleh {letter.submittedBy}
            </p>
            {letter.evidenceUrl && (
              <div className="flex flex-col gap-3 rounded-2xl bg-biru-muda p-4">
                <p className="flex items-center gap-2 text-sm font-bold text-biru-tua">
                  <Paperclip size={16} weight="bold" aria-hidden="true" />{" "}
                  Lampiran (1)
                </p>
                <a
                  href={letter.evidenceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-xl bg-white p-2 text-sm font-semibold text-biru-tua"
                >
                  <span className="relative size-12 shrink-0 overflow-hidden rounded-lg">
                    <Image
                      src={letter.evidenceUrl}
                      alt="Foto bukti perbaikan"
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  </span>
                  Foto bukti perbaikan
                </a>
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-garis px-6 py-4">
            <p className="text-xs text-teks-redup">
              Surat ini bagian dari jejak audit publik.
            </p>
            <div className="flex gap-3">
              <Dialog.Close asChild>
                <Button variant="outline">Tutup</Button>
              </Dialog.Close>
              <Button onClick={() => downloadLetter(letter)} className="gap-2">
                <DownloadSimple size={16} weight="bold" aria-hidden="true" />{" "}
                Unduh surat
              </Button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
