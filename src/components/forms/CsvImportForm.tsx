"use client";

import { useRef, useState, type ChangeEvent } from "react";
import {
  CheckCircle,
  DownloadSimple,
  FileCsv,
  Trash,
  UploadSimple,
  WarningCircle,
} from "@phosphor-icons/react";
import { VerificationStatusBadge } from "@/components/governance/StatusBadge";
import {
  detectImportFormat,
  parseProgramImportContent,
  type CsvImportParseResult,
  type CsvImportRowInput,
} from "@/lib/csv-import";
import { formatPercent, formatRupiah } from "@/lib/format";

export interface CsvImportSubmitResult {
  importedCount: number;
  message?: string;
}

interface CsvImportFormProps {
  onImportValidRows?: (rows: CsvImportRowInput[]) => Promise<CsvImportSubmitResult>;
}

export function CsvImportForm({ onImportValidRows }: CsvImportFormProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [fileName, setFileName] = useState<string | null>(null);
  const [parseResult, setParseResult] = useState<CsvImportParseResult | null>(null);
  const [isLoadingFile, setIsLoadingFile] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitNotice, setSubmitNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  function processRawContent(nextFileName: string, content: string) {
    const format = detectImportFormat(nextFileName, content);
    const result = parseProgramImportContent(content, format);
    setFileName(nextFileName);
    setParseResult(result);
    setSubmitNotice(null);
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    setIsLoadingFile(true);
    setSubmitNotice(null);
    try {
      const content = await selectedFile.text();
      processRawContent(selectedFile.name, content);
    } catch {
      setFileName(selectedFile.name);
      setParseResult({
        format: "csv",
        rows: [],
        validRows: [],
        invalidCount: 0,
        flaggedCount: 0,
        fatalError: "Berkas tidak dapat dibaca oleh browser. Pastikan berkas tidak rusak.",
      });
    } finally {
      setIsLoadingFile(false);
    }
  }

  async function handleLoadSampleCsv() {
    setIsLoadingFile(true);
    setSubmitNotice(null);
    try {
      const response = await fetch("/samples/program-impor-demo.csv");
      if (!response.ok) {
        throw new Error(`Status ${response.status}`);
      }
      const content = await response.text();
      processRawContent("program-impor-demo.csv", content);
    } catch {
      setFileName("program-impor-demo.csv");
      setParseResult({
        format: "csv",
        rows: [],
        validRows: [],
        invalidCount: 0,
        flaggedCount: 0,
        fatalError:
          "Gagal memuat contoh CSV demo dari /samples/program-impor-demo.csv. Coba unggah berkas manual.",
      });
    } finally {
      setIsLoadingFile(false);
    }
  }

  function handleReset() {
    setFileName(null);
    setParseResult(null);
    setSubmitNotice(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleSubmitValidRows() {
    if (!onImportValidRows || !parseResult || parseResult.validRows.length === 0) return;

    setIsSubmitting(true);
    setSubmitNotice(null);
    try {
      const result = await onImportValidRows(parseResult.validRows);
      setSubmitNotice({
        kind: "success",
        text:
          result.message ??
          `${result.importedCount} program valid berhasil dikirim dan dipindai oleh server.`,
      });
    } catch (error) {
      setSubmitNotice({
        kind: "error",
        text:
          error instanceof Error
            ? error.message
            : "Gagal mengirim hasil impor ke server. Periksa koneksi lalu coba lagi.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="csv-import-heading"
      className="rounded-xl border border-slate-200 bg-white p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="csv-import-heading" className="text-lg font-semibold text-slate-900">
            Impor Data Massal & Pra-Pemindaian Auditor (CSV / JSON)
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Validasi struktur kolom dengan Zod dan lihat skor awal Reality Gap Engine sebelum data
            disimpan ke antrean audit.
          </p>
        </div>

        <a
          href="/samples/program-impor-demo.csv"
          download="program-impor-demo.csv"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
        >
          <DownloadSimple size={16} weight="bold" aria-hidden="true" />
          <span>Unduh Contoh CSV</span>
        </a>
      </div>

      <div className="mt-5 flex flex-wrap items-end gap-3">
        <div className="min-w-[240px] flex-1">
          <label htmlFor="csv-import-file" className="block text-sm font-medium text-slate-800">
            Pilih Berkas Program (.csv atau .json)
          </label>
          <input
            ref={fileInputRef}
            id="csv-import-file"
            type="file"
            accept=".csv,.json,text/csv,application/json"
            onChange={(event) => void handleFileChange(event)}
            className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-800"
          />
        </div>

        <button
          type="button"
          disabled={isLoadingFile}
          onClick={() => void handleLoadSampleCsv()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-teal-700 bg-teal-50 px-4 py-2 text-sm font-medium text-teal-900 hover:bg-teal-100 disabled:opacity-60"
        >
          <FileCsv size={18} weight="bold" aria-hidden="true" />
          <span>Muat Contoh CSV Demo</span>
        </button>

        {parseResult ? (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Trash size={16} weight="regular" aria-hidden="true" />
            <span>Bersihkan</span>
          </button>
        ) : null}
      </div>

      {isLoadingFile ? (
        <div
          role="status"
          className="mt-5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-700"
        >
          Sedang membaca dan memvalidasi baris berkas impor...
        </div>
      ) : !parseResult ? (
        <div className="mt-5 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">
          <p className="font-medium text-slate-800">Belum ada berkas impor yang dipratinjau.</p>
          <p className="mt-1">
            Unggah berkas CSV/JSON sesuai kolom standar (<code>code</code>, <code>agencyName</code>,{" "}
            <code>title</code>, <code>programType</code>, <code>budgetAllocated</code>,{" "}
            <code>budgetDisbursed</code>, <code>officialProgressPct</code>,{" "}
            <code>unitCostBenchmark</code>) atau klik <strong>Muat Contoh CSV Demo</strong> untuk
            langsung menguji pemindaian otomatis.
          </p>
        </div>
      ) : parseResult.fatalError ? (
        <div
          role="alert"
          className="mt-5 flex items-start justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
        >
          <div className="flex items-start gap-2">
            <WarningCircle size={18} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-medium">Gagal memproses {fileName ?? "berkas"}</p>
              <p className="mt-0.5">{parseResult.fatalError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleLoadSampleCsv()}
            className="shrink-0 font-medium underline underline-offset-4"
          >
            Pakai Contoh CSV
          </button>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-xs font-medium text-slate-600">Berkas Aktif</p>
              <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                {fileName} ({parseResult.format.toUpperCase()})
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-xs font-medium text-slate-600">Total / Valid</p>
              <p className="mt-1 text-base font-semibold text-slate-900 tabular-nums">
                {parseResult.validRows.length} / {parseResult.rows.length} baris
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-xs font-medium text-slate-600">Gagal Validasi Zod</p>
              <p className="mt-1 text-base font-semibold text-slate-900 tabular-nums">
                {parseResult.invalidCount} baris
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-xs font-medium text-slate-600">Terindikasi Perlu Audit</p>
              <p className="mt-1 text-base font-semibold text-rose-800 tabular-nums">
                {parseResult.flaggedCount} program
              </p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="min-w-full border-collapse text-left text-sm">
              <thead className="bg-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-700">
                <tr>
                  <th className="px-3.5 py-3">Baris</th>
                  <th className="px-3.5 py-3">Kode & Program</th>
                  <th className="px-3.5 py-3">Pagu & Cair</th>
                  <th className="px-3.5 py-3">Pra-Deteksi Reality Gap</th>
                  <th className="px-3.5 py-3">Validasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {parseResult.rows.map((row) => (
                  <tr key={`${row.rowNumber}-${row.rawCode}`} className="align-top">
                    <td className="px-3.5 py-3 font-medium text-slate-700 tabular-nums">
                      #{row.rowNumber}
                    </td>
                    <td className="px-3.5 py-3">
                      <p className="font-semibold text-slate-900 tabular-nums">{row.rawCode}</p>
                      <p className="text-slate-700">{row.rawTitle}</p>
                      {row.data ? (
                        <p className="mt-0.5 text-xs text-slate-500">{row.data.agencyName}</p>
                      ) : null}
                    </td>
                    <td className="px-3.5 py-3 text-slate-800 tabular-nums">
                      {row.data && row.disbursementPct !== null ? (
                        <div>
                          <p className="font-medium">{formatRupiah(row.data.budgetAllocated)}</p>
                          <p className="text-xs text-slate-600">
                            Cair {formatPercent(row.disbursementPct)} • Fisik{" "}
                            {formatPercent(row.data.officialProgressPct, 0)}
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Tidak tersedia</span>
                      )}
                    </td>
                    <td className="px-3.5 py-3">
                      {row.gapPreview ? (
                        <div className="space-y-1.5">
                          <VerificationStatusBadge
                            status={row.gapPreview.status}
                            score={row.gapPreview.score}
                          />
                          {row.gapPreview.alerts.length > 0 ? (
                            <ul className="space-y-0.5 text-xs text-slate-600">
                              {row.gapPreview.alerts.map((alert) => (
                                <li key={alert.ruleCode}>
                                  <span className="font-medium text-slate-800">
                                    {alert.ruleCode}:
                                  </span>{" "}
                                  {alert.explanation}
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-xs text-slate-600">
                              Tidak ada anomali pada pemeriksaan awal.
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Menunggu data valid</span>
                      )}
                    </td>
                    <td className="px-3.5 py-3">
                      {row.isValid ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-900">
                          <CheckCircle size={14} weight="bold" aria-hidden="true" />
                          <span>Valid</span>
                        </span>
                      ) : (
                        <div className="space-y-1">
                          <span className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-900">
                            <WarningCircle size={14} weight="bold" aria-hidden="true" />
                            <span>Gagal</span>
                          </span>
                          <ul className="list-disc pl-4 text-xs text-rose-800">
                            {row.errors.map((issue) => (
                              <li key={issue}>{issue}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {submitNotice ? (
            <div
              role={submitNotice.kind === "error" ? "alert" : "status"}
              className={`rounded-lg border px-4 py-3 text-sm ${
                submitNotice.kind === "error"
                  ? "border-rose-200 bg-rose-50 text-rose-900"
                  : "border-emerald-200 bg-emerald-50 text-emerald-900"
              }`}
            >
              {submitNotice.text}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {onImportValidRows ? (
              <button
                type="button"
                disabled={isSubmitting || parseResult.validRows.length === 0}
                onClick={() => void handleSubmitValidRows()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-900 disabled:opacity-60"
              >
                <UploadSimple size={18} weight="bold" aria-hidden="true" />
                <span>
                  {isSubmitting
                    ? "Mengirim Data ke Server..."
                    : `Impor ${parseResult.validRows.length} Program Valid`}
                </span>
              </button>
            ) : (
              <p className="text-xs text-slate-600">
                Pratinjau validasi Zod dan pra-pemindaian Reality Gap aktif. Pengiriman ke server
                akan terhubung saat endpoint <code>/api/import</code> tersedia.
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
