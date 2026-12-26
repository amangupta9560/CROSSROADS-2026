const crypto = require('crypto');
const path = require('path');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const streamifier = require('streamifier');

const DEFAULT_FOLDER = 'crossroads_2027/profiles';
const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

const getCloudinaryCredentials = () => {
  const cloudName = String(process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  const apiKey = String(process.env.CLOUDINARY_API_KEY || '').trim();
  const apiSecret = String(process.env.CLOUDINARY_API_SECRET || '').trim();

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error('Cloudinary environment credentials are not configured');
  }

  return { cloudName, apiKey, apiSecret };
};

const ensureCloudinaryConfigured = () => {
  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true
  });
  return cloudinary;
};

/**
 * Generate a square face-centered autocrop transformation for participant profile photos.
 */
const autocrop = ({ width = 500, height = 500, crop = 'fill', gravity = 'face' } = {}) => ({
  width,
  height,
  crop,
  gravity
});

/**
 * Generate perceptual image compression transformation stripping camera EXIF metadata.
 */
const compress = ({ quality = 'auto:good', flags = 'strip_profile' } = {}) => ({
  quality,
  flags
});

/**
 * Compose incoming Cloudinary upload transformations combining autocrop + compress.
 */
const buildAutoCropAndCompressTransformations = (options = {}) => [
  autocrop(options.crop),
  compress(options.compress)
];

/**
 * Verify binary magic bytes for JPEG, PNG, and WEBP image buffers.
 */
const validateImageMagicBytes = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return { valid: false, detected: null };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { valid: true, detected: 'jpeg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { valid: true, detected: 'png' };
  }

  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { valid: true, detected: 'webp' };
  }

  return { valid: false, detected: null };
};

const getTokenSigningKey = () =>
  String(process.env.JWT_SECRET || process.env.CLOUDINARY_API_SECRET || 'crossroads-photo-hmac');

const signPhotoDeleteToken = (publicId) => {
  if (!publicId || typeof publicId !== 'string') return '';
  return crypto
    .createHmac('sha256', getTokenSigningKey())
    .update(publicId)
    .digest('hex');
};

const verifyPhotoDeleteToken = (publicId, token) => {
  if (!publicId || !token || typeof publicId !== 'string' || typeof token !== 'string') {
    return false;
  }
  try {
    const expected = Buffer.from(signPhotoDeleteToken(publicId), 'hex');
    const provided = Buffer.from(token.trim(), 'hex');
    if (expected.length !== provided.length) return false;
    return crypto.timingSafeEqual(expected, provided);
  } catch {
    return false;
  }
};

/**
 * Validate that a submitted profile photo URL belongs to the configured Cloudinary cloud over HTTPS.
 */
const isTrustedCloudinaryUrl = (rawUrl) => {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  const trimmed = rawUrl.trim();
  if (trimmed.length > 500) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'res.cloudinary.com') {
      return false;
    }
    const cloudName = String(process.env.CLOUDINARY_CLOUD_NAME || '').trim();
    if (cloudName && !parsed.pathname.startsWith(`/${cloudName}/image/upload/`)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
};

/**
 * Upload an image buffer to Cloudinary with backend autocrop + compress transformations applied.
 */
const uploadProfilePhotoToCloudinary = (buffer, { role = 'member', folder } = {}) =>
  new Promise((resolve, reject) => {
    try {
      ensureCloudinaryConfigured();
    } catch (cfgErr) {
      return reject(cfgErr);
    }

    const safeRole = role === 'leader' ? 'leaders' : 'members';
    const targetFolder = folder || `${DEFAULT_FOLDER}/${safeRole}`;

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: targetFolder,
        resource_type: 'image',
        format: 'jpg',
        transformation: buildAutoCropAndCompressTransformations()
      },
      (err, result) => {
        if (err) {
          return reject(err);
        }
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
          deleteToken: signPhotoDeleteToken(result.public_id),
          width: result.width,
          height: result.height,
          format: result.format,
          bytes: result.bytes
        });
      }
    );

    uploadStream.on('error', (streamErr) => reject(streamErr));
    streamifier.createReadStream(buffer).pipe(uploadStream);
  });

const deleteCloudinaryAsset = async (publicId) => {
  if (!publicId || typeof publicId !== 'string') return null;
  const cleanId = publicId.trim();
  if (!cleanId) return null;
  ensureCloudinaryConfigured();
  return cloudinary.uploader.destroy(cleanId, { resource_type: 'image', invalidate: true });
};

/**
 * Shared Multer in-memory image upload middleware enforcing strict type, extension, and 4MB cap.
 */
const createProfilePhotoUploadMiddleware = ({ errorKey = 'message' } = {}) => {
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: 4 * 1024 * 1024,
      files: 1
    },
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(String(file?.originalname || '')).toLowerCase();
      const mime = String(file?.mimetype || '').toLowerCase();
      if (!ALLOWED_IMAGE_EXTS.has(ext) || !ALLOWED_IMAGE_MIMES.has(mime)) {
        const err = new Error('Only JPG, JPEG, PNG, or WEBP profile images are allowed');
        err.status = 400;
        return cb(err);
      }
      return cb(null, true);
    }
  });

  return (req, res, next) => {
    upload.single('photo')(req, res, (err) => {
      if (err) {
        const errMsg =
          err.code === 'LIMIT_FILE_SIZE'
            ? 'Profile image must be 4 MB or smaller'
            : err.message || 'Invalid profile photo upload';
        return res.status(err.status || 400).json({ [errorKey]: errMsg });
      }
      return next();
    });
  };
};

module.exports = {
  ensureCloudinaryConfigured,
  autocrop,
  compress,
  buildAutoCropAndCompressTransformations,
  validateImageMagicBytes,
  signPhotoDeleteToken,
  verifyPhotoDeleteToken,
  isTrustedCloudinaryUrl,
  uploadProfilePhotoToCloudinary,
  deleteCloudinaryAsset,
  createProfilePhotoUploadMiddleware
};
