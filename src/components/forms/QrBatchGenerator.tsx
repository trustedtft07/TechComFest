"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import {
  DownloadSimple,
  Package,
  Printer,
  QrCode,
  WarningCircle,
} from "@phosphor-icons/react";
import {
  createPreviewDistributions,
  renderQrCardsFromDistributions,
  serializeQrBatchToCsv,
  type AidBatchPayload,
  type AidDistributionSeedItem,
  type PrintableQrCard,
} from "@/lib/qr-batch";
import { aidBatchCreateSchema } from "@/lib/validators";
import type { ProgramSummaryDto } from "@/types";

export type QrProgramOption = Pick<
  ProgramSummaryDto,
  "id" | "code" | "title" | "targetSpec" | "regionName"
>;

interface QrBatchGeneratorProps {
  programs: QrProgramOption[];
  defaultProgramId?: string;
  onCreateBatch?: (payload: AidBatchPayload) => Promise<AidDistributionSeedItem[]>;
}

export function QrBatchGenerator({
  programs,
  defaultProgramId,
  onCreateBatch,
}: QrBatchGeneratorProps) {
  const firstProgram =
    programs.find((item) => item.id === defaultProgramId) ?? programs[0] ?? null;

  const [programId, setProgramId] = useState<string>(firstProgram?.id ?? "");
  const [regionSubarea, setRegionSubarea] = useState<string>(
    firstProgram ? `${firstProgram.regionName} - RW 01` : ""
  );
  const [expectedPackageSpec, setExpectedPackageSpec] = useState<string>(
    firstProgram?.targetSpec ?? ""
  );
  const [countInput, setCountInput] = useState<string>("6");
  const [cards, setCards] = useState<PrintableQrCard[]>([]);
  const [isPreviewBatch, setIsPreviewBatch] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedProgram = programs.find((item) => item.id === programId) ?? null;

  function handleProgramChange(nextId: string) {
    setProgramId(nextId);
    const nextProgram = programs.find((item) => item.id === nextId);
    if (!nextProgram) return;
    setRegionSubarea(`${nextProgram.regionName} - RW 01`);
    setExpectedPackageSpec(nextProgram.targetSpec);
    setErrorMessage(null);
  }

  async function generateBatch() {
    setErrorMessage(null);

    const parsed = aidBatchCreateSchema.safeParse({
      programId,
      regionSubarea,
      expectedPackageSpec,
      count: Number(countInput),
    });

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      setErrorMessage(
        firstIssue?.message ?? "Periksa kembali isian wilayah, spesifikasi paket, dan jumlah."
      );
      return;
    }

    const activeProgram = programs.find((item) => item.id === parsed.data.programId);
    if (!activeProgram) {
      setErrorMessage("Program bantuan yang dipilih tidak ditemukan.");
      return;
    }

    setIsGenerating(true);
    try {
      const distributions = onCreateBatch
        ? await onCreateBatch(parsed.data)
        : createPreviewDistributions(activeProgram.code, parsed.data);

      const baseOrigin =
        process.env.NEXT_PUBLIC_APP_URL ||
        (typeof window !== "undefined" ? window.location.origin : "http://localhost:3000");

      const rendered = await renderQrCardsFromDistributions(distributions, baseOrigin);
      setCards(rendered);
      setIsPreviewBatch(!onCreateBatch);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Gagal membuat kartu QR bantuan. Periksa koneksi lalu coba lagi."
      );
    } finally {
      setIsGenerating(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void generateBatch();
  }

  function handleDownloadCsv() {
    if (cards.length === 0) return;
    const csvContent = serializeQrBatchToCsv(cards);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = `batch-qr-${selectedProgram?.code.toLowerCase() ?? "bantuan"}.csv`;
    anchor.click();
    URL.revokeObjectURL(objectUrl);
  }

  if (programs.length === 0) {
    return (
      <section
        aria-labelledby="qr-generator-heading"
        className="rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="flex items-start gap-3">
          <Package size={24} weight="bold" className="mt-0.5 shrink-0 text-slate-600" aria-hidden="true" />
          <div>
            <h2 id="qr-generator-heading" className="text-lg font-semibold text-slate-900">
              Generator Batch Kartu QR Bantuan
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Belum ada program kategori bantuan fisik yang terdaftar untuk instansi aktif.
              Tambahkan program bantuan terlebih dahulu agar kode klaim wilayah bisa diterbitkan.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="qr-generator-heading"
      className="rounded-xl border border-slate-200 bg-white p-6"
    >
      <div className="print:hidden">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="qr-generator-heading" className="text-lg font-semibold text-slate-900">
              Generator Batch Kartu QR Bantuan
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Terbitkan kode klaim unik dan kartu QR per sub-wilayah tanpa mengekspos NIK atau
              identitas pribadi penerima ke portal publik.
            </p>
          </div>
          {!onCreateBatch ? (
            <span className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900">
              Mode Pratinjau Lokal (Dataset Simulasi)
            </span>
          ) : null}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="qr-program-select" className="block text-sm font-medium text-slate-800">
              Program Bantuan Sasaran
            </label>
            <select
              id="qr-program-select"
              value={programId}
              onChange={(event) => handleProgramChange(event.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {programs.map((program) => (
                <option key={program.id} value={program.id}>
                  [{program.code}] {program.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="qr-subarea-input" className="block text-sm font-medium text-slate-800">
              Wilayah Sasaran (Desa / RW / Kelompok)
            </label>
            <input
              id="qr-subarea-input"
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={regionSubarea}
              onChange={(event) => setRegionSubarea(event.target.value)}
              placeholder="Contoh: Desa Karya Baru RT 03 / RW 01"
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
            />
          </div>

          <div>
            <label htmlFor="qr-count-input" className="block text-sm font-medium text-slate-800">
              Jumlah Paket / Kartu (1-200)
            </label>
            <input
              id="qr-count-input"
              type="number"
              required
              min={1}
              max={200}
              value={countInput}
              onChange={(event) => setCountInput(event.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="qr-spec-input" className="block text-sm font-medium text-slate-800">
              Standar Isi Paket Bantuan
            </label>
            <input
              id="qr-spec-input"
              type="text"
              required
              minLength={3}
              maxLength={300}
              value={expectedPackageSpec}
              onChange={(event) => setExpectedPackageSpec(event.target.value)}
              placeholder="Contoh: Beras 10 kg, minyak goreng 2 L, dan telur 1 kg"
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
            />
          </div>

          {errorMessage ? (
            <div
              role="alert"
              className="sm:col-span-2 flex items-start justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
            >
              <div className="flex items-start gap-2">
                <WarningCircle size={18} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => void generateBatch()}
                className="shrink-0 font-medium underline underline-offset-4"
              >
                Coba lagi
              </button>
            </div>
          ) : null}

          <div className="sm:col-span-2 flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={isGenerating}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-900 disabled:opacity-60"
            >
              <QrCode size={18} weight="bold" aria-hidden="true" />
              <span>{isGenerating ? "Membuat Kartu QR..." : "Buat Batch Kartu QR"}</span>
            </button>

            {cards.length > 0 ? (
              <>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
                >
                  <Printer size={18} weight="regular" aria-hidden="true" />
                  <span>Cetak Kartu QR</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
                >
                  <DownloadSimple size={18} weight="regular" aria-hidden="true" />
                  <span>Unduh Daftar Kode (CSV)</span>
                </button>
              </>
            ) : null}
          </div>
        </form>
      </div>

      {isGenerating ? (
        <div
          role="status"
          className="mt-6 rounded-lg border border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-700"
        >
          Sedang menyusun kode klaim unik dan merender gambar QR siap cetak...
        </div>
      ) : cards.length === 0 ? (
        <div className="mt-6 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-sm text-slate-600">
          Belum ada kartu QR yang diterbitkan pada sesi ini. Isi wilayah sasaran dan jumlah paket di
          atas, lalu klik <strong>Buat Batch Kartu QR</strong>.
        </div>
      ) : (
        <div className="mt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 print:mb-4">
            <p className="text-sm font-medium text-slate-800">
              Terbentuk <span className="tabular-nums font-semibold">{cards.length}</span> kartu QR
              untuk{" "}
              <span className="font-semibold">
                {selectedProgram?.title ?? "Program Bantuan"}
              </span>
            </p>
            {isPreviewBatch ? (
              <p className="text-xs text-slate-600 print:hidden">
                Pratinjau lokal: penyimpanannya akan terhubung ke endpoint /api/aid saat tersedia.
              </p>
            ) : null}
          </div>

          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-2">
            {cards.map((card) => (
              <li
                key={card.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 print:break-inside-avoid print:bg-white"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-600">{card.regionSubarea}</p>
                    <p className="mt-0.5 text-base font-semibold tracking-wide text-slate-900 tabular-nums">
                      {card.claimCode}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">{card.recipientMasked}</p>
                  </div>
                  <Image
                    src={card.qrDataUrl}
                    alt={`Kode QR klaim ${card.claimCode}`}
                    width={112}
                    height={112}
                    unoptimized
                    className="h-28 w-28 shrink-0 rounded-md border border-slate-200 bg-white p-1"
                  />
                </div>

                <div className="mt-3 border-t border-slate-200 pt-2.5">
                  <p className="text-xs text-slate-700">
                    <span className="font-medium text-slate-900">Standar Isi:</span>{" "}
                    {card.expectedPackageSpec}
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-2 print:hidden">
                    <a
                      href={card.qrDataUrl}
                      download={`qr-${card.claimCode}.png`}
                      className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-teal-800 underline underline-offset-4"
                    >
                      <DownloadSimple size={14} weight="bold" aria-hidden="true" />
                      <span>Unduh PNG</span>
                    </a>
                    <span className="truncate text-xs text-slate-500">Pindai di /klaim</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
