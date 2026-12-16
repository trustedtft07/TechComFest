"use client";

import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/StateMessage";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="page-x flex flex-col items-center gap-4 py-20">
      <ErrorState
        title="Data gagal dimuat"
        text="Koneksi terputus atau server sedang sibuk. Datamu aman, tidak ada yang hilang."
        onRetry={reset}
        className="w-full max-w-[560px]"
      />
      <Button href="/" variant="outline">
        Ke beranda
      </Button>
    </section>
  );
}
