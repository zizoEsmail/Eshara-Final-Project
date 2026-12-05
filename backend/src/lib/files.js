/**
 * Private file storage for medical / verification documents.
 * Files live under ./uploads/<area>/ with random names and are NEVER served statically —
 * they are only streamed by endpoints that check the caller's role and ownership.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { ApiError } from './errors.js';

export const MAX_FILE_MB = 5;
const ALLOWED = { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png' };
// On a host with a persistent disk set UPLOAD_DIR to its mount path (e.g. /var/data/uploads).
const ROOT = path.resolve(process.env.UPLOAD_DIR || 'uploads');

export const areaDir = (area) => {
  const dir = path.join(ROOT, area);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};

/** multer instance for one area: PDF / JPG / PNG only, random file names, size limit. */
export function uploader(area, maxFiles = 1) {
  const dir = areaDir(area);
  return multer({
    storage: multer.diskStorage({
      destination: dir,
      filename: (req, file, cb) => cb(null, `${crypto.randomUUID()}${ALLOWED[file.mimetype]}`),
    }),
    limits: { fileSize: MAX_FILE_MB * 1024 * 1024, files: maxFiles },
    fileFilter: (req, file, cb) =>
      ALLOWED[file.mimetype] ? cb(null, true) : cb(ApiError.badRequest('Only PDF, JPG or PNG files are allowed')),
  });
}

/** The declared MIME type can be faked — check the real first bytes of the file. */
export function hasValidSignature(filePath) {
  const fd = fs.openSync(filePath, 'r');
  const b = Buffer.alloc(8);
  fs.readSync(fd, b, 0, 8, 0);
  fs.closeSync(fd);
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.pdf') return b.subarray(0, 4).toString('latin1') === '%PDF';
  if (ext === '.jpg') return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (ext === '.png') return b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  return false;
}

export const removeFiles = (files = []) => {
  for (const f of files) if (f?.path) fs.rm(f.path, { force: true }, () => {});
};

/** Rejects (and deletes) uploads whose content does not match their type. */
export function assertValidUploads(files) {
  for (const f of files)
    if (!hasValidSignature(f.path)) {
      removeFiles(files);
      throw ApiError.badRequest('File content does not match its type');
    }
}

/** Streams a stored file after the caller has been authorised. `name` is our own random name. */
export function sendPrivateFile(res, area, name, downloadName) {
  const safe = path.basename(String(name ?? ''));
  const full = path.join(ROOT, area, safe);
  if (!safe || !full.startsWith(path.join(ROOT, area) + path.sep) || !fs.existsSync(full)) throw ApiError.notFound('File not found');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.download(full, downloadName ?? safe);
}

/**
 * Safe display name from the uploaded file's original name. Multer/busboy hands names over as
 * latin1, so Arabic names are re-decoded as UTF-8 first. Display text only — never used as a path.
 */
export function displayName(file) {
  let name = String(file?.originalname ?? 'file');
  try {
    name = Buffer.from(name, 'latin1').toString('utf8');
  } catch {
    /* keep as is */
  }
  return path.basename(name).replace(/[^\w.\- ()\u0600-\u06FF]/g, '_').slice(0, 150) || 'file';
}
