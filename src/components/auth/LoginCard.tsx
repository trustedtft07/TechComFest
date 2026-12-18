"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { ROLE_HOME } from "@/lib/navigation";
import { notifySessionChanged, useSession } from "@/lib/use-session";
import type { ApiErrorResponse, SessionUser, UserRole } from "@/types";

const DEMO_NOTES = {
  citizen: { title: "Warga", note: "Masuk dengan Google, tanpa kata sandi" },
  agency_admin: { title: "Instansi", note: "Akun admin dinas dari Inspektorat" },
  auditor: { title: "Auditor", note: "Akun pemeriksa Inspektorat" },
} as const;

type LoginMode = "citizen" | "staff";

const LOGIN_TABS: { mode: LoginMode; label: string }[] = [
  { mode: "citizen", label: "Warga" },
  { mode: "staff", label: "Instansi & Auditor" },
];

const DEMO_ROLES: { role: UserRole; label: string }[] = [
  { role: "citizen", label: "Warga" },
  { role: "agency_admin", label: "Instansi" },
  { role: "auditor", label: "Auditor" },
];

const DEMO_LABELS: Record<UserRole, string> = {
  citizen: "Masuk sebagai warga",
  agency_admin: "Masuk sebagai instansi",
  auditor: "Masuk sebagai auditor",
};

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  google_not_configured: "Login Google belum dikonfigurasi di server ini.",
  google_cancelled: "Login Google dibatalkan.",
  google_state_invalid: "Sesi login Google kedaluwarsa. Coba lagi.",
  google_token_exchange_failed: "Google menolak permintaan masuk. Coba lagi.",
  google_token_invalid: "Akun Google tidak dapat diverifikasi.",
  google_role_restricted:
    "Akun Instansi dan Auditor wajib masuk menggunakan surel dan kata sandi, bukan Google.",
  google_account_conflict:
    "Surel Google ini sudah terhubung ke akun lain. Hubungi administrator.",
};

const INPUT_CLASS =
  "w-full rounded-xl border-[1.5px] border-garis-tegas bg-latar px-[18px] py-3.5 text-[17px] text-teks placeholder:text-teks-redup";

type LoginCardProps = {
  nextPath: string | null;
  authError: string | undefined;
  initialGoogleAuthEnabled?: boolean;
  initialDemoModeEnabled?: boolean;
};

async function postJson(url: string, body: object): Promise<{ user: SessionUser }> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = (await response.json().catch(() => null)) as ({ user: SessionUser } & ApiErrorResponse) | null;
  if (!response.ok || !payload?.user) throw new Error(payload?.error ?? `Permintaan gagal (${response.status}).`);
  return payload;
}

export function LoginCard({
  nextPath,
  authError,
  initialGoogleAuthEnabled,
  initialDemoModeEnabled,
}: LoginCardProps) {
  const router = useRouter();
  const { user: currentUser, googleAuthEnabled, demoModeEnabled, refresh } = useSession(
    undefined,
    {
      googleAuthEnabled: initialGoogleAuthEnabled,
      demoModeEnabled: initialDemoModeEnabled,
    }
  );
  const [mode, setMode] = useState<LoginMode>("citizen");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(authError ? (AUTH_ERROR_MESSAGES[authError] ?? "Login gagal. Coba lagi.") : null);

  async function signOut() {
    setBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      notifySessionChanged();
      refresh();
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function signIn(request: () => Promise<{ user: SessionUser }>) {
    setBusy(true);
    setMessage(null);
    try {
      const { user } = await request();
      notifySessionChanged();
      router.push(nextPath ?? ROLE_HOME[user.role]);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Login gagal. Coba lagi.");
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void signIn(() => postJson("/api/auth/login", { email, password }));
  }

  const googleHref = `/api/auth/google${nextPath ? `?next=${encodeURIComponent(nextPath)}` : ""}`;
  const citizenTab = mode === "citizen";

  return (
    <div className="animate-pop flex w-full max-w-[520px] flex-col gap-[22px] rounded-tl-[28px] rounded-tr-[56px] rounded-b-[28px] border-[1.5px] border-garis-tegas bg-white p-6 sm:rounded-tr-[80px] sm:p-10">
      <h2 className="font-serif text-4xl font-bold text-biru-tua">Masuk</h2>

      {currentUser && (
        <div className="flex flex-col gap-3 rounded-2xl border border-biru-utama/30 bg-biru-muda p-4 text-sm text-biru-tua">
          <p className="leading-snug">
            Kamu sedang masuk sebagai{" "}
            <strong className="font-bold">{currentUser.name}</strong> (
            {DEMO_NOTES[currentUser.role].title}).
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              href={ROLE_HOME[currentUser.role]}
              className="min-h-10 flex-1 px-4 py-2 text-sm"
            >
              Lanjut ke beranda akun
            </Button>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => void signOut()}
              className="min-h-10 bg-white px-4 py-2 text-sm"
            >
              Keluar
            </Button>
          </div>
        </div>
      )}

      <div role="tablist" aria-label="Jalur masuk" className="flex gap-1 rounded-[14px] bg-biru-muda p-[5px]">
        {LOGIN_TABS.map(({ mode: value, label }) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={mode === value}
            onClick={() => setMode(value)}
            className={cn(
              "min-h-11 flex-1 rounded-[10px] py-[11px] text-base transition-colors duration-150",
              mode === value
                ? "border-[1.5px] border-garis-tegas bg-white font-bold text-biru-tua shadow-xs"
                : "font-semibold text-teks-redup hover:text-biru-tua"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {citizenTab ? (
        <div className="animate-fade-in flex flex-col gap-[22px]">
          {googleAuthEnabled ? (
            <a
              href={googleHref}
              className="flex min-h-11 items-center justify-center gap-3 rounded-[14px] border-[1.5px] border-garis-tegas bg-white px-5 py-[15px] text-[17px] font-bold text-biru-tua transition duration-200 hover:-translate-y-0.5 hover:border-biru-utama hover:shadow-sm active:translate-y-0"
            >
              <Image src="/images/masuk/ikon-google.svg" alt="" width={22} height={22} />
              Lanjut dengan Google
            </a>
          ) : (
            <p className="rounded-[14px] border-[1.5px] border-dashed border-garis-tegas px-5 py-[15px] text-center text-[15px] text-teks-redup">
              {demoModeEnabled
                ? "Login Google belum aktif di server ini. Pakai mode demo di bawah atau masuk dengan surel."
                : "Login Google belum aktif di server ini. Masuk menggunakan surel dan kata sandi."}
            </p>
          )}
          <div className="flex items-center gap-3.5">
            <span className="h-px flex-1 bg-garis" />
            <span className="text-[15px] text-teks-redup">atau masuk dengan surel</span>
            <span className="h-px flex-1 bg-garis" />
          </div>
        </div>
      ) : (
        <p className="rounded-[14px] bg-latar px-4 py-3 text-[15px] text-teks-redup">
          Masuk menggunakan akun resmi Admin OPD atau Auditor Inspektorat.
        </p>
      )}

      <form onSubmit={submit} className="flex flex-col gap-[22px]">
        <label className="flex flex-col gap-2 text-base font-bold text-teks">
          Surel
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={citizenTab ? "nama@email.com" : "nama@instansi.go.id"}
            autoComplete="email"
            required
            className={cn(INPUT_CLASS, "font-normal")}
          />
        </label>
        <label className="flex flex-col gap-2 text-base font-bold text-teks">
          Kata sandi
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Kata sandi"
            autoComplete="current-password"
            minLength={6}
            required
            className={cn(INPUT_CLASS, "font-normal")}
          />
        </label>
        {message && (
          <p role="alert" className="text-[15px] font-semibold text-bata">
            {message}
          </p>
        )}
        <Button type="submit" disabled={busy} className="w-full rounded-[14px] px-6 py-4 text-[17px] font-bold">
          {busy ? "Memproses..." : "Masuk"}
        </Button>
      </form>

      {demoModeEnabled && (
        <div className="flex flex-col gap-3 rounded-2xl bg-biru-tua px-[18px] py-5 xl:gap-2.5 xl:bg-latar xl:py-4">
          <p className="font-serif text-xl font-bold text-kunyit xl:font-sans xl:text-base xl:text-biru-tua">
            Mode demo untuk juri
          </p>
          <div className="flex flex-col gap-3 xl:grid xl:grid-cols-3 xl:gap-2">
            {DEMO_ROLES.map(({ role: value }) => (
              <div key={value} className="flex flex-col gap-2 rounded-xl bg-biru-indigo p-4 xl:contents">
                <p className="font-bold text-white xl:hidden">{DEMO_NOTES[value].title}</p>
                <p className="text-sm text-white/80 xl:hidden">{DEMO_NOTES[value].note}</p>
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() => void signIn(() => postJson("/api/auth/demo-switch", { role: value }))}
                  className="w-full rounded-[10px] border-[1.5px] bg-white px-4 py-[9px]"
                >
                  <span className="xl:hidden">{DEMO_LABELS[value]}</span>
                  <span className="hidden xl:inline">{DEMO_NOTES[value].title}</span>
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
