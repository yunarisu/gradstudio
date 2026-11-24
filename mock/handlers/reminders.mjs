import { rows, id, route } from './jobs.mjs';

// Provisional settings adapter: settings.reminderLeadHours, default 24 hours
// from the example. Confirm the key with Phuc when settings contract lands.
export function syncReminder(store, booking) {
  const reminders = rows(store, 'reminders');
  if (booking.status !== 'CONFIRMED') {
    store.reminders = reminders.filter(r => r.bookingId !== booking.id);
    return;
  }
  const start = Math.min(...(booking.segments ?? []).map(s => Date.parse(s.startAt)));
  const lead = store.settings?.reminderLeadHours ?? 24;
  if (!Number.isFinite(start) || !Number.isFinite(lead) || lead < 0)
    throw new Error('Invalid booking segments or settings.reminderLeadHours');
  const dueAt = new Date(start - lead * 3600000).toISOString();
  const old = reminders.find(r => r.bookingId === booking.id);
  const reminder = { id: old?.id ?? id('rem'), bookingId: booking.id, dueAt,
    channels: ['ACCOUNT', 'EMAIL'], emailStatus: old?.dueAt === dueAt ? old.emailStatus : 'PENDING' };
  store.reminders = reminders.filter(r => r.bookingId !== booking.id).concat(reminder);
}
export const routes = [route('GET', '/api/reminders', ['customer'], ({ user, store }) => {
  for (const booking of rows(store, 'bookings')) syncReminder(store, booking);
  const ownedIds = new Set(rows(store, 'bookings').filter(b => b.customerId === user.id).map(b => b.id));
  return { status: 200, body: { items: rows(store, 'reminders').filter(r => ownedIds.has(r.bookingId))
    .sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt)) } };
})];
