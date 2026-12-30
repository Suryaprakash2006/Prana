const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png']);

export function isAllowedReportImage(file) {
  if (!file) return false;
  const extOk = /\.(jpe?g|png)$/i.test(file.name || '');
  return ALLOWED_TYPES.has(file.type) && extOk;
}

export async function compressReportImage(file, { maxSide = 1600, quality = 0.78 } = {}) {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0, width, height);

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Image compression failed'))),
        'image/jpeg',
        quality
      );
    });

    const baseName = (file.name || 'report').replace(/\.[^.]+$/, '');
    return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
  } finally {
    bitmap.close?.();
  }
}
