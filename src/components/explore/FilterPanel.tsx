import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { cleanDisplayName, VERIFICATION_STATUS_SHORT_LABELS } from "@/lib/format";

export type ExploreFilters = {
  search?: string;
  region?: string;
  type?: string;
  category?: string;
  status?: string;
  sort?: string;
  agencyId?: string;
};

type FilterPanelProps = {
  filters: ExploreFilters;
  regions: string[];
  categories: string[];
  activeAgencyName?: string;
};

const TYPE_OPTIONS = [
  { value: "infrastructure", label: "Infrastruktur" },
  { value: "aid", label: "Bantuan" },
] as const;

const SORT_OPTIONS = [
  { value: "gap_desc", label: "Skor celah tertinggi" },
  { value: "budget_desc", label: "Anggaran terbesar" },
  { value: "recent", label: "Terbaru" },
] as const;

const FIELD_CLASS =
  "flex min-w-0 flex-col gap-0.5 rounded-[14px] bg-latar px-4 py-3 focus-within:ring-2 focus-within:ring-biru-utama lg:px-4";
const CONTROL_CLASS =
  "w-full bg-transparent text-[15px] font-semibold text-teks focus:outline-none";

function SelectField({
  name,
  label,
  allLabel,
  value,
  options,
  className,
}: {
  name: string;
  label: string;
  allLabel?: string;
  value?: string;
  options: ReadonlyArray<{ value: string; label: string }>;
  className?: string;
}): ReactNode {
  return (
    <label className={`${FIELD_CLASS} ${className ?? ""}`}>
      <span className="text-[11px] font-medium text-teks-redup">{label}</span>
      <select name={name} defaultValue={value ?? ""} className={CONTROL_CLASS}>
        {allLabel && <option value="">{allLabel}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function FilterPanel({
  filters,
  regions,
  categories,
  activeAgencyName,
}: FilterPanelProps) {
  return (
    <div className="flex flex-col gap-3">
      {filters.agencyId && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-biru-utama/30 bg-biru-muda px-4 py-2.5 text-sm text-biru-tua">
          <span>
            Menampilkan program khusus instansi:{" "}
            <strong className="font-bold">
              {activeAgencyName ? cleanDisplayName(activeAgencyName) : filters.agencyId}
            </strong>
          </span>
          <Link href="/jelajah" className="font-bold text-biru-utama underline">
            Tampilkan semua instansi
          </Link>
        </div>
      )}
      <form
        action="/jelajah"
        role="search"
        className="flex flex-col gap-3 rounded-3xl border border-garis bg-white p-4 sm:p-[18px]"
      >
        {filters.agencyId && (
          <input type="hidden" name="agencyId" value={filters.agencyId} />
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-6 lg:grid-cols-12">
          <label className={`${FIELD_CLASS} col-span-2 sm:col-span-6 lg:col-span-5`}>
            <span className="text-[11px] font-medium text-teks-redup">Cari</span>
            <input
              type="search"
              name="search"
              defaultValue={filters.search ?? ""}
              placeholder="Proyek, desa, atau instansi"
              className={`${CONTROL_CLASS} placeholder:font-normal placeholder:text-teks-redup`}
            />
          </label>
          <SelectField
            name="region"
            label="Wilayah"
            allLabel="Semua wilayah"
            value={filters.region}
            options={regions.map((region) => ({ value: region, label: region }))}
            className="sm:col-span-2 lg:col-span-3"
          />
          <SelectField
            name="type"
            label="Jenis"
            allLabel="Semua jenis"
            value={filters.type}
            options={TYPE_OPTIONS}
            className="sm:col-span-2 lg:col-span-2"
          />
          <SelectField
            name="status"
            label="Status"
            allLabel="Semua status"
            value={filters.status}
            options={Object.entries(VERIFICATION_STATUS_SHORT_LABELS).map(
              ([value, label]) => ({ value, label }),
            )}
            className="sm:col-span-2 lg:col-span-2"
          />
          <SelectField
            name="category"
            label="Kategori"
            allLabel="Semua kategori"
            value={filters.category}
            options={categories.map((category) => ({
              value: category,
              label: category,
            }))}
            className="sm:col-span-2 lg:col-span-5"
          />
          <SelectField
            name="sort"
            label="Urutkan"
            value={filters.sort ?? "gap_desc"}
            options={SORT_OPTIONS}
            className="col-span-2 sm:col-span-2 lg:col-span-4"
          />
          <Button
            type="submit"
            className="col-span-2 rounded-[14px] px-7 py-4 sm:col-span-2 lg:col-span-3"
          >
            Terapkan
          </Button>
        </div>
      </form>
    </div>
  );
}
