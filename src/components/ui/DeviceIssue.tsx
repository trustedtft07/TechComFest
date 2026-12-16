import type { ReactNode } from "react";

type DeviceIssueProps = {
  icon: ReactNode;
  title: string;
  text: string;
  steps?: string[];
  checks?: { ok: boolean; title: string; text: string }[];
  children?: ReactNode;
};

export function DeviceIssue({
  icon,
  title,
  text,
  steps,
  checks,
  children,
}: DeviceIssueProps) {
  return (
    <div
      role="alert"
      className="animate-pop flex flex-col items-center gap-3 rounded-3xl border-[1.5px] border-bata/40 bg-white p-6 text-center"
    >
      <span className="relative flex size-20 items-center justify-center rounded-full bg-anomali-latar text-bata">
        {icon}
        <span
          aria-hidden
          className="absolute right-0 bottom-0 flex size-6 items-center justify-center rounded-full bg-bata text-sm font-bold text-white"
        >
          ×
        </span>
      </span>
      <p className="font-serif text-xl font-bold text-biru-tua">{title}</p>
      <p className="text-[15px] leading-normal text-teks-redup">{text}</p>
      {steps && (
        <div className="flex w-full flex-col gap-2 rounded-xl bg-latar p-3.5 text-left">
          <p className="text-[11px] font-bold tracking-[1.2px] text-teks-redup uppercase">
            Cara mengaktifkan
          </p>
          <ol className="flex flex-col gap-2">
            {steps.map((step, index) => (
              <li
                key={step}
                className="flex items-center gap-2.5 text-sm text-teks"
              >
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-biru-utama text-xs font-bold text-white">
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </div>
      )}
      {checks && (
        <ul className="flex w-full flex-col divide-y divide-garis rounded-2xl border-[1.5px] border-garis-tegas px-4 text-left">
          {checks.map(({ ok, title: checkTitle, text: checkText }) => (
            <li key={checkTitle} className="flex items-start gap-3 py-3">
              <span
                aria-hidden
                className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${ok ? "bg-biru-utama" : "bg-bata"}`}
              >
                {ok ? "✓" : "!"}
              </span>
              <span className="flex flex-col">
                <span className="font-bold text-biru-tua">{checkTitle}</span>
                <span className="text-sm text-teks-redup">{checkText}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {children && (
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          {children}
        </div>
      )}
    </div>
  );
}
