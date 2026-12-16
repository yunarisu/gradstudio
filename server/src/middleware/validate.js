import { validationError } from '../utils/errors.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const ISO_OFFSET_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

export function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function assertBodyObject(body) {
  if (!isPlainObject(body)) {
    throw validationError({}, 'Request body must be a JSON object.');
  }
  return body;
}

export function checkUnknownFields(body, allowedKeys) {
  const allowed = new Set(allowedKeys);
  const fields = {};
  for (const key of Object.keys(body)) {
    if (!allowed.has(key)) {
      fields[key] = 'Unknown field.';
    }
  }
  if (Object.keys(fields).length > 0) {
    throw validationError(fields);
  }
}

export function validateString(value, { min = 1, max = 255, trim = true, label = 'Value' } = {}) {
  if (typeof value !== 'string') {
    return { error: `${label} must be a string.` };
  }
  const normalized = trim ? value.trim() : value;
  if (normalized.length < min || normalized.length > max) {
    return { error: `${label} must be between ${min} and ${max} characters.` };
  }
  return { value: normalized };
}

export function validateEmail(value) {
  const checked = validateString(value, {
    min: 3,
    max: 254,
    trim: true,
    label: 'Email',
  });
  if (checked.error) {
    return checked;
  }
  const normalized = checked.value.toLowerCase();
  if (!EMAIL_RE.test(normalized)) {
    return { error: 'Enter a valid email address.' };
  }
  return { value: normalized };
}

export function validateTimeHHMM(value, label = 'Time') {
  if (typeof value !== 'string' || !HHMM_RE.test(value)) {
    return { error: `${label} must use HH:mm format.` };
  }
  return { value };
}

export function validateIntInRange(value, min, max, label = 'Value') {
  if (!Number.isInteger(value) || value < min || value > max) {
    return { error: `${label} must be an integer between ${min} and ${max}.` };
  }
  return { value };
}

export function validateIsoTimestamp(value, label = 'Timestamp') {
  if (typeof value !== 'string' || !ISO_OFFSET_RE.test(value)) {
    return { error: `${label} must be an ISO 8601 timestamp with offset.` };
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return { error: `${label} is not a valid date.` };
  }
  return { value, date: parsed };
}

/**
 * Reject undocumented query parameters per docs/api/README.md.
 */
export function rejectExtraQueryParams(allowed = []) {
  const allowedSet = new Set(allowed);
  return (req, _res, next) => {
    const fields = {};
    for (const key of Object.keys(req.query)) {
      if (!allowedSet.has(key)) {
        fields[key] = 'Query parameter is not supported.';
      }
    }
    if (Object.keys(fields).length > 0) {
      return next(validationError(fields));
    }
    return next();
  };
}
