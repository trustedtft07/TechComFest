import Image from "next/image";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { cn } from "@/lib/cn";

const CRITERIA = [
  {
    icon: "ikon-grafik-kunyit",
    title: "Realisasi",
    text: "Berapa persen program yang progres fisiknya sesuai dengan dana yang sudah cair. Makin tinggi, makin sesuai.",
    radius: "rounded-[26px]",
  },
  {
    icon: "ikon-peringatan-kunyit",
    title: "Rusak dini",
    text: "Jumlah proyek selesai yang dilaporkan rusak oleh warga di radius lokasi dalam enam bulan setelah serah terima.",
    radius:
      "rounded-tl-[26px] rounded-tr-[56px] rounded-br-[26px] rounded-bl-[26px] lg:rounded-tr-[72px]",
  },
  {
    icon: "ikon-centang-kunyit",
    title: "Klarifikasi",
    text: "Berapa banyak temuan yang sudah dijawab resmi oleh instansi lengkap dengan bukti perbaikan.",
    radius: "rounded-[26px]",
  },
] as const;

export function ScorecardMethod() {
  return (
    <section id="cara-menilai" className="scroll-mt-28 border-t border-garis bg-latar">
      <div className="page-x flex flex-col gap-8 pt-16 pb-20 lg:gap-12 lg:pt-28 lg:pb-32">
        <div className="flex flex-col gap-2.5">
          <SectionLabel>Cara kami menilai</SectionLabel>
          <h2 className="max-w-[700px] font-serif text-[30px] sm:text-[40px] leading-[1.12] font-bold text-biru-tua">
            Tiga hal yang kami hitung untuk tiap instansi
          </h2>
        </div>
        <ol className="grid gap-4 lg:grid-cols-3 lg:gap-6">
          {CRITERIA.map(({ icon, title, text, radius }, index) => (
            <li
              key={title}
              className={cn(
                "lift relative flex flex-col gap-2 border-[1.5px] border-garis-tegas bg-white p-6 hover:border-biru-utama/50 lg:gap-4 lg:p-8 lg:pr-9",
                radius,
              )}
            >
              <div className="contents lg:flex lg:items-center lg:justify-between">
                <span className="hidden size-[60px] items-center justify-center rounded-[18px] bg-kunyit lg:flex">
                  <Image
                    src={`/images/rapor/${icon}.svg`}
                    alt=""
                    width={30}
                    height={30}
                  />
                </span>
                <span
                  aria-hidden
                  className="absolute top-5 right-7 font-serif text-[28px] font-bold text-kunyit lg:static lg:text-[44px] lg:text-[#cfe1e5]"
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>
              <h3 className="pr-12 font-serif text-[22px] font-bold text-biru-tua lg:pr-0 lg:text-[28px]">
                {title}
              </h3>
              <p className="text-[15px] leading-normal text-teks-redup lg:text-[17px]">
                {text}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
