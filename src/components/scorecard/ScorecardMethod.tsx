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
      "rounded-tl-[26px] rounded-tr-[90px] rounded-br-[26px] rounded-bl-[26px]",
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
    <section id="cara-menilai" className="scroll-mt-6 bg-latar">
      <div className="page-x flex flex-col gap-10 pt-[88px] pb-24">
        <div className="flex flex-col gap-2.5">
          <SectionLabel>Cara kami menilai</SectionLabel>
          <h2 className="max-w-[700px] font-serif text-[40px] leading-[1.12] font-bold text-biru-tua">
            Tiga hal yang kami hitung untuk tiap instansi
          </h2>
        </div>
        <ol className="grid gap-6 lg:grid-cols-3">
          {CRITERIA.map(({ icon, title, text, radius }, index) => (
            <li
              key={title}
              className={cn(
                "flex flex-col gap-4 border-[1.5px] border-garis-tegas bg-white p-8",
                radius,
              )}
            >
              <div className="flex items-center justify-between">
                <span className="flex size-[60px] items-center justify-center rounded-[18px] bg-kunyit">
                  <Image
                    src={`/images/rapor/${icon}.svg`}
                    alt=""
                    width={30}
                    height={30}
                  />
                </span>
                <span
                  aria-hidden
                  className="font-serif text-[44px] font-bold text-[#cfe1e5]"
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>
              <h3 className="font-serif text-[28px] font-bold text-biru-tua">
                {title}
              </h3>
              <p className="text-[17px] leading-normal text-teks-redup">
                {text}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
