export default function HomePage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
        Saksidana
      </h1>
      <p className="mt-3 text-base leading-relaxed text-slate-700">
        Fondasi repositori dan mesin deteksi Reality Gap aktif. Antarmuka publik,
        peta interaktif, dan panel instansi sedang disiapkan sesuai pembagian kerja
        tim.
      </p>
      <p className="mt-4 text-sm text-slate-600">
        Status kesiapan server dapat diperiksa melalui endpoint{" "}
        <a
          href="/api/health"
          className="font-medium text-teal-800 underline underline-offset-4"
        >
          /api/health
        </a>
        .
      </p>
    </main>
  );
}
