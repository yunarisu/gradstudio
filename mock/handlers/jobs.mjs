// Predictable IDs remain independent across separately created mock stores. Internal fields are projected out.
export const rows = (store, key) => (store[key] ??= []);
const sequences = new WeakMap();
export const id = (prefix, store) => {
  const counters = sequences.get(store) ?? new Map();
  sequences.set(store, counters);
  const next = (counters.get(prefix) ?? 0) + 1;
  counters.set(prefix, next);
  return `${prefix}-${next}`;
};
export const fail = (status, code, message, fields) => ({ status, body: {
  error: { code, message, fields: fields ?? {} },
} });
export const missing = () => fail(404, 'NOT_FOUND', 'Record not found.');
export const owned = (store, user, bookingId) => rows(store, 'bookings')
  .find(b => b.id === bookingId && b.customerId === user?.id);
export const assigned = (booking, user) => booking?.segments?.some(s => s.staffId === user?.id);
export const route = (method, path, roles, handle) => ({ method, path, roles,
  handle: context => !context.user
    ? fail(401, 'UNAUTHENTICATED', 'Vui lòng đăng nhập.')
    : !roles.includes(context.user.role)
      ? fail(403, 'FORBIDDEN', 'This role cannot perform the action.') : handle(context),
});
const publicJob = ({ id, bookingId, kind, startAt, endAt, location, status }) =>
  ({ id, bookingId, kind, startAt, endAt, location, status });

// Call after every confirmed schedule/reassignment change and cancellation.
// Cancellation removes jobs: CANCELLED is not a public Job status.
export function syncJobs(store, booking) {
  const jobs = rows(store, 'jobs');
  if (!['CONFIRMED', 'COMPLETED'].includes(booking.status)) {
    store.jobs = jobs.filter(j => j.bookingId !== booking.id);
    return;
  }
  const previous = jobs.filter(j => j.bookingId === booking.id);
  const next = (booking.segments ?? []).map((segment, index) => {
    const old = previous.find(j => j.segmentIndex === index && j.kind === segment.kind);
    const unchanged = old && old.staffId === segment.staffId && old.startAt === segment.startAt
      && old.endAt === segment.endAt && old.roomId === segment.roomId;
    return { id: old?.id ?? id('job', store), bookingId: booking.id, segmentIndex: index,
      ...segment, location: rows(store, 'rooms').find(r => r.id === segment.roomId)?.name
        ?? segment.roomId ?? 'Tại studio', status: unchanged ? old.status : 'ASSIGNED' };
  });
  store.jobs = jobs.filter(j => j.bookingId !== booking.id).concat(next);
}
export const routes = [
  route('GET', '/api/jobs', ['staff'], ({ user, store }) => {
    return { status: 200, body: { items: rows(store, 'jobs').filter(j => j.staffId === user.id)
      .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt)).map(publicJob) } };
  }),
  route('PATCH', '/api/jobs/:jobId', ['staff'], ({ user, params, body, store }) => {
    const job = rows(store, 'jobs').find(j => j.id === params.jobId && j.staffId === user.id);
    if (!job) return missing();
    if (!body || typeof body !== 'object' || Array.isArray(body)
      || Object.keys(body).some(key => key !== 'status')) {
      return fail(400, 'VALIDATION_ERROR', 'Yêu cầu cập nhật công việc không hợp lệ.');
    }
    if (!['IN_PROGRESS', 'DONE'].includes(body?.status))
      return fail(400, 'VALIDATION_ERROR', 'Trạng thái công việc không hợp lệ.');
    if (job.status === 'DONE' && body.status !== 'DONE')
      return fail(409, 'INVALID_JOB_STATUS', 'Không thể lùi trạng thái công việc.');
    job.status = body.status;
    return { status: 200, body: { job: publicJob(job) } };
  }),
];
