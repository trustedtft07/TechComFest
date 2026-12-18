"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { CaretRight, List, X } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { cleanDisplayName } from "@/lib/format";
import { DRAWER_ITEMS, NAV_ITEMS, ROLE_PANEL_LINK } from "@/lib/navigation";
import { notifySessionChanged, useSession } from "@/lib/use-session";
import type { SessionUser } from "@/types";

function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

const HEADER_SCROLLED_PX = 8;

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
            "flex min-h-12 items-center justify-between rounded-xl px-3 text-[17px] transition-colors duration-150",
            isActive(pathname, href)
              ? "bg-biru-muda font-bold text-biru-utama"
              : "font-semibold text-teks hover:bg-latar",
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
  user,
  refresh,
  onNavigate,
  className,
  compactName = false,
}: {
  user: SessionUser | null | undefined;
  refresh: () => void;
  onNavigate?: () => void;
  className?: string;
  compactName?: boolean;
}) {
  const router = useRouter();

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    notifySessionChanged();
    onNavigate?.();
    refresh();
    router.push("/");
    router.refresh();
  }

  return (
    <div className={cn("items-center gap-3", className)}>
      {user ? (
        <>
          <span
            className={cn(
              "truncate text-[15px] font-semibold text-biru-tua",
              compactName ? "hidden max-w-[200px] xl:inline" : "max-w-[230px]",
            )}
          >
            {cleanDisplayName(user.name)}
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
  const { user, refresh } = useSession(pathname);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const panelLink = user ? ROLE_PANEL_LINK[user.role] : undefined;
  const desktopNavItems = panelLink ? [...NAV_ITEMS, panelLink] : NAV_ITEMS;

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > HEADER_SCROLLED_PX);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "page-x sticky top-0 z-[1100] flex items-center justify-between gap-6 border-b py-[22px] transition-[background-color,box-shadow] duration-300 print:static",
        scrolled
          ? "border-garis/60 bg-white shadow-[0_6px_24px_#0f295c14] lg:bg-white/90 lg:backdrop-blur-sm"
          : "border-garis bg-white",
      )}
    >
      <Brand />

      <nav
        aria-label="Navigasi utama"
        className="hidden items-center gap-6 lg:flex xl:gap-9"
      >
        {desktopNavItems.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(pathname, href) ? "page" : undefined}
            className={cn(
              "relative py-1 text-base leading-[1.4] whitespace-nowrap transition-colors duration-200 hover:text-biru-utama after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:rounded-full after:bg-biru-utama after:transition-transform after:duration-200",
              isActive(pathname, href)
                ? "font-bold text-biru-utama after:scale-x-100"
                : "font-medium text-teks after:scale-x-0 hover:after:scale-x-100",
            )}
          >
            {label}
          </Link>
        ))}
      </nav>

      <AccountAction
        user={user}
        refresh={refresh}
        compactName={Boolean(panelLink)}
        className="hidden lg:flex"
      />

      <Dialog.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
        <Dialog.Trigger
          aria-label="Buka menu"
          className="flex size-11 items-center justify-center rounded-xl border border-garis text-biru-indigo lg:hidden"
        >
          <List size={24} weight="bold" aria-hidden="true" />
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="animate-overlay fixed inset-0 z-[1200] bg-biru-tua/55 lg:hidden" />
          <Dialog.Content className="animate-drawer fixed inset-y-0 right-0 z-[1201] flex w-[304px] max-w-[85vw] flex-col gap-6 overflow-y-auto border-l border-garis bg-white p-6 shadow-2xl focus:outline-none lg:hidden">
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
            {panelLink && (
              <DrawerLinks
                title="Panel"
                items={[panelLink]}
                pathname={pathname}
                onNavigate={() => setDrawerOpen(false)}
              />
            )}
            <div className="mt-auto flex flex-col gap-4 border-t border-garis pt-4">
              <AccountAction
                user={user}
                refresh={refresh}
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
