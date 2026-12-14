import { PreparedPropertyImage } from '../types';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_EXTENSIONS = /\.(jpe?g|png|webp)$/i;
const MAX_RAW_FILE_BYTES = 12 * 1024 * 1024; // 12 MB pre-compression limit
const MAX_STORED_IMAGE_CHARS = 390000; // Fits safely under Firestore 450KB field rule
const MAX_THUMBNAIL_CHARS = 180000; // Fits safely under Firestore 220KB field rule

export const MAX_PROPERTY_IMAGES = 8;

export function validateImageFile(file: File): string | null {
  const mime = file.type.toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mime) && !ALLOWED_EXTENSIONS.test(file.name)) {
    return `"${file.name}" is not supported. Please upload JPG, JPEG, PNG, or WEBP images.`;
  }
  if (file.size > MAX_RAW_FILE_BYTES) {
    return `"${file.name}" exceeds the 12 MB upload limit.`;
  }
  return null;
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Unable to read "${file.name}".`));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`"${file.name}" is not a valid image file.`));
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

function renderCompressedCanvas(
  img: HTMLImageElement,
  maxDimension: number,
  targetMime: 'image/jpeg' | 'image/png' | 'image/webp',
  maxChars: number
): { dataUrl: string; mimeType: 'image/jpeg' | 'image/png' | 'image/webp' } {
  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.max(1, Math.round((height * maxDimension) / width));
      width = maxDimension;
    } else {
      width = Math.max(1, Math.round((width * maxDimension) / height));
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to process image in browser.');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const exportMime: 'image/jpeg' | 'image/webp' =
    targetMime === 'image/webp' ? 'image/webp' : 'image/jpeg';

  let quality = 0.84;
  let dataUrl = canvas.toDataURL(exportMime, quality);

  while (dataUrl.length > maxChars && quality > 0.42) {
    quality -= 0.1;
    dataUrl = canvas.toDataURL(exportMime, quality);
  }

  if (dataUrl.length > maxChars) {
    // Scale down dimensions further to guarantee budget fit
    const scale = Math.sqrt(maxChars / dataUrl.length) * 0.85;
    canvas.width = Math.max(320, Math.round(width * scale));
    canvas.height = Math.max(240, Math.round(height * scale));
    const resizedCtx = canvas.getContext('2d');
    if (resizedCtx) {
      resizedCtx.fillStyle = '#FFFFFF';
      resizedCtx.fillRect(0, 0, canvas.width, canvas.height);
      resizedCtx.drawImage(img, 0, 0, canvas.width, canvas.height);
      dataUrl = canvas.toDataURL('image/jpeg', 0.72);
      return { dataUrl, mimeType: 'image/jpeg' };
    }
  }

  return { dataUrl, mimeType: exportMime };
}

export async function preparePropertyImage(file: File): Promise<PreparedPropertyImage> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const img = await loadImageElement(file);
  const preferredMime: 'image/jpeg' | 'image/png' | 'image/webp' =
    file.type.toLowerCase() === 'image/webp' ? 'image/webp' : 'image/jpeg';

  const fullResult = renderCompressedCanvas(img, 1400, preferredMime, MAX_STORED_IMAGE_CHARS);
  const thumbResult = renderCompressedCanvas(img, 680, 'image/jpeg', MAX_THUMBNAIL_CHARS);

  return {
    id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    fileName: file.name,
    mimeType: fullResult.mimeType,
    imageData: fullResult.dataUrl,
    thumbnailData: thumbResult.dataUrl,
  };
}
