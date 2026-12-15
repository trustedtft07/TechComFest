import { Button } from "@/components/ui/Button";

export default function NotFoundPage() {
  return (
    <section className="page-x flex flex-col items-start gap-5 py-24">
      <h1 className="font-serif text-4xl font-bold text-biru-tua">Halaman tidak ditemukan</h1>
      <p className="max-w-[560px] text-[17px] text-teks-redup">
        Program atau halaman yang kamu cari tidak ada, atau alamatnya sudah berubah.
      </p>
      <Button href="/jelajah">Jelajahi program</Button>
    </section>
  );
}
