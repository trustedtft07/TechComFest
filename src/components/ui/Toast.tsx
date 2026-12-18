"use client";

import { CheckCircle, Info, WarningCircle, X } from "@phosphor-icons/react";
import Link from "next/link";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";

const TOAST_MS = 5000;

const TONES = {
  success: {
    Icon: CheckCircle,
    box: "border-biru-utama bg-white",
    icon: "bg-biru-utama text-white",
    action: "text-biru-utama",
    bar: "bg-biru-utama",
  },
  error: {
    Icon: WarningCircle,
    box: "border-bata bg-white",
    icon: "bg-bata text-white",
    action: "text-bata",
    bar: "bg-bata",
  },
  info: {
    Icon: Info,
    box: "border-kunyit bg-[#fffaf0]",
    icon: "bg-kunyit text-biru-tua",
    action: "text-biru-tua",
    bar: "bg-kunyit",
  },
} as const;

export type ToastInput = {
  tone: keyof typeof TONES;
  title: string;
  text?: string;
  actionLabel?: string;
  href?: string;
};

type ToastItem = ToastInput & { id: number };

const ToastContext = createContext<(toast: ToastInput) => void>(
  () => undefined,
);

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const push = useCallback(
    (toast: ToastInput) => {
      const id = Date.now() + Math.random();
      setItems((current) => [...current.slice(-3), { ...toast, id }]);
      window.setTimeout(() => dismiss(id), TOAST_MS);
    },
    [dismiss],
  );

  const value = useMemo(() => push, [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-3 top-24 z-[1400] flex flex-col gap-3 lg:inset-x-auto lg:right-5 lg:w-[380px] print:hidden"
      >
        {items.map(({ id, tone, title, text, actionLabel, href }) => {
          const { Icon, box, icon, action, bar } = TONES[tone];
          return (
            <div
              key={id}
              role={tone === "error" ? "alert" : "status"}
              className={cn(
                "animate-toast pointer-events-auto relative flex gap-3 overflow-hidden rounded-2xl border-[1.5px] p-4 shadow-[0_12px_32px_#0f295c1f]",
                box,
              )}
            >
              <span
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-full",
                  icon,
                )}
              >
                <Icon size={22} weight="bold" aria-hidden="true" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="text-base font-bold text-biru-tua">{title}</p>
                {text && (
                  <p className="text-sm leading-snug text-teks-redup">{text}</p>
                )}
                {actionLabel && href && (
                  <Link
                    href={href}
                    onClick={() => dismiss(id)}
                    className={cn("pt-1 text-sm font-bold", action)}
                  >
                    {actionLabel}
                  </Link>
                )}
              </div>
              <button
                type="button"
                aria-label="Tutup pesan"
                onClick={() => dismiss(id)}
                className="flex size-8 shrink-0 items-center justify-center rounded-lg text-teks-redup hover:bg-biru-muda"
              >
                <X size={16} weight="bold" aria-hidden="true" />
              </button>
              <span
                className={cn(
                  "animate-toast-timer absolute inset-x-0 bottom-0 h-1",
                  bar,
                )}
              />
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
