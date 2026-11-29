import { rows, fail, missing, route } from './jobs.mjs';

const ISO_WITH_ZONE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
const overlaps = (aStart, aEnd, bStart, bEnd) => Date.parse(aStart) < Date.parse(bEnd)
  && Date.parse(bStart) < Date.parse(aEnd);
const clockMinutes = value => {
  const match = /^(\d{2}):(\d{2})$/.exec(value ?? '');
  return match ? Number(match[1]) * 60 + Number(match[2]) : NaN;
};
function studioClock(value) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(value));
  const time = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return Number(time.hour) * 60 + Number(time.minute);
}
function studioDate(value) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(value));
  const date = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${date.year}-${date.month}-${date.day}`;
}

export function validateSegments(store, segments) {
  const fields = {};
  if (!Array.isArray(segments) || segments.length < 1 || segments.length > 2) {
    return { fields: { segments: 'Cần có một phân đoạn chụp và có thể có một phân đoạn trang điểm.' } };
  }
  const staff = rows(store, 'resources').flatMap(r => r.staff ?? []);
  const rooms = rows(store, 'resources').flatMap(r => r.rooms ?? []);
  const kinds = segments.map(segment => segment?.kind);
  if (kinds.filter(kind => kind === 'SHOOT').length !== 1
    || kinds.some(kind => !['SHOOT', 'MAKEUP'].includes(kind))
    || kinds.filter(kind => kind === 'MAKEUP').length > 1
    || (kinds.length === 2 && (kinds[0] !== 'MAKEUP' || kinds[1] !== 'SHOOT'))) {
    fields.segments = 'Cần một phân đoạn SHOOT và tùy chọn một phân đoạn MAKEUP trước đó.';
  }
  segments.forEach((segment, index) => {
    const prefix = `segments[${index}]`;
    if (!segment || typeof segment !== 'object' || Array.isArray(segment)) {
      fields[prefix] = 'Phân đoạn không hợp lệ.';
      return;
    }
    if (!ISO_WITH_ZONE.test(segment.startAt ?? '') || !Number.isFinite(Date.parse(segment.startAt))) {
      fields[`${prefix}.startAt`] = 'Thời gian bắt đầu phải là ISO 8601 có múi giờ.';
    }
    if (!ISO_WITH_ZONE.test(segment.endAt ?? '') || !Number.isFinite(Date.parse(segment.endAt))) {
      fields[`${prefix}.endAt`] = 'Thời gian kết thúc phải là ISO 8601 có múi giờ.';
    }
    if (Number.isFinite(Date.parse(segment.startAt)) && Number.isFinite(Date.parse(segment.endAt))
      && Date.parse(segment.endAt) <= Date.parse(segment.startAt)) {
      fields[`${prefix}.endAt`] = 'Thời gian kết thúc phải sau thời gian bắt đầu.';
    }
    const person = staff.find(item => item.id === segment.staffId);
    if (!person || !person.kinds.includes(segment.kind)) {
      fields[`${prefix}.staffId`] = 'Nhân viên không tồn tại hoặc không có năng lực phù hợp.';
    }
    if (segment.kind === 'SHOOT' && !rooms.some(room => room.id === segment.roomId)) {
      fields[`${prefix}.roomId`] = 'Phòng chụp không tồn tại.';
    }
    if (segment.kind === 'MAKEUP' && segment.roomId !== null) {
      fields[`${prefix}.roomId`] = 'Phân đoạn trang điểm phải dùng roomId là null.';
    }
    for (const key of Object.keys(segment)) {
      if (!['kind', 'startAt', 'endAt', 'staffId', 'roomId'].includes(key)) {
        fields[`${prefix}.${key}`] = 'Trường không được hỗ trợ.';
      }
    }
  });
  if (!Object.keys(fields).length && segments.length === 2
    && Date.parse(segments[0].endAt) > Date.parse(segments[1].startAt)) {
    fields.segments = 'Phân đoạn trang điểm phải kết thúc trước khi bắt đầu chụp.';
  }
  return { fields };
}

function findConflicts(store, segments, excludeBookingId) {
  const conflicts = [];
  const resources = rows(store, 'resources')[0] ?? { staff: [], rooms: [], busy: [] };
  const settings = store.settings ?? {};
  const bookings = rows(store, 'bookings').filter(booking => booking.id !== excludeBookingId
    && booking.status === 'CONFIRMED');
  for (const [segmentIndex, segment] of segments.entries()) {
    const startMinutes = studioClock(segment.startAt);
    const endMinutes = studioClock(segment.endAt);
    if (startMinutes < clockMinutes(settings.openingTime) || endMinutes > clockMinutes(settings.closingTime)) {
      conflicts.push({
        segmentIndex, resourceId: null, startAt: segment.startAt, endAt: segment.endAt,
        reason: `Studio mở cửa ${settings.openingTime}–${settings.closingTime}.`,
      });
    }
    const blocks = [
      ...(resources.busy ?? []).filter(item => item.staffId === segment.staffId),
      ...bookings.flatMap(booking => booking.segments
        .filter(item => item.staffId === segment.staffId)
        .map(item => ({ ...item, reason: `${resources.staff.find(person => person.id === segment.staffId)?.name ?? segment.staffId} đã có lịch.` }))),
    ];
    for (const block of blocks) {
      if (overlaps(segment.startAt, segment.endAt, block.startAt, block.endAt)) {
        conflicts.push({
          segmentIndex, resourceId: segment.staffId, startAt: block.startAt, endAt: block.endAt,
          reason: block.reason ?? 'Nhân viên đã có lịch.',
        });
      }
    }
    if (segment.roomId) {
      for (const booking of bookings) {
        for (const block of booking.segments.filter(item => item.roomId === segment.roomId)) {
          if (overlaps(segment.startAt, segment.endAt, block.startAt, block.endAt)) {
            conflicts.push({
              segmentIndex, resourceId: segment.roomId, startAt: block.startAt, endAt: block.endAt,
              reason: `${resources.rooms.find(room => room.id === segment.roomId)?.name ?? segment.roomId} đã có lịch.`,
            });
          }
        }
      }
    }
  }
  return conflicts;
}

function alternativeFor(store, segments, excludeBookingId) {
  if (segments.length !== 2 || segments[0].kind !== 'MAKEUP' || segments[1].kind !== 'SHOOT') return null;
  const date = studioDate(segments[0].startAt);
  const zone = '+07:00';
  const alternative = [
    { ...segments[0], startAt: `${date}T13:00:00${zone}`, endAt: `${date}T14:00:00${zone}` },
    { ...segments[1], startAt: `${date}T14:00:00${zone}`, endAt: `${date}T16:00:00${zone}` },
  ];
  return findConflicts(store, alternative, excludeBookingId).length ? null : alternative;
}

export function checkAvailability(store, segments, excludeBookingId = null) {
  const conflicts = findConflicts(store, segments, excludeBookingId);
  return {
    available: conflicts.length === 0,
    conflicts,
    alternative: conflicts.length ? alternativeFor(store, segments, excludeBookingId) : null,
  };
}

export const routes = [
  route('GET', '/api/resources', ['admin'], ({ store }) => {
    const resources = rows(store, 'resources')[0] ?? { staff: [], rooms: [] };
    return { status: 200, body: { staff: resources.staff, rooms: resources.rooms } };
  }),
  route('POST', '/api/availability/check', ['admin'], ({ body, store }) => {
    if (!body || typeof body !== 'object' || Array.isArray(body)
      || Object.keys(body).some(key => !['segments', 'excludeBookingId'].includes(key))) {
      return fail(400, 'VALIDATION_ERROR', 'Yêu cầu kiểm tra lịch không hợp lệ.', {
        body: 'Chỉ hỗ trợ segments và excludeBookingId.',
      });
    }
    if (body.excludeBookingId != null && !rows(store, 'bookings').some(item => item.id === body.excludeBookingId)) {
      return missing();
    }
    const validated = validateSegments(store, body.segments);
    if (Object.keys(validated.fields).length) {
      return fail(400, 'VALIDATION_ERROR', 'Lịch hẹn không hợp lệ.', validated.fields);
    }
    return { status: 200, body: checkAvailability(store, body.segments, body.excludeBookingId ?? null) };
  }),
];
