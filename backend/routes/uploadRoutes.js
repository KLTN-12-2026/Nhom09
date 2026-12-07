import path from 'path';
import fs from 'fs';
import os from 'os';
import { fileURLToPath } from 'url';
import express from 'express';
import multer from 'multer';
import sharp from 'sharp';
import { admin, protect } from '../middleware/authMiddleware.js';

const router = express.Router();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const avatarUploadDirectory = path.resolve(__dirname, '../uploads/avatars');
const reviewUploadDirectory = path.resolve(__dirname, '../uploads/reviews');
const foodUploadDirectory = path.resolve(__dirname, '../uploads/foods');

const IMAGE_MAX_BYTES = 10 * 1024 * 1024;
const REVIEW_MEDIA_MAX_BYTES = 25 * 1024 * 1024;

[avatarUploadDirectory, reviewUploadDirectory, foodUploadDirectory].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

const allowedImageTypes = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/jfif',
  'image/pjpeg',
  'image/x-png',
]);
const validImageExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.jfif']);
const allowedVideoTypes = new Map([
  ['video/mp4', '.mp4'],
  ['video/webm', '.webm'],
  ['video/quicktime', '.mov'],
]);

const buildUploadUrl = (relativePath) => {
  const baseUrl = (process.env.PUBLIC_BASE_URL || '').trim().replace(/\/+$/, '');
  return baseUrl ? `${baseUrl}${relativePath}` : relativePath;
};

const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: IMAGE_MAX_BYTES },
  fileFilter(req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (allowedImageTypes.has(file.mimetype) && validImageExtensions.has(ext)) {
      return cb(null, true);
    }
    if (allowedImageTypes.has(file.mimetype) && !ext) {
      return cb(null, true);
    }
    const err = new Error('Chỉ chấp nhận file hình ảnh (jpg/jpeg/png/webp/gif)!');
    err.statusCode = 400;
    return cb(err);
  },
});

const reviewTempStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, os.tmpdir()),
  filename: (req, file, cb) => {
    const safeExt = path.extname(file.originalname || '').replace(/[^a-zA-Z0-9.]/g, '');
    cb(null, `foodcare-review-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${safeExt}`);
  },
});

const uploadReviewMedia = multer({
  storage: reviewTempStorage,
  limits: { fileSize: REVIEW_MEDIA_MAX_BYTES },
  fileFilter(req, file, cb) {
    if (allowedImageTypes.has(file.mimetype) || allowedVideoTypes.has(file.mimetype)) {
      return cb(null, true);
    }
    const err = new Error('Chỉ chấp nhận ảnh (jpg/png/webp/gif) hoặc video (mp4/webm/mov).');
    err.statusCode = 400;
    return cb(err);
  },
});

async function compressAndSave(input, destDir, filenameBase, { width = 900, quality = 82 } = {}) {
  const filename = `${filenameBase}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.webp`;
  const destPath = path.join(destDir, filename);
  await sharp(input)
    .resize({ width, height: width, fit: 'inside', withoutEnlargement: true })
    .webp({ quality })
    .toFile(destPath);
  return filename;
}

router.post('/avatar', protect, memoryUpload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Không có ảnh nào được tải lên.' });
  try {
    const filename = await compressAndSave(
      req.file.buffer,
      avatarUploadDirectory,
      `avatar-${req.user._id}`,
      { width: 300, quality: 80 },
    );
    return res.json({ url: buildUploadUrl(`/uploads/avatars/${filename}`) });
  } catch (err) {
    console.error('Avatar compress error:', err);
    return res.status(500).json({ message: 'Lỗi xử lý ảnh.' });
  }
});

router.post('/food-image', protect, admin, memoryUpload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Không có ảnh nào được tải lên.' });
  try {
    const filename = await compressAndSave(
      req.file.buffer,
      foodUploadDirectory,
      'food',
      { width: 900, quality: 82 },
    );
    return res.json({ url: buildUploadUrl(`/uploads/foods/${filename}`) });
  } catch (err) {
    console.error('Food image compress error:', err);
    return res.status(500).json({ message: 'Lỗi xử lý ảnh.' });
  }
});

router.post('/review-media', protect, uploadReviewMedia.array('media', 5), async (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ message: 'Không có file nào được tải lên.' });
  }

  try {
    const files = await Promise.all(
      req.files.map(async (f) => {
        const isVideo = allowedVideoTypes.has(f.mimetype);
        if (isVideo) {
          const ext = allowedVideoTypes.get(f.mimetype);
          const filename = `review-${req.user._id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${ext}`;
          const destPath = path.join(reviewUploadDirectory, filename);
          await fs.promises.copyFile(f.path, destPath);
          return { url: buildUploadUrl(`/uploads/reviews/${filename}`), type: 'video', name: f.originalname, size: f.size };
        }

        const filename = await compressAndSave(
          f.path,
          reviewUploadDirectory,
          `review-${req.user._id}`,
          { width: 1200, quality: 80 },
        );
        return { url: buildUploadUrl(`/uploads/reviews/${filename}`), type: 'image', name: f.originalname, size: f.size };
      }),
    );
    return res.json({ files });
  } catch (err) {
    console.error('Review media process error:', err);
    return res.status(500).json({ message: 'Lỗi xử lý file.' });
  } finally {
    await Promise.allSettled(
      (req.files || []).map((f) => (f.path ? fs.promises.unlink(f.path) : Promise.resolve())),
    );
  }
});

router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      const maxMb = req.path.includes('review-media')
        ? Math.round(REVIEW_MEDIA_MAX_BYTES / (1024 * 1024))
        : Math.round(IMAGE_MAX_BYTES / (1024 * 1024));
      return res.status(400).json({ message: `Dung lượng file vượt quá giới hạn (tối đa ${maxMb}MB).` });
    }
    return res.status(400).json({ message: `Lỗi tải file: ${err.message}` });
  }
  if (err) {
    return res.status(err.statusCode || 400).json({ message: err.message || 'Lỗi xử lý file tải lên.' });
  }
  return next();
});

export default router;
