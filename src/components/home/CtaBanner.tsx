import Image from "next/image";
import { Button } from "@/components/ui/Button";

export function CtaBanner() {
  return (
    <section className="page-x border-t border-garis/60 pt-14 pb-20 sm:pt-16 sm:pb-24 lg:pt-24 lg:pb-32">
      <div className="relative flex flex-col items-start justify-between gap-8 overflow-hidden rounded-tl-[96px] rounded-tr-[28px] rounded-br-[96px] rounded-bl-[28px] bg-biru-utama px-8 py-16 lg:flex-row lg:items-center lg:px-[72px]">
        <Image
          src="/images/peta-indonesia.svg"
          alt=""
          width={760}
          height={276}
          className="pointer-events-none absolute top-8 left-[560px] hidden max-w-none brightness-0 invert opacity-15 lg:block"
        />
        <div className="relative flex flex-col gap-3 lg:w-[640px]">
          <h2 className="font-serif text-[30px] sm:text-[40px] leading-[1.12] font-bold tracking-[-0.4px] text-white">
            Bantuan yang kamu terima berbeda dari catatan?
          </h2>
          <p className="text-[17px] leading-[1.4] text-biru-muda">
            Pindai QR di paketmu dan laporkan selisihnya. Laporanmu masuk ke
            instansi terkait.
          </p>
        </div>
        <div className="relative flex flex-col gap-3">
          <Button href="/klaim" variant="light">
            Klaim bantuan dengan QR
          </Button>
          <Button
            href="/panduan"
            variant="outline-light"
            className="w-[238px]"
          >
            Lihat panduan
          </Button>
        </div>
      </div>
    </section>
  );
}
