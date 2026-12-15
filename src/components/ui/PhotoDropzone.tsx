"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

type PhotoDropzoneProps = {
  id: string;
  title: string;
  hint: string;
  onChange: (file: File | null) => void;
};

type Selection = { name: string; url: string };

export function PhotoDropzone({ id, title, hint, onChange }: PhotoDropzoneProps) {
  const [selection, setSelection] = useState<Selection | null>(null);
  const previewUrl = selection?.url;

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function select(file: File | null) {
    setSelection(file ? { name: file.name, url: URL.createObjectURL(file) } : null);
    onChange(file);
  }

  return (
    <>
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(event) => select(event.target.files?.[0] ?? null)}
        className="sr-only"
      />
      <label
        htmlFor={id}
        className="flex items-center gap-3.5 rounded-2xl border-2 border-dashed border-biru-utama px-5 py-[18px]"
      >
        {selection ? (
          // eslint-disable-next-line @next/next/no-img-element -- pratinjau berkas lokal, bukan aset statis
          <img src={selection.url} alt="Pratinjau foto" className="size-14 shrink-0 rounded-lg object-cover" />
        ) : (
          <Image src="/images/panel/ikon-foto.svg" alt="" width={28} height={28} className="shrink-0" />
        )}
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-[17px] leading-normal font-bold text-biru-utama">
            {selection ? selection.name : title}
          </span>
          <span className="text-[15px] leading-normal text-teks-redup">
            {selection ? "Klik untuk mengganti foto." : hint}
          </span>
        </span>
      </label>
    </>
  );
}
