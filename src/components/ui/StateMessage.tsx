import {
  ArrowsClockwise,
  Tray,
  WifiSlash,
} from "@phosphor-icons/react/dist/ssr";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";

type StateMessageProps = {
  title: string;
  text: string;
  action?: ReactNode;
  className?: string;
};

export function EmptyState({
  title,
  text,
  action,
  className,
}: StateMessageProps) {
  return (
    <div
      className={`flex flex-col items-center gap-3 rounded-3xl bg-latar px-6 py-10 text-center ${className ?? ""}`}
    >
      <span className="flex size-20 items-center justify-center rounded-full bg-biru-muda text-biru-utama">
        <Tray size={36} aria-hidden="true" />
      </span>
      <h3 className="font-serif text-[22px] font-bold text-biru-tua">
        {title}
      </h3>
      <p className="max-w-[360px] text-[15px] leading-normal text-teks-redup">
        {text}
      </p>
      {action}
    </div>
  );
}

export function ErrorState({
  title,
  text,
  onRetry,
  code,
  action,
  className,
}: StateMessageProps & { onRetry?: () => void; code?: string }) {
  return (
    <div
      role="alert"
      className={`flex flex-col items-center gap-3 rounded-3xl border-[1.5px] border-bata/30 bg-anomali-latar/50 px-6 py-10 text-center ${className ?? ""}`}
    >
      <span className="flex size-20 items-center justify-center rounded-full bg-white text-bata">
        <WifiSlash size={36} aria-hidden="true" />
      </span>
      <h3 className="font-serif text-[22px] font-bold text-bata">{title}</h3>
      <p className="max-w-[360px] text-[15px] leading-normal text-teks-redup">
        {text}
      </p>
      {code && (
        <p className="text-xs font-semibold text-bata">Kode galat {code}</p>
      )}
      {onRetry && (
        <Button onClick={onRetry} className="gap-2 bg-bata hover:bg-bata/90">
          <ArrowsClockwise size={18} weight="bold" aria-hidden="true" />
          Coba lagi
        </Button>
      )}
      {action}
    </div>
  );
}

export function SkeletonRows({
  rows = 3,
  label = "Memuat data",
}: {
  rows?: number;
  label?: string;
}) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-3">
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className="flex flex-col gap-4 rounded-2xl bg-latar p-4 sm:flex-row sm:items-center"
        >
          <span className="h-28 w-full shrink-0 animate-pulse rounded-xl sm:size-16 bg-biru-langit" />
          <span className="flex w-full flex-1 flex-col gap-2">
            <span className="h-4 w-2/3 animate-pulse rounded bg-biru-langit" />
            <span className="h-3 w-1/2 animate-pulse rounded bg-garis" />
          </span>
          <span className="hidden h-10 w-20 animate-pulse rounded-xl sm:block bg-biru-langit" />
        </div>
      ))}
      <span className="sr-only">{label}</span>
    </div>
  );
}
