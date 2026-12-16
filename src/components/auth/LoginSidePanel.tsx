import Image from "next/image";

const ROLE_CARDS = [
  { icon: "warga", title: "Warga", note: "Masuk dengan Google, tanpa kata sandi" },
  { icon: "instansi", title: "Instansi", note: "Akun admin dinas dari Inspektorat" },
  { icon: "auditor", title: "Auditor", note: "Akun pemeriksa Inspektorat" },
] as const;

export function LoginSidePanel({ programCount }: { programCount: number }) {
  return (
    <div className="relative hidden flex-col gap-6 bg-biru-tua px-5 py-14 sm:px-[120px] sm:pr-16 xl:flex xl:min-h-[920px] xl:w-[640px] xl:shrink-0 xl:rounded-tr-[220px] xl:py-[72px] xl:pl-[max(120px,calc((100vw-75rem)/2))]">
      <p className="flex items-center gap-2.5 text-[17px] font-semibold text-kunyit">
        <span className="size-3 rounded-full bg-kunyit" />
        Masuk ke SaksiDana
      </p>
      <h1 className="font-serif text-[36px] leading-[1.2] font-bold text-white sm:text-[46px]">
        Satu akun untuk memantau dan menindaklanjuti.
      </h1>
      <p className="text-lg leading-normal text-white/85">
        Warga bisa melapor dan mengklaim bantuan. Instansi menjawab klarifikasi. Auditor memutuskan hasil
        pemeriksaan.
      </p>
      <div className="relative h-[155px] w-full max-w-[456px] shrink-0">
        <Image
          src="/images/masuk/foto.jpg"
          alt=""
          fill
          sizes="456px"
          className="rounded-[26px] rounded-tr-[84px] object-cover"
        />
        <div className="absolute inset-0 rounded-[26px] rounded-tr-[84px] bg-gradient-to-r from-biru-tua/10 to-biru-tua/75" />
        <span className="absolute bottom-[18px] left-[18px] rounded-xl bg-kunyit px-3.5 py-[7px] text-sm font-bold text-biru-tua">
          {programCount} program dipantau warga
        </span>
      </div>
      <ul className="flex flex-col gap-6">
        {ROLE_CARDS.map(({ icon, title, note }) => (
          <li key={icon} className="flex items-center gap-4 rounded-2xl bg-biru-indigo px-[18px] py-3.5">
            <span className="flex size-[46px] shrink-0 items-center justify-center rounded-[14px] bg-kunyit">
              <Image src={`/images/masuk/ikon-${icon}.svg`} alt="" width={24} height={24} />
            </span>
            <span className="flex flex-col gap-0.5 text-white">
              <span className="text-[17px] font-bold">{title}</span>
              <span className="text-[15px] opacity-80">{note}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
