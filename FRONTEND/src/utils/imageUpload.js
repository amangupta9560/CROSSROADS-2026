const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp'
]);
const ALLOWED_IMAGE_EXT_REGEX = /\.(jpe?g|png|webp)$/i;
const MAX_RAW_IMAGE_BYTES = 12 * 1024 * 1024;
const PRE_RESIZE_THRESHOLD_BYTES = 2.2 * 1024 * 1024;

/**
 * Validate image type/size and downscale oversized camera images before uploading
 * so requests fit serverless payload limits while Cloudinary performs autocrop + compress.
 */
export async function prepareImageForUpload(file) {
  if (!file) throw new Error('No image file selected');

  const validType =
    ALLOWED_IMAGE_MIME_TYPES.has((file.type || '').toLowerCase()) ||
    ALLOWED_IMAGE_EXT_REGEX.test(file.name || '');
  if (!validType) {
    throw new Error('Please upload a JPG, JPEG, PNG, or WEBP image file.');
  }

  if (file.size > MAX_RAW_IMAGE_BYTES) {
    throw new Error('Image is too large (max 12 MB). Please choose a smaller photo.');
  }

  if (file.size <= PRE_RESIZE_THRESHOLD_BYTES) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const maxDim = 1600;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob) {
              resolve(file);
              return;
            }
            const cleanName = `${(file.name || 'profile').replace(/\.[^.]+$/, '')}.jpg`;
            resolve(new File([blob], cleanName, { type: 'image/jpeg' }));
          },
          'image/jpeg',
          0.88
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}
