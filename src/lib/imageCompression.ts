import imageCompression from 'browser-image-compression';

const MAX_SIZE_BYTES = 900 * 1024; // ~0.9 MB target

/**
 * Compresses image files below 1 MB while preserving text clarity for OCR/AI extraction.
 * Non-image files (e.g. PDFs) and images already under 900 KB are returned unchanged.
 */
export async function compressImageFile(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || file.size <= MAX_SIZE_BYTES) {
    return file;
  }

  try {
    const compressed = await imageCompression(file, {
      maxSizeMB: 0.9,
      maxWidthOrHeight: 1920,
      initialQuality: 0.85,
      useWebWorker: true,
      preserveExif: false,
    });

    // Preserve original filename and type if browser-image-compression returns a Blob
    return new File([compressed], file.name, {
      type: compressed.type || file.type,
      lastModified: Date.now(),
    });
  } catch (err) {
    console.warn('Image compression failed, using original file:', err);
    return file;
  }
}
