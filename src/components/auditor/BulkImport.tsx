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
import { csvImportRowSchema } from "@/lib/validators";
import type { ImportResponse, ProgramSummaryDto } from "@/types";

const SAMPLE_CSV_URL = "/samples/program-impor-demo.csv";
const MAX_IMPORT_ROWS = 100;
const PREVIEW_ROW_LIMIT = 8;

type ValidationRow = {
  rowNumber: number;
  code: string;
  title: string;
  budgetAllocated: number | null;
  ok: boolean;
  error?: string;
};

type Source = {
  name: string;
  rowCount: number;
  validCount: number;
  invalidCount: number;
  previewRows: ValidationRow[];
  payload: { csv: string } | { rows: unknown[] };
};

function validateRows(rawRows: unknown[]): {
  validCount: number;
  invalidCount: number;
  previewRows: ValidationRow[];
} {
  let validCount = 0;
  let invalidCount = 0;
  const previewRows: ValidationRow[] = [];

  for (let index = 0; index < rawRows.length; index += 1) {
    const raw = (rawRows[index] ?? {}) as Record<string, unknown>;
    const parsed = csvImportRowSchema.safeParse(raw);
    let error: string | undefined;

    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const field = issue?.path.join(".") || "kolom";
      error = `${field}: ${issue?.message ?? "format tidak valid"}`;
    } else {
      const d = parsed.data;
      const start = new Date(d.startDate);
      const end = new Date(d.endDate);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        error = "Format tanggal mulai/selesai tidak valid.";
      } else if (end < start) {
        error = "Tanggal selesai lebih awal dari tanggal mulai.";
      } else if (d.budgetDisbursed > d.budgetAllocated) {
        error = "Dana cair melebihi pagu anggaran.";
      }
    }

    const ok = !error;
    if (ok) validCount += 1;
    else invalidCount += 1;

    if (previewRows.length < PREVIEW_ROW_LIMIT || !ok) {
      if (previewRows.length < PREVIEW_ROW_LIMIT) {
        previewRows.push({
          rowNumber: index + 1,
          code: String(raw.code ?? `#${index + 1}`),
          title: String(raw.title ?? "(Tanpa judul)"),
          budgetAllocated: parsed.success ? parsed.data.budgetAllocated : null,
          ok,
          error,
        });
      }
    }
  }

  return { validCount, invalidCount, previewRows };
}

async function readSource(file: File): Promise<Source> {
  const text = await file.text();
  if (file.name.toLowerCase().endsWith(".json")) {
    const rows: unknown = JSON.parse(text);
    if (!Array.isArray(rows))
      throw new Error("Berkas JSON harus berisi daftar program.");
    const validation = validateRows(rows);
    return {
      name: file.name,
      rowCount: rows.length,
      ...validation,
      payload: { rows },
    };
  }
  const { data } = Papa.parse<Record<string, unknown>>(text, {
    header: true,
    skipEmptyLines: true,
  });
  const validation = validateRows(data);
  return {
    name: file.name,
    rowCount: data.length,
    ...validation,
    payload: { csv: text },
  };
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
              disabled={
                !source ||
                source.rowCount === 0 ||
                source.rowCount > MAX_IMPORT_ROWS ||
                source.invalidCount > 0 ||
                busy
              }
              className="w-full rounded-[14px] py-4 text-[17px] font-bold"
            >
              {busy
                ? "Memindai..."
                : `Pindai dan impor ${source?.validCount ?? 0} program`}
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
                        <p className="text-[15px] font-medium tabular-nums text-teks-redup">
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
            ) : source ? (
              <>
                <div className="flex flex-wrap items-center gap-2 text-[15px] font-semibold tabular-nums">
                  <span className="rounded-lg bg-biru-muda px-3 py-1.5 text-biru-utama">
                    {source.validCount} baris valid
                  </span>
                  {source.invalidCount > 0 && (
                    <span className="rounded-lg bg-anomali-latar px-3 py-1.5 text-bata">
                      {source.invalidCount} baris perlu diperbaiki
                    </span>
                  )}
                  {source.rowCount > MAX_IMPORT_ROWS && (
                    <span className="rounded-lg bg-anomali-latar px-3 py-1.5 text-bata">
                      Melebihi batas {MAX_IMPORT_ROWS} baris
                    </span>
                  )}
                </div>
                <ul className="flex flex-col gap-2.5">
                  {source.previewRows.map((row) => (
                    <li
                      key={`${row.rowNumber}-${row.code}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-garis bg-latar px-4 py-3"
                    >
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <p className="truncate text-[15px] font-bold text-biru-tua">
                          Baris {row.rowNumber}: {row.code} - {row.title}
                        </p>
                        <p
                          className={
                            row.ok
                              ? "text-sm tabular-nums text-teks-redup"
                              : "text-sm font-medium text-bata"
                          }
                        >
                          {row.ok
                            ? row.budgetAllocated !== null
                              ? `Pagu ${formatRupiahShort(row.budgetAllocated)}, skema valid`
                              : "Skema valid"
                            : row.error}
                        </p>
                      </div>
                      <Pill tone={row.ok ? "outline-utama" : "bata"}>
                        {row.ok ? "Valid" : "Gagal"}
                      </Pill>
                    </li>
                  ))}
                </ul>
                {source.rowCount > PREVIEW_ROW_LIMIT && (
                  <p className="text-sm text-teks-redup">
                    Menampilkan {PREVIEW_ROW_LIMIT} baris pertama dari{" "}
                    {source.rowCount} baris.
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
