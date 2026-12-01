import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { paths, adminBookingPath } from '../../../app/paths.js';
import { FormError, LoadError, Loading, FieldError } from '../../../shared/Feedback.jsx';
import { useApiQuery } from '../../../shared/api/useApiQuery.js';
import { useSubmission } from '../../../shared/forms/useSubmission.js';
import { formatStudioDateTime, toStudioTimestamp } from '../../../shared/format.js';
import { useSession } from '../../../shared/session/SessionProvider.jsx';
import './adminBookings.css';

const bookingStatuses = {
  PENDING_DEPOSIT: 'Chờ cọc 30%',
  CONFIRMED: 'Đã đặt lịch',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
};

const paymentStatuses = {
  UNPAID: 'Chưa thanh toán',
  DEPOSIT_PAID: 'Đã thanh toán cọc',
  PAID: 'Đã thanh toán đủ',
};

const segmentLabels = { MAKEUP: 'Trang điểm', SHOOT: 'Chụp ảnh' };
const canChangeSchedule = (booking) => ['PENDING_DEPOSIT', 'CONFIRMED'].includes(booking?.status);
const canAttachFinalLink = (booking) =>
  booking?.status === 'CONFIRMED' && booking.paymentStatus === 'PAID';

function localDateTime(value) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(value));
  const values = Object.fromEntries(parts.map(({ type, value: part }) => [type, part]));
  return `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}`;
}

function segmentFields(segments) {
  return segments.map((segment) => ({
    ...segment,
    startAt: localDateTime(segment.startAt),
    endAt: localDateTime(segment.endAt),
  }));
}

function BookingStatus({ value, labels }) {
  return <span className="status-badge">{labels[value] ?? value}</span>;
}

function BookingList() {
  const query = useApiQuery('/api/bookings', { protected: true });

  if (query.loading) return <Loading>Đang tải danh sách booking…</Loading>;
  if (query.error) {
    return (
      <LoadError
        error={query.error}
        message="Không tải được danh sách booking."
        onRetry={query.retry}
      />
    );
  }

  const items = query.data?.items ?? [];
  return (
    <div className="stack admin-booking-list">
      {items.length === 0 ? (
        <p className="panel muted">Chưa có booking nào.</p>
      ) : (
        items.map((booking) => (
          <article className="panel stack admin-booking-card" key={booking.id}>
            <div className="panel-heading">
              <h2>
                <Link to={adminBookingPath(booking.id)}>{booking.id}</Link>
              </h2>
              <BookingStatus value={booking.status} labels={bookingStatuses} />
            </div>
            <p>{booking.packageName}</p>
            <p className="muted">
              {booking.segments.map((segment) => (
                <span className="admin-booking-list__segment" key={`${booking.id}-${segment.kind}`}>
                  {segmentLabels[segment.kind]} · {formatStudioDateTime(segment.startAt)}
                </span>
              ))}
            </p>
            <p>
              Thanh toán:{' '}
              <strong>{paymentStatuses[booking.paymentStatus] ?? booking.paymentStatus}</strong>
            </p>
            <Link className="button button-secondary" to={adminBookingPath(booking.id)}>
              Xem booking
            </Link>
          </article>
        ))
      )}
    </div>
  );
}

function ScheduleEditor({ booking, resources, onUpdate }) {
  const { request } = useSession();
  const { pending, submit } = useSubmission();
  const [segments, setSegments] = useState(() => segmentFields(booking.segments));
  const [availability, setAvailability] = useState(null);
  const [actionError, setActionError] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [message, setMessage] = useState('');

  function changeSegment(index, key, value) {
    setSegments((current) =>
      current.map((segment, segmentIndex) =>
        segmentIndex === index ? { ...segment, [key]: value } : segment,
      ),
    );
    setAvailability(null);
    setMessage('');
    setActionError('');
  }

  function serializeSegments() {
    const result = segments.map((segment) => ({
      ...segment,
      startAt: toStudioTimestamp(segment.startAt),
      endAt: toStudioTimestamp(segment.endAt),
    }));
    if (result.some((segment) => !segment.startAt || !segment.endAt)) {
      setFieldError('Chọn ngày và giờ bắt đầu, kết thúc hợp lệ cho từng phân đoạn.');
      return null;
    }
    setFieldError('');
    return result;
  }

  async function checkSchedule() {
    const nextSegments = serializeSegments();
    if (!nextSegments) return;
    await submit('check', async (signal) => {
      setAvailability(null);
      setActionError('');
      setMessage('');
      try {
        const result = await request('/api/availability/check', {
          protected: true,
          method: 'POST',
          body: { segments: nextSegments, excludeBookingId: booking.id },
          signal,
        });
        setAvailability({ ...result, checkedSegments: JSON.stringify(nextSegments) });
        setMessage(
          result.available
            ? 'Tài nguyên hiện không có xung đột. Hãy lưu lịch để máy chủ kiểm tra lại.'
            : 'Có xung đột; chưa thay đổi lịch booking.',
        );
      } catch (error) {
        setActionError(error.message);
      }
    });
  }

  async function saveSchedule() {
    const nextSegments = serializeSegments();
    if (!nextSegments) return;
    if (!availability?.available || availability.checkedSegments !== JSON.stringify(nextSegments)) {
      setActionError('Hãy kiểm tra lại lịch sau lần chỉnh sửa gần nhất trước khi lưu.');
      return;
    }
    await submit('schedule', async (signal) => {
      setActionError('');
      setMessage('');
      try {
        const result = await request(`/api/bookings/${encodeURIComponent(booking.id)}/schedule`, {
          protected: true,
          method: 'PATCH',
          body: { segments: nextSegments },
          signal,
        });
        onUpdate(result.booking);
        setMessage('Đã cập nhật lịch. Máy chủ đã kiểm tra lại tài nguyên.');
      } catch (error) {
        const fieldMessages = Object.values(error.fields ?? {}).filter(Boolean);
        if (fieldMessages.length) setFieldError(fieldMessages.join(' '));
        else setActionError(error.message);
        setAvailability(null);
      }
    });
  }

  function applyAlternative() {
    if (!availability?.alternative) return;
    setSegments(segmentFields(availability.alternative));
    setAvailability(null);
    setMessage('Đã điền khung giờ đề xuất. Hãy kiểm tra lại trước khi lưu.');
    setActionError('');
  }

  return (
    <section className="panel stack" aria-labelledby="schedule-editor-title">
      <h2 id="schedule-editor-title">Đổi lịch</h2>
      <p className="muted">
        Kiểm tra nhân sự, phòng và giờ mở cửa trước khi lưu. Lịch được máy chủ kiểm tra lại khi cập
        nhật.
      </p>
      {segments.map((segment, index) => {
        const staff = (resources?.staff ?? []).filter((person) =>
          person.kinds.includes(segment.kind),
        );
        return (
          <fieldset className="admin-schedule-segment" key={segment.kind}>
            <legend>{segmentLabels[segment.kind] ?? segment.kind}</legend>
            <div className="admin-schedule-grid">
              <div className="field">
                <label htmlFor={`schedule-start-${index}`}>Bắt đầu</label>
                <input
                  id={`schedule-start-${index}`}
                  type="datetime-local"
                  value={segment.startAt}
                  onChange={(event) => changeSegment(index, 'startAt', event.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor={`schedule-end-${index}`}>Kết thúc</label>
                <input
                  id={`schedule-end-${index}`}
                  type="datetime-local"
                  value={segment.endAt}
                  onChange={(event) => changeSegment(index, 'endAt', event.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor={`schedule-staff-${index}`}>Nhân sự</label>
                <select
                  id={`schedule-staff-${index}`}
                  value={segment.staffId}
                  onChange={(event) => changeSegment(index, 'staffId', event.target.value)}
                >
                  {staff.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name}
                    </option>
                  ))}
                </select>
              </div>
              {segment.kind === 'SHOOT' && (
                <div className="field">
                  <label htmlFor={`schedule-room-${index}`}>Phòng chụp</label>
                  <select
                    id={`schedule-room-${index}`}
                    value={segment.roomId ?? ''}
                    onChange={(event) => changeSegment(index, 'roomId', event.target.value)}
                  >
                    {(resources?.rooms ?? []).map((room) => (
                      <option key={room.id} value={room.id}>
                        {room.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </fieldset>
        );
      })}
      <FieldError id="schedule-field-error">{fieldError}</FieldError>
      <FormError>{actionError}</FormError>
      {message && (
        <p className="notice" role="status">
          {message}
        </p>
      )}
      {availability && !availability.available && (
        <div className="notice notice-error" role="status">
          <p>
            <strong>Lý do trùng lịch</strong>
          </p>
          <ul className="admin-conflict-list">
            {availability.conflicts.map((conflict) => (
              <li
                key={`${conflict.segmentIndex ?? 'slot'}-${conflict.resourceId ?? 'studio'}-${conflict.startAt ?? conflict.reason}`}
              >
                {segmentLabels[segments[conflict.segmentIndex]?.kind] ?? 'Lịch hẹn'}:{' '}
                {conflict.reason}
                {conflict.startAt && conflict.endAt && (
                  <>
                    {' '}
                    ({formatStudioDateTime(conflict.startAt)}–{formatStudioDateTime(conflict.endAt)}
                    )
                  </>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="actions">
        <button
          className="button button-secondary"
          type="button"
          onClick={checkSchedule}
          disabled={Boolean(pending)}
        >
          {pending === 'check' ? 'Đang kiểm tra…' : 'Kiểm tra lịch'}
        </button>
        {availability?.alternative && (
          <button
            className="button button-secondary"
            type="button"
            onClick={applyAlternative}
            disabled={Boolean(pending)}
          >
            Dùng giờ trống đề xuất
          </button>
        )}
        <button
          className="button"
          type="button"
          onClick={saveSchedule}
          disabled={
            Boolean(pending) ||
            !availability?.available ||
            availability.checkedSegments !==
              JSON.stringify(
                segments.map((segment) => ({
                  ...segment,
                  startAt: toStudioTimestamp(segment.startAt),
                  endAt: toStudioTimestamp(segment.endAt),
                })),
              )
          }
        >
          {pending === 'schedule' ? 'Đang lưu…' : 'Lưu lịch đã kiểm tra'}
        </button>
      </div>
    </section>
  );
}

function BookingDetail({ id }) {
  const { request } = useSession();
  const query = useApiQuery(`/api/bookings/${encodeURIComponent(id)}`, { protected: true });
  const booking = query.data?.booking;
  const resources = useApiQuery(booking && canChangeSchedule(booking) ? '/api/resources' : null, {
    protected: true,
  });
  const { pending, submit } = useSubmission();
  const [actionError, setActionError] = useState('');
  const [message, setMessage] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [finalUrl, setFinalUrl] = useState('');
  const [urlError, setUrlError] = useState('');

  async function cancelBooking() {
    await submit('cancel', async (signal) => {
      setActionError('');
      setMessage('');
      try {
        const result = await request(`/api/bookings/${encodeURIComponent(id)}/cancel`, {
          protected: true,
          method: 'POST',
          signal,
        });
        query.setData({ booking: result.booking });
        setConfirmCancel(false);
        setMessage('Đã hủy booking.');
      } catch (error) {
        setActionError(error.message);
      }
    });
  }

  async function attachFinalLink(event) {
    event.preventDefault();
    await submit('final-link', async (signal) => {
      setActionError('');
      setUrlError('');
      setMessage('');
      try {
        const result = await request(`/api/bookings/${encodeURIComponent(id)}/final-link`, {
          protected: true,
          method: 'PUT',
          body: { url: finalUrl.trim() },
          signal,
        });
        query.setData({ booking: result.booking });
        setFinalUrl(result.booking.finalFileUrl ?? '');
        setMessage('Đã gắn liên kết tệp ảnh cuối.');
      } catch (error) {
        if (error.fields?.url) {
          setUrlError(error.fields.url);
        } else {
          setActionError(error.message);
        }
      }
    });
  }

  if (query.loading) return <Loading>Đang tải booking…</Loading>;
  if (query.error) {
    return (
      <LoadError error={query.error} message="Không tải được booking." onRetry={query.retry} />
    );
  }
  if (!booking) return null;

  return (
    <div className="stack">
      <div className="page-heading">
        <Link className="text-link" to={paths.adminBookings}>
          ← Danh sách booking
        </Link>
        <h1>{booking.id}</h1>
        <p>{booking.packageName}</p>
      </div>
      <section className="panel stack" aria-labelledby="booking-summary-title">
        <h2 id="booking-summary-title">Tình trạng booking</h2>
        <dl className="admin-booking-facts">
          <div>
            <dt>Trạng thái</dt>
            <dd>
              <BookingStatus value={booking.status} labels={bookingStatuses} />
            </dd>
          </div>
          <div>
            <dt>Thanh toán</dt>
            <dd>{paymentStatuses[booking.paymentStatus] ?? booking.paymentStatus}</dd>
          </div>
          <div>
            <dt>Tổng tiền</dt>
            <dd>{Number(booking.money.total).toLocaleString('vi-VN')} đ</dd>
          </div>
          <div>
            <dt>Tiền cọc</dt>
            <dd>{Number(booking.money.deposit).toLocaleString('vi-VN')} đ</dd>
          </div>
          <div>
            <dt>Còn lại</dt>
            <dd>{Number(booking.money.balance).toLocaleString('vi-VN')} đ</dd>
          </div>
        </dl>
        <h3>Lịch đã đặt</h3>
        <ul className="admin-booking-segments">
          {booking.segments.map((segment) => (
            <li key={segment.kind}>
              <strong>{segmentLabels[segment.kind] ?? segment.kind}</strong>
              <span>
                {formatStudioDateTime(segment.startAt)} – {formatStudioDateTime(segment.endAt)}
              </span>
            </li>
          ))}
        </ul>
        {message && (
          <p className="notice" role="status">
            {message}
          </p>
        )}
        <FormError>{actionError}</FormError>
        {canChangeSchedule(booking) && (
          <div className="stack">
            {resources.loading && <Loading>Đang tải nhân sự và phòng…</Loading>}
            {resources.error && (
              <LoadError
                error={resources.error}
                message="Không tải được nhân sự và phòng."
                onRetry={resources.retry}
              />
            )}
            {resources.data && (
              <ScheduleEditor
                key={`${booking.id}-${booking.segments.map((segment) => segment.startAt).join('-')}`}
                booking={booking}
                resources={resources.data}
                onUpdate={(updated) => {
                  query.setData({ booking: updated });
                  setMessage('Đã cập nhật lịch. Máy chủ đã kiểm tra lại tài nguyên.');
                }}
              />
            )}
          </div>
        )}
        {canChangeSchedule(booking) && (
          <section className="stack admin-booking-actions" aria-labelledby="cancel-booking-title">
            <h3 id="cancel-booking-title">Hủy booking</h3>
            {confirmCancel ? (
              <>
                <p className="notice notice-error">
                  Bạn sắp hủy booking này. Thao tác sẽ đổi trạng thái thành Đã hủy.
                </p>
                <div className="actions">
                  <button
                    className="button"
                    type="button"
                    onClick={cancelBooking}
                    disabled={Boolean(pending)}
                  >
                    {pending === 'cancel' ? 'Đang hủy…' : 'Xác nhận hủy booking'}
                  </button>
                  <button
                    className="button button-secondary"
                    type="button"
                    onClick={() => setConfirmCancel(false)}
                    disabled={Boolean(pending)}
                  >
                    Quay lại
                  </button>
                </div>
              </>
            ) : (
              <button
                className="button button-secondary"
                type="button"
                onClick={() => setConfirmCancel(true)}
              >
                Hủy booking
              </button>
            )}
          </section>
        )}
      </section>
      <section className="panel stack" aria-labelledby="final-link-title">
        <h2 id="final-link-title">Tệp ảnh cuối</h2>
        {booking.finalFileUrl && (
          <p>
            Liên kết hiện tại:{' '}
            <a href={booking.finalFileUrl} target="_blank" rel="noreferrer">
              {booking.finalFileUrl}
            </a>
          </p>
        )}
        {!canAttachFinalLink(booking) ? (
          <p className="notice">
            Chưa thể gắn liên kết: booking cần ở trạng thái Đã đặt lịch và thanh toán đủ trước.
          </p>
        ) : (
          <form className="stack" onSubmit={attachFinalLink} noValidate>
            <div className="field">
              <label htmlFor="final-file-url">
                Liên kết tệp (HTTPS hoặc đường dẫn /assets/...)
              </label>
              <input
                id="final-file-url"
                type="text"
                maxLength={2048}
                value={finalUrl}
                onChange={(event) => {
                  setFinalUrl(event.target.value);
                  setUrlError('');
                }}
                aria-invalid={Boolean(urlError)}
                aria-describedby={urlError ? 'final-file-url-error' : undefined}
                required
              />
              <FieldError id="final-file-url-error">{urlError}</FieldError>
            </div>
            <button className="button" type="submit" disabled={Boolean(pending)}>
              {pending === 'final-link' ? 'Đang lưu…' : 'Gắn liên kết tệp cuối'}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}

export function AdminBookingsPage() {
  return (
    <div className="stack">
      <header className="page-heading">
        <p className="eyebrow">Điều hành studio</p>
        <h1>Booking</h1>
        <p>
          Theo dõi tình trạng thanh toán, điều chỉnh lịch sau khi kiểm tra trùng và gắn tệp ảnh
          cuối.
        </p>
      </header>
      <BookingList />
    </div>
  );
}

export function AdminBookingPage() {
  const { bookingId } = useParams();
  return <BookingDetail key={bookingId} id={bookingId} />;
}
