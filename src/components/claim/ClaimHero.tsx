import Image from "next/image";
import { ShieldCheck } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/Button";
import { CountUp } from "@/components/ui/CountUp";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { cleanDisplayName, formatRupiah } from "@/lib/format";

type SampleCoupon = {
  programTitle: string;
  claimCode: string;
  recipientMasked: string;
  regionSubarea: string;
  unitValue: number;
};

type ClaimHeroProps = {
  monitoredPackages: number;
  sampleCoupon?: SampleCoupon | null;
};

export function ClaimHero({ monitoredPackages, sampleCoupon }: ClaimHeroProps) {
  const couponTitle = sampleCoupon?.programTitle
    ? cleanDisplayName(sampleCoupon.programTitle)
    : "Paket Bantuan Pangan";
  const couponCode = sampleCoupon?.claimCode ?? "SKD-CONTOH";
  const couponRows = [
    ["Penerima", sampleCoupon?.recipientMasked ?? "Penerima terdaftar"],
    ["Wilayah", sampleCoupon?.regionSubarea ?? "Desa sasaran"],
    [
      "Nilai paket",
      sampleCoupon && sampleCoupon.unitValue > 0
        ? formatRupiah(sampleCoupon.unitValue)
        : "Sesuai pagu",
    ],
  ] as const;

  return (
    <section className="relative overflow-hidden bg-latar">
      <Image
        src="/images/peta-indonesia.svg"
        alt=""
        fill
        sizes="100vw"
        className="pointer-events-none object-cover opacity-55"
        priority
      />
      <div className="page-x relative flex flex-col xl:min-h-[720px] xl:justify-center">
        <div className="animate-fade-up flex max-w-[560px] flex-col items-start gap-[18px] py-14 sm:py-20 xl:gap-[22px] xl:py-16">
          <SectionLabel>Klaim bantuan</SectionLabel>
          <h1 className="font-serif text-[30px] leading-[1.16] font-bold text-biru-tua sm:text-[54px]">
            Paket sudah di tanganmu? Cocokkan dengan kuponnya.
          </h1>
          <p className="text-[17px] leading-normal text-teks-redup sm:text-[19px]">
            Pindai kode QR di kupon, lalu cek apakah isi paket sama dengan
            daftar. Hasilnya langsung masuk ke pantauan desamu.
          </p>
          <div className="flex w-full flex-col gap-3 pt-1.5 sm:w-auto sm:flex-row">
            <Button
              href="#pindai-qr"
              className="w-full justify-center gap-2.5 px-[26px] py-4 text-[17px] sm:w-auto"
            >
              <Image
                src="/images/klaim/ikon-qr.svg"
                alt=""
                width={22}
                height={22}
              />
              Pindai kupon QR
            </Button>
            <Button
              href="#kode-manual"
              variant="outline"
              className="w-full justify-center border-[1.5px] bg-white px-[26px] py-4 text-[17px] sm:w-auto"
            >
              Ketik kode manual
            </Button>
          </div>
          <p className="flex items-center gap-2 pt-2 text-base font-medium text-teks">
            <ShieldCheck
              size={20}
              weight="bold"
              className="shrink-0 text-biru-utama"
              aria-hidden="true"
            />
            NIK dan alamat rumah tidak pernah ditampilkan ke publik.
          </p>
        </div>
      </div>

      <div
        aria-hidden
        className="absolute top-0 right-0 hidden h-full w-[max(680px,calc(50vw-1rem))] rounded-tl-[240px] bg-biru-tua xl:block"
      >
        <Image
          src="/images/klaim/lingkaran-besar.svg"
          alt=""
          width={440}
          height={440}
          className="absolute -top-40 left-[320px] max-w-none"
        />
        <Image
          src="/images/klaim/lingkaran-kecil.svg"
          alt=""
          width={300}
          height={300}
          className="absolute top-[450px] left-10 max-w-none"
        />
        <span className="absolute top-[96px] left-[556px] size-2.5 rounded-full bg-kunyit" />
        <span className="absolute top-[560px] left-[590px] size-3.5 rounded-full bg-kunyit" />

        <div
          style={{ animationDelay: "100ms" }}
          className="animate-pop absolute top-[64px] left-[84px] h-[560px] w-[420px] rotate-3"
        >
          <Image
            src="/images/klaim/badan-kupon.svg"
            alt=""
            width={420}
            height={560}
            className="absolute inset-0 max-w-none"
          />
          <div className="absolute inset-x-0 top-0 flex h-[370px] flex-col gap-3.5 px-8 pt-8">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold tracking-[1.4px] text-teks-redup">
                KUPON BANTUAN
              </span>
              <span className="rounded-[20px] border-[1.5px] border-garis-tegas px-3 py-[5px] text-sm font-semibold text-teks-redup">
                Belum diklaim
              </span>
            </div>
            <p className="line-clamp-2 font-serif text-[22px] leading-[1.2] font-bold text-biru-tua">
              {couponTitle}
            </p>
            <div className="flex flex-col gap-1.5">
              <span className="text-3xl font-extrabold tracking-[0.72px] tabular-nums text-biru-utama">
                {couponCode}
              </span>
              <span className="h-1.5 w-[72px] rounded-[3px] bg-kunyit" />
            </div>
            <dl className="flex flex-col pt-1.5">
              {couponRows.map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-3 border-t border-garis py-2.5"
                >
                  <dt className="shrink-0 text-[15px] font-medium text-teks-redup">
                    {label}
                  </dt>
                  <dd className="truncate text-[17px] font-bold tabular-nums text-teks">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <Image
            src="/images/klaim/garis-sobek.svg"
            alt=""
            width={356}
            height={2}
            className="absolute top-[386px] left-8 max-w-none"
          />
          <Image
            src="/images/klaim/kode-qr.svg"
            alt=""
            width={126}
            height={126}
            className="absolute top-[410px] left-8 max-w-none"
          />
          <div className="absolute top-[416px] left-[180px] flex w-[200px] flex-col gap-1.5">
            <p className="font-serif text-[21px] leading-[1.15] font-bold text-biru-tua">
              Pindai untuk konfirmasi
            </p>
            <p className="text-[15px] leading-[1.4] text-teks-redup">
              Kupon berlaku sekali. Simpan sampai isi paketmu selesai dicek.
            </p>
          </div>
        </div>

        <div
          style={{ animationDelay: "220ms" }}
          className="animate-pop absolute top-[330px] left-[510px] flex size-[136px] flex-col items-center justify-center rounded-full bg-kunyit text-biru-tua"
        >
          <span className="text-[46px] leading-normal font-extrabold tabular-nums">
            <CountUp value={monitoredPackages} />
          </span>
          <span className="text-sm font-semibold">paket dipantau</span>
        </div>
      </div>
    </section>
  );
}
