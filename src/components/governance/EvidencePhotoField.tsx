"use client";

import Image from "next/image";
import { useRef, useState, type ChangeEvent } from "react";
import { CameraPlus, Trash, WarningCircle } from "@phosphor-icons/react";
import { uploadEvidenceFile } from "@/lib/api-client";

const SAMPLE_PLACEHOLDER_OPTIONS = [
  {
    url: "/placeholders/infra-progress.svg",
    label: "Ilustrasi Progres Konstruksi",
  },
  {
    url: "/placeholders/infra-stalled.svg",
    label: "Ilustrasi Proyek Terhenti",
  },
  {
    url: "/placeholders/infra-decay.svg",
    label: "Ilustrasi Kerusakan Pasca-Serah Terima",
  },
  {
    url: "/placeholders/aid-package.svg",
    label: "Ilustrasi Paket Bantuan",
  },
] as const;

interface EvidencePhotoFieldProps {
  idPrefix: string;
  label: string;
  photoUrl: string;
  photoHash?: string;
  required?: boolean;
  onChange: (next: { photoUrl: string; photoHash?: string }) => void;
}

export function EvidencePhotoField({
  idPrefix,
  label,
  photoUrl,
  photoHash,
  required = false,
  onChange,
}: EvidencePhotoFieldProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setIsUploading(true);
    try {
      const uploaded = await uploadEvidenceFile(file);
      onChange({ photoUrl: uploaded.photoUrl, photoHash: uploaded.photoHash });
    } catch (error) {
      setUploadError(
        error instanceof Error
          ? error.message
          : "Gagal mengunggah foto bukti ke server."
      );
    } finally {
      setIsUploading(false);
    }
  }

  function handleClear() {
    onChange({ photoUrl: "", photoHash: undefined });
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={`${idPrefix}-file`} className="text-sm font-medium text-slate-800">
          {label} {required ? <span className="text-rose-700">*</span> : "(Opsional)"}
        </label>
        {photoUrl ? (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-slate-700 underline underline-offset-4 hover:text-slate-900"
          >
            <Trash size={14} weight="regular" aria-hidden="true" />
            <span>Hapus Foto</span>
          </button>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <input
            ref={fileInputRef}
            id={`${idPrefix}-file`}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={isUploading}
            onChange={(event) => void handleFileSelect(event)}
            className="block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-800"
          />
          <p className="mt-1 text-xs text-slate-500">
            Unggah foto lapangan JPG/PNG/WebP maks 3 MB (otomatis cek duplikasi SHA-256).
          </p>
        </div>

        <div>
          <label htmlFor={`${idPrefix}-sample`} className="block text-xs font-medium text-slate-700">
            Atau Pilih Foto Simulasi Resmi
          </label>
          <select
            id={`${idPrefix}-sample`}
            value={
              SAMPLE_PLACEHOLDER_OPTIONS.some((item) => item.url === photoUrl) ? photoUrl : ""
            }
            onChange={(event) => {
              const selectedUrl = event.target.value;
              if (!selectedUrl) return;
              setUploadError(null);
              onChange({ photoUrl: selectedUrl, photoHash: undefined });
            }}
            className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
          >
            <option value="">Pilih aset placeholder simulasi...</option>
            {SAMPLE_PLACEHOLDER_OPTIONS.map((option) => (
              <option key={option.url} value={option.url}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isUploading ? (
        <div role="status" className="flex items-center gap-2 text-xs font-medium text-teal-800">
          <CameraPlus size={16} weight="bold" aria-hidden="true" />
          <span>Mengunggah dan memvalidasi berkas foto ke server...</span>
        </div>
      ) : null}

      {uploadError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900"
        >
          <WarningCircle size={16} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{uploadError}</span>
        </div>
      ) : null}

      {photoUrl ? (
        <div className="flex flex-wrap items-center gap-3 rounded-md border border-slate-200 bg-white p-3">
          <Image
            src={photoUrl}
            alt="Pratinjau foto bukti dokumentasi"
            width={120}
            height={84}
            unoptimized
            className="h-20 w-28 rounded border border-slate-200 object-cover"
          />
          <div className="min-w-0 flex-1 text-xs">
            <p className="truncate font-medium text-slate-900">{photoUrl}</p>
            {photoHash ? (
              <p className="mt-1 truncate text-slate-500 tabular-nums">SHA-256: {photoHash}</p>
            ) : (
              <p className="mt-1 text-slate-500">Aset simulasi lokal (tanpa unggah biner baru).</p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
