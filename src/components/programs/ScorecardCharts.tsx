"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatPercent, formatRupiah, VERIFICATION_STATUS_LABELS } from "@/lib/format";
import { deriveVerificationStatus } from "@/lib/reality-gap";
import {
  computeClarificationResolutionPct,
  computeVerifiedPct,
  shortenLabel,
  type ContractorScorecardRow,
} from "@/lib/scorecard";
import type { AgencyScorecardDto, VerificationStatus } from "@/types";

// High-contrast semantic palette (> 5:1 against #ffffff for WCAG graphic contrast >= 3:1).
const STATUS_CHART_COLORS: Record<VerificationStatus, string> = {
  verified: "#0F766E",
  needs_review: "#B45309",
  anomaly: "#BE123C",
};

interface AgencyChartDatum extends AgencyScorecardDto {
  shortName: string;
  verifiedPct: number;
  clarificationPct: number;
}

interface ContractorChartDatum extends ContractorScorecardRow {
  shortName: string;
}

interface TooltipPayloadEntry<T> {
  payload?: T;
}

interface CustomTooltipProps<T> {
  active?: boolean;
  payload?: ReadonlyArray<TooltipPayloadEntry<T>>;
}

function AgencyStatusTooltip({ active, payload }: CustomTooltipProps<AgencyChartDatum>) {
  const item = active ? payload?.[0]?.payload : undefined;
  if (!item) return null;

  return (
    <div className="max-w-xs rounded-lg border border-slate-300 bg-white p-3 text-xs text-slate-900 shadow-sm">
      <p className="font-semibold">{item.agencyName}</p>
      <p className="text-slate-600">{item.region}</p>
      <dl className="mt-2 space-y-1 tabular-nums">
        <div className="flex justify-between gap-4">
          <dt className="text-teal-800">Terbukti Nyata:</dt>
          <dd className="font-semibold">
            {item.verifiedCount} ({formatPercent(item.verifiedPct)})
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-amber-800">Perlu Cek Lapangan:</dt>
          <dd className="font-semibold">{item.needsReviewCount}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-rose-800">Anomali Wujud:</dt>
          <dd className="font-semibold">{item.anomalyCount}</dd>
        </div>
      </dl>
    </div>
  );
}

function AgencyRiskTooltip({ active, payload }: CustomTooltipProps<AgencyChartDatum>) {
  const item = active ? payload?.[0]?.payload : undefined;
  if (!item) return null;

  const status = deriveVerificationStatus(item.averageGapScore);
  return (
    <div className="max-w-xs rounded-lg border border-slate-300 bg-white p-3 text-xs text-slate-900 shadow-sm">
      <p className="font-semibold">{item.agencyName}</p>
      <p className="mt-0.5 text-slate-600">{VERIFICATION_STATUS_LABELS[status]}</p>
      <dl className="mt-2 space-y-1 tabular-nums">
        <div className="flex justify-between gap-4">
          <dt className="text-slate-600">Rata-rata Skor Gap:</dt>
          <dd className="font-semibold">{item.averageGapScore}/100</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-slate-600">Temuan Rusak Dini:</dt>
          <dd className="font-semibold">{item.postHandoverDecayCount} program</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-slate-600">Respons Klarifikasi:</dt>
          <dd className="font-semibold">
            {item.clarificationTotal > 0
              ? `${item.clarificationResolvedCount}/${item.clarificationTotal} (${formatPercent(item.clarificationPct, 0)})`
              : "Belum ada pengajuan"}
          </dd>
        </div>
      </dl>
    </div>
  );
}

function ContractorRiskTooltip({ active, payload }: CustomTooltipProps<ContractorChartDatum>) {
  const item = active ? payload?.[0]?.payload : undefined;
  if (!item) return null;

  return (
    <div className="max-w-xs rounded-lg border border-slate-300 bg-white p-3 text-xs text-slate-900 shadow-sm">
      <p className="font-semibold">{item.contractorName}</p>
      <p className="mt-0.5 text-slate-600">{VERIFICATION_STATUS_LABELS[item.riskStatus]}</p>
      <dl className="mt-2 space-y-1 tabular-nums">
        <div className="flex justify-between gap-4">
          <dt className="text-slate-600">Rata-rata Skor Gap:</dt>
          <dd className="font-semibold">{item.averageGapScore}/100</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-slate-600">Terbukti Nyata:</dt>
          <dd className="font-semibold">
            {item.verifiedCount}/{item.totalPrograms} ({formatPercent(item.verifiedPct)})
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-slate-600">Total Pagu:</dt>
          <dd className="font-semibold">{formatRupiah(item.totalBudgetAllocated)}</dd>
        </div>
      </dl>
    </div>
  );
}

export function AgencyScorecardCharts({ agencies }: { agencies: AgencyScorecardDto[] }) {
  if (agencies.length === 0) return null;

  const enriched: AgencyChartDatum[] = agencies.map((agency) => ({
    ...agency,
    shortName: shortenLabel(agency.agencyName, 20),
    verifiedPct: computeVerifiedPct(agency.verifiedCount, agency.totalPrograms),
    clarificationPct: computeClarificationResolutionPct(
      agency.clarificationResolvedCount,
      agency.clarificationTotal
    ),
  }));

  const statusComparisonData = [...enriched]
    .sort((left, right) => right.verifiedPct - left.verifiedPct)
    .slice(0, 8);

  const riskComparisonData = [...enriched]
    .sort((left, right) => right.averageGapScore - left.averageGapScore)
    .slice(0, 8);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section
        aria-labelledby="chart-agency-status-heading"
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
      >
        <h2 id="chart-agency-status-heading" className="text-base font-semibold text-slate-900">
          Instansi mana yang paling banyak menuntaskan program Terbukti Nyata dibanding Anomali?
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          Perbandingan jumlah program berstatus Terbukti Nyata, Perlu Cek Lapangan, dan Anomali
          Wujud per instansi (maks. 8 instansi teratas).
        </p>

        <div className="mt-4 h-72 w-full min-w-0">
          <ResponsiveContainer
            width="100%"
            height="100%"
            minWidth={0}
            initialDimension={{ width: 520, height: 288 }}
          >
            <BarChart
              data={statusComparisonData}
              margin={{ top: 8, right: 12, left: -12, bottom: 20 }}
            >
              <CartesianGrid stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="shortName"
                tick={{ fill: "#334155", fontSize: 11 }}
                interval={0}
                angle={-15}
                textAnchor="end"
                height={52}
              />
              <YAxis allowDecimals={false} tick={{ fill: "#334155", fontSize: 11 }} />
              <Tooltip content={<AgencyStatusTooltip />} />
              <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "6px" }} />
              <Bar
                dataKey="verifiedCount"
                name="Terbukti Nyata"
                fill={STATUS_CHART_COLORS.verified}
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="needsReviewCount"
                name="Perlu Cek Lapangan"
                fill={STATUS_CHART_COLORS.needs_review}
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="anomalyCount"
                name="Anomali Wujud"
                fill={STATUS_CHART_COLORS.anomaly}
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section
        aria-labelledby="chart-agency-risk-heading"
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
      >
        <h2 id="chart-agency-risk-heading" className="text-base font-semibold text-slate-900">
          OPD mana yang mencatat rata-rata skor Reality Gap tertinggi dan butuh prioritas audit?
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          Skor 0-29 menandakan selaras, 30-64 perlu cek lapangan, dan 65-100 anomali wajib
          klarifikasi. Arahkan kursor pada batang untuk detail temuan Rusak Dini.
        </p>

        <div className="mt-4 h-72 w-full min-w-0">
          <ResponsiveContainer
            width="100%"
            height="100%"
            minWidth={0}
            initialDimension={{ width: 520, height: 288 }}
          >
            <BarChart
              data={riskComparisonData}
              margin={{ top: 8, right: 12, left: -12, bottom: 20 }}
            >
              <CartesianGrid stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="shortName"
                tick={{ fill: "#334155", fontSize: 11 }}
                interval={0}
                angle={-15}
                textAnchor="end"
                height={52}
              />
              <YAxis domain={[0, 100]} tick={{ fill: "#334155", fontSize: 11 }} />
              <Tooltip content={<AgencyRiskTooltip />} />
              <Bar
                dataKey="averageGapScore"
                name="Rata-rata Skor Reality Gap"
                radius={[4, 4, 0, 0]}
              >
                {riskComparisonData.map((entry) => (
                  <Cell
                    key={entry.agencyId}
                    fill={STATUS_CHART_COLORS[deriveVerificationStatus(entry.averageGapScore)]}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}

export function ContractorScorecardChart({
  contractors,
}: {
  contractors: ContractorScorecardRow[];
}) {
  if (contractors.length === 0) return null;

  const topContractors: ContractorChartDatum[] = contractors.slice(0, 8).map((item) => ({
    ...item,
    shortName: shortenLabel(item.contractorName, 22),
  }));

  return (
    <section
      aria-labelledby="chart-contractor-risk-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
    >
      <h2 id="chart-contractor-risk-heading" className="text-base font-semibold text-slate-900">
        Pelaksana atau kontraktor mana yang memiliki rata-rata skor Reality Gap tertinggi?
      </h2>
      <p className="mt-1 text-xs leading-relaxed text-slate-600">
        Menampilkan hingga 8 pelaksana dengan rata-rata skor celah realisasi tertinggi berdasarkan
        program aktif yang ditangani.
      </p>

      <div className="mt-4 h-72 w-full min-w-0">
        <ResponsiveContainer
          width="100%"
          height="100%"
          minWidth={0}
          initialDimension={{ width: 720, height: 288 }}
        >
          <BarChart
            data={topContractors}
            margin={{ top: 8, right: 16, left: -12, bottom: 22 }}
          >
            <CartesianGrid stroke="#E2E8F0" vertical={false} />
            <XAxis
              dataKey="shortName"
              tick={{ fill: "#334155", fontSize: 11 }}
              interval={0}
              angle={-14}
              textAnchor="end"
              height={54}
            />
            <YAxis domain={[0, 100]} tick={{ fill: "#334155", fontSize: 11 }} />
            <Tooltip content={<ContractorRiskTooltip />} />
            <Bar
              dataKey="averageGapScore"
              name="Rata-rata Skor Reality Gap"
              radius={[4, 4, 0, 0]}
            >
              {topContractors.map((entry) => (
                <Cell
                  key={entry.contractorName}
                  fill={STATUS_CHART_COLORS[entry.riskStatus]}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
