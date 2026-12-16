import Link from "next/link";
import type { ReactNode } from "react";
import {
  Buildings,
  ChartBar,
  ClipboardText,
  MagnifyingGlass,
} from "@phosphor-icons/react/ssr";

type GovernancePath = "/scorecard" | "/opd" | "/auditor";

interface GovernanceShellProps {
  activePath: GovernancePath;
  title: string;
  description: string;
  children: ReactNode;
}

const NAV_ITEMS: {
  href: "/" | GovernancePath;
  label: string;
  kind: "public" | GovernancePath;
}[] = [
  { href: "/", label: "Portal Publik", kind: "public" },
  { href: "/scorecard", label: "Scorecard OPD", kind: "/scorecard" },
  { href: "/opd", label: "Panel OPD", kind: "/opd" },
  { href: "/auditor", label: "Panel Auditor", kind: "/auditor" },
];

function renderNavIcon(kind: "public" | GovernancePath, isActive: boolean) {
  const weight = isActive ? "bold" : "regular";
  if (kind === "public") return <MagnifyingGlass size={16} weight={weight} aria-hidden="true" />;
  if (kind === "/scorecard") return <ChartBar size={16} weight={weight} aria-hidden="true" />;
  if (kind === "/opd") return <Buildings size={16} weight={weight} aria-hidden="true" />;
  return <ClipboardText size={16} weight={weight} aria-hidden="true" />;
}

export function GovernanceShell({
  activePath,
  title,
  description,
  children,
}: GovernanceShellProps) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-2 text-base font-bold tracking-tight text-slate-900"
            >
              <span>Saksidana</span>
            </Link>
            <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
              Dataset Simulasi
            </span>
          </div>

          <nav aria-label="Navigasi panel tata kelola" className="flex flex-wrap items-center gap-2">
            {NAV_ITEMS.map((item) => {
              const isActive = item.href === activePath;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3.5 py-2 text-sm transition-colors ${
                    isActive
                      ? "border border-teal-800 bg-teal-800 font-semibold text-white"
                      : "border border-slate-200 bg-white font-medium text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {renderNavIcon(item.kind, isActive)}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 print:max-w-none print:p-0">
        <div className="print:hidden">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
          <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
            {description}
          </p>
        </div>
        {children}
      </main>
    </div>
  );
}
