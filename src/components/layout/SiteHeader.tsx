"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { List, X } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { NAV_ITEMS } from "@/lib/navigation";
import { useSession } from "@/lib/use-session";

function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function Brand({ tone = "dark" }: { tone?: "dark" | "light" }) {
  return (
    <Link
      href="/"
      className={cn(
        "text-[28px] leading-[1.4] font-extrabold tracking-[-0.56px]",
        tone === "dark" ? "text-biru-indigo" : "text-white"
      )}
    >
      Saksi<span className={tone === "dark" ? "text-biru-utama" : "text-biru-langit"}>Dana</span>
    </Link>
  );
}

function AccountAction({ onNavigate, className }: { onNavigate?: () => void; className?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, refresh } = useSession(pathname);

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    onNavigate?.();
    refresh();
    router.push("/");
    router.refresh();
  }

  return (
    <div className={cn("items-center gap-3", className)}>
      {user ? (
        <>
          <span className="max-w-[160px] truncate text-[15px] font-semibold text-biru-tua">{user.name}</span>
          <Button variant="outline" onClick={signOut} className="px-4 py-2">
            Keluar
          </Button>
        </>
      ) : (
        <Button href="/masuk" onClick={onNavigate}>
          Masuk
        </Button>
      )}
    </div>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <header className="page-x flex items-center justify-between gap-6 border-b border-garis bg-white py-[22px]">
      <Brand />

      <nav aria-label="Navigasi utama" className="hidden items-center gap-10 lg:flex">
        {NAV_ITEMS.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(pathname, href) ? "page" : undefined}
            className={cn(
              "text-base leading-[1.4]",
              isActive(pathname, href) ? "font-bold text-biru-utama" : "font-medium text-teks"
            )}
          >
            {label}
          </Link>
        ))}
      </nav>

      <AccountAction className="hidden lg:flex" />

      <Dialog.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
        <Dialog.Trigger
          aria-label="Buka menu"
          className="flex size-11 items-center justify-center rounded-xl border border-garis text-biru-indigo lg:hidden"
        >
          <List size={24} weight="bold" aria-hidden="true" />
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-biru-tua/50 lg:hidden" />
          <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-[min(320px,85vw)] flex-col gap-8 bg-white p-6 lg:hidden">
            <div className="flex items-center justify-between">
              <Dialog.Title className="text-lg font-bold text-biru-indigo">Menu</Dialog.Title>
              <Dialog.Close
                aria-label="Tutup menu"
                className="flex size-11 items-center justify-center rounded-xl border border-garis text-biru-indigo"
              >
                <X size={24} weight="bold" aria-hidden="true" />
              </Dialog.Close>
            </div>
            <Dialog.Description className="sr-only">Daftar halaman SaksiDana</Dialog.Description>
            <nav aria-label="Navigasi seluler" className="flex flex-col gap-1">
              {NAV_ITEMS.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setDrawerOpen(false)}
                  aria-current={isActive(pathname, href) ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center rounded-xl px-3 text-base",
                    isActive(pathname, href)
                      ? "bg-biru-muda font-bold text-biru-utama"
                      : "font-medium text-teks"
                  )}
                >
                  {label}
                </Link>
              ))}
            </nav>
            <AccountAction onNavigate={() => setDrawerOpen(false)} className="flex" />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </header>
  );
}
