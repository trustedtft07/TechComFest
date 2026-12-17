import Link from "next/link";
import type { ButtonHTMLAttributes, MouseEventHandler, ReactNode } from "react";
import { cn } from "@/lib/cn";

const VARIANTS = {
  primary: "bg-biru-utama text-white hover:bg-biru-indigo",
  dark: "bg-biru-tua text-white hover:bg-biru-indigo",
  accent: "bg-kunyit text-biru-tua hover:bg-[#cfa969]",
  outline: "border border-biru-utama text-biru-utama hover:bg-biru-muda",
  light: "bg-white text-biru-indigo hover:bg-biru-muda",
  "outline-light": "border border-white text-white hover:bg-white/10",
} as const;

type ButtonProps = {
  variant?: keyof typeof VARIANTS;
  href?: string;
  className?: string;
  children: ReactNode;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children">;

export function Button({
  variant = "primary",
  href,
  className,
  children,
  onClick,
  ...buttonProps
}: ButtonProps) {
  const classes = cn(
    "inline-flex min-h-11 items-center justify-center rounded-xl px-[26px] py-3.5 text-center text-[15px] font-semibold leading-[1.4] sm:whitespace-nowrap transition duration-200 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:hover:translate-y-0",
    VARIANTS[variant],
    className,
  );

  if (href) {
    return (
      <Link
        href={href}
        onClick={onClick as MouseEventHandler<HTMLAnchorElement> | undefined}
        className={classes}
      >
        {children}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={classes} {...buttonProps}>
      {children}
    </button>
  );
}
