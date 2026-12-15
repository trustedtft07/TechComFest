"use client";

import { Button } from "@/components/ui/Button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="page-x flex flex-col items-start gap-5 py-24">
      <h1 className="font-serif text-4xl font-bold text-biru-tua">Data belum bisa dimuat</h1>
      <p className="max-w-[560px] text-[17px] text-teks-redup">
        Server data sedang tidak merespons. Periksa koneksimu lalu coba muat ulang.
      </p>
      <div className="flex gap-3">
        <Button onClick={reset}>Coba lagi</Button>
        <Button href="/" variant="outline">
          Ke beranda
        </Button>
      </div>
    </section>
  );
}
