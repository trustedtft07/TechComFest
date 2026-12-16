import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export const FIELD_CONTROL =
  "w-full rounded-xl border-[1.5px] border-garis-tegas bg-white px-[18px] py-3.5 text-[17px] leading-[1.4] text-teks placeholder:text-teks-redup disabled:bg-latar";

type FieldProps = {
  label: string;
  children: ReactNode;
  className?: string;
};

export function Field({ label, children, className }: FieldProps) {
  return (
    <label className={cn("flex flex-col gap-2", className)}>
      <span className="text-base leading-normal font-bold text-teks">
        {label}
      </span>
      {children}
    </label>
  );
}
