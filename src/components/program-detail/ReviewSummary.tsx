import { RingChart } from "@/components/ui/RingChart";
import { cn } from "@/lib/cn";
import {
  formatAlertExplanation,
  formatRupiah,
  formatRupiahShort,
} from "@/lib/format";
import { GAP_RULE_LABELS } from "@/lib/labels";
import { daysSince, getProgramGap } from "@/lib/program-view";
import type { ProgramDetailDto, VerificationStatus } from "@/types";

const SCORE_STATUS: Record<
  VerificationStatus,
  { label: string; badge: string; tone: "utama" | "bata" }
> = {
  verified: {
    label: "Selaras dengan bukti",
    badge: "bg-biru-utama text-white",
    tone: "utama",
  },
  needs_review: {
    label: "Perlu cek lapangan",
    badge: "bg-kunyit text-biru-tua",
    tone: "bata",
  },
  anomaly: {
    label: "Wajib klarifikasi",
    badge: "bg-bata text-white",
    tone: "bata",
  },
};

const AXIS_TICKS = [0, 25, 50, 75, 100];

function MeasureBar({
  label,
  note,
  value,
  tone,
}: {
  label: string;
  note?: string;
  value: number;
  tone: "utama" | "bata";
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline gap-3">
        <span className="text-base font-bold text-teks">{label}</span>
        {note && <span className="text-[15px] text-teks-redup">{note}</span>}
      </div>
      <div className="h-8 rounded-[10px] bg-garis">
        <div
          className={cn(
            "flex h-full items-center justify-end rounded-[10px] pr-3 text-lg font-extrabold tabular-nums text-white",
            tone === "bata" ? "bg-bata" : "bg-biru-utama",
          )}
          style={{ width: `${Math.max(value, 8)}%` }}
        >
          {Math.round(value)}%
        </div>
      </div>
    </div>
  );
}

function unitCostNote(program: ProgramDetailDto): string {
  const overpriced = program.gapAlerts.some(
    ({ ruleCode }) => ruleCode === "UNIT_COST_OUTLIER",
  );
  if (!overpriced) {
    return program.verificationStatus === "verified"
      ? "Harga satuan berada dalam batas wajar sesuai acuan daerah."
      : "Harga satuan sesuai acuan daerah. Selisih berasal dari realisasi fisik atau temuan lapangan, bukan harga.";
  }
  const premiumPct =
    program.unitCostBenchmark > 0
      ? Math.round((program.actualUnitCost / program.unitCostBenchmark - 1) * 100)
      : 0;
  return `Harga satuan program ini ${premiumPct}% di atas patokan daerah, sehingga memicu peringatan anomali harga.`;
}

export function ReviewSummary({ program }: { program: ProgramDetailDto }) {
  const gap = getProgramGap(program);
  const status = SCORE_STATUS[program.verificationStatus];
  const fundPct = program.disbursementPct;
  const diffPoints = Math.max(0, Math.round(fundPct - gap.actualPct));
  const flaggedGap = program.verificationStatus !== "verified" || diffPoints > 10;
  const physicalLabel =
    program.programType === "aid" ? "Paket diterima" : "Progres fisik";
  const overdueDays =
    program.officialProgressPct < 100 ? Math.max(0, daysSince(program.endDate)) : 0;
  const rawWeightSum = Math.round(
    program.gapAlerts.reduce((sum, item) => sum + item.scoreWeight, 0),
  );

  return (
    <section className="page-x flex flex-col gap-7 pt-14 pb-14 lg:gap-9 lg:pt-20 lg:pb-20">
      <div className="flex flex-col gap-1.5">
        <h2 className="font-serif text-[26px] font-bold text-biru-tua sm:text-[32px]">
          Ringkasan pemeriksaan
        </h2>
        <p className="text-base text-teks-redup">
          Hasil membandingkan dana yang sudah cair dengan wujud di lapangan.
        </p>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
        <div className="flex flex-1 flex-col gap-6 rounded-[28px] border-[1.5px] border-garis-tegas bg-white p-5 sm:gap-8 sm:p-8">
          <h3 className="font-serif text-[22px] font-bold text-biru-tua">
            Dana cair dibanding {physicalLabel.toLowerCase()}
          </h3>
          <div className="flex flex-col gap-4">
            <MeasureBar
              label="Dana dicairkan"
              note={`${formatRupiahShort(program.budgetDisbursed)} dari ${formatRupiahShort(program.budgetAllocated)}`}
              value={fundPct}
              tone="utama"
            />
            <div className="flex justify-center">
              <span
                className={cn(
                  "rounded-full px-[18px] py-2 text-[15px] font-bold tabular-nums text-white",
                  flaggedGap && diffPoints > 0 ? "bg-bata" : "bg-biru-utama",
                )}
              >
                {diffPoints > 0
                  ? `Selisih ${diffPoints} poin`
                  : "Dana cair dan wujud selaras"}
              </span>
            </div>
            <MeasureBar
              label={physicalLabel}
              value={gap.actualPct}
              tone={flaggedGap ? "bata" : "utama"}
            />
            <ul
              className="flex justify-between text-sm font-medium tabular-nums text-teks-redup"
              aria-hidden="true"
            >
              {AXIS_TICKS.map((tick) => (
                <li key={tick}>{tick}%</li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-4 rounded-2xl bg-biru-muda px-5 py-5 sm:px-7 sm:py-[22px]">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <span className="text-[15px] font-medium text-teks-redup">
                  Harga satuan aktual
                </span>
                <span
                  className={cn(
                    "text-xl leading-tight font-extrabold tabular-nums sm:text-2xl",
                    program.gapAlerts.some(({ ruleCode }) => ruleCode === "UNIT_COST_OUTLIER")
                      ? "text-bata"
                      : "text-biru-tua",
                  )}
                >
                  {formatRupiah(program.actualUnitCost)} / {program.unitLabel}
                </span>
              </div>
              <div className="flex flex-col gap-1 sm:border-l sm:border-garis-tegas sm:pl-5">
                <span className="text-[15px] font-medium text-teks-redup">
                  Patokan harga satuan
                </span>
                <span className="text-xl leading-tight font-extrabold tabular-nums text-biru-tua sm:text-2xl">
                  {formatRupiah(program.unitCostBenchmark)} / {program.unitLabel}
                </span>
              </div>
            </div>
            <p className="border-t border-garis-tegas/50 pt-3 text-[15px] leading-[1.45] font-medium text-teks">
              {unitCostNote(program)}
            </p>
          </div>
        </div>

        <div className="flex flex-col items-center gap-[18px] rounded-[28px] border-[1.5px] border-garis-tegas bg-white px-5 pt-6 pb-6 sm:px-8 sm:pt-8 sm:pb-7 lg:w-[380px] lg:shrink-0">
          <h3 className="text-lg font-semibold text-teks">
            Skor celah realisasi
          </h3>
          <RingChart
            value={program.realityGapScore}
            size={210}
            tone={status.tone}
            label={`Skor celah realisasi ${program.realityGapScore} dari 100`}
          >
            <span className="text-[64px] leading-none font-extrabold tabular-nums text-teks">
              {Math.round(program.realityGapScore)}
            </span>
            <span className="text-base font-medium text-teks-redup">
              dari 100
            </span>
          </RingChart>
          <span
            className={cn(
              "rounded-xl px-5 py-[9px] text-base font-bold",
              status.badge,
            )}
          >
            {status.label}
          </span>
          {program.gapAlerts.length > 0 ? (
            <ul className="w-full">
              {program.gapAlerts.map((alert) => (
                <li
                  key={alert.id}
                  className="flex flex-col gap-1 border-t border-garis py-3"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex-1 text-base font-semibold text-teks">
                      {GAP_RULE_LABELS[alert.ruleCode]}
                    </span>
                    <span className="text-[17px] font-extrabold tabular-nums whitespace-nowrap text-bata">
                      +{Math.round(alert.scoreWeight)}
                    </span>
                  </div>
                  <p className="text-sm leading-[1.45] text-teks-redup">
                    {formatAlertExplanation(
                      alert.explanation,
                      alert.ruleCode === "SCHEDULE_OVERRUN" ? overdueDays : undefined,
                    )}
                  </p>
                </li>
              ))}
              {rawWeightSum > 100 && (
                <li className="border-t border-garis pt-2.5 text-xs text-teks-redup tabular-nums">
                  Total bobot indikator +{rawWeightSum} poin, dibatasi maksimal 100.
                </li>
              )}
            </ul>
          ) : (
            <p className="w-full border-t border-garis pt-3 text-base text-teks-redup">
              Tidak ada aturan deteksi yang terpicu untuk program ini.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
