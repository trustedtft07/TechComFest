import { SectionLabel } from "@/components/ui/SectionLabel";
import { cn } from "@/lib/cn";
import {
  ITEM_MARK_LABELS,
  type ItemMark,
  type PackageItem,
} from "@/lib/aid-claim";
import type { AidClaimLookupDto } from "@/types";

type ClaimSummaryProps = {
  distribution: AidClaimLookupDto | null;
  items: PackageItem[];
  marks: ItemMark[];
};

export function ClaimSummary({
  distribution,
  items,
  marks,
}: ClaimSummaryProps) {
  const intactCount = marks.filter((mark) => mark === "intact").length;
  const shortCount = items.length - intactCount;

  return (
    <div className="flex flex-col gap-6 xl:sticky xl:top-6 xl:w-[430px] xl:shrink-0">
      <aside className="flex flex-col gap-5 rounded-tl-[110px] rounded-tr-[30px] rounded-b-[30px] bg-biru-tua p-[34px] text-white">
        <p className="text-sm font-bold tracking-[1.4px] opacity-70">
          RINGKASAN KLAIM
        </p>
        {distribution ? (
          <>
            <p className="text-[38px] leading-normal font-extrabold text-kunyit">
              {distribution.claimCode}
            </p>
            <p className="text-[17px] opacity-90">
              {distribution.regionSubarea}
            </p>
            <ul className="flex flex-col">
              {items.map(({ name, standard }, index) => (
                <li
                  key={name}
                  className="flex items-center justify-between border-t-[1.5px] border-biru-indigo pt-[13px] pb-3"
                >
                  <span className="text-[17px]">
                    {`${name} ${standard}`.trim()}
                  </span>
                  <span className="flex items-center gap-2 text-[17px] font-bold">
                    <span
                      className={cn(
                        "size-2.5 rounded-full",
                        marks[index] === "intact"
                          ? "bg-biru-langit"
                          : "bg-bata",
                      )}
                    />
                    {ITEM_MARK_LABELS[marks[index]]}
                  </span>
                </li>
              ))}
            </ul>
            <div className="flex flex-col gap-1 pt-2.5">
              <p className="text-[52px] leading-normal font-extrabold">
                {intactCount} dari {items.length}
              </p>
              <p className="text-[17px] opacity-90">
                barang sesuai standar.
                {shortCount > 0 && ` ${shortCount} barang bermasalah.`}
              </p>
            </div>
          </>
        ) : (
          <p className="text-[19px] leading-normal">
            Pindai kupon atau ketik kodenya. Daftar isi paket dan hasil
            pengecekanmu akan muncul di sini.
          </p>
        )}
        <p className="rounded-2xl bg-biru-indigo px-4 py-3.5 text-base leading-[1.4]">
          Setelah dikirim, skor celah program dihitung ulang dan tampil di
          pantauan.
        </p>
      </aside>
      <section className="flex flex-1 flex-col gap-3.5 rounded-[28px] border-[1.5px] border-garis-tegas bg-white p-8">
        <SectionLabel>Butuh bantuan?</SectionLabel>
        <h2 className="font-serif text-[26px] leading-[1.2] font-bold text-biru-tua">
          Kupon tidak terbaca atau tidak cocok?
        </h2>
        <p className="text-base leading-normal text-teks-redup">
          Kalau kamera tidak bisa memindai, ketik kode yang tercetak di paketmu.
          Kode contoh tersedia di langkah pertama.
        </p>
        <a
          href="#kode-manual"
          className="mt-auto inline-flex w-fit items-center rounded-[14px] border-2 border-biru-utama px-6 py-3 text-base font-bold text-biru-utama"
        >
          Ketik kode manual
        </a>
      </section>
    </div>
  );
}
