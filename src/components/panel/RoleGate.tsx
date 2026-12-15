"use client";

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

function GateMessage({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action: ReactNode;
}) {
  return (
    <section className="page-x flex min-h-[60vh] items-center justify-center py-20">
      <div className="flex max-w-[560px] flex-col items-center gap-4 rounded-[28px] border-[1.5px] border-garis-tegas bg-white p-10 text-center">
        <h1 className="font-serif text-[32px] leading-[1.16] font-bold text-biru-tua">
          {title}
        </h1>
        <p className="text-[17px] leading-normal text-teks-redup">{text}</p>
        {action}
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
      <GateMessage
        title={`Masuk dulu untuk membuka ${panelName}`}
        text={`Halaman ini khusus ${ROLE_NAMES[role]}. Masuk dengan akun yang sesuai, atau pakai akun demo di halaman masuk.`}
        action={
          <Button href={`/masuk?next=${encodeURIComponent(nextPath)}`}>
            Masuk
          </Button>
        }
      />
    );
  }

  if (user.role !== role) {
    return (
      <GateMessage
        title={`${panelName} hanya untuk ${ROLE_NAMES[role]}`}
        text={`Kamu masuk sebagai ${ROLE_NAMES[user.role]}. Ganti peran lewat halaman masuk untuk membuka panel ini.`}
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <Button href={`/masuk?next=${encodeURIComponent(nextPath)}`}>
              Ganti akun
            </Button>
            <Button href={ROLE_HOME[user.role]} variant="outline">
              Ke halaman utamamu
            </Button>
          </div>
        }
      />
    );
  }

  return <>{children(user)}</>;
}
