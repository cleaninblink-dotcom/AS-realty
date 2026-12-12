const DB_NAME = 'nagpur_acres_property_images_db';
const STORE_NAME = 'property_images';
const DB_VERSION = 1;

export const MAX_IMAGE_DATA_URL_LENGTH = 440_000;

function openImageDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB'));
  });
}

export async function loadCachedPropertyImages(): Promise<Record<string, string>> {
  try {
    const db = await openImageDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const result: Record<string, string> = {};
      const cursorReq = store.openCursor();
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          if (typeof cursor.value === 'string' && cursor.value.startsWith('data:image/')) {
            result[String(cursor.key)] = cursor.value;
          }
          cursor.continue();
        } else {
          resolve(result);
        }
      };
      cursorReq.onerror = () => resolve({});
    });
  } catch {
    return {};
  }
}

export async function saveCachedPropertyImage(
  propertyId: string,
  dataUrl: string
): Promise<void> {
  try {
    const db = await openImageDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(dataUrl, propertyId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore local cache errors when IndexedDB is unavailable
  }
}

export async function removeCachedPropertyImage(propertyId: string): Promise<void> {
  try {
    const db = await openImageDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(propertyId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore local cache errors
  }
}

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
    throw new Error('Could not initialize image canvas');
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Compresses any uploaded image file into a crisp JPEG data URL guaranteed
 * to stay under Firestore's safe payload limit so it always saves and renders.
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

          // Final ultra-compact pass if image has extreme noise/entropy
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
