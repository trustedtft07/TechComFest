"use client";

import * as Dialog from "@radix-ui/react-dialog";
import {
  Buildings,
  CaretDown,
  CaretUp,
  Gavel,
  User,
} from "@phosphor-icons/react";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/ui/Toast";
import { requestJson } from "@/lib/api-client";
import { cn } from "@/lib/cn";
import { ROLE_HOME, ROLE_LABELS } from "@/lib/navigation";
import { useSession } from "@/lib/use-session";
import type { UserRole } from "@/types";

const ROLES = [
  { role: "citizen", label: ROLE_LABELS.citizen, Icon: User },
  { role: "agency_admin", label: ROLE_LABELS.agency_admin, Icon: Buildings },
  { role: "auditor", label: ROLE_LABELS.auditor, Icon: Gavel },
] as const;

const ROLE_NOTES: Record<UserRole, string> = {
  citizen: "Memeriksa program, memindai kupon, mengirim laporan.",
  agency_admin: "Memperbarui progres dan menjawab klarifikasi.",
  auditor: "Meninjau antrean kasus dan memutus.",
};

function useRoleSwitch() {
  const pathname = usePathname();
  const { user, demoModeEnabled } = useSession(pathname);
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const activeRole: UserRole | null = user?.role ?? null;
  const activeOption = ROLES.find(({ role }) => role === activeRole);

  async function switchTo(role: UserRole) {
    if (busy) return;
    const target = ROLE_HOME[role];
    if (user && role === user.role) {
      if (pathname !== target) window.location.assign(target);
      return;
    }
    setBusy(true);
    try {
      await requestJson("/api/auth/demo-switch", {
        method: "POST",
        json: { role },
      });
      window.location.assign(target);
    } catch (error) {
      setBusy(false);
      toast({
        tone: "error",
        title: "Peran belum bisa diganti",
        text: error instanceof Error ? error.message : undefined,
      });
    }
  }

  return {
    visible: user !== undefined && demoModeEnabled,
    activeRole,
    activeLabel: activeOption?.label ?? "Tamu",
    ActiveIcon: activeOption?.Icon ?? User,
    busy,
    switchTo,
  };
}

export function RoleBand() {
  const { visible, activeRole, activeLabel, busy, switchTo } = useRoleSwitch();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<UserRole>(activeRole ?? "citizen");

  if (!visible) return null;

  return (
    <div className="page-x flex items-center justify-between gap-3 bg-biru-muda py-2.5 text-sm text-teks-redup lg:hidden print:hidden">
      <span>Melihat sebagai</span>
      <Dialog.Root
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) setDraft(activeRole ?? "citizen");
        }}
      >
        <Dialog.Trigger className="flex min-h-11 items-center gap-2 rounded-full border-[1.5px] border-garis-tegas bg-white px-4 font-bold text-biru-tua">
          {activeLabel}
          <CaretDown size={14} weight="bold" aria-hidden="true" />
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="animate-overlay fixed inset-0 z-[1300] bg-biru-tua/60" />
          <Dialog.Content className="animate-dialog fixed inset-x-0 bottom-0 z-[1301] flex flex-col gap-4 rounded-t-[28px] bg-white px-5 pt-3 pb-6 focus:outline-none">
            <span
              aria-hidden
              className="mx-auto h-1 w-10 rounded-full bg-garis-tegas"
            />
            <Dialog.Title className="font-serif text-2xl font-bold text-biru-tua">
              Pilih peran demo
            </Dialog.Title>
            <Dialog.Description className="text-[15px] leading-snug text-teks-redup">
              Ganti peran untuk mencoba tiap sudut pandang. Tidak perlu kata
              sandi.
            </Dialog.Description>
            <div
              role="radiogroup"
              aria-label="Peran demo"
              className="flex flex-col gap-3"
            >
              {ROLES.map(({ role, label }) => (
                <button
                  key={role}
                  type="button"
                  role="radio"
                  aria-checked={draft === role}
                  onClick={() => setDraft(role)}
                  className={cn(
                    "flex items-center gap-4 rounded-2xl border-[1.5px] p-4 text-left",
                    draft === role
                      ? "border-biru-utama bg-biru-muda"
                      : "border-garis-tegas bg-white",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-6 shrink-0 items-center justify-center rounded-full border-2",
                      draft === role
                        ? "border-biru-utama"
                        : "border-garis-tegas",
                    )}
                  >
                    {draft === role && (
                      <span className="size-3 rounded-full bg-biru-utama" />
                    )}
                  </span>
                  <span className="flex flex-col">
                    <span className="font-bold text-biru-tua">{label}</span>
                    <span className="text-sm text-teks-redup">
                      {ROLE_NOTES[role]}
                    </span>
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setOpen(false);
                void switchTo(draft);
              }}
              className="min-h-12 rounded-2xl bg-biru-utama font-bold text-white disabled:opacity-60"
            >
              {busy ? "Mengganti..." : "Terapkan peran"}
            </button>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

export function RoleSwitcher() {
  const { visible, activeRole, activeLabel, ActiveIcon, busy, switchTo } =
    useRoleSwitch();
  const [open, setOpen] = useState(false);

  if (!visible) return null;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed right-6 bottom-5 z-[1150] hidden items-center gap-2 rounded-full bg-biru-tua py-1.5 pr-4 pl-1.5 text-sm font-bold text-white shadow-[0_10px_28px_#0f295c40] transition-transform duration-150 hover:-translate-y-0.5 lg:flex print:hidden"
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-kunyit text-biru-tua">
          <ActiveIcon size={16} weight="bold" aria-hidden="true" />
        </span>
        Peran: {activeLabel}
        <CaretUp size={14} weight="bold" aria-hidden="true" />
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Mode demo: ganti peran"
      className="fixed right-6 bottom-5 z-[1150] hidden max-w-[calc(100vw-3rem)] items-center gap-1 overflow-x-auto rounded-full bg-biru-tua p-1.5 shadow-[0_10px_28px_#0f295c40] lg:flex print:hidden"
    >
      <span className="hidden items-center px-3 text-[11px] font-bold tracking-[1.2px] whitespace-nowrap text-kunyit uppercase sm:flex">
        Ganti peran
      </span>
      {ROLES.map(({ role, label, Icon }) => {
        const active = role === activeRole;
        return (
          <button
            key={role}
            type="button"
            aria-pressed={active}
            disabled={busy}
            onClick={() => void switchTo(role)}
            className={cn(
              "flex min-h-10 items-center gap-1.5 rounded-full px-4 text-sm font-bold whitespace-nowrap transition",
              active
                ? "bg-white text-biru-tua"
                : "text-white hover:bg-white/10",
            )}
          >
            <Icon size={16} weight="bold" aria-hidden="true" />
            {label}
          </button>
        );
      })}
      <span className="mx-1 h-6 w-px bg-white/25" />
      <button
        type="button"
        aria-label="Lipat bar mode demo"
        onClick={() => setOpen(false)}
        className="flex size-10 items-center justify-center rounded-full text-white hover:bg-white/10"
      >
        <CaretDown size={16} weight="bold" aria-hidden="true" />
      </button>
    </div>
  );
}
