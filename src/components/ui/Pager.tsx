import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";

type PagerProps = {
  page: number;
  pageSize: number;
  total: number;
  noun: string;
  onChange: (page: number) => void;
  onDark?: boolean;
};

const BUTTON_BASE =
  "flex size-11 items-center justify-center rounded-xl border-[1.5px] text-sm font-bold transition duration-150 active:scale-95 disabled:opacity-40 disabled:active:scale-100";
const BUTTON_IDLE =
  "border-garis-tegas bg-white text-biru-tua hover:border-biru-utama";
const BUTTON_ACTIVE = "border-biru-utama bg-biru-utama text-white";

export function paginate<T>(
  items: T[],
  page: number,
  pageSize: number,
): { items: T[]; page: number } {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(Math.max(page, 1), pageCount);
  return {
    items: items.slice((current - 1) * pageSize, current * pageSize),
    page: current,
  };
}

export function Pager({
  page,
  pageSize,
  total,
  noun,
  onChange,
  onDark,
}: PagerProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;

  const first = (page - 1) * pageSize + 1;
  const last = Math.min(total, page * pageSize);

  return (
    <nav
      aria-label={`Halaman ${noun}`}
      className="flex flex-col items-center gap-3 pt-2"
    >
      <p
        className={cn("text-sm", onDark ? "text-white/80" : "text-teks-redup")}
      >
        Menampilkan {first}-{last} dari {total} {noun}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <button
          type="button"
          aria-label="Halaman sebelumnya"
          disabled={page === 1}
          onClick={() => onChange(page - 1)}
          className={cn(BUTTON_BASE, BUTTON_IDLE)}
        >
          <CaretLeft size={16} weight="bold" />
        </button>
        {Array.from({ length: pageCount }, (_, index) => index + 1).map(
          (number) => (
            <button
              key={number}
              type="button"
              aria-current={number === page ? "page" : undefined}
              onClick={() => onChange(number)}
              className={cn(
                BUTTON_BASE,
                number === page ? BUTTON_ACTIVE : BUTTON_IDLE,
              )}
            >
              {number}
            </button>
          ),
        )}
        <button
          type="button"
          aria-label="Halaman berikutnya"
          disabled={page === pageCount}
          onClick={() => onChange(page + 1)}
          className={cn(BUTTON_BASE, BUTTON_IDLE)}
        >
          <CaretRight size={16} weight="bold" />
        </button>
      </div>
    </nav>
  );
}
