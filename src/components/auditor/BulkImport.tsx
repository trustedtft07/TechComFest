"use client";

import Image from "next/image";
import Papa from "papaparse";
import { useState, type DragEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Pill } from "@/components/ui/Pill";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { useToast } from "@/components/ui/Toast";
import { requestJson } from "@/lib/api-client";
import { formatRupiahShort } from "@/lib/format";
import type { ImportResponse, ProgramSummaryDto } from "@/types";

const SAMPLE_CSV_URL = "/samples/program-impor-demo.csv";

type Source = {
  name: string;
  rowCount: number;
  payload: { csv: string } | { rows: unknown[] };
};

async function readSource(file: File): Promise<Source> {
  const text = await file.text();
  if (file.name.toLowerCase().endsWith(".json")) {
    const rows: unknown = JSON.parse(text);
    if (!Array.isArray(rows))
      throw new Error("Berkas JSON harus berisi daftar program.");
    return { name: file.name, rowCount: rows.length, payload: { rows } };
  }
  const { data } = Papa.parse(text, { header: true, skipEmptyLines: true });
  return { name: file.name, rowCount: data.length, payload: { csv: text } };
}

function ScorePill({ program }: { program: ProgramSummaryDto }) {
  const score = Math.round(program.realityGapScore);
  if (program.verificationStatus === "anomaly")
    return <Pill tone="bata">Anomali {score}</Pill>;
  if (program.verificationStatus === "needs_review")
    return <Pill tone="kunyit">Perlu cek {score}</Pill>;
  return <Pill tone="outline-utama">Selaras {score}</Pill>;
}

export function BulkImport({ onImported }: { onImported: () => void }) {
  const [source, setSource] = useState<Source | null>(null);
  const [result, setResult] = useState<ImportResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessageState] = useState<string | null>(null);
  const toast = useToast();

  function setMessage(text: string | null) {
    setMessageState(text);
    if (text) toast({ tone: "error", title: "Impor belum berhasil", text });
  }

  async function pickFile(file: File | undefined) {
    if (!file) return;
    setResult(null);
    try {
      setSource(await readSource(file));
      setMessage(null);
    } catch (error) {
      setSource(null);
      setMessage(
        error instanceof Error
          ? "Berkas tidak dapat dibaca. Pastikan formatnya CSV atau JSON yang valid."
          : null,
      );
    }
  }

  function drop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    void pickFile(event.dataTransfer.files[0]);
  }

  async function runImport() {
    if (!source) return;
    setBusy(true);
    setMessage(null);
    try {
      const imported = await requestJson<ImportResponse>("/api/import", {
        method: "POST",
        json: source.payload,
      });
      setResult(imported);
      toast({
        tone: "success",
        title: "Impor CSV selesai",
        text: `${imported.importedCount} baris berhasil, ${imported.updatedCount} diperbarui.`,
      });
      onImported();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Impor gagal. Coba lagi.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="bg-biru-tua">
      <div className="page-x flex flex-col gap-10 pt-[88px] pb-24">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="flex max-w-[700px] flex-col gap-2.5">
            <SectionLabel tone="light">Impor massal</SectionLabel>
            <h2 className="font-serif text-[30px] sm:text-[40px] leading-[1.12] font-bold text-white">
              Impor program dari CSV atau JSON
            </h2>
            <p className="text-[17px] leading-normal text-white/85">
              Validasi otomatis dan hitung prediksi skor celah. Maksimal 500 KB
              atau 100 baris.
            </p>
          </div>
          <a
            href={SAMPLE_CSV_URL}
            download
            className="self-start rounded-xl border-[1.5px] border-white px-[22px] py-[13px] text-base font-semibold whitespace-nowrap text-white hover:bg-white/10 lg:self-auto"
          >
            Unduh contoh CSV demo
          </a>
        </div>

        <div className="flex flex-col gap-8 lg:flex-row">
          <div className="flex flex-col gap-5 rounded-tl-[90px] rounded-tr-[28px] rounded-br-[28px] rounded-bl-[28px] bg-white p-[30px] lg:w-[440px] lg:shrink-0">
            <input
              id="berkas-impor"
              type="file"
              accept=".csv,.json,text/csv,application/json"
              onChange={(event) => void pickFile(event.target.files?.[0])}
              className="sr-only"
            />
            <label
              htmlFor="berkas-impor"
              onDragOver={(event) => event.preventDefault()}
              onDrop={drop}
              className="flex flex-1 flex-col items-center justify-center gap-2.5 rounded-[18px] border-2 border-dashed border-biru-utama px-6 py-11 text-center"
            >
              <Image
                src="/images/panel/ikon-unggah.svg"
                alt=""
                width={40}
                height={40}
              />
              <span className="text-lg font-bold text-biru-tua">
                Pilih atau tarik file CSV atau JSON
              </span>
              <span className="text-[15px] text-biru-utama">
                {source
                  ? `${source.name}, ${source.rowCount} baris terbaca`
                  : "Belum ada berkas dipilih"}
              </span>
            </label>
            {message && (
              <p role="alert" className="text-[15px] font-semibold text-bata">
                {message}
              </p>
            )}
            <Button
              onClick={runImport}
              disabled={!source || source.rowCount === 0 || busy}
              className="w-full rounded-[14px] py-4 text-[17px] font-bold"
            >
              {busy
                ? "Memindai..."
                : `Pindai dan impor ${source?.rowCount ?? 0} program`}
            </Button>
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-4 rounded-[28px] bg-white p-[30px]">
            <h3 className="font-serif text-2xl font-bold text-biru-tua">
              Pratinjau validasi dan prediksi skor
            </h3>
            {result ? (
              <>
                <p
                  role="status"
                  className="text-[15px] font-semibold text-biru-utama"
                >
                  {result.importedCount} program baru ditambahkan,{" "}
                  {result.updatedCount} diperbarui.
                </p>
                <ul className="flex flex-col gap-4">
                  {result.programs.map((program) => (
                    <li
                      key={program.id}
                      className="flex flex-wrap items-center gap-4 rounded-2xl border border-garis bg-latar px-5 py-4"
                    >
                      <span className="rounded-[10px] bg-biru-tua px-3 py-2 text-[15px] font-bold text-white">
                        {program.code}
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
                        <p className="text-lg leading-[1.3] font-bold text-biru-tua">
                          {program.title}
                        </p>
                        <p className="text-[15px] font-medium text-teks-redup">
                          {formatRupiahShort(program.budgetAllocated)} Cair{" "}
                          {Math.round(program.disbursementPct)}%, fisik{" "}
                          {Math.round(program.officialProgressPct)}%
                        </p>
                      </div>
                      <ScorePill program={program} />
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="rounded-2xl border border-dashed border-garis-tegas px-5 py-10 text-center text-[15px] leading-normal text-teks-redup">
                Pilih berkas lalu tekan pindai. Hasil validasi dan prediksi skor
                celah tiap program tampil di sini.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
