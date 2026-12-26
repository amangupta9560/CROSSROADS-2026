const test = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-super-secret-key-crossroads-2027-unit-suite';
process.env.CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || 'ekjcfv43';
process.env.CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY || '365578662982495';
process.env.CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET || 'ufDhEOt6rlrhBYqBvMGMtGtrWhk';

const {
  autocrop,
  compress,
  buildAutoCropAndCompressTransformations,
  validateImageMagicBytes,
  signPhotoDeleteToken,
  verifyPhotoDeleteToken,
  isTrustedCloudinaryUrl
} = require('../utils/cloudinaryUpload');

test('Cloudinary autocrop and compress helpers produce expected square face-aware and compressed transformations', () => {
  const cropCfg = autocrop();
  assert.deepEqual(cropCfg, {
    width: 500,
    height: 500,
    crop: 'fill',
    gravity: 'face'
  });

  const compressCfg = compress();
  assert.deepEqual(compressCfg, {
    quality: 'auto:good',
    flags: 'strip_profile'
  });

  const combined = buildAutoCropAndCompressTransformations();
  assert.equal(combined.length, 2);
  assert.equal(combined[0].crop, 'fill');
  assert.equal(combined[0].gravity, 'face');
  assert.equal(combined[1].quality, 'auto:good');
});

test('validateImageMagicBytes accepts JPEG/PNG/WEBP and rejects SVG/script payloads', () => {
  const jpegBuf = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
  assert.deepEqual(validateImageMagicBytes(jpegBuf), { valid: true, detected: 'jpeg' });

  const pngBuf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
  assert.deepEqual(validateImageMagicBytes(pngBuf), { valid: true, detected: 'png' });

  const webpBuf = Buffer.from('524946461234000057454250', 'hex');
  assert.deepEqual(validateImageMagicBytes(webpBuf), { valid: true, detected: 'webp' });

  const svgPayload = Buffer.from('<svg onload=alert(1)></svg>', 'utf8');
  assert.deepEqual(validateImageMagicBytes(svgPayload), { valid: false, detected: null });
});

test('Photo deletion tokens verify only for matching publicId and reject tampering', () => {
  const publicId = 'crossroads_2027/profiles/leaders/abc123';
  const token = signPhotoDeleteToken(publicId);
  assert.ok(token.length === 64);
  assert.equal(verifyPhotoDeleteToken(publicId, token), true);
  assert.equal(verifyPhotoDeleteToken('crossroads_2027/profiles/leaders/other', token), false);
  assert.equal(verifyPhotoDeleteToken(publicId, `${token.slice(0, -1)}0`), false);
});

test('isTrustedCloudinaryUrl enforces HTTPS and configured cloud name', () => {
  assert.equal(
    isTrustedCloudinaryUrl('https://res.cloudinary.com/ekjcfv43/image/upload/v1700000/crossroads_2027/profiles/leaders/abc.jpg'),
    true
  );
  assert.equal(
    isTrustedCloudinaryUrl('http://res.cloudinary.com/ekjcfv43/image/upload/v1/abc.jpg'),
    false
  );
  assert.equal(
    isTrustedCloudinaryUrl('https://res.cloudinary.com/othercloud/image/upload/v1/abc.jpg'),
    false
  );
  assert.equal(isTrustedCloudinaryUrl('javascript:alert(1)'), false);
});

test('Public event router mounts /upload-photo and /delete-photo routes', () => {
  const eventRouter = require('../routes/event');
  const routes = eventRouter.stack
    .filter((l) => l.route)
    .map((l) => ({
      path: l.route.path,
      methods: Object.keys(l.route.methods).map((m) => m.toUpperCase())
    }));

  assert.ok(routes.some((r) => r.path === '/upload-photo' && r.methods.includes('POST')));
  assert.ok(routes.some((r) => r.path === '/delete-photo' && r.methods.includes('POST')));
  assert.ok(routes.some((r) => r.path === '/event-register' && r.methods.includes('POST')));
});

test('Student router mounts authenticated leader and member photo update routes', () => {
  const studentRouter = require('../routes/studentRoutes');
  const routes = studentRouter.stack
    .filter((l) => l.route)
    .map((l) => ({
      path: l.route.path,
      methods: Object.keys(l.route.methods).map((m) => m.toUpperCase())
    }));

  assert.ok(routes.some((r) => r.path === '/leader/photo' && r.methods.includes('POST')));
  assert.ok(
    routes.some(
      (r) =>
        r.path === '/registrations/:id/members/:memberId/photo' && r.methods.includes('POST')
    )
  );
});
