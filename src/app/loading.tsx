import { SkeletonRows } from "@/components/ui/StateMessage";

export default function Loading() {
  return (
    <div className="page-x flex flex-col gap-6 py-16">
      <span className="h-9 w-72 animate-pulse rounded-xl bg-biru-langit" />
      <span className="h-5 w-full max-w-[560px] animate-pulse rounded-lg bg-garis" />
      <SkeletonRows rows={3} />
    </div>
  );
}
