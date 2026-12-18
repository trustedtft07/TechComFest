"use client";

import Image from "next/image";
import { useState, type DragEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Pill } from "@/components/ui/Pill";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { useToast } from "@/components/ui/Toast";
import { requestJson } from "@/lib/api-client";
import {
  detectImportFormat,
  parseProgramImportContent,
  type CsvImportParseResult,
} from "@/lib/csv-import";
import { cleanDisplayName, formatRupiahShort } from "@/lib/format";
import { GAP_RULE_SHORT_LABELS } from "@/lib/labels";
import type {
  ImportResponse,
  ProgramSummaryDto,
  VerificationStatus,
} from "@/types";

const SAMPLE_CSV_URL = "/samples/program-impor-demo.csv";
const MAX_IMPORT_ROWS = 100;
const PREVIEW_ROW_LIMIT = 8;

type Source = {
  name: string;
  parsed: CsvImportParseResult;
  payload: { csv: string } | { rows: CsvImportParseResult["validRows"] };
};

async function readSource(file: File): Promise<Source> {
  const text = await file.text();
  const format = detectImportFormat(file.name, text);
  const parsed = parseProgramImportContent(text, format);
  if (parsed.fatalError) {
    throw new Error(parsed.fatalError);
  }
  return {
    name: file.name,
    parsed,
    payload: format === "json" ? { rows: parsed.validRows } : { csv: text },
  };
}

function StatusScorePill({
  status,
  score,
}: {
  status: VerificationStatus;
  score: number;
}) {
  const rounded = Math.round(score);
  if (status === "anomaly") return <Pill tone="bata">Anomali {rounded}</Pill>;
  if (status === "needs_review")
    return <Pill tone="kunyit">Perlu cek {rounded}</Pill>;
  return <Pill tone="outline-utama">Selaras {rounded}</Pill>;
}

function ScorePill({ program }: { program: ProgramSummaryDto }) {
  return (
    <StatusScorePill
      status={program.verificationStatus}
      score={program.realityGapScore}
    />
  );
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
          ? error.message
          : "Berkas tidak dapat dibaca. Pastikan formatnya CSV atau JSON yang valid.",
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
      <div className="page-x flex flex-col gap-12 py-20 lg:py-28">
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
          <div className="flex flex-col gap-5 rounded-tl-[48px] rounded-tr-[28px] rounded-br-[28px] rounded-bl-[28px] bg-white p-5 sm:rounded-tl-[90px] sm:p-[30px] lg:w-[440px] lg:shrink-0">
            <input
              id="berkas-impor"
              type="file"
              accept=".csv,.json,text/csv,application/json"
              onChange={(event) => void pickFile(event.target.files?.[0])}
              className="peer sr-only"
            />
            <label
              htmlFor="berkas-impor"
              onDragOver={(event) => event.preventDefault()}
              onDrop={drop}
              className="flex flex-1 cursor-pointer flex-col items-center justify-center gap-2.5 rounded-[18px] border-2 border-dashed border-biru-utama px-6 py-11 text-center peer-focus-visible:ring-2 peer-focus-visible:ring-biru-utama peer-focus-visible:ring-offset-2"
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
                  ? `${source.name}, ${source.parsed.rows.length} baris terbaca`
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
              disabled={
                !source ||
                source.parsed.rows.length === 0 ||
                source.parsed.rows.length > MAX_IMPORT_ROWS ||
                source.parsed.invalidCount > 0 ||
                busy
              }
              className="w-full rounded-[14px] py-4 text-[17px] font-bold"
            >
              {busy
                ? "Memindai..."
                : `Pindai dan impor ${source?.parsed.validRows.length ?? 0} program`}
            </Button>
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-4 rounded-[28px] bg-white p-5 sm:p-[30px]">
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
                      className="flex flex-col items-start gap-3 rounded-2xl border border-garis bg-latar px-4 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-5"
                    >
                      <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-start">
                        <span className="shrink-0 rounded-[10px] bg-biru-tua px-3 py-2 text-sm font-bold text-white sm:text-[15px]">
                          {program.code}
                        </span>
                        <span className="sm:hidden">
                          <ScorePill program={program} />
                        </span>
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
                        <p className="text-base leading-[1.3] font-bold text-biru-tua sm:text-lg">
                          {cleanDisplayName(program.title)}
                        </p>
                        <p className="text-sm font-medium tabular-nums text-teks-redup sm:text-[15px]">
                          {formatRupiahShort(program.budgetAllocated)}, cair{" "}
                          {Math.round(program.disbursementPct)}%, fisik{" "}
                          {Math.round(program.officialProgressPct)}%
                        </p>
                      </div>
                      <span className="hidden shrink-0 sm:inline-flex">
                        <ScorePill program={program} />
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            ) : source ? (
              <>
                <div className="flex flex-wrap items-center gap-2 text-[15px] font-semibold tabular-nums">
                  <span className="rounded-lg bg-biru-muda px-3 py-1.5 text-biru-utama">
                    {source.parsed.validRows.length} baris valid
                  </span>
                  {source.parsed.flaggedCount > 0 && (
                    <span className="rounded-lg bg-kunyit/35 px-3 py-1.5 text-biru-tua">
                      {source.parsed.flaggedCount} prediksi temuan
                    </span>
                  )}
                  {source.parsed.invalidCount > 0 && (
                    <span className="rounded-lg bg-anomali-latar px-3 py-1.5 text-bata">
                      {source.parsed.invalidCount} baris perlu diperbaiki
                    </span>
                  )}
                  {source.parsed.rows.length > MAX_IMPORT_ROWS && (
                    <span className="rounded-lg bg-anomali-latar px-3 py-1.5 text-bata">
                      Melebihi batas {MAX_IMPORT_ROWS} baris
                    </span>
                  )}
                </div>
                <ul className="flex flex-col gap-2.5">
                  {source.parsed.rows.slice(0, PREVIEW_ROW_LIMIT).map((row) => (
                    <li
                      key={`${row.rowNumber}-${row.rawCode}`}
                      className="flex flex-col items-start gap-2.5 rounded-2xl border border-garis bg-latar px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                    >
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <p className="text-[15px] leading-snug font-bold text-biru-tua">
                          Baris {row.rowNumber}: {row.rawCode} -{" "}
                          {cleanDisplayName(row.rawTitle)}
                        </p>
                        {row.isValid && row.data ? (
                          <p className="text-sm tabular-nums text-teks-redup">
                            {formatRupiahShort(row.data.budgetAllocated)}, cair{" "}
                            {Math.round(row.disbursementPct ?? 0)}%, fisik{" "}
                            {Math.round(row.data.officialProgressPct)}%
                          </p>
                        ) : (
                          <p className="text-sm font-medium text-bata">
                            {row.errors[0]}
                          </p>
                        )}
                        {row.gapPreview && row.gapPreview.alerts.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {row.gapPreview.alerts.map((alert) => (
                              <span
                                key={alert.ruleCode}
                                className="rounded-md bg-white px-2 py-0.5 text-xs font-semibold text-bata"
                              >
                                {GAP_RULE_SHORT_LABELS[alert.ruleCode]} +
                                {Math.round(alert.scoreWeight)}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      {row.isValid && row.gapPreview ? (
                        <StatusScorePill
                          status={row.gapPreview.status}
                          score={row.gapPreview.score}
                        />
                      ) : (
                        <Pill tone="bata">Gagal</Pill>
                      )}
                    </li>
                  ))}
                </ul>
                {source.parsed.rows.length > PREVIEW_ROW_LIMIT && (
                  <p className="text-sm text-teks-redup">
                    Menampilkan {PREVIEW_ROW_LIMIT} baris pertama dari{" "}
                    {source.parsed.rows.length} baris.
                  </p>
                )}
              </>
            ) : (
              <p className="rounded-2xl border border-dashed border-garis-tegas px-5 py-10 text-center text-[15px] leading-normal text-teks-redup">
                Pilih berkas lalu tekan pindai. Hasil validasi skema dan
                prediksi skor celah tiap program tampil di sini.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
