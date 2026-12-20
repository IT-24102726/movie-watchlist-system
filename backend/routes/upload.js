import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import multer from 'multer';
import { ValidationError } from '../utils/validation.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const UPLOADS_DIR = path.resolve(__dirname, '../uploads');
export const MAX_POSTER_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    cb(null, UPLOADS_DIR);
  },
  filename(_req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '.jpg';
    const baseName = path
      .basename(file.originalname || 'poster', ext)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);

    const uniqueToken = crypto.randomUUID().slice(0, 8);
    const finalName = `${Date.now()}-${uniqueToken}-${baseName || 'poster'}${safeExt}`;
    cb(null, finalName);
  },
});

function fileFilter(_req, file, cb) {
  const mime = String(file.mimetype || '').toLowerCase();
  const ext = path.extname(file.originalname || '').toLowerCase();

  if (!ALLOWED_MIME_TYPES.has(mime) || !ALLOWED_EXTENSIONS.has(ext)) {
    return cb(
      new ValidationError(
        'Only JPEG, JPG, PNG, and WEBP image files are allowed.'
      )
    );
  }

  return cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_POSTER_SIZE_BYTES,
  },
});

const router = Router();

/**
 * POST /api/upload
 * Accepts a single multipart file under field name "poster" (max 5MB).
 */
router.post('/', upload.single('poster'), (req, res, next) => {
  try {
    if (!req.file) {
      throw new ValidationError('Please select an image file to upload.');
    }

    const host = req.get('host');
    const posterUrl = `${req.protocol}://${host}/uploads/${req.file.filename}`;

    return res.status(201).json({
      posterUrl,
      filename: req.file.filename,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
