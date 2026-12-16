import Link from "next/link";

export function DatasetBar() {
  return (
    <div className="page-x hidden items-center justify-between gap-4 bg-biru-tua py-1.5 lg:flex text-xs text-white print:hidden">
      <p className="flex items-center gap-2">
        <span
          aria-hidden
          className="size-1.5 shrink-0 rounded-full bg-kunyit"
        />
        <span>
          <strong className="font-bold">Dataset Simulasi:</strong> data dan foto
          di halaman ini contoh untuk lomba, bukan data resmi pemerintah.
        </span>
      </p>
      <Link
        href="/panduan"
        className="hidden shrink-0 font-semibold hover:underline sm:block"
      >
        Bantuan
      </Link>
    </div>
  );
}

export function DatasetStrip() {
  return (
    <p className="page-x flex items-start gap-2.5 bg-kunyit/35 py-2.5 text-[13px] leading-snug text-biru-tua lg:hidden print:hidden">
      <span
        aria-hidden
        className="mt-1.5 size-2 shrink-0 rounded-full bg-kunyit"
      />
      <span>
        Dataset Simulasi · angka dan foto adalah contoh, bukan data resmi
      </span>
    </p>
  );
}
