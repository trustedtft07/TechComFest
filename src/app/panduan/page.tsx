import {
  ArrowRight,
  Camera,
  CaretUp,
  Check,
  Gauge,
  MapPin,
  Minus,
  NavigationArrow,
  Play,
  Plus,
  QrCode,
  WarningCircle,
} from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import QRCode from "qrcode";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { cn } from "@/lib/cn";

const TILE_BASE = "lift flex min-h-[196px] flex-col justify-end gap-1 p-6";

const TILE_COLUMNS = [
  [
    {
      Icon: MapPin,
      title: "Cek proyek di desa",
      note: "Buka peta dan lihat lokasi",
      href: "#cek-proyek",
      tone: "bg-biru-utama text-white rounded-3xl rounded-tr-[72px]",
      chip: "bg-white/20",
    },
    {
      Icon: Camera,
      title: "Lapor dari lapangan",
      note: "Foto dan titik GPS",
      href: "#lapor",
      tone: "border border-garis bg-white text-biru-tua rounded-3xl",
      chip: "bg-biru-muda text-biru-utama",
    },
  ],
  [
    {
      Icon: QrCode,
      title: "Pindai QR dan klaim",
      note: "Cocokkan isi paket",
      href: "#pindai-qr",
      tone: "bg-kunyit text-biru-tua rounded-3xl rounded-bl-[72px]",
      chip: "bg-white/35",
    },
    {
      Icon: Gauge,
      title: "Arti skor celah",
      note: "Tiga status program",
      href: "#skor",
      tone: "bg-biru-tua text-white rounded-3xl rounded-br-[72px]",
      chip: "bg-white/15",
    },
  ],
] as const;

const GUIDES = [
  {
    id: "cek-proyek",
    number: "01",
    label: "Cek proyek di desa",
    title: "Lihat apa yang dibangun di sekitarmu",
    steps: [
      [
        "Buka Jelajah dan Peta",
        "Cari nama desa, jalan, atau proyek. Titik hijau berarti sesuai target, titik merah perlu diperiksa.",
      ],
      [
        "Pilih satu proyek",
        "Kartu di samping peta menampilkan anggaran, dana cair, dan bukti fisik program.",
      ],
      [
        "Buka detail dan bukti",
        "Baca laporan warga, foto dinas, serta tanggapan resmi instansi di halaman detail.",
      ],
    ],
  },
  {
    id: "pindai-qr",
    number: "02",
    label: "Pindai QR dan klaim bantuan",
    title: "Cocokkan paket yang kamu terima",
    steps: [
      [
        "Pindai kode QR di kupon",
        "Izinkan kamera. Kalau tidak bisa, ketik kode kupon secara manual.",
      ],
      [
        "Cocokkan isi paket",
        "Timbang atau hitung tiap barang, lalu tandai: utuh, kurang, atau tidak ada.",
      ],
      [
        "Kirim konfirmasi",
        "Pilih siapa yang melapor dan unggah foto isi paket. Hasilnya langsung masuk ke pantauan desa.",
      ],
    ],
  },
  {
    id: "lapor",
    number: "03",
    label: "Lapor lewat verifikasi lapangan",
    title: "Foto dan lokasi jadi bukti yang bisa dicek",
    steps: [
      [
        "Datang ke dekat proyek",
        "GPS perangkat harus berada dalam radius proyek. Jarak dihitung otomatis.",
      ],
      [
        "Pilih kondisi dan unggah foto",
        "Sesuai spek, progres lambat, kualitas buruk, atau mangkrak. Foto barangnya saja, tanpa wajah.",
      ],
      [
        "Kirim, lalu pantau tanggapan",
        "Laporanmu anonim, dihitung ke skor celah, dan wajib dijawab instansi.",
      ],
    ],
  },
] as const;

const STATUSES = [
  {
    name: "Wajar",
    range: "Skor 0 sampai 29",
    text: "Dana yang cair sebanding dengan bukti di lapangan. Cukup dipantau berkala.",
    tone: "bg-biru-utama text-white",
    Icon: Check,
  },
  {
    name: "Perlu cek",
    range: "Skor 30 sampai 64",
    text: "Ada selisih sedang atau laporan warga. Instansi diminta menjelaskan.",
    tone: "bg-kunyit text-biru-tua",
    Icon: WarningCircle,
  },
  {
    name: "Anomali",
    range: "Skor 65 sampai 100",
    text: "Selisih besar. Wajib klarifikasi dan masuk antrean pemeriksaan auditor.",
    tone: "bg-bata text-white",
    Icon: WarningCircle,
  },
] as const;

const MOBILE_SCORES = [
  [
    "0-29",
    "Sesuai",
    "Dana dan progres fisik berjalan seiring.",
    "bg-biru-utama text-white",
  ],
  [
    "30-64",
    "Perlu dicek",
    "Ada selisih sedang yang perlu dipantau lebih lanjut.",
    "bg-kunyit text-biru-tua",
  ],
  [
    "65-100",
    "Wajib klarifikasi",
    "Instansi harus menjawab sebelum tenggat.",
    "bg-bata text-white",
  ],
] as const;

const MOBILE_ROLES = [
  [
    "Warga",
    "Memeriksa program, memindai kupon QR, mengirim foto dan lokasi.",
    "bg-biru-utama",
  ],
  [
    "Admin OPD",
    "Memperbarui progres, menjawab klarifikasi, membuat kartu QR.",
    "bg-kunyit",
  ],
  [
    "Auditor",
    "Meninjau antrean kasus, memutus, dan mencatat dasarnya.",
    "bg-bata",
  ],
] as const;

const MOBILE_FAQ = [
  [
    "Dari mana data program di SaksiDana berasal?",
    "Data pagu, pencairan, dan progres fisik berasal dari pelaporan instansi pelaksana, lalu disandingkan dengan laporan warga dan verifikasi auditor.",
  ],
  [
    "Apakah nama saya ditampilkan?",
    'Tidak. Laporan warga hanya tampil sebagai "warga setempat".',
  ],
  [
    "Kenapa lokasi foto harus aktif?",
    "Laporan hanya diterima dari titik dalam radius proyek, jadi GPS perangkat perlu menyala.",
  ],
  [
    "Siapa yang melihat laporan saya?",
    "Instansi pelaksana wajib menjawab, lalu Auditor Inspektorat memutuskan hasilnya.",
  ],
] as const;

const SCORE_MARK = 65;
const SCALE_LABELS = [
  ["0", "0%"],
  ["30", "30%"],
  ["65", "65%"],
  ["100", "100%"],
] as const;
const FORM_CONDITIONS = [
  "Sesuai spek",
  "Progres lambat",
  "Kualitas buruk",
  "Mangkrak",
];

const FAQ = [
  [
    "Apakah data saya aman dan anonim?",
    'Laporan warga hanya menampilkan "warga setempat". Nama, NIK, dan alamat rumah tidak pernah tampil di halaman publik.',
  ],
  [
    "Kenapa laporan saya ditolak karena lokasi?",
    "Laporan hanya diterima dari titik dalam radius proyek. Aktifkan lokasi perangkat, lalu coba lagi dari dekat proyek.",
  ],
  [
    "Apa bedanya Wajar, Perlu cek, dan Anomali?",
    "Ketiganya adalah rentang skor celah realisasi: makin tinggi skor, makin besar selisih antara dana cair dan bukti fisik.",
  ],
  [
    "Siapa yang menjawab laporan?",
    "Admin instansi pelaksana menjawab klarifikasi, lalu Auditor Inspektorat memutuskan hasil pemeriksaan.",
  ],
  [
    "Dari mana data program di SaksiDana berasal?",
    "Data anggaran dan tahapan proyek berasal dari catatan instansi pelaksana, kemudian diverifikasi silang dengan bukti lapangan warga dan keputusan Auditor Inspektorat.",
  ],
] as const;

function Step({
  index,
  title,
  text,
}: {
  index: number;
  title: string;
  text: string;
}) {
  return (
    <li className="flex gap-4">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-biru-utama text-sm font-bold text-white">
        {index}
      </span>
      <div className="flex flex-col gap-1">
        <p className="font-serif text-lg font-bold text-biru-tua">{title}</p>
        <p className="text-base leading-normal text-teks-redup">{text}</p>
      </div>
    </li>
  );
}

function StepList({
  steps,
}: {
  steps: readonly (readonly [string, string])[];
}) {
  return (
    <ol className="flex flex-1 flex-col gap-6">
      {steps.map(([title, text], index) => (
        <Step key={title} index={index + 1} title={title} text={text} />
      ))}
    </ol>
  );
}

function GuideSection({
  id,
  number,
  label,
  title,
  children,
  dark,
  tint,
}: {
  id: string;
  number: string;
  label: string;
  title: string;
  children: ReactNode;
  dark?: boolean;
  tint?: boolean;
}) {
  return (
    <section
      id={id}
      className={cn(
        "page-x scroll-mt-6 py-16 lg:py-[88px]",
        dark ? "bg-biru-tua text-white" : tint ? "bg-biru-muda" : "bg-white",
      )}
    >
      <div className="flex items-center gap-5 pb-10 lg:pb-[40px]">
        <span className="font-serif text-[64px] leading-none font-bold text-kunyit lg:text-[72px]">
          {number}
        </span>
        <div className="flex flex-col gap-1">
          <p
            className={cn(
              "text-[13px] font-bold tracking-[1.4px] uppercase",
              dark ? "text-kunyit" : "text-biru-utama",
            )}
          >
            {label}
          </p>
          <h2
            className={cn(
              "font-serif text-[28px] leading-tight font-bold lg:text-[38px]",
              dark ? "text-white" : "text-biru-tua",
            )}
          >
            {title}
          </h2>
        </div>
      </div>
      {children}
    </section>
  );
}

function MapIllustration() {
  return (
    <div className="animate-pop w-full max-w-[520px] overflow-hidden rounded-3xl border-[1.5px] border-garis-tegas bg-white">
      <svg
        viewBox="0 0 520 330"
        role="img"
        aria-label="Ilustrasi peta dengan titik proyek"
        className="block w-full bg-biru-muda"
      >
        <rect x="31" y="26" width="104" height="86" rx="12" fill="#d1e3da" />
        <rect x="343" y="33" width="114" height="92" rx="12" fill="#d1e3da" />
        <path
          d="M0 215 C90 190 160 250 260 235 C360 220 430 195 520 232 L520 272 C430 240 360 262 260 272 C160 282 90 232 0 262 Z"
          fill="#c6dce1"
        />
        <rect x="0" y="95" width="520" height="12" fill="#fff" />
        <rect x="205" y="0" width="12" height="330" fill="#fff" />
        <rect x="395" y="0" width="12" height="330" fill="#fff" />
        {[
          [137, 107, "#2b6b6b"],
          [317, 167, "#b5523a"],
          [437, 97, "#2b6b6b"],
          [227, 247, "#2b6b6b"],
        ].map(([cx, cy, fill]) => (
          <g key={`${cx}-${cy}`}>
            <circle
              cx={cx as number}
              cy={cy as number}
              r="17"
              fill={fill as string}
            />
            <circle cx={cx as number} cy={cy as number} r="6" fill="#fff" />
          </g>
        ))}
      </svg>
      <div className="flex flex-col items-start gap-2 p-5">
        <span className="rounded-full bg-anomali-latar px-3.5 py-1.5 text-[13px] font-bold text-bata">
          Selisih 65 poin
        </span>
        <p className="font-serif text-[19px] font-bold text-biru-tua">
          Pengaspalan Jalan Desa Harapan
        </p>
        <p className="text-sm text-teks-redup">
          Dana cair 90%, bukti fisik 25%. Buka detail dan bukti lapangan.
        </p>
      </div>
    </div>
  );
}

async function CouponIllustration() {
  const qrDataUrl = await QRCode.toDataURL("SKD-P04-14", {
    margin: 0,
    width: 240,
    color: { dark: "#173f40", light: "#ffffff" },
  });

  return (
    <div className="animate-pop flex w-full max-w-[520px] flex-col items-start gap-4">
      <div className="flex w-full items-center justify-between gap-4 rounded-3xl rounded-tl-[72px] bg-biru-tua p-[30px]">
        <div className="flex flex-col items-start gap-2.5 text-white">
          <span className="rounded-full bg-kunyit px-3.5 py-1.5 text-[13px] font-bold text-biru-tua">
            Belum diklaim
          </span>
          <p className="pt-1 text-[11px] font-bold tracking-[1.6px] text-kunyit">
            KUPON BANTUAN
          </p>
          <p className="font-serif text-[36px] leading-none font-bold">
            SKD-P04-14
          </p>
          <p className="pt-1 text-base">Paket pangan Mekar Sari</p>
          <p className="max-w-[230px] text-xs leading-normal text-white/70">
            Berlaku sekali. Simpan sampai isi paket dicek.
          </p>
        </div>
        <div className="size-[150px] shrink-0 rounded-3xl bg-white p-[14px]">
          {/* eslint-disable-next-line @next/next/no-img-element -- data URL hasil QRCode.toDataURL di server */}
          <img
            src={qrDataUrl}
            alt="Kode QR kupon contoh"
            className="size-full"
          />
        </div>
      </div>
      <span className="flex items-center gap-2 rounded-full bg-kunyit px-3.5 py-2 text-xs font-bold text-biru-tua">
        <Camera size={16} weight="bold" aria-hidden="true" />
        Arahkan kamera ke kode
      </span>
    </div>
  );
}

function VerificationIllustration() {
  return (
    <div className="animate-pop flex w-full max-w-[520px] flex-col gap-4 rounded-3xl border-[1.5px] border-garis-tegas bg-biru-muda p-7">
      <div className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3.5 text-sm font-bold text-biru-utama">
        <span
          className="size-3 rounded-full bg-biru-utama"
          aria-hidden="true"
        />
        <span className="flex-1">
          GPS aktif. Jarak 18 m, dalam radius proyek
        </span>
        <NavigationArrow size={18} weight="bold" aria-hidden="true" />
      </div>
      <div className="flex items-center gap-4 rounded-2xl border-[1.5px] border-biru-utama bg-white p-3.5">
        <Image
          src="/images/aspal-jalan.jpg"
          alt="Contoh foto lapangan"
          width={120}
          height={86}
          className="h-[86px] w-[120px] shrink-0 rounded-xl object-cover"
        />
        <div className="flex flex-col gap-1">
          <p className="font-bold text-teks">foto-lapangan.jpg</p>
          <p className="text-xs text-teks-redup">
            3 Des 2026 07.12, -7,0562, 110,4411
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {FORM_CONDITIONS.map((condition) => (
          <span
            key={condition}
            className={cn(
              "rounded-xl border-[1.5px] px-4 py-2.5 text-sm font-semibold",
              condition === "Mangkrak"
                ? "border-biru-utama bg-biru-utama text-white"
                : "border-biru-utama bg-white text-biru-utama",
            )}
          >
            {condition}
          </span>
        ))}
      </div>
      <span className="rounded-xl bg-biru-utama py-3.5 text-center font-bold text-white">
        Kirim verifikasi
      </span>
    </div>
  );
}

function ScoreScale() {
  return (
    <div className="relative pt-16 pb-3">
      <div
        className="absolute top-3 -translate-x-1/2 rounded-xl bg-white px-3.5 py-2 text-[13px] font-bold whitespace-nowrap text-bata"
        style={{ left: `${SCORE_MARK}%` }}
      >
        {SCORE_MARK} (Anomali)
      </div>
      <div className="relative flex gap-1">
        <span className="h-[18px] flex-[30] rounded-full bg-biru-utama" />
        <span className="h-[18px] flex-[30] rounded-full bg-kunyit" />
        <span className="h-[18px] flex-[40] rounded-full bg-bata" />
        <span
          aria-hidden="true"
          className="absolute -top-2 size-[34px] -translate-x-1/2 rounded-full border-[6px] border-white bg-biru-tua shadow-md"
          style={{ left: `${SCORE_MARK}%` }}
        />
      </div>
      <div className="relative mt-3 h-5 text-xs text-white/70">
        {SCALE_LABELS.map(([label, left]) => (
          <span
            key={label}
            className="absolute -translate-x-1/2"
            style={{ left }}
          >
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

function MobileGuide() {
  return (
    <div className="bg-latar lg:hidden">
      <section className="page-x flex flex-col gap-3 bg-biru-muda py-7">
        <p className="flex items-center gap-2 text-sm font-semibold text-biru-utama">
          <span className="size-2.5 rounded-full bg-kunyit" />
          Panduan
        </p>
        <h1 className="font-serif text-[30px] leading-[1.12] font-bold text-biru-tua">
          Cara membaca SaksiDana
        </h1>
        <p className="text-base leading-normal text-teks-redup">
          Tiga hal yang perlu kamu tahu: apa arti skor, siapa yang bisa
          melakukan apa, dan jawaban pertanyaan yang sering muncul.
        </p>
      </section>

      <section className="page-x flex flex-col gap-4 pt-8">
        <h2 className="font-serif text-[26px] font-bold text-biru-tua">
          Skala skor celah
        </h2>
        <p className="text-base leading-normal text-teks-redup">
          Skor menggabungkan selisih dana dan progres fisik, ditambah tenggat
          dan laporan warga. Makin tinggi, makin perlu diperiksa.
        </p>
        <div className="flex flex-col gap-4 rounded-3xl border-[1.5px] border-garis-tegas bg-white p-5">
          <div>
            <div className="flex gap-1">
              <span className="h-3 flex-[30] rounded-full bg-biru-utama" />
              <span className="h-3 flex-[30] rounded-full bg-kunyit" />
              <span className="h-3 flex-[40] rounded-full bg-bata" />
            </div>
            <div className="relative mt-2 h-4 text-xs text-teks-redup">
              {SCALE_LABELS.map(([label, left], index) => (
                <span
                  key={label}
                  className={cn(
                    "absolute",
                    index === 3
                      ? "-translate-x-full"
                      : index > 0 && "-translate-x-1/2",
                  )}
                  style={{ left }}
                >
                  {label}
                </span>
              ))}
            </div>
          </div>
          <ul className="flex flex-col divide-y divide-garis">
            {MOBILE_SCORES.map(([range, name, text, tone]) => (
              <li
                key={name}
                className="flex items-start gap-3 py-3.5 first:pt-0 last:pb-0"
              >
                <span
                  className={cn(
                    "mt-0.5 shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold",
                    tone,
                  )}
                >
                  {range}
                </span>
                <div className="flex flex-col gap-0.5">
                  <p className="font-bold text-biru-tua">{name}</p>
                  <p className="text-[15px] leading-snug text-teks-redup">
                    {text}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="page-x flex flex-col gap-4 pt-8">
        <h2 className="font-serif text-[26px] font-bold text-biru-tua">
          Siapa melakukan apa
        </h2>
        <ul className="flex flex-col gap-3">
          {MOBILE_ROLES.map(([name, text, bar]) => (
            <li
              key={name}
              className="flex gap-4 rounded-3xl border-[1.5px] border-garis-tegas bg-white p-5"
            >
              <span
                aria-hidden
                className={cn("w-1 shrink-0 rounded-full", bar)}
              />
              <div className="flex flex-col gap-1">
                <p className="font-bold text-biru-tua">{name}</p>
                <p className="text-base leading-normal text-teks-redup">
                  {text}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="page-x flex flex-col gap-4 py-8">
        <h2 className="font-serif text-[26px] font-bold text-biru-tua">
          Pertanyaan umum
        </h2>
        <div className="flex flex-col gap-3">
          {MOBILE_FAQ.map(([question, answer], index) => (
            <details
              key={question}
              open={index === 0}
              className="group rounded-3xl border-[1.5px] border-garis-tegas bg-white p-5"
            >
              <summary className="flex list-none items-center justify-between gap-4 font-bold text-biru-tua [&::-webkit-details-marker]:hidden">
                {question}
                <Plus
                  size={18}
                  weight="bold"
                  aria-hidden
                  className="shrink-0 text-biru-utama group-open:hidden"
                />
                <Minus
                  size={18}
                  weight="bold"
                  aria-hidden
                  className="hidden shrink-0 text-biru-utama group-open:block"
                />
              </summary>
              <p className="pt-3 text-base leading-normal text-teks-redup">
                {answer}
              </p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function GuidePage() {
  return (
    <>
      <MobileGuide />
      <div className="hidden lg:block">
        <section className="page-x flex flex-col items-start justify-between gap-12 bg-latar py-16 lg:flex-row lg:items-center lg:py-20">
          <div className="animate-fade-up flex max-w-[560px] flex-col items-start gap-5">
            <span className="rounded-full border border-garis bg-white px-3 py-1 text-xs font-bold text-biru-tua">
              Panduan
            </span>
            <h1 className="font-serif text-[40px] leading-[1.1] font-bold text-biru-tua lg:text-[52px]">
              Cara memakai SaksiDana, langkah demi langkah.
            </h1>
            <p className="text-lg leading-normal text-teks-redup">
              Tidak perlu paham anggaran. Empat hal ini cukup untuk memeriksa
              proyek di desamu, mengklaim bantuan, dan melapor lewat foto.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button href="/jelajah" className="gap-2">
                Mulai dari cek proyek{" "}
                <ArrowRight size={16} weight="bold" aria-hidden="true" />
              </Button>
              <Button href="/masuk" variant="outline" className="gap-2">
                <Play size={16} weight="regular" aria-hidden="true" />
                Lihat mode demo
              </Button>
            </div>
          </div>
          <div className="grid w-full max-w-[480px] grid-cols-2 gap-4">
            {TILE_COLUMNS.map((column, columnIndex) => (
              <ul
                key={columnIndex}
                className={cn(
                  "flex flex-col gap-4",
                  columnIndex === 1 && "pt-11",
                )}
              >
                {column.map(
                  ({ Icon, title, note, href, tone, chip }, index) => (
                    <li
                      key={title}
                      style={{
                        animationDelay: `${(columnIndex * 2 + index) * 90}ms`,
                      }}
                      className="animate-pop"
                    >
                      <a href={href} className={cn(TILE_BASE, tone)}>
                        <span
                          className={cn(
                            "mb-auto flex size-[50px] items-center justify-center rounded-2xl",
                            chip,
                          )}
                        >
                          <Icon size={26} weight="regular" aria-hidden="true" />
                        </span>
                        <span className="font-serif text-lg leading-tight font-bold">
                          {title}
                        </span>
                        <span className="text-sm opacity-85">{note}</span>
                      </a>
                    </li>
                  ),
                )}
              </ul>
            ))}
          </div>
        </section>

        {GUIDES.map(({ id, number, label, title, steps }, index) => (
          <Reveal key={id}>
            <GuideSection
              id={id}
              number={number}
              label={label}
              title={title}
              tint={index === 1}
            >
              <div
                className={cn(
                  "flex flex-col items-center justify-between gap-10 lg:gap-16",
                  index === 1 ? "lg:flex-row-reverse" : "lg:flex-row",
                )}
              >
                <StepList steps={steps} />
                {index === 0 && <MapIllustration />}
                {index === 1 && <CouponIllustration />}
                {index === 2 && <VerificationIllustration />}
              </div>
            </GuideSection>
          </Reveal>
        ))}

        <Reveal>
          <GuideSection
            id="skor"
            number="04"
            label="Arti skor celah"
            title="Tiga status, satu angka"
            dark
          >
            <ScoreScale />
            <ul className="grid gap-5 pt-8 md:grid-cols-3">
              {STATUSES.map(({ name, range, text, tone, Icon }) => (
                <li
                  key={name}
                  className={cn("lift flex flex-col gap-4 rounded-3xl p-7", tone)}
                >
                  <div className="flex items-center gap-3.5">
                    <span className="flex size-10 items-center justify-center rounded-full bg-white/25">
                      <Icon size={20} weight="bold" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-serif text-[26px] leading-tight font-bold">
                        {name}
                      </p>
                      <p className="text-sm font-semibold opacity-90">{range}</p>
                    </div>
                  </div>
                  <p className="text-base leading-normal">{text}</p>
                </li>
              ))}
            </ul>
          </GuideSection>
        </Reveal>

        <Reveal>
          <section className="page-x grid gap-10 bg-latar py-16 lg:grid-cols-[320px_1fr] lg:py-20">
            <div className="flex flex-col gap-3">
              <p className="text-xs font-bold tracking-[1.4px] text-biru-utama uppercase">
                Pertanyaan
              </p>
              <h2 className="font-serif text-[32px] leading-tight font-bold text-biru-tua">
                Yang sering ditanyakan
              </h2>
              <p className="text-base text-teks-redup">
                Masih ada pertanyaan? Coba jelajahi langsung peta proyek atau uji
                alur tiap peran lewat halaman Masuk.
              </p>
            </div>
            <div className="flex flex-col gap-3">
              {FAQ.map(([question, answer], index) => (
                <details
                  key={question}
                  open={index === 0}
                  className="group rounded-2xl border-[1.5px] border-garis bg-white p-5 transition-colors duration-150 hover:border-biru-utama/50 open:border-biru-utama"
                >
                  <summary className="flex list-none items-center justify-between gap-4 font-serif text-lg font-bold text-biru-tua [&::-webkit-details-marker]:hidden">
                    {question}
                    <span
                      aria-hidden
                      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-biru-muda text-biru-utama transition-colors duration-150 group-open:bg-biru-utama group-open:text-white"
                    >
                      <Plus
                        size={16}
                        weight="bold"
                        className="group-open:hidden"
                      />
                      <CaretUp
                        size={16}
                        weight="bold"
                        className="hidden group-open:block"
                      />
                    </span>
                  </summary>
                  <p className="animate-fade-in pt-3 text-base leading-normal text-teks-redup">
                    {answer}
                  </p>
                </details>
              ))}
            </div>
          </section>
        </Reveal>

        <section className="page-x flex flex-col items-start justify-between gap-6 bg-biru-utama py-12 text-white lg:flex-row lg:items-center">
          <div className="flex max-w-[560px] flex-col gap-2">
            <h2 className="font-serif text-[30px] leading-tight font-bold">
              Siap mencoba sendiri?
            </h2>
            <p className="text-base text-white/85">
              Pakai mode demo untuk berganti peran jadi warga, admin OPD, atau
              auditor tanpa kata sandi.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button href="/masuk" variant="accent">
              Buka mode demo
            </Button>
            <Button href="/jelajah" variant="outline-light" className="gap-2">
              Jelajah peta{" "}
              <ArrowRight size={16} weight="bold" aria-hidden="true" />
            </Button>
          </div>
        </section>
      </div>
    </>
  );
}
