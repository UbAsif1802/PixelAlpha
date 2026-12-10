import { LoadedImageInfo } from '../types/letterpixel';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const ALLOWED_EXTENSIONS = /\.(jpe?g|png|webp)$/i;

export function validateImageFile(file: File): { valid: boolean; format: string; error?: string } {
  const mime = file.type.toLowerCase();
  const hasValidMime = ALLOWED_MIME_TYPES.has(mime);
  const hasValidExt = ALLOWED_EXTENSIONS.test(file.name);

  if (!hasValidMime && !hasValidExt) {
    return {
      valid: false,
      format: mime || 'unknown',
      error: `Unsupported format "${file.name}". Please upload a JPG, JPEG, PNG, or WEBP image.`,
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      format: mime || 'unknown',
      error: 'The selected file is empty.',
    };
  }

  let formatLabel = 'IMAGE';
  if (mime.includes('jpeg') || mime.includes('jpg') || /\.jpe?g$/i.test(file.name)) {
    formatLabel = 'JPEG';
  } else if (mime.includes('png') || /\.png$/i.test(file.name)) {
    formatLabel = 'PNG';
  } else if (mime.includes('webp') || /\.webp$/i.test(file.name)) {
    formatLabel = 'WEBP';
  }

  return { valid: true, format: formatLabel };
}

export async function loadImageFile(file: File): Promise<LoadedImageInfo> {
  const validation = validateImageFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const previewUrl = URL.createObjectURL(file);

  try {
    if (typeof createImageBitmap !== 'undefined') {
      try {
        const bitmap = await createImageBitmap(file, {
          imageOrientation: 'from-image',
        });
        return {
          name: file.name,
          format: validation.format,
          width: bitmap.width,
          height: bitmap.height,
          previewUrl,
          bitmap,
        };
      } catch {
        // Fallback to HTMLImageElement if createImageBitmap options are unsupported
      }
    }

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Unable to decode image "${file.name}".`));
      el.src = previewUrl;
    });

    return {
      name: file.name,
      format: validation.format,
      width: img.naturalWidth,
      height: img.naturalHeight,
      previewUrl,
      bitmap: img,
    };
  } catch (err) {
    URL.revokeObjectURL(previewUrl);
    throw err;
  }
}

export function disposeLoadedImage(image: LoadedImageInfo | null): void {
  if (!image) return;
  if (image.previewUrl.startsWith('blob:')) {
    URL.revokeObjectURL(image.previewUrl);
  }
  if ('close' in image.bitmap && typeof image.bitmap.close === 'function') {
    image.bitmap.close();
  }
}
