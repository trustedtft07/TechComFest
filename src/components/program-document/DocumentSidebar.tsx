"use client";

import { useState } from "react";
import { RingChart } from "@/components/ui/RingChart";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { formatRupiahShort } from "@/lib/format";
import { MILESTONE_LABELS } from "@/lib/labels";
import { countPaidTermin, TERMIN_COUNT } from "@/lib/program-view";
import type { ProgramDetailDto } from "@/types";

const COPIED_RESET_MS = 2000;
const PREPARE_MS = 900;
const PRINT_DONE_MS = 4000;
export function DocumentSidebar({ program }: { program: ProgramDetailDto }) {
  const [copied, setCopied] = useState(false);
  const [pdfPhase, setPdfPhase] = useState<"idle" | "preparing" | "opened">(
    "idle",
  );
  const score = Math.round(program.realityGapScore);
  const paidTermin = countPaidTermin(program);
  const terminAmount = program.budgetAllocated / TERMIN_COUNT;

  function saveAsPdf() {
    setPdfPhase("preparing");
    setTimeout(() => {
      window.print();
      setPdfPhase("opened");
      setTimeout(() => setPdfPhase("idle"), PRINT_DONE_MS);
    }, PREPARE_MS);
  }

  async function copyLink() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), COPIED_RESET_MS);
  }

  return (
    <aside
      data-print-hidden
      className="flex w-full flex-col gap-5 xl:w-[380px] xl:shrink-0"
    >
      <div className="flex items-center gap-[18px] rounded-[26px] rounded-tr-[70px] border-[1.5px] border-garis-tegas bg-white p-6">
        <RingChart
          value={score}
          label={`Skor celah ${score} dari 100`}
          size={96}
          tone="bata"
        >
          <span className="text-[27px] font-extrabold text-bata">{score}</span>
        </RingChart>
        <div className="flex flex-1 flex-col gap-1">
          <p className="font-serif text-xl font-bold text-biru-tua">
            Skor celah
          </p>
          <p className="text-sm leading-[1.4] text-teks-redup">
            {score >= 50
              ? "Progres fisik jauh di bawah dana yang cair. Perlu klarifikasi."
              : "Dana yang cair dan wujud di lapangan relatif sejalan."}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3.5 rounded-[24px] rounded-tl-[90px] bg-biru-tua p-7">
        <p className="font-serif text-2xl font-bold text-white">
          Bagikan atau simpan
        </p>
        <p className="text-base leading-[1.45] text-white/85">
          Dokumen ini siap dicetak satu halaman A4. Di dialog cetak, pilih
          Simpan sebagai PDF untuk mengunduhnya.
        </p>
        <Button
          variant="light"
          disabled={pdfPhase === "preparing"}
          onClick={saveAsPdf}
          className="w-full rounded-[14px] bg-kunyit px-5 py-[15px] text-[17px] font-bold text-biru-tua hover:bg-kunyit/90"
        >
          {pdfPhase === "preparing"
            ? "Menyiapkan lembar..."
            : pdfPhase === "opened"
              ? "Dialog cetak dibuka"
              : "Simpan sebagai PDF"}
        </Button>
        {pdfPhase === "opened" && (
          <p
            role="status"
            className="rounded-xl bg-kunyit/25 px-3 py-2 text-sm text-white"
          >
            Kalau tidak muncul, izinkan jendela pop-up lalu tekan lagi. Nama
            berkas saran: {program.code}-dokumen.pdf
          </p>
        )}
        <Button
          variant="outline-light"
          onClick={() => window.print()}
          className="w-full rounded-[14px] border-[1.5px] px-5 py-3.5 text-[17px]"
        >
          Cetak
        </Button>
        <Button
          variant="outline-light"
          onClick={copyLink}
          className="w-full rounded-[14px] border-[1.5px] px-5 py-3.5 text-[17px]"
        >
          {copied ? "Tautan tersalin" : "Salin tautan"}
        </Button>
      </div>

      {program.officialUpdates.length > 0 && (
        <div className="flex flex-col gap-3 rounded-3xl border-[1.5px] border-garis-tegas bg-white p-[26px]">
          <p className="font-serif text-xl font-bold text-biru-tua">Lampiran</p>
          <ul className="flex flex-col gap-3">
            {program.officialUpdates.map(({ id, milestoneStage, photoUrl }) => (
              <li key={id}>
                <a
                  href={photoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 items-center gap-2.5 rounded-xl bg-latar px-3.5 py-3 text-[15px] font-medium text-teks"
                >
                  <span className="size-2 shrink-0 rounded-full bg-kunyit" />
                  Foto {MILESTONE_LABELS[milestoneStage].toLowerCase()}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-col gap-3.5 rounded-[28px] border-[1.5px] border-garis-tegas bg-white p-[26px]">
        <p className="font-serif text-xl font-bold text-biru-tua">
          Riwayat pencairan
        </p>
        <ol className="flex flex-col gap-3">
          {Array.from({ length: TERMIN_COUNT }, (_, index) => {
            const paid = index < paidTermin;
            return (
              <li key={index} className="flex items-center gap-3 text-[15px]">
                <span
                  className={cn(
                    "size-3.5 shrink-0 rounded-full border-2",
                    paid
                      ? "border-biru-utama bg-biru-utama"
                      : "border-bata bg-white",
                  )}
                />
                <span className="flex-1 font-medium text-teks">
                  Termin {index + 1}, {formatRupiahShort(terminAmount)}
                </span>
                <span
                  className={cn(
                    "font-bold",
                    paid ? "text-biru-utama" : "text-bata",
                  )}
                >
                  {paid ? "Terbayar" : "Belum cair"}
                </span>
              </li>
            );
          })}
        </ol>
        <p className="text-sm text-teks-redup">
          Dihitung dari dana cair, dengan asumsi tiga termin sama besar.
        </p>
      </div>

      <div className="flex flex-col gap-3.5 rounded-[28px] border-[1.5px] border-bata bg-anomali-latar p-[26px]">
        <div className="flex items-center gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-bata text-[19px] font-extrabold text-white">
            !
          </span>
          <p className="font-serif text-xl font-bold text-biru-tua">
            Laporan warga
          </p>
        </div>
        <p className="text-[15px] leading-normal text-teks">
          {program.citizenReportCount > 0
            ? `${program.citizenReportCount} laporan warga tercatat untuk program ini.`
            : "Belum ada laporan warga untuk program ini."}
        </p>
        <Button
          href={`/programs/${program.id}#laporan-warga`}
          variant="outline"
          className="w-full rounded-[14px] border-[1.5px] border-bata px-5 py-3 text-base text-bata"
        >
          Lihat laporan
        </Button>
      </div>

      <div className="flex flex-col gap-3.5 rounded-[28px] bg-biru-muda p-[26px]">
        <p className="font-serif text-xl font-bold text-biru-tua">
          Instansi pelaksana
        </p>
        <div className="flex flex-col gap-1 text-[15px] text-teks">
          <p className="font-bold">{program.agency.name}</p>
          <p className="text-teks-redup">
            Pelaksana: {program.contractorOrDistributor}
          </p>
        </div>
        <Button
          href="/scorecard"
          variant="outline"
          className="w-full rounded-[14px] border-[1.5px] px-5 py-3 text-base"
        >
          Lihat rapor instansi
        </Button>
      </div>

      <Button
        href={`/programs/${program.id}`}
        variant="outline"
        className="w-full rounded-[14px] border-[1.5px] px-5 py-[15px] text-[17px]"
      >
        Kembali ke detail program
      </Button>
    </aside>
  );
}
