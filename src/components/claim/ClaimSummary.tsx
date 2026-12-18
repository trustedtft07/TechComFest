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
    <aside className="flex flex-col gap-5 rounded-tl-[48px] rounded-tr-[30px] rounded-b-[30px] bg-biru-tua p-6 text-white sm:rounded-tl-[110px] sm:p-[34px] xl:sticky xl:top-28 xl:w-[430px] xl:shrink-0 xl:self-start">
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
  );
}

export function ClaimHelp() {
  return (
    <div className="flex flex-col justify-between gap-5 rounded-[28px] border-[1.5px] border-garis-tegas bg-white p-6 sm:p-8 lg:flex-row lg:items-center">
      <div className="flex max-w-[680px] flex-col gap-2">
        <SectionLabel>Butuh bantuan?</SectionLabel>
        <h3 className="font-serif text-[24px] leading-[1.2] font-bold text-biru-tua sm:text-[26px]">
          Kupon tidak terbaca atau tidak cocok?
        </h3>
        <p className="text-base leading-normal text-teks-redup">
          Kalau kamera tidak bisa memindai, ketik kode yang tercetak di paketmu
          pada jalur input manual di atas.
        </p>
      </div>
      <a
        href="#kode-manual"
        className="inline-flex min-h-11 w-fit shrink-0 items-center rounded-[14px] border-2 border-biru-utama px-6 py-3 text-base font-bold text-biru-utama hover:bg-biru-muda/40"
      >
        Ketik kode manual
      </a>
    </div>
  );
}
