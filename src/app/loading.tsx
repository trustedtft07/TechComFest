export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="page-x flex flex-col gap-4 py-24">
      <span className="h-9 w-72 animate-pulse rounded-xl bg-biru-langit" />
      <span className="h-5 w-full max-w-[560px] animate-pulse rounded-lg bg-garis" />
      <span className="h-5 w-full max-w-[480px] animate-pulse rounded-lg bg-garis" />
      <span className="sr-only">Memuat data</span>
    </div>
  );
}
