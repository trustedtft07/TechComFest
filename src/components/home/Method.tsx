import Image from "next/image";

const STEPS = [
  {
    title: "Pencatatan terbuka",
    note: "Anggaran dan target tiap program dicatat terbuka.",
  },
  {
    title: "Bukti dari lapangan",
    note: "Warga dan petugas mengirim foto berkala ber-GPS.",
  },
  {
    title: "Penandaan otomatis",
    note: "Selisih dana dan wujud fisik ditandai tanpa menunggu laporan.",
  },
  {
    title: "Jawaban instansi",
    note: "Dinas terkait menjelaskan temuan di halaman yang sama.",
  },
] as const;

export function Method() {
  return (
    <section className="page-x flex flex-col gap-12 bg-latar py-20 sm:py-24 lg:flex-row lg:gap-20 lg:py-32">
      <div className="flex flex-col gap-3.5 lg:w-[480px] lg:shrink-0">
        <h2 className="font-serif text-[30px] sm:text-[40px] leading-[1.12] font-bold tracking-[-0.4px] text-biru-indigo">
          Cara kami memeriksa
        </h2>
        <p className="text-[17px] leading-[1.4] text-teks-redup">
          Empat langkah dari anggaran sampai temuan, semuanya bisa kamu lihat
          sendiri.
        </p>
        <div className="relative mt-2.5 h-[220px] w-full max-w-[480px] sm:h-[330px]">
          <Image
            src="/images/puskesmas.webp"
            alt="Bangunan puskesmas pembantu yang sedang direhabilitasi"
            fill
            sizes="(min-width: 1024px) 480px, 100vw"
            className="rounded-t-[140px] rounded-b-[28px] object-cover"
          />
          <div className="absolute top-0 left-0 flex size-32 items-center justify-center rounded-full bg-kunyit text-center text-[17px] leading-[1.15] font-extrabold text-biru-indigo">
            <span>
              Data
              <br />
              terbuka
            </span>
          </div>
        </div>
      </div>

      <ol className="flex flex-1 flex-col gap-2 rounded-[28px] border border-garis bg-white px-6 py-7 sm:px-9">
        {STEPS.map(({ title, note }, index) => (
          <li
            key={title}
            className="flex items-center gap-4 border-t border-garis py-4 transition-colors duration-150 last:border-b hover:bg-latar/60 sm:gap-5 sm:px-2 sm:py-[22px]"
          >
            <span className="flex size-[52px] shrink-0 items-center justify-center rounded-full bg-biru-indigo text-[22px] leading-none font-extrabold text-white">
              {index + 1}
            </span>
            <div className="flex flex-col gap-1 leading-[1.4]">
              <h3 className="text-xl font-bold text-biru-indigo">{title}</h3>
              <p className="text-[15px] text-teks-redup">{note}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
