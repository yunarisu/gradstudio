import { rows, id, route } from './jobs.mjs';

const MOCK_NOW = Date.parse('2026-10-25T12:00:00+07:00');
function studioTimestamp(milliseconds) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(milliseconds));
  const value = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}T${value.hour}:${value.minute}:${value.second}+07:00`;
}

export function syncReminder(store, booking) {
  const reminders = rows(store, 'reminders');
  if (booking.status !== 'CONFIRMED') {
    store.reminders = reminders.filter(r => r.bookingId !== booking.id || r.emailStatus === 'SENT');
    return;
  }
  const start = Math.min(...(booking.segments ?? []).map(s => Date.parse(s.startAt)));
  const lead = store.settings?.reminderLeadHours ?? 24;
  if (!Number.isFinite(start) || !Number.isFinite(lead) || lead < 0)
    throw new Error('Invalid booking segments or settings.reminderLeadHours');
  const dueAtMs = start - lead * 3600000;
  const dueAt = studioTimestamp(dueAtMs);
  const old = reminders.find(r => r.bookingId === booking.id);
  const reminder = { id: old?.id ?? id('rem', store), bookingId: booking.id, dueAt,
    channels: ['ACCOUNT', 'EMAIL'], emailStatus: old?.dueAt === dueAt
      ? old.emailStatus : dueAtMs <= MOCK_NOW ? 'SENT' : 'PENDING' };
  store.reminders = reminders.filter(r => r.bookingId !== booking.id).concat(reminder);
}
export const routes = [route('GET', '/api/reminders', ['customer'], ({ user, store }) => {
  const ownedIds = new Set(rows(store, 'bookings').filter(b => b.customerId === user.id).map(b => b.id));
  return { status: 200, body: { items: rows(store, 'reminders').filter(r => ownedIds.has(r.bookingId))
    .sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt)) } };
})];
