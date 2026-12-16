"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { CaretRight, List, X } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { DRAWER_ITEMS, NAV_ITEMS, PANEL_ITEMS } from "@/lib/navigation";
import { useSession } from "@/lib/use-session";

function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

const HEADER_SCROLLED_PX = 8;
const HEADER_SCROLL_DELTA_PX = 6;
const HEADER_HIDE_AFTER_PX = 120;

export function Brand({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const dark = tone === "dark";

  return (
    <Link
      href="/"
      className={cn(
        "group/brand flex items-center gap-3 text-[28px] leading-[1.4] font-extrabold tracking-[-0.56px]",
        dark ? "text-biru-indigo" : "text-white",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "flex size-11 shrink-0 items-center transition-transform duration-300 group-hover/brand:-rotate-6 group-hover/brand:scale-105 justify-center rounded-[10px] font-serif text-[22px] leading-none font-bold tracking-[-0.88px]",
          dark ? "bg-biru-logo text-latar" : "bg-latar text-biru-logo",
        )}
      >
        SD
      </span>
      <span>
        Saksi
        <span className={dark ? "text-biru-utama" : "text-biru-langit"}>
          Dana
        </span>
      </span>
    </Link>
  );
}

function DrawerLinks({
  title,
  items,
  pathname,
  onNavigate,
}: {
  title: string;
  items: ReadonlyArray<{ href: string; label: string }>;
  pathname: string;
  onNavigate: () => void;
}) {
  return (
    <nav aria-label={title} className="flex flex-col gap-1">
      <p className="px-3 pb-1 text-[13px] font-bold tracking-[1.2px] text-teks-redup uppercase">
        {title}
      </p>
      {items.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          onClick={onNavigate}
          aria-current={isActive(pathname, href) ? "page" : undefined}
          className={cn(
            "flex min-h-12 items-center justify-between rounded-xl px-3 text-[17px]",
            isActive(pathname, href)
              ? "bg-biru-muda font-bold text-biru-utama"
              : "font-semibold text-teks",
          )}
        >
          {label}
          <CaretRight size={16} weight="bold" aria-hidden="true" />
        </Link>
      ))}
    </nav>
  );
}

function AccountAction({
  onNavigate,
  className,
}: {
  onNavigate?: () => void;
  className?: string;
}) {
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
          <span className="max-w-[160px] truncate text-[15px] font-semibold text-biru-tua">
            {user.name}
          </span>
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
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    function onScroll() {
      const y = window.scrollY;
      setScrolled(y > HEADER_SCROLLED_PX);
      if (Math.abs(y - lastY) > HEADER_SCROLL_DELTA_PX) {
        setHidden(y > lastY && y > HEADER_HIDE_AFTER_PX);
        lastY = y;
      }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "page-x sticky top-0 z-30 flex items-center justify-between gap-6 border-b py-[22px] transition-[transform,background-color,box-shadow] duration-300 print:static",
        scrolled
          ? "border-garis/60 bg-white/80 shadow-[0_6px_24px_#0f295c14] backdrop-blur-md"
          : "border-garis bg-white",
        hidden && !drawerOpen && "-translate-y-full",
      )}
    >
      <Brand />

      <nav
        aria-label="Navigasi utama"
        className="hidden items-center gap-10 lg:flex"
      >
        {NAV_ITEMS.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(pathname, href) ? "page" : undefined}
            className={cn(
              "text-base leading-[1.4]",
              isActive(pathname, href)
                ? "font-bold text-biru-utama"
                : "font-medium text-teks",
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
          <Dialog.Content className="fixed inset-0 z-50 flex flex-col gap-6 overflow-y-auto bg-white p-6 lg:hidden">
            <div className="flex items-center justify-between">
              <Dialog.Title className="sr-only">Menu</Dialog.Title>
              <div onClick={() => setDrawerOpen(false)}>
                <Brand />
              </div>
              <Dialog.Close
                aria-label="Tutup menu"
                className="flex size-11 items-center justify-center rounded-xl border border-garis text-biru-indigo"
              >
                <X size={24} weight="bold" aria-hidden="true" />
              </Dialog.Close>
            </div>
            <Dialog.Description className="sr-only">
              Daftar halaman SaksiDana
            </Dialog.Description>
            <DrawerLinks
              title="Menu"
              items={DRAWER_ITEMS}
              pathname={pathname}
              onNavigate={() => setDrawerOpen(false)}
            />
            <DrawerLinks
              title="Panel"
              items={PANEL_ITEMS}
              pathname={pathname}
              onNavigate={() => setDrawerOpen(false)}
            />
            <div className="mt-auto flex flex-col gap-4">
              <p className="text-sm text-teks-redup">
                Dataset Simulasi untuk Techcomfest 2027. Foto dan angka adalah
                contoh, bukan data resmi pemerintah.
              </p>
              <AccountAction
                onNavigate={() => setDrawerOpen(false)}
                className="flex [&>*]:flex-1"
              />
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </header>
  );
}
