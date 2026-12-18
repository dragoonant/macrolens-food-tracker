export interface ProcessedImage {
  /** Base64 payload without data URL prefix for Gemini API */
  base64: string;
  mimeType: string;
  /** Compressed data URL for preview & local IndexedDB persistence */
  previewDataUrl: string;
}

/**
 * Resizes and compresses an uploaded image file on the client so
 * Gemini requests are snappy and local IndexedDB storage stays lean.
 */
export async function processImageFile(
  file: File,
  maxDimension = 1200,
  quality = 0.84
): Promise<ProcessedImage> {
  const dataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(dataUrl);

  const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
  const targetWidth = Math.max(1, Math.round(img.width * scale));
  const targetHeight = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Unable to initialize canvas context for image processing.");
  }

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const mimeType = "image/jpeg";
  const compressedDataUrl = canvas.toDataURL(mimeType, quality);
  const base64 = compressedDataUrl.split(",")[1] ?? "";

  return {
    base64,
    mimeType,
    previewDataUrl: compressedDataUrl,
  };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Unexpected file reader result."));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read file."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to decode image."));
    img.src = src;
  });
}
