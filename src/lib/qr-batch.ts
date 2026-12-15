import Papa from "papaparse";
import QRCode from "qrcode";
import type { z } from "zod";
import type { aidBatchCreateSchema } from "@/lib/validators";
import type { AidDistributionPublicDto } from "@/types";

export type AidBatchPayload = z.infer<typeof aidBatchCreateSchema>;

export type AidDistributionSeedItem = Pick<
  AidDistributionPublicDto,
  "claimCode" | "regionSubarea" | "recipientMasked" | "expectedPackageSpec"
> & { id?: string };

export interface PrintableQrCard {
  id: string;
  claimCode: string;
  claimUrl: string;
  qrDataUrl: string;
  regionSubarea: string;
  recipientMasked: string;
  expectedPackageSpec: string;
}

// Excludes 0/O and 1/I/L so beneficiaries can read and type claim codes accurately.
const UNAMBIGUOUS_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function generateClaimCode(programCode: string, sequenceIndex: number): string {
  const cleanPrefix = programCode
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
  const seqLabel = String(sequenceIndex + 1).padStart(3, "0");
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

export function buildClaimUrl(baseOrigin: string, claimCode: string): string {
  const trimmedOrigin = baseOrigin.replace(/\/+$/, "");
  return `${trimmedOrigin}/klaim?code=${encodeURIComponent(claimCode)}`;
}

export async function renderQrCardsFromDistributions(
  distributions: AidDistributionSeedItem[],
  baseOrigin: string
): Promise<PrintableQrCard[]> {
  return Promise.all(
    distributions.map(async (item) => {
      const claimUrl = buildClaimUrl(baseOrigin, item.claimCode);
      const qrDataUrl = await QRCode.toDataURL(claimUrl, {
        width: 240,
        margin: 2,
        errorCorrectionLevel: "M",
        color: {
          dark: "#0f172a",
          light: "#ffffff",
        },
      });

      return {
        id: item.id ?? item.claimCode,
        claimCode: item.claimCode,
        claimUrl,
        qrDataUrl,
        regionSubarea: item.regionSubarea,
        recipientMasked: item.recipientMasked,
        expectedPackageSpec: item.expectedPackageSpec,
      };
    })
  );
}

export function createPreviewDistributions(
  programCode: string,
  payload: AidBatchPayload
): AidDistributionPublicDto[] {
  return Array.from({ length: payload.count }, (_, index) => {
    const claimCode = generateClaimCode(programCode, index);
    return {
      id: `preview-${index + 1}-${claimCode}`,
      claimCode,
      regionSubarea: payload.regionSubarea,
      recipientMasked: `Penerima #${String(index + 1).padStart(3, "0")} (${payload.regionSubarea})`,
      expectedPackageSpec: payload.expectedPackageSpec,
      claimStatus: "unclaimed",
      qualityNote: null,
      proofPhotoUrl: null,
      claimedByRole: null,
      claimedAt: null,
    };
  });
}

export function serializeQrBatchToCsv(cards: PrintableQrCard[]): string {
  return Papa.unparse(
    cards.map((card) => ({
      claimCode: card.claimCode,
      regionSubarea: card.regionSubarea,
      recipientMasked: card.recipientMasked,
      expectedPackageSpec: card.expectedPackageSpec,
      claimUrl: card.claimUrl,
    }))
  );
}
