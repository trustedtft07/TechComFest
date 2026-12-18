"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cleanDisplayName } from "@/lib/format";
import { MATCH_TARGET_PCT, type RankedAgency } from "@/lib/scorecard";

type ChartRow = {
  agencyId: string;
  shortName: string;
  fullName: string;
  matchPct: number;
  verifiedCount: number;
  totalPrograms: number;
  postHandoverDecayCount: number;
  onTarget: boolean;
};

type TooltipProps = {
  active?: boolean;
  payload?: Array<{ payload: ChartRow }>;
};

function shortenAgencyAxisLabel(name: string): string {
  const clean = cleanDisplayName(name)
    .replace(/\s*Kab\.\s+Nusantara\s*/gi, "")
    .trim();
  return clean.length > 22 ? `${clean.slice(0, 19).trimEnd()}...` : clean;
}

function ChartTooltip({ active, payload }: TooltipProps) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;

  return (
    <div className="max-w-[calc(100vw-4.5rem)] rounded-2xl border border-garis-tegas bg-white px-3.5 py-2.5 text-xs break-words shadow-lg sm:max-w-[280px] sm:px-4 sm:py-3 sm:text-sm">
      <p className="font-bold text-biru-tua">{row.fullName}</p>
      <p className="mt-1 tabular-nums text-teks">
        Kesesuaian: <strong className="font-bold">{row.matchPct}%</strong> ({row.verifiedCount} dari{" "}
        {row.totalPrograms} program)
      </p>
      <p className="tabular-nums text-teks-redup">
        Rusak dini: {row.postHandoverDecayCount} kasus
      </p>
    </div>
  );
}

export function ScorecardChart({ agencies }: { agencies: RankedAgency[] }) {
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 639px)");
    const update = () => setCompact(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const data: ChartRow[] = agencies.map((agency) => ({
    agencyId: agency.agencyId,
    shortName: shortenAgencyAxisLabel(agency.agencyName),
    fullName: cleanDisplayName(agency.agencyName),
    matchPct: Math.round(agency.matchPct),
    verifiedCount: agency.verifiedCount,
    totalPrograms: agency.totalPrograms,
    postHandoverDecayCount: agency.postHandoverDecayCount,
    onTarget: agency.matchPct >= MATCH_TARGET_PCT,
  }));

  const chartHeight = Math.max(280, data.length * 58 + 36);

  return (
    <div className="w-full min-w-0 overflow-visible" style={{ height: chartHeight }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 24, right: 44, left: 0, bottom: 14 }}
          barCategoryGap={14}
        >
          <CartesianGrid stroke="#e0e6eb" strokeDasharray="3 3" horizontal={false} />
          <XAxis
            type="number"
            domain={[0, 100]}
            ticks={[0, 25, 50, 75, 100]}
            tickFormatter={(v) => `${v}%`}
            tick={{ fill: "#566a71", fontSize: 12 }}
            axisLine={{ stroke: "#e0e6eb" }}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="shortName"
            width={112}
            tick={{ fill: "#173f40", fontSize: 12, fontWeight: 700 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            content={<ChartTooltip />}
            cursor={{ fill: "#f4f7fa" }}
            position={compact ? { x: 0 } : undefined}
            allowEscapeViewBox={{ x: false, y: true }}
            wrapperStyle={{
              zIndex: 20,
              maxWidth: "100%",
              pointerEvents: "none",
            }}
          />
          <ReferenceLine
            x={MATCH_TARGET_PCT}
            stroke="#173f40"
            strokeOpacity={0.35}
            strokeWidth={1.5}
            strokeDasharray="4 4"
            label={{
              value: `Target ${MATCH_TARGET_PCT}%`,
              position: "top",
              fill: "#566a71",
              fontSize: 11,
              fontWeight: 700,
            }}
          />
          <Bar dataKey="matchPct" radius={[0, 10, 10, 0]} maxBarSize={26}>
            {data.map((entry) => (
              <Cell
                key={entry.agencyId}
                fill={entry.onTarget ? "#2b6b6b" : "#9a7228"}
              />
            ))}
            <LabelList
              dataKey="matchPct"
              position="right"
              offset={6}
              formatter={(value: unknown) => `${value}%`}
              style={{
                fill: "#173f40",
                fontSize: 13,
                fontWeight: 800,
                stroke: "#ffffff",
                strokeWidth: 4,
                paintOrder: "stroke",
              }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
