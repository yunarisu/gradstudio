export class AppError extends Error {
  constructor(status, code, message, fields = {}) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.fields = fields && typeof fields === 'object' ? fields : {};
  }
}

export function validationError(fields = {}, message = 'Check the indicated fields.') {
  return new AppError(400, 'VALIDATION_ERROR', message, fields);
}

export function unauthenticated(message = 'Authentication is required.') {
  return new AppError(401, 'UNAUTHENTICATED', message);
}

export function forbidden(message = 'This role cannot perform the action.') {
  return new AppError(403, 'FORBIDDEN', message);
}

export function notFound(message = 'Resource not found.') {
  return new AppError(404, 'NOT_FOUND', message);
}

export function conflict(code, message, fields = {}) {
  return new AppError(409, code, message, fields);
}

export function notImplemented(message = 'Endpoint not implemented yet.') {
  return new AppError(501, 'NOT_IMPLEMENTED', message);
}
