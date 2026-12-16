export const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

const MAX_EDGE_PX = 1600;
const QUALITY_STEPS = [0.82, 0.7, 0.58, 0.45];

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}

export async function computeFileSha256(file: File): Promise<string | null> {
  if (typeof crypto === "undefined" || !crypto.subtle) return null;
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function prepareProofImage(file: File, caption: string): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE_PX / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Browser tidak mendukung pemrosesan foto.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const fontSize = Math.max(14, Math.round(canvas.width / 45));
  const barHeight = fontSize * 2;
  context.font = `600 ${fontSize}px sans-serif`;
  context.fillStyle = "rgba(23, 63, 64, 0.85)";
  context.fillRect(0, canvas.height - barHeight, canvas.width, barHeight);
  context.fillStyle = "#ffffff";
  context.textBaseline = "middle";
  context.fillText(caption, fontSize, canvas.height - barHeight / 2);

  for (const quality of QUALITY_STEPS) {
    const blob = await canvasToBlob(canvas, quality);
    if (blob && blob.size <= MAX_PHOTO_BYTES) return new File([blob], "bukti-lapangan.jpg", { type: "image/jpeg" });
  }
  throw new Error("Foto terlalu besar. Gunakan foto dengan resolusi lebih kecil.");
}
