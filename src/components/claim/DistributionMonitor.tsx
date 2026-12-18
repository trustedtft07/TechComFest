import { SegmentBar } from "@/components/claim/SegmentBar";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { cn } from "@/lib/cn";
import { cleanDisplayName, formatDate } from "@/lib/format";
import { AID_CLAIM_LABELS, CLAIMER_ROLE_LABELS } from "@/lib/labels";
import type { AidDistributionPublicDto, ProgramDetailDto } from "@/types";

const RECENT_LIMIT = 5;

type AreaTally = {
  area: string;
  intact: number;
  incomplete: number;
  pending: number;
};

function tallyByArea(distributions: AidDistributionPublicDto[]): AreaTally[] {
  const tallies = new Map<string, AreaTally>();
  for (const { regionSubarea, claimStatus } of distributions) {
    const tally = tallies.get(regionSubarea) ?? {
      area: regionSubarea,
      intact: 0,
      incomplete: 0,
      pending: 0,
    };
    if (claimStatus === "received_intact") tally.intact += 1;
    else if (claimStatus === "unclaimed") tally.pending += 1;
    else tally.incomplete += 1;
    tallies.set(regionSubarea, tally);
  }
  return [...tallies.values()].sort((a, b) =>
    a.area.localeCompare(b.area, "id"),
  );
}

function Legend({ color, children }: { color: string; children: string }) {
  return (
    <li className="flex items-center gap-2.5 text-base font-medium text-teks">
      <span className={cn("size-3.5 rounded-full", color)} />
      {children}
    </li>
  );
}

export function DistributionMonitor({
  program,
}: {
  program: ProgramDetailDto;
}) {
  const summary = program.aidSummary;
  if (!summary) return null;

  const incomplete = summary.receivedIncompleteCount + summary.notReceivedCount;
  const answered = summary.receivedIntactCount + incomplete;
  const areas = tallyByArea(program.aidDistributions);
  const recent = program.aidDistributions
    .filter(({ claimedAt }) => claimedAt)
    .sort((a, b) => (b.claimedAt ?? "").localeCompare(a.claimedAt ?? ""))
    .slice(0, RECENT_LIMIT);

  return (
    <section
      id="pantauan"
      className="page-x flex scroll-mt-24 flex-col gap-9 border-t border-garis bg-latar py-16 sm:py-24 lg:scroll-mt-28 lg:gap-12 lg:py-32"
    >
      <div className="flex flex-col gap-2.5">
        <SectionLabel>Pantauan penyaluran</SectionLabel>
        <h2 className="font-serif text-[30px] font-bold text-biru-tua sm:text-[40px]">
          {cleanDisplayName(program.title)}: siapa yang sudah menerima?
        </h2>
        <p className="text-[17px] text-teks-redup">
          Setiap konfirmasi warga ikut menghitung skor celah program dari total{" "}
          {summary.totalPackages} paket terpantau.
        </p>
      </div>

      <div className="flex flex-col gap-8 xl:flex-row xl:items-end xl:gap-14">
        <div className="flex flex-col xl:w-[360px]">
          <div className="flex items-end gap-3 tabular-nums">
            <span className="font-serif text-[72px] leading-none font-bold text-biru-tua sm:text-[88px] xl:text-[112px]">
              {summary.receivedIntactCount}
            </span>
            <span className="pb-3 text-xl font-bold text-biru-tua sm:pb-4 sm:text-2xl">
              dari {summary.totalPackages} paket
            </span>
          </div>
          <p className="text-lg text-teks-redup">
            sudah dikonfirmasi utuh oleh penerima
          </p>
        </div>
        <div className="flex max-w-[720px] flex-1 flex-col gap-[18px]">
          <SegmentBar
            intact={summary.receivedIntactCount}
            incomplete={incomplete}
            pending={summary.unclaimedCount}
            heightClass="h-[30px]"
          />
          <ul className="flex flex-wrap gap-x-7 gap-y-2">
            <Legend color="bg-biru-utama">{`${summary.receivedIntactCount} diterima utuh`}</Legend>
            <Legend color="bg-bata">{`${incomplete} isi kurang atau dipotong`}</Legend>
            <Legend color="bg-garis-tegas">{`${summary.unclaimedCount} belum dikonfirmasi`}</Legend>
          </ul>
        </div>
      </div>

      <div className="flex flex-col gap-8 xl:flex-row xl:items-start">
        <div className="flex flex-1 flex-col gap-1.5 rounded-[28px] border-[1.5px] border-garis-tegas bg-white p-8">
          <h3 className="font-serif text-[26px] font-bold text-biru-tua">
            Per wilayah
          </h3>
          <p className="pb-2 text-base text-teks-redup">
            Batang menunjukkan utuh, kurang, dan belum dikonfirmasi.
          </p>
          {areas.map(({ area, intact, incomplete: short, pending }) => (
            <div
              key={area}
              className="flex flex-col gap-3 border-t border-garis py-4 sm:flex-row sm:items-center sm:gap-5"
            >
              <div className="flex flex-col gap-0.5 sm:w-[170px] sm:shrink-0">
                <span className="text-lg font-extrabold text-biru-tua">
                  {area}
                </span>
                <span className="text-[15px] font-medium text-teks-redup">
                  {intact + short + pending} paket
                </span>
              </div>
              <SegmentBar
                intact={intact}
                incomplete={short}
                pending={pending}
                className="w-full sm:w-[240px] sm:shrink-0"
              />
              <p className="text-base font-medium text-teks">{`${intact} utuh, ${short} kurang`}</p>
            </div>
          ))}
        </div>

        {incomplete > 0 && (
          <div className="flex flex-col gap-4 self-start rounded-tl-[28px] rounded-tr-[100px] rounded-b-[28px] border-[1.5px] border-bata bg-anomali-latar p-8 xl:w-[420px] xl:shrink-0">
            <div className="flex items-center gap-3">
              <span className="flex size-8 items-center justify-center rounded-full bg-bata text-[19px] font-extrabold text-white">
                !
              </span>
              <p className="text-[19px] font-bold text-bata">
                Temuan perlu diperiksa
              </p>
            </div>
            <p className="text-[64px] leading-normal font-extrabold tabular-nums text-bata">
              {Math.round(summary.tamperedRatePct)}%
            </p>
            <p className="text-[17px] leading-[1.45] text-teks">
              konfirmasi ({incomplete} dari {answered}) melaporkan isi paket tidak
              utuh. Program ditandai untuk pemeriksaan dinas dan auditor.
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-col rounded-[28px] border-[1.5px] border-garis-tegas bg-white px-6 pt-8 pb-3 sm:px-9">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
          <h3 className="font-serif text-[26px] font-bold text-biru-tua">
            Konfirmasi terbaru
          </h3>
          <p className="text-[15px] font-medium text-teks-redup">
            Nama penerima tidak ditampilkan
          </p>
        </div>
        {recent.length === 0 && (
          <p className="border-t border-garis py-6 text-[17px] text-teks-redup">
            Belum ada konfirmasi yang masuk.
          </p>
        )}
        {recent.map(
          ({
            id,
            claimCode,
            regionSubarea,
            claimedByRole,
            claimStatus,
            claimedAt,
          }) => (
            <div
              key={id}
              className="flex flex-col gap-2 border-t border-garis py-[18px] lg:flex-row lg:items-center lg:gap-0"
            >
              <span className="text-[19px] font-extrabold text-teks lg:w-[230px]">
                {claimCode}
              </span>
              <span className="text-[17px] font-medium text-teks lg:w-[260px]">
                {regionSubarea}
              </span>
              <span className="text-[17px] font-medium text-teks-redup lg:w-[240px]">
                {claimedByRole
                  ? CLAIMER_ROLE_LABELS[claimedByRole]
                  : "Belum ada"}
              </span>
              <span className="lg:flex-1">
                <span
                  className={cn(
                    "inline-flex h-[38px] w-[152px] items-center justify-center rounded-[20px] text-[15px] font-bold text-white",
                    claimStatus === "received_intact"
                      ? "bg-biru-utama"
                      : "bg-bata",
                  )}
                >
                  {AID_CLAIM_LABELS[claimStatus]}
                </span>
              </span>
              <span className="text-base font-medium text-teks-redup lg:w-[130px] lg:text-right">
                {claimedAt ? formatDate(claimedAt) : "Menunggu"}
              </span>
            </div>
          ),
        )}
      </div>
    </section>
  );
}
