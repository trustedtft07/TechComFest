import Image from "next/image";
import type { ReactNode } from "react";
import { SectionLabel } from "@/components/ui/SectionLabel";

type PanelHeroProps = {
  label: string;
  title: string;
  description: string;
  badges?: ReactNode;
  aside: ReactNode;
};

export function PanelHero({
  label,
  title,
  description,
  badges,
  aside,
}: PanelHeroProps) {
  return (
    <section className="relative overflow-hidden rounded-br-[64px] bg-biru-tua lg:rounded-br-[110px]">
      <Image
        src="/images/jembatan.webp"
        alt=""
        fill
        sizes="100vw"
        className="object-cover"
        priority
      />
      <div className="absolute inset-0 bg-linear-to-r from-[#174040f2] to-[#17404080]" />
      <div className="page-x relative flex flex-col items-start gap-10 py-16 lg:flex-row lg:min-h-[400px] lg:items-center lg:justify-between lg:gap-12 lg:py-16">
        <div className="animate-fade-up flex min-w-0 flex-col items-start gap-5 lg:max-w-[640px]">
          <SectionLabel tone="light">{label}</SectionLabel>
          <h1 className="font-serif text-[40px] leading-[1.16] font-bold text-white sm:text-[52px]">
            {title}
          </h1>
          <p className="text-[19px] leading-normal text-white">{description}</p>
          {badges && (
            <div className="flex flex-wrap gap-2.5 pt-1">{badges}</div>
          )}
        </div>
        <div className="animate-pop w-full lg:w-auto" style={{ animationDelay: "100ms" }}>
          {aside}
        </div>
      </div>
    </section>
  );
}
