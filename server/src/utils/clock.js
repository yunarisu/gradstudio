import { env } from '../config/env.js';

const STUDIO_OFFSET_MS = 7 * 60 * 60 * 1000;

function pad2(num) {
  return String(num).padStart(2, '0');
}

function toShiftedDate(input) {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid date value: ${input}`);
  }
  return new Date(date.getTime() + STUDIO_OFFSET_MS);
}

/**
 * Return the current studio clock Date, honoring APP_NOW when configured.
 */
export function getNow() {
  return env.appNow ? new Date(env.appNow) : new Date();
}

/**
 * Format a timestamp deterministically as ISO 8601 in Asia/Ho_Chi_Minh (+07:00).
 */
export function toStudioIso(input) {
  const shifted = toShiftedDate(input);
  const year = shifted.getUTCFullYear();
  const month = pad2(shifted.getUTCMonth() + 1);
  const day = pad2(shifted.getUTCDate());
  const hour = pad2(shifted.getUTCHours());
  const minute = pad2(shifted.getUTCMinutes());
  const second = pad2(shifted.getUTCSeconds());
  return `${year}-${month}-${day}T${hour}:${minute}:${second}+07:00`;
}

/**
 * Format a timestamp as HH:mm in Asia/Ho_Chi_Minh (+07:00).
 */
export function toStudioTimeHHMM(input) {
  const shifted = toShiftedDate(input);
  return `${pad2(shifted.getUTCHours())}:${pad2(shifted.getUTCMinutes())}`;
}
