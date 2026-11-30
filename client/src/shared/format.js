export const studioTimeZone = 'Asia/Ho_Chi_Minh';

const currency = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
const studioDate = new Intl.DateTimeFormat('vi-VN', {
  timeZone: studioTimeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const studioClock = new Intl.DateTimeFormat('vi-VN', {
  timeZone: studioTimeZone,
  hourCycle: 'h23',
  hour: '2-digit',
  minute: '2-digit',
});

export const formatVnd = (amount) => currency.format(amount);
export const formatStudioDate = (value) => studioDate.format(new Date(value));
export const formatStudioClock = (value) => studioClock.format(new Date(value));
export const formatStudioDateTime = (value) =>
  `${formatStudioClock(value)} · ${formatStudioDate(value)}`;

export function toStudioTimestamp(value) {
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(?::(\d{2}))?$/.exec(value);
  if (!match) return null;

  const dateTime = `${match[1]}:${match[2] ?? '00'}`;
  const calendar = new Date(`${dateTime}Z`);
  if (!Number.isFinite(calendar.getTime()) || calendar.toISOString().slice(0, 19) !== dateTime) {
    return null;
  }

  // The form captures a wall-clock time in Vietnam, independent of the browser time zone.
  return `${dateTime}+07:00`;
}
