"use client";

import { useState } from "react";
import { SignOut, UserSwitch, WarningCircle } from "@phosphor-icons/react";
import { apiRequest } from "@/lib/api-client";
import type { SessionUser, UserRole } from "@/types";

const ROLE_OPTIONS: { role: UserRole; label: string }[] = [
  { role: "citizen", label: "Warga" },
  { role: "agency_admin", label: "Admin OPD" },
  { role: "auditor", label: "Auditor" },
];

const ROLE_LABELS: Record<UserRole, string> = {
  citizen: "Warga Pengawas",
  agency_admin: "Admin OPD",
  auditor: "Auditor Inspektorat",
};

interface GovernanceSessionBarProps {
  session: SessionUser | null;
  isLoadingSession: boolean;
  recommendedRole: UserRole;
  onSessionUpdated: (nextUser: SessionUser | null) => void;
}

export function GovernanceSessionBar({
  session,
  isLoadingSession,
  recommendedRole,
  onSessionUpdated,
}: GovernanceSessionBarProps) {
  const [isSwitching, setIsSwitching] = useState<boolean>(false);
  const [switchError, setSwitchError] = useState<string | null>(null);

  async function handleSwitchRole(role: UserRole) {
    setSwitchError(null);
    setIsSwitching(true);
    try {
      const result = await apiRequest<{ user: SessionUser }>("/api/auth/demo-switch", {
        method: "POST",
        body: JSON.stringify({ role }),
      });
      onSessionUpdated(result.user);
    } catch (error) {
      setSwitchError(
        error instanceof Error
          ? error.message
          : "Gagal berpindah peran demo. Pastikan database atau DEV_API_PROXY_URL aktif."
      );
    } finally {
      setIsSwitching(false);
    }
  }

  async function handleLogout() {
    setSwitchError(null);
    setIsSwitching(true);
    try {
      await apiRequest<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
      onSessionUpdated(null);
    } catch (error) {
      setSwitchError(
        error instanceof Error ? error.message : "Gagal mengakhiri sesi aktif."
      );
    } finally {
      setIsSwitching(false);
    }
  }

  return (
    <section
      aria-label="Status sesi dan switcher peran demo"
      className="rounded-xl border border-slate-200 bg-white p-4 print:hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          {isLoadingSession ? (
            <p className="text-sm text-slate-600">Memeriksa sesi pengguna aktif...</p>
          ) : session ? (
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-slate-900">
                {session.name}{" "}
                <span className="ml-1 rounded-md border border-teal-200 bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-900">
                  {ROLE_LABELS[session.role]}
                </span>
              </p>
              <p className="text-xs text-slate-600">
                {session.agencyName
                  ? `Instansi aktif: ${session.agencyName}`
                  : `Email: ${session.email}`}
              </p>
            </div>
          ) : (
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-slate-900">
                Belum masuk sesi instansi/auditor
              </p>
              <p className="text-xs text-slate-600">
                Pilih peran demo <strong>{ROLE_LABELS[recommendedRole]}</strong> dengan 1 klik di
                sebelah kanan untuk menguji aksi tulis di panel ini.
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
            <UserSwitch size={15} weight="bold" aria-hidden="true" />
            <span>Mode Demo:</span>
          </span>
          {ROLE_OPTIONS.map((option) => {
            const isActive = session?.role === option.role;
            return (
              <button
                key={option.role}
                type="button"
                disabled={isSwitching}
                onClick={() => void handleSwitchRole(option.role)}
                className={`min-h-[44px] rounded-lg px-3 py-2 text-xs font-medium transition-colors disabled:opacity-60 ${
                  isActive
                    ? "border border-teal-800 bg-teal-800 text-white"
                    : option.role === recommendedRole
                      ? "border border-teal-700 bg-teal-50 text-teal-900 hover:bg-teal-100"
                      : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {option.label}
              </button>
            );
          })}
          {session ? (
            <button
              type="button"
              disabled={isSwitching}
              onClick={() => void handleLogout()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              <SignOut size={14} weight="regular" aria-hidden="true" />
              <span>Keluar</span>
            </button>
          ) : null}
        </div>
      </div>

      {switchError ? (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900"
        >
          <WarningCircle size={16} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{switchError}</span>
        </div>
      ) : null}
    </section>
  );
}
