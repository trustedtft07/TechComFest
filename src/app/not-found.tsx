import { FileText, MagnifyingGlass } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import { Button } from "@/components/ui/Button";
import { SectionLabel } from "@/components/ui/SectionLabel";

export const metadata: Metadata = { title: "Halaman tidak ditemukan" };

export default function NotFoundPage() {
  return (
    <>
      <section className="page-x flex flex-col items-center gap-4 bg-latar py-10 text-center lg:hidden">
        <span
          aria-hidden
          className="font-serif text-[96px] leading-none font-bold text-biru-utama"
        >
          404
        </span>
        <span className="animate-pop flex size-24 items-center justify-center rounded-full bg-biru-muda text-bata">
          <FileText size={44} aria-hidden="true" />
        </span>
        <h1 className="pt-1 font-serif text-[28px] leading-tight font-bold text-biru-tua">
          Halaman tidak ditemukan
        </h1>
        <p className="text-base leading-normal text-teks-redup">
          Tautan yang kamu buka sudah dipindah atau tidak pernah ada. Kode
          program dan dokumen tetap bisa dicari dari Jelajah.
        </p>
        <Button href="/" className="w-full">
          Kembali ke Beranda
        </Button>
        <Button href="/jelajah" variant="outline" className="w-full">
          Jelajahi program
        </Button>
      </section>
      <section className="page-x relative hidden overflow-hidden bg-biru-tua py-20 lg:block lg:py-28">
        <div className="relative flex flex-col items-start justify-between gap-12 lg:flex-row lg:items-center">
          <div className="animate-fade-up flex max-w-[560px] flex-col items-start gap-5">
            <SectionLabel tone="light">Kode 404</SectionLabel>
            <h1 className="font-serif text-[40px] leading-[1.1] font-bold text-white lg:text-[56px]">
              Halaman ini tidak ada di peta.
            </h1>
            <p className="text-lg leading-normal text-white/85">
              Alamat yang kamu buka mungkin salah ketik, sudah dipindah, atau
              programnya sudah ditutup. Dana publik tetap bisa dicek lewat jalur
              lain.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button
                href="/"
                className="bg-kunyit px-6 text-biru-tua hover:bg-kunyit/85"
              >
                Ke Beranda
              </Button>
              <Button href="/jelajah" variant="outline-light" className="px-6">
                Jelajah program
              </Button>
            </div>
            <form
              action="/dokumen"
              role="search"
              className="flex w-full max-w-[420px] items-center gap-3 rounded-xl border border-white/30 bg-white/8 px-4"
            >
              <MagnifyingGlass
                size={18}
                className="text-white/70"
                aria-hidden="true"
              />
              <input
                type="search"
                name="q"
                placeholder="Cari kode atau nama program"
                aria-label="Cari program"
                className="min-h-12 flex-1 bg-transparent text-base text-white placeholder:text-white/65 focus:outline-none"
              />
            </form>
          </div>
          <div className="animate-pop relative flex flex-col items-start gap-4 lg:items-end">
            <span
              aria-hidden
              className="font-serif text-[120px] leading-none font-bold text-kunyit lg:text-[220px]"
            >
              404
            </span>
            <div className="rounded-tl-[28px] rounded-tr-[28px] rounded-br-[28px] rounded-bl-[28px] bg-white p-5 lg:rounded-tr-[90px]">
              <p className="text-[11px] font-bold tracking-[1.2px] text-bata">
                ALAMAT TIDAK DITEMUKAN
              </p>
              <p className="font-serif text-xl font-bold text-biru-tua">
                Cek lagi alamatnya
              </p>
              <p className="text-sm text-teks-redup">
                Atau cari programnya lewat kolom di samping.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
