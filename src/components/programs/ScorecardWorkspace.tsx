"use client";

import * as Tabs from "@radix-ui/react-tabs";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowsClockwise,
  Buildings,
  HardHat,
  MagnifyingGlass,
  WarningCircle,
} from "@phosphor-icons/react";
import { VerificationStatusBadge } from "@/components/governance/StatusBadge";
import {
  AgencyScorecardCharts,
  ContractorScorecardChart,
} from "@/components/programs/ScorecardCharts";
import { apiRequest } from "@/lib/api-client";
import { formatPercent, formatRupiah } from "@/lib/format";
import { GOVERNANCE_PREVIEW_PROGRAMS } from "@/lib/governance-preview";
import { deriveVerificationStatus } from "@/lib/reality-gap";
import {
  buildContractorScorecard,
  buildPreviewScorecard,
  computeClarificationResolutionPct,
  computeScorecardSummary,
  computeVerifiedPct,
  sortAgencyScorecards,
  type AgencySortKey,
} from "@/lib/scorecard";
import type { AgencyScorecardDto, ProgramSummaryDto } from "@/types";

type ScorecardTab = "agencies" | "contractors";

const TAB_CLASS =
  "inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 data-[state=active]:border-teal-800 data-[state=active]:bg-teal-800 data-[state=active]:text-white";

interface ScorecardSnapshot {
  agencies: AgencyScorecardDto[];
  programs: ProgramSummaryDto[];
}

async function fetchScorecardSnapshot(): Promise<ScorecardSnapshot> {
  const [scorecardRes, programsRes] = await Promise.all([
    apiRequest<{ scorecard: AgencyScorecardDto[] }>("/api/scorecard"),
    apiRequest<{ programs: ProgramSummaryDto[] }>("/api/programs?sort=score_desc").catch(() => ({
      programs: [] as ProgramSummaryDto[],
    })),
  ]);

  return {
    agencies: scorecardRes.scorecard,
    programs: programsRes.programs,
  };
}

export function ScorecardWorkspace() {
  const [agencies, setAgencies] = useState<AgencyScorecardDto[]>([]);
  const [programs, setPrograms] = useState<ProgramSummaryDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isOfflinePreview, setIsOfflinePreview] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<ScorecardTab>("agencies");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [agencySort, setAgencySort] = useState<AgencySortKey>("verified_desc");

  const applySnapshot = useCallback((snapshot: ScorecardSnapshot) => {
    setAgencies(snapshot.agencies);
    setPrograms(snapshot.programs);
    setLoadError(null);
    setIsOfflinePreview(false);
  }, []);

  useEffect(() => {
    let active = true;
    void fetchScorecardSnapshot()
      .then((snapshot) => {
        if (!active) return;
        applySnapshot(snapshot);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLoadError(
          error instanceof Error
            ? error.message
            : "Gagal memuat data Accountability Scorecard dari server."
        );
      })
      .finally(() => {
        if (!active) return;
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [applySnapshot]);

  const loadScorecard = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    setIsOfflinePreview(false);

    try {
      const snapshot = await fetchScorecardSnapshot();
      applySnapshot(snapshot);
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Gagal memuat data Accountability Scorecard dari server."
      );
    } finally {
      setIsLoading(false);
    }
  }, [applySnapshot]);

  function enableOfflinePreview() {
    setIsOfflinePreview(true);
    setLoadError(null);
    setAgencies(buildPreviewScorecard(GOVERNANCE_PREVIEW_PROGRAMS));
    setPrograms(GOVERNANCE_PREVIEW_PROGRAMS);
  }

  const summary = useMemo(() => computeScorecardSummary(agencies), [agencies]);

  const filteredAgencies = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const matched = query
      ? agencies.filter(
          (agency) =>
            agency.agencyName.toLowerCase().includes(query) ||
            agency.region.toLowerCase().includes(query) ||
            agency.agencyType.toLowerCase().includes(query)
        )
      : agencies;
    return sortAgencyScorecards(matched, agencySort);
  }, [agencies, agencySort, searchQuery]);

  const contractors = useMemo(() => {
    const allContractors = buildContractorScorecard(programs);
    const query = searchQuery.trim().toLowerCase();
    if (!query) return allContractors;
    return allContractors.filter(
      (item) =>
        item.contractorName.toLowerCase().includes(query) ||
        item.agencies.some((agencyName) => agencyName.toLowerCase().includes(query))
    );
  }, [programs, searchQuery]);

  return (
    <div className="space-y-6">
      {isOfflinePreview ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          <span>
            Mode Pratinjau Simulasi Offline aktif. Hubungkan database atau{" "}
            <code>DEV_API_PROXY_URL</code> untuk memuat rapor penuh dari server.
          </span>
          <button
            type="button"
            onClick={() => void loadScorecard()}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-950 hover:bg-amber-100"
          >
            <ArrowsClockwise size={14} weight="bold" aria-hidden="true" />
            <span>Hubungkan ke API</span>
          </button>
        </div>
      ) : null}

      {isLoading ? (
        <div
          role="status"
          className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600"
        >
          Memuat metrik akuntabilitas instansi, temuan rusak dini, dan rekam jejak pelaksana...
        </div>
      ) : loadError ? (
        <section
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-900"
        >
          <div className="flex items-start gap-2.5">
            <WarningCircle size={20} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="font-semibold">Gagal memuat Accountability Scorecard</h2>
              <p className="mt-1">{loadError}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void loadScorecard()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-rose-800 px-4 py-2 text-xs font-medium text-white hover:bg-rose-900"
                >
                  <ArrowsClockwise size={16} weight="bold" aria-hidden="true" />
                  <span>Coba Lagi</span>
                </button>
                <button
                  type="button"
                  onClick={enableOfflinePreview}
                  className="inline-flex min-h-[44px] items-center rounded-lg border border-rose-300 bg-white px-4 py-2 text-xs font-medium text-rose-900 hover:bg-rose-100"
                >
                  Muat Pratinjau Dataset Simulasi Offline
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <>
          <section
            aria-label="Ringkasan akuntabilitas lintas instansi"
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-600">Instansi & Program Dipantau</p>
              <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
                {summary.agencyCount} OPD
              </p>
              <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
                {summary.totalPrograms} program aktif (rata-rata skor {summary.averageGapScore}/100)
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-600">Rasio Program Terbukti Nyata</p>
              <p className="mt-1 text-2xl font-bold text-teal-800 tabular-nums">
                {formatPercent(summary.overallVerifiedPct)}
              </p>
              <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
                {summary.totalVerified} dari {summary.totalPrograms} program selaras di lapangan
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-600">
                Temuan Rusak Dini (&lt; 6 Bulan)
              </p>
              <p className="mt-1 text-2xl font-bold text-rose-800 tabular-nums">
                {summary.totalPostHandoverDecay} program
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Kerusakan terverifikasi pasca-serah terima 100%
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-600">Penyelesaian Klarifikasi OPD</p>
              <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
                {summary.clarificationTotal > 0
                  ? formatPercent(summary.overallClarificationPct, 0)
                  : "0%"}
              </p>
              <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
                {summary.clarificationResolved} dari {summary.clarificationTotal} klarifikasi telah
                diputuskan auditor
              </p>
            </div>
          </section>

          <Tabs.Root
            value={activeTab}
            onValueChange={(value) => setActiveTab(value as ScorecardTab)}
            className="space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Tabs.List aria-label="Pilih sudut pandang rapor" className="flex flex-wrap gap-2">
                <Tabs.Trigger value="agencies" className={TAB_CLASS}>
                  <Buildings size={16} weight="bold" aria-hidden="true" />
                  <span>Rapor Instansi / OPD ({filteredAgencies.length})</span>
                </Tabs.Trigger>
                <Tabs.Trigger value="contractors" className={TAB_CLASS}>
                  <HardHat size={16} weight="bold" aria-hidden="true" />
                  <span>Rekam Jejak Pelaksana ({contractors.length})</span>
                </Tabs.Trigger>
              </Tabs.List>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <label htmlFor="scorecard-search" className="sr-only">
                    Cari instansi, wilayah, atau nama kontraktor
                  </label>
                  <MagnifyingGlass
                    size={16}
                    weight="bold"
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="scorecard-search"
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Cari OPD, wilayah, atau pelaksana..."
                    className="min-h-[44px] w-64 rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900"
                  />
                </div>

                {activeTab === "agencies" ? (
                  <div>
                    <label htmlFor="scorecard-sort" className="sr-only">
                      Urutkan peringkat instansi
                    </label>
                    <select
                      id="scorecard-sort"
                      value={agencySort}
                      onChange={(event) => setAgencySort(event.target.value as AgencySortKey)}
                      className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    >
                      <option value="verified_desc">Urutkan: % Terbukti Nyata Tertinggi</option>
                      <option value="gap_desc">Urutkan: Skor Anomali Tertinggi</option>
                      <option value="decay_desc">Urutkan: Temuan Rusak Dini Terbanyak</option>
                      <option value="clarification_desc">
                        Urutkan: Respons Klarifikasi Terbaik
                      </option>
                    </select>
                  </div>
                ) : null}
              </div>
            </div>

            <Tabs.Content value="agencies" className="space-y-6">
              {filteredAgencies.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
                  <p>Tidak ada instansi yang cocok dengan kata kunci &ldquo;{searchQuery}&rdquo;.</p>
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="mt-3 inline-flex min-h-[44px] items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
                  >
                    Reset Pencarian
                  </button>
                </div>
              ) : (
                <>
                  <AgencyScorecardCharts agencies={filteredAgencies} />

                  <section
                    aria-labelledby="agency-scorecard-table-heading"
                    className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
                  >
                    <h2
                      id="agency-scorecard-table-heading"
                      className="text-lg font-semibold text-slate-900"
                    >
                      Peringkat Rapor Akuntabilitas OPD &amp; Instansi
                    </h2>
                    <p className="mt-1 text-sm text-slate-600">
                      Menilai proporsi program selaras di lapangan, jumlah kerusakan dini pasca-serah
                      terima, serta penyelesaian klarifikasi terhadap temuan warga dan auditor.
                    </p>

                    <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
                      <table className="min-w-full border-collapse text-left text-sm">
                        <thead className="bg-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-700">
                          <tr>
                            <th className="px-3.5 py-3">Instansi &amp; Wilayah</th>
                            <th className="px-3.5 py-3">Distribusi Program</th>
                            <th className="px-3.5 py-3">Terbukti Nyata</th>
                            <th className="px-3.5 py-3">Temuan Rusak Dini</th>
                            <th className="px-3.5 py-3">Respons Klarifikasi</th>
                            <th className="px-3.5 py-3">Rata-Rata Skor Gap</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 bg-white">
                          {filteredAgencies.map((agency) => {
                            const verifiedPct = computeVerifiedPct(
                              agency.verifiedCount,
                              agency.totalPrograms
                            );
                            const clarifPct = computeClarificationResolutionPct(
                              agency.clarificationResolvedCount,
                              agency.clarificationTotal
                            );
                            const status = deriveVerificationStatus(agency.averageGapScore);

                            return (
                              <tr key={agency.agencyId} className="align-top">
                                <td className="px-3.5 py-3">
                                  <p className="font-medium text-slate-900">{agency.agencyName}</p>
                                  <p className="mt-0.5 text-xs text-slate-500">
                                    {agency.agencyType} • {agency.region}
                                  </p>
                                </td>
                                <td className="px-3.5 py-3 text-xs text-slate-700 tabular-nums">
                                  <p className="font-semibold text-slate-900">
                                    {agency.totalPrograms} program
                                  </p>
                                  <p className="mt-0.5 text-slate-600">
                                    {agency.verifiedCount} selaras • {agency.needsReviewCount} cek •{" "}
                                    {agency.anomalyCount} anomali
                                  </p>
                                </td>
                                <td className="px-3.5 py-3 font-semibold text-teal-800 tabular-nums">
                                  {formatPercent(verifiedPct)}
                                </td>
                                <td className="px-3.5 py-3 tabular-nums">
                                  {agency.postHandoverDecayCount > 0 ? (
                                    <span className="font-semibold text-rose-800">
                                      {agency.postHandoverDecayCount} temuan
                                    </span>
                                  ) : (
                                    <span className="text-slate-600">0 temuan</span>
                                  )}
                                </td>
                                <td className="px-3.5 py-3 text-xs text-slate-700 tabular-nums">
                                  {agency.clarificationTotal > 0 ? (
                                    <>
                                      <p className="font-semibold text-slate-900">
                                        {formatPercent(clarifPct, 0)} selesai
                                      </p>
                                      <p className="text-slate-600">
                                        {agency.clarificationResolvedCount}/
                                        {agency.clarificationTotal} berkas
                                      </p>
                                    </>
                                  ) : (
                                    <span className="text-slate-500">Belum ada pengajuan</span>
                                  )}
                                </td>
                                <td className="px-3.5 py-3">
                                  <VerificationStatusBadge
                                    status={status}
                                    score={agency.averageGapScore}
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </>
              )}
            </Tabs.Content>

            <Tabs.Content value="contractors" className="space-y-6">
              {contractors.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
                  <p>
                    {searchQuery
                      ? `Tidak ada pelaksana atau kontraktor yang cocok dengan kata kunci "${searchQuery}".`
                      : "Data pelaksana belum tersedia dari daftar program."}
                  </p>
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="mt-3 inline-flex min-h-[44px] items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
                    >
                      Reset Pencarian
                    </button>
                  ) : null}
                </div>
              ) : (
                <>
                  <ContractorScorecardChart contractors={contractors} />

                  <section
                    aria-labelledby="contractor-scorecard-table-heading"
                    className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
                  >
                    <h2
                      id="contractor-scorecard-table-heading"
                      className="text-lg font-semibold text-slate-900"
                    >
                      Rekam Jejak Kontraktor &amp; Distributor Bantuan
                    </h2>
                    <p className="mt-1 text-sm text-slate-600">
                      Agregasi langsung dari program terpantau untuk mengevaluasi kepatuhan tiap
                      pelaksana pekerjaan terhadap spesifikasi dan ketepatan penyaluran.
                    </p>

                    <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
                      <table className="min-w-full border-collapse text-left text-sm">
                        <thead className="bg-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-700">
                          <tr>
                            <th className="px-3.5 py-3">Pelaksana &amp; Instansi Mitra</th>
                            <th className="px-3.5 py-3">Jumlah Program</th>
                            <th className="px-3.5 py-3">Terbukti Nyata</th>
                            <th className="px-3.5 py-3">Total Pagu Dikelola</th>
                            <th className="px-3.5 py-3">Rata-Rata Skor Gap</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 bg-white">
                          {contractors.map((contractor) => (
                            <tr key={contractor.contractorName} className="align-top">
                              <td className="px-3.5 py-3">
                                <p className="font-medium text-slate-900">
                                  {contractor.contractorName}
                                </p>
                                <p className="mt-0.5 text-xs text-slate-500">
                                  {contractor.agencies.join(", ")}
                                </p>
                              </td>
                              <td className="px-3.5 py-3 text-xs text-slate-700 tabular-nums">
                                <p className="font-semibold text-slate-900">
                                  {contractor.totalPrograms} program
                                </p>
                                <p className="mt-0.5 text-slate-600">
                                  {contractor.verifiedCount} selaras • {contractor.anomalyCount}{" "}
                                  anomali
                                </p>
                              </td>
                              <td className="px-3.5 py-3 font-semibold text-teal-800 tabular-nums">
                                {formatPercent(contractor.verifiedPct)}
                              </td>
                              <td className="px-3.5 py-3 font-medium text-slate-800 tabular-nums">
                                {formatRupiah(contractor.totalBudgetAllocated)}
                              </td>
                              <td className="px-3.5 py-3">
                                <VerificationStatusBadge
                                  status={contractor.riskStatus}
                                  score={contractor.averageGapScore}
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </>
              )}
            </Tabs.Content>
          </Tabs.Root>
        </>
      )}
    </div>
  );
}
