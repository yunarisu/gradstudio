import { AppError, notFound } from '../utils/errors.js';

/**
 * Forward unmatched API routes into the shared error envelope.
 */
export function notFoundHandler(_req, _res, next) {
  next(notFound('Endpoint not found.'));
}

/**
 * Central error handler producing {"error":{"code","message","fields"}} without stack traces.
 */
export function errorHandler(err, _req, res, _next) {
  if (err?.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid JSON request body.',
        fields: {},
      },
    });
  }

  if (err?.name === 'MulterError' && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      error: {
        code: 'UPLOAD_TOO_LARGE',
        message: 'Uploaded file exceeds the 5 MiB size limit.',
        fields: { file: 'File must be at most 5 MiB.' },
      },
    });
  }

  if (err instanceof AppError) {
    return res.status(err.status).json({
      error: {
        code: err.code,
        message: err.message,
        fields: err.fields,
      },
    });
  }

  return res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Unexpected server error.',
      fields: {},
    },
  });
}
