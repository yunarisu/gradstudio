import { randomUUID } from 'node:crypto';
import { mkdir, open, unlink } from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import { env } from '../config/env.js';
import { AppError, validationError } from '../utils/errors.js';

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const parseFile = multer({
  storage: multer.memoryStorage(),
  // Busboy reports LIMIT_FILE_SIZE at its boundary; validation enforces the inclusive limit.
  limits: { fileSize: MAX_UPLOAD_BYTES + 1, files: 1, fields: 0 },
}).single('file');

function invalidFile(message) {
  return validationError({ file: message }, 'Tệp tải lên không hợp lệ.');
}

function uploadError(error) {
  if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
    return new AppError(413, 'UPLOAD_TOO_LARGE', 'Tệp ảnh vượt quá giới hạn 5 MiB.', {
      file: 'Tệp ảnh phải có dung lượng tối đa 5 MiB.',
    });
  }
  return error;
}

/** Validate memory contents without writing anything to disk. */
export function validateUpload(file) {
  if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
    throw invalidFile('Vui lòng chọn một tệp ảnh không rỗng.');
  }
  const buffer = file.buffer;
  if (buffer.length > MAX_UPLOAD_BYTES) {
    throw new multer.MulterError('LIMIT_FILE_SIZE', 'file');
  }

  let mimeType;
  let extension;
  if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) {
    mimeType = 'image/jpeg';
    extension = 'jpg';
  } else if (
    buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    mimeType = 'image/png';
    extension = 'png';
  } else if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).equals(Buffer.from('RIFF')) &&
    buffer.subarray(8, 12).equals(Buffer.from('WEBP'))
  ) {
    mimeType = 'image/webp';
    extension = 'webp';
  } else {
    throw invalidFile('Chỉ chấp nhận nội dung ảnh JPEG, PNG hoặc WebP.');
  }

  if (file.mimetype !== mimeType) {
    throw invalidFile('Loại MIME không khớp với nội dung ảnh.');
  }
  return { mimeType, extension, sizeBytes: buffer.length };
}

/** Parse exactly one file into req.file; authorization must precede persistence. */
export function parseUpload(req, res, next) {
  parseFile(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return next(uploadError(err));
      }
      return next(invalidFile('Yêu cầu multipart phải chứa đúng một trường file hợp lệ.'));
    }
    try {
      validateUpload(req.file);
      return next();
    } catch (error) {
      return next(uploadError(error));
    }
  });
}

/** Call only after staff assignment and booking authorization have succeeded. */
export async function persistUpload(file) {
  // Snapshot and revalidate so callers cannot substitute unchecked metadata or bytes.
  const metadata = validateUpload(file);
  const buffer = Buffer.from(file.buffer);
  const storageKey = `${randomUUID()}.${metadata.extension}`;
  await mkdir(env.uploadDir, { recursive: true, mode: 0o700 });
  const destination = path.join(env.uploadDir, storageKey);
  // Exclusive creation refuses existing files and symlinks at the destination.
  const handle = await open(destination, 'wx', 0o600);
  try {
    await handle.writeFile(buffer);
    await handle.close();
  } catch (error) {
    try {
      await handle.close();
    } finally {
      await unlink(destination);
    }
    throw error;
  }
  return { storageKey, mimeType: metadata.mimeType, sizeBytes: metadata.sizeBytes };
}
