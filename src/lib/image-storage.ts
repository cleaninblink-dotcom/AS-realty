export const MAX_IMAGE_DATA_URL_LENGTH = 440_000;

function renderResizedJpeg(
  img: HTMLImageElement,
  maxDimension: number,
  quality: number
): string {
  let { width, height } = img;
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
    throw new Error('Could not initialize image canvas.');
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Compresses any uploaded property photo into a crisp JPEG data URL guaranteed
 * to stay under Firestore's safe payload limit (440 KB).
 */
export function compressImageForUpload(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type || !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (JPG, PNG, or WebP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read the selected image file.'));
    reader.onload = () => {
      const rawDataUrl = reader.result as string;
      const img = new Image();
      img.onload = () => {
        try {
          const attempts: Array<{ maxDim: number; quality: number }> = [
            { maxDim: 1100, quality: 0.8 },
            { maxDim: 960, quality: 0.72 },
            { maxDim: 820, quality: 0.65 },
            { maxDim: 700, quality: 0.58 },
            { maxDim: 560, quality: 0.5 },
          ];

          for (const { maxDim, quality } of attempts) {
            const compressed = renderResizedJpeg(img, maxDim, quality);
            if (compressed.length <= MAX_IMAGE_DATA_URL_LENGTH) {
              resolve(compressed);
              return;
            }
          }

          const fallback = renderResizedJpeg(img, 440, 0.45);
          if (fallback.length <= MAX_IMAGE_DATA_URL_LENGTH) {
            resolve(fallback);
            return;
          }

          reject(new Error('Image is too large to process. Please choose a smaller photo.'));
        } catch (err) {
          reject(err instanceof Error ? err : new Error('Failed to process image.'));
        }
      };
      img.onerror = () =>
        reject(new Error('Unsupported image format. Please upload a JPG, PNG, or WebP photo.'));
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}
