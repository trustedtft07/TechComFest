"use client";

import Image from "next/image";
import { ImageBroken } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { DeviceIssue } from "@/components/ui/DeviceIssue";

type PhotoDropzoneProps = {
  id: string;
  title: string;
  hint: string;
  onChange: (file: File | null) => void;
};

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_RAW_MB = 15;
const BYTES_PER_MB = 1024 * 1024;

type Selection = { name: string; url: string };

function isRejected(file: File): boolean {
  return (
    !ACCEPTED_TYPES.includes(file.type) || file.size > MAX_RAW_MB * BYTES_PER_MB
  );
}

export function PhotoDropzone({
  id,
  title,
  hint,
  onChange,
}: PhotoDropzoneProps) {
  const [selection, setSelection] = useState<Selection | null>(null);
  const [rejected, setRejected] = useState<File | null>(null);
  const previewUrl = selection?.url;

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function select(file: File | null) {
    if (file && isRejected(file)) {
      setRejected(file);
      setSelection(null);
      onChange(null);
      return;
    }
    setRejected(null);
    setSelection(
      file ? { name: file.name, url: URL.createObjectURL(file) } : null,
    );
    onChange(file);
  }

  return (
    <>
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(event) => select(event.target.files?.[0] ?? null)}
        className="peer sr-only"
      />
      <label
        htmlFor={id}
        className="flex cursor-pointer items-center gap-3.5 rounded-2xl border-2 border-dashed border-biru-utama px-5 py-[18px] peer-focus-visible:ring-2 peer-focus-visible:ring-biru-utama peer-focus-visible:ring-offset-2"
      >
        {selection ? (
          // eslint-disable-next-line @next/next/no-img-element -- pratinjau berkas lokal, bukan aset statis
          <img
            src={selection.url}
            alt="Pratinjau foto"
            className="size-14 shrink-0 rounded-lg object-cover"
          />
        ) : (
          <Image
            src="/images/panel/ikon-foto.svg"
            alt=""
            width={28}
            height={28}
            className="shrink-0"
          />
        )}
        <span className="flex min-w-0 flex-col gap-0.5">
          <span
            className={
              selection
                ? "truncate text-[17px] leading-normal font-bold text-biru-utama"
                : "text-[17px] leading-snug font-bold text-biru-utama"
            }
          >
            {selection ? selection.name : title}
          </span>
          <span className="text-[15px] leading-normal text-teks-redup">
            {selection ? "Klik untuk mengganti foto." : hint}
          </span>
        </span>
      </label>
      {rejected && (
        <DeviceIssue
          icon={<ImageBroken size={40} weight="regular" aria-hidden="true" />}
          title="Foto belum bisa dipakai"
          text="Dua hal ini perlu diperbaiki sebelum foto dikirim sebagai bukti."
          checks={[
            {
              ok: ACCEPTED_TYPES.includes(rejected.type),
              title: "Format JPG, PNG, atau WebP",
              text: rejected.type
                ? `Berkas ${rejected.name} berformat ${rejected.type.replace("image/", "").toUpperCase() || "tidak dikenal"}.`
                : `Berkas ${rejected.name} tidak dikenali sebagai foto.`,
            },
            {
              ok: rejected.size <= MAX_RAW_MB * BYTES_PER_MB,
              title: `Ukuran maksimal ${MAX_RAW_MB} MB`,
              text: `Foto ${(rejected.size / BYTES_PER_MB).toFixed(1)} MB. Kompres atau ambil ulang.`,
            },
          ]}
        >
          <label
            htmlFor={id}
            className="flex min-h-12 cursor-pointer items-center justify-center rounded-xl bg-biru-utama px-5 font-bold text-white"
          >
            Pilih foto lain
          </label>
        </DeviceIssue>
      )}
    </>
  );
}
