import { CitizenReportList } from "@/components/program-detail/CitizenReportList";
import { EvidenceTimeline } from "@/components/program-detail/EvidenceTimeline";
import { Button } from "@/components/ui/Button";
import type { ProgramDetailDto } from "@/types";

export function EvidenceSection({ program }: { program: ProgramDetailDto }) {
  const reports = program.citizenVerifications;

  return (
    <section className="page-x flex flex-col gap-7 border-t border-garis pt-14 pb-14 lg:gap-9 lg:pt-24 lg:pb-24">
      <div className="flex max-w-[860px] flex-col gap-1.5">
        <h2 className="font-serif text-[26px] font-bold text-biru-tua sm:text-[32px]">
          Bukti dinas dibanding laporan warga
        </h2>
        <p className="text-base text-teks-redup">
          Setiap pembaruan dinas harus disertai bukti. Kalau tidak sesuai, warga
          bisa melapor dan isi laporannya terbuka untuk dibaca.
        </p>
      </div>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
        <EvidenceTimeline program={program} />
        <div
          id="laporan-warga"
          className="flex flex-1 scroll-mt-28 flex-col gap-1 rounded-[28px] border-[1.5px] border-garis-tegas bg-white p-5 sm:p-7"
        >
          <h3 className="font-serif text-[22px] font-bold text-biru-tua">
            Laporan warga di lokasi
          </h3>
          <p className="text-[15px] text-teks-redup">
            {reports.length > 0
              ? `${reports.length} laporan dari warga sekitar, terverifikasi GPS. Mau melapor sendiri? Pakai form verifikasi di bawah.`
              : "Belum ada laporan warga untuk program ini. Kamu bisa jadi yang pertama lewat form verifikasi di bawah."}
          </p>
          {reports.length > 0 ? (
            <CitizenReportList reports={reports} program={program} />
          ) : (
            <Button href="#verifikasi" className="mt-5 self-start">
              Kirim laporan pertama
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
