import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { VERIFICATION_STATUS_SHORT_LABELS } from "@/lib/format";

export type ExploreFilters = {
  search?: string;
  region?: string;
  type?: string;
  status?: string;
  agencyId?: string;
};

type FilterPanelProps = {
  filters: ExploreFilters;
  regions: string[];
};

const TYPE_OPTIONS = [
  { value: "infrastructure", label: "Infrastruktur" },
  { value: "aid", label: "Bantuan" },
] as const;

const FIELD_CLASS = "flex min-w-0 flex-col gap-0.5 rounded-[14px] bg-latar px-4 py-3 lg:px-5";
const CONTROL_CLASS = "w-full bg-transparent text-[15px] font-semibold text-teks focus:outline-none";

function SelectField({
  name,
  label,
  allLabel,
  value,
  options,
}: {
  name: string;
  label: string;
  allLabel: string;
  value?: string;
  options: ReadonlyArray<{ value: string; label: string }>;
}): ReactNode {
  return (
    <label className={`${FIELD_CLASS} lg:w-[200px]`}>
      <span className="text-[11px] font-medium text-teks-redup">{label}</span>
      <select name={name} defaultValue={value ?? ""} className={CONTROL_CLASS}>
        <option value="">{allLabel}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function FilterPanel({ filters, regions }: FilterPanelProps) {
  return (
    <form
      action="/jelajah"
      role="search"
      className="flex flex-col gap-3.5 rounded-3xl border border-garis bg-white p-[18px] lg:flex-row lg:items-center"
    >
      <label className={`${FIELD_CLASS} flex-1`}>
        <span className="text-[11px] font-medium text-teks-redup">Cari</span>
        <input
          type="search"
          name="search"
          defaultValue={filters.search ?? ""}
          placeholder="Nama proyek, desa, atau instansi"
          className={`${CONTROL_CLASS} placeholder:text-teks`}
        />
      </label>
      <SelectField
        name="region"
        label="Wilayah"
        allLabel="Semua kecamatan"
        value={filters.region}
        options={regions.map((region) => ({ value: region, label: region }))}
      />
      <div className="grid grid-cols-2 gap-3.5 lg:contents">
        <SelectField name="type" label="Jenis program" allLabel="Semua jenis" value={filters.type} options={TYPE_OPTIONS} />
        <SelectField
          name="status"
          label="Status verifikasi"
          allLabel="Semua status"
          value={filters.status}
          options={Object.entries(VERIFICATION_STATUS_SHORT_LABELS).map(([value, label]) => ({ value, label }))}
        />
      </div>
      <Button type="submit" className="rounded-[14px] px-[34px] py-5">
        Cari
      </Button>
    </form>
  );
}
