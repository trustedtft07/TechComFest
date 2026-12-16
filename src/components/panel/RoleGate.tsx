"use client";

import {
  Buildings,
  Gavel,
  Lock,
  User,
  WarningCircle,
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { ROLE_HOME } from "@/lib/navigation";
import { useSession } from "@/lib/use-session";
import type { SessionUser, UserRole } from "@/types";

const ROLE_NAMES: Record<UserRole, string> = {
  citizen: "Warga",
  agency_admin: "Admin OPD",
  auditor: "Auditor",
};

type RoleGateProps = {
  role: Exclude<UserRole, "citizen">;
  panelName: string;
  nextPath: string;
  children: (user: SessionUser) => ReactNode;
};

const ROLE_LIST = [
  { role: "citizen", note: "Cek proyek, klaim bantuan, lapor", Icon: User },
  {
    role: "agency_admin",
    note: "Kelola program dan klarifikasi",
    Icon: Buildings,
  },
  { role: "auditor", note: "Periksa kasus dan putuskan", Icon: Gavel },
] as const;

function MobileGate({
  tone,
  title,
  text,
  info,
  primary,
  secondary,
}: {
  tone: "lock" | "warning";
  title: string;
  text: string;
  info: ReactNode;
  primary: { href: string; label: string };
  secondary: { href: string; label: string };
}) {
  const Icon = tone === "lock" ? Lock : WarningCircle;
  return (
    <section className="page-x flex flex-col items-center gap-4 bg-latar py-10 text-center lg:hidden">
      <span
        className={`animate-pop flex size-24 items-center justify-center rounded-full ${
          tone === "lock"
            ? "bg-biru-muda text-biru-utama"
            : "bg-anomali-latar text-bata"
        }`}
      >
        <Icon size={44} weight="bold" aria-hidden="true" />
      </span>
      <h1 className="font-serif text-[28px] leading-tight font-bold text-biru-tua">
        {title}
      </h1>
      <p className="text-base leading-normal text-teks-redup">{text}</p>
      <div className="flex w-full items-center justify-between gap-3 rounded-2xl border-[1.5px] border-garis-tegas bg-white px-4 py-3 text-left text-sm">
        {info}
      </div>
      <Button href={primary.href} className="w-full">
        {primary.label}
      </Button>
      <Button href={secondary.href} variant="outline" className="w-full">
        {secondary.label}
      </Button>
    </section>
  );
}

function GateMessage({
  eyebrow,
  title,
  currentRole,
  requiredRole,
  children,
  footnote,
}: {
  eyebrow: string;
  title: string;
  currentRole: UserRole | null;
  requiredRole: UserRole;
  children: ReactNode;
  footnote: string;
}) {
  return (
    <section className="page-x hidden min-h-[60vh] flex-col items-center justify-center gap-12 py-16 lg:flex lg:flex-row lg:gap-20">
      <div className="animate-pop flex w-full max-w-[560px] flex-col overflow-hidden rounded-[28px] border-[1.5px] border-garis-tegas bg-white">
        <div className="flex items-center gap-4 bg-biru-tua p-6 text-white">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-kunyit text-biru-tua">
            <Lock size={28} weight="bold" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[11px] font-bold tracking-[1.2px] text-kunyit uppercase">
              {eyebrow}
            </p>
            <h1 className="font-serif text-2xl leading-tight font-bold">
              {title}
            </h1>
          </div>
        </div>
        <div className="flex flex-col gap-4 p-6">
          {children}
          <p className="text-sm text-teks-redup">{footnote}</p>
        </div>
      </div>
      <div className="flex w-full max-w-[420px] flex-col gap-4">
        <h2 className="font-serif text-[32px] leading-tight font-bold text-biru-tua">
          {currentRole ? "Tiga peran, tiga pintu" : "Data publik tetap terbuka"}
        </h2>
        <p className="text-base text-teks-redup">
          Peta, rapor instansi, dan dokumen program bisa dibaca siapa saja. Akun
          hanya perlu untuk mengubah data.
        </p>
        <ul className="flex flex-col gap-3">
          {ROLE_LIST.map(({ role, note, Icon }) => {
            const badge =
              role === currentRole
                ? "Perananmu"
                : role === requiredRole
                  ? "Perlu masuk"
                  : null;
            return (
              <li
                key={role}
                className={`flex items-center gap-3 rounded-2xl border-[1.5px] p-4 ${
                  role === requiredRole || role === currentRole
                    ? "border-biru-utama bg-biru-muda"
                    : "border-garis bg-white"
                }`}
              >
                <span className="flex size-10 items-center justify-center rounded-xl bg-white text-biru-utama">
                  <Icon size={20} weight="bold" aria-hidden="true" />
                </span>
                <span className="flex flex-1 flex-col">
                  <span className="font-bold text-biru-tua">
                    {ROLE_NAMES[role]}
                  </span>
                  <span className="text-sm text-teks-redup">{note}</span>
                </span>
                {badge && (
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-biru-utama">
                    {badge}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export function RoleGate({
  role,
  panelName,
  nextPath,
  children,
}: RoleGateProps) {
  const { user } = useSession();

  if (user === undefined) {
    return (
      <p
        role="status"
        className="page-x flex min-h-[60vh] items-center justify-center text-[17px] text-teks-redup"
      >
        Memeriksa sesi masukmu...
      </p>
    );
  }

  if (user === null) {
    return (
      <>
        <MobileGate
          tone="lock"
          title="Masuk dulu untuk membuka halaman ini"
          text={`${panelName} hanya untuk akun instansi. Warga tetap bisa menjelajah tanpa masuk.`}
          info={
            <span className="flex flex-col gap-0.5">
              <span className="text-xs font-semibold text-teks-redup">
                Halaman yang dituju
              </span>
              <span className="font-bold text-biru-tua">{nextPath}</span>
            </span>
          }
          primary={{
            href: `/masuk?next=${encodeURIComponent(nextPath)}`,
            label: "Masuk",
          }}
          secondary={{ href: "/", label: "Kembali ke Beranda" }}
        />
        <GateMessage
          eyebrow="Halaman terkunci"
          title={`${panelName} hanya untuk yang sudah masuk`}
          currentRole={null}
          requiredRole={role}
          footnote="Mode demo: masuk tanpa kata sandi."
        >
          <p className="text-base leading-normal text-teks-redup">
            Masuk dulu untuk mengelola program, memperbarui progres, atau
            menjawab klarifikasi. Warga tetap bisa melihat semua data publik
            tanpa akun.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button href={`/masuk?next=${encodeURIComponent(nextPath)}`}>
              Masuk
            </Button>
            <Button href="/jelajah" variant="outline">
              Lihat sebagai Warga
            </Button>
          </div>
        </GateMessage>
      </>
    );
  }

  if (user.role !== role) {
    return (
      <>
        <MobileGate
          tone="warning"
          title={`Halaman ini untuk ${ROLE_NAMES[role]}`}
          text={`Kamu masuk sebagai ${ROLE_NAMES[user.role]}. ${panelName} hanya bisa dibuka oleh ${ROLE_NAMES[role]}.`}
          info={
            <>
              <span className="text-teks-redup">Peran saat ini</span>
              <span className="rounded-full bg-biru-utama px-3 py-1 text-xs font-bold text-white">
                {ROLE_NAMES[user.role]}
              </span>
            </>
          }
          primary={{
            href: `/masuk?next=${encodeURIComponent(nextPath)}`,
            label: "Ganti peran",
          }}
          secondary={{
            href: ROLE_HOME[user.role],
            label: "Kembali ke Beranda",
          }}
        />
        <GateMessage
          eyebrow="Peran berbeda"
          title={`${panelName} tidak bisa dibuka sebagai ${ROLE_NAMES[user.role]}`}
          currentRole={user.role}
          requiredRole={role}
          footnote="Berganti peran hanya untuk demo. Tidak ada data yang berubah."
        >
          <p className="text-base leading-normal text-teks-redup">
            Halaman ini khusus untuk peran {ROLE_NAMES[role]}. Kamu sedang
            memakai peran {ROLE_NAMES[user.role]}.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button href={`/masuk?next=${encodeURIComponent(nextPath)}`}>
              Ganti ke {ROLE_NAMES[role]}
            </Button>
            <Button href={ROLE_HOME[user.role]} variant="outline">
              Kembali ke Beranda
            </Button>
          </div>
        </GateMessage>
      </>
    );
  }

  return <>{children(user)}</>;
}
