import { MAX_IMAGE_SIDE } from "@/ai/limits";

/**
 * Shrinks a photo in the browser to at most MAX_IMAGE_SIDE on its longest side
 * and re-encodes it as JPEG, so a phone photo of several MB fits the upload
 * limit. Rejects when the browser cannot decode the format (e.g. HEIC on some
 * Android phones).
 */
export async function resizeImage(file: Blob, maxSide: number = MAX_IMAGE_SIDE): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D is not available");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("JPEG encoding failed"))), "image/jpeg", 0.85),
    );
  } finally {
    bitmap.close();
  }
}
