import Papa from "papaparse";
import QRCode from "qrcode";
import type { AidBatchCodeDto } from "@/types";

export interface PrintableQrCard {
  claimCode: string;
  claimUrl: string;
  qrUrl: string;
  regionSubarea: string;
  recipientMasked: string;
  expectedPackageSpec: string;
}

// Mengecualikan 0/O dan 1/I/L agar penerima dapat membaca dan mengetik kode klaim tanpa salah baca.
const UNAMBIGUOUS_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const UNAMBIGUOUS_DIGITS = "23456789";
const AMBIGUOUS_PREFIX_CHARS = /[0O1IL]/g;

function encodeUnambiguousSequence(sequenceIndex: number): string {
  const base = UNAMBIGUOUS_DIGITS.length;
  let value = Math.max(0, sequenceIndex);
  let out = "";
  for (let i = 0; i < 3; i += 1) {
    out = UNAMBIGUOUS_DIGITS[value % base] + out;
    value = Math.floor(value / base);
  }
  return out;
}

export function generateClaimCode(programCode: string, sequenceIndex: number): string {
  const cleanPrefix = programCode
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .replace(AMBIGUOUS_PREFIX_CHARS, "")
    .slice(0, 6);
  const seqLabel = encodeUnambiguousSequence(sequenceIndex);
  let suffix = "";
  const randomBytes = new Uint8Array(4);

  if (typeof globalThis.crypto !== "undefined" && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(randomBytes);
  } else {
    for (let i = 0; i < randomBytes.length; i += 1) {
      randomBytes[i] = Math.floor(Math.random() * 256);
    }
  }

  for (const byte of randomBytes) {
    suffix += UNAMBIGUOUS_CODE_ALPHABET[byte % UNAMBIGUOUS_CODE_ALPHABET.length];
  }

  return `${cleanPrefix || "BANTU"}-${seqLabel}-${suffix}`;
}

export function resolveClaimOrigin(): string {
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
}

export function buildClaimUrl(baseOrigin: string, claimCode: string): string {
  const trimmedOrigin = baseOrigin.replace(/\/+$/, "");
  return `${trimmedOrigin}/klaim?code=${encodeURIComponent(claimCode)}`;
}

export async function renderQrCardsFromDistributions(
  distributions: AidBatchCodeDto[],
  baseOrigin: string,
): Promise<PrintableQrCard[]> {
  return Promise.all(
    distributions.map(async (item) => {
      const claimUrl = buildClaimUrl(baseOrigin, item.claimCode);
      const qrUrl = await QRCode.toDataURL(claimUrl, {
        width: 220,
        margin: 1,
        errorCorrectionLevel: "M",
        color: {
          dark: "#173f40",
          light: "#ffffff",
        },
      });

      return {
        claimCode: item.claimCode,
        claimUrl,
        qrUrl,
        regionSubarea: item.regionSubarea,
        recipientMasked: item.recipientMasked,
        expectedPackageSpec: item.expectedPackageSpec,
      };
    }),
  );
}

export function serializeQrBatchToCsv(cards: PrintableQrCard[]): string {
  return Papa.unparse(
    cards.map((card) => ({
      claimCode: card.claimCode,
      regionSubarea: card.regionSubarea,
      recipientMasked: card.recipientMasked,
      expectedPackageSpec: card.expectedPackageSpec,
      claimUrl: card.claimUrl,
    })),
    { escapeFormulae: true },
  );
}
