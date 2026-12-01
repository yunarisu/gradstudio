import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adminConversationPath, paths } from '../../../app/paths.js';
import { FieldError, FormError, LoadError, Loading } from '../../../shared/Feedback.jsx';
import { useApiQuery } from '../../../shared/api/useApiQuery.js';
import {
  formatStudioClock,
  formatStudioDate,
  formatStudioDateTime,
  formatVnd,
  toStudioTimestamp,
} from '../../../shared/format.js';
import { useSubmission } from '../../../shared/forms/useSubmission.js';
import { useSession } from '../../../shared/session/SessionProvider.jsx';
import { messageError } from '../../customer/conversations/conversations.js';
import { StatusBadge } from '../../customer/conversations/StatusBadge.jsx';
import { useCatalog } from '../../catalog/catalog.js';
import {
  adminConversationEndpoint,
  adminConversationsEndpoint,
  adminProposalEndpoint,
  bookingStatuses,
  conversationStatuses,
} from './adminConversations.js';
import './admin-conversations.css';

const statusOptions = [
  ['ALL', 'Tất cả trạng thái'],
  ...Object.entries(conversationStatuses).map(([value, label]) => [value, label]),
];

function ConversationList({ items, services }) {
  if (!items.length) return <p className="muted">Chưa có hội thoại phù hợp.</p>;

  return (
    <ul className="conversation-list">
      {items.map((conversation) => (
        <li key={conversation.id}>
          <Link
            className="conversation-card admin-conversation-card"
            to={adminConversationPath(conversation.id)}
          >
            <div className="panel-heading">
              <strong>
                {conversation.customerName} · {conversation.id}
              </strong>
              <StatusBadge status={conversation.status} labels={conversationStatuses} />
            </div>
            <p>
              {services.find((service) => service.id === conversation.bookingRequest?.serviceId)
                ?.name ??
                (conversation.bookingRequest ? 'Yêu cầu đặt lịch' : 'Trao đổi với studio')}
            </p>
            <p className="muted">{conversation.messages.at(-1)?.text ?? 'Chưa có tin nhắn.'}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function AdminConversationsPage() {
  const conversations = useApiQuery(adminConversationsEndpoint, { protected: true });
  const catalog = useCatalog();
  const [filter, setFilter] = useState('ALL');
  const items = (conversations.data?.items ?? []).filter(
    (item) => filter === 'ALL' || item.status === filter,
  );

  return (
    <>
      <div className="page-heading">
        <p className="eyebrow">Không gian studio</p>
        <h1>Hội thoại khách hàng</h1>
        <p className="muted">
          Đọc yêu cầu, trả lời khách và thống nhất lịch trước khi tạo booking.
        </p>
      </div>
      <section className="panel stack" aria-labelledby="admin-conversations-title">
        <div className="panel-heading">
          <h2 id="admin-conversations-title">Danh sách hội thoại</h2>
          <div className="field admin-status-filter">
            <label htmlFor="conversation-status-filter">Lọc trạng thái</label>
            <select
              id="conversation-status-filter"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            >
              {statusOptions.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
        {conversations.loading && <Loading>Đang tải hội thoại…</Loading>}
        {conversations.error && (
          <LoadError
            error={conversations.error}
            message="Không tải được danh sách hội thoại."
            onRetry={conversations.retry}
          />
        )}
        {catalog.error && (
          <LoadError
            error={catalog.error}
            message="Không tải được tên dịch vụ."
            onRetry={catalog.retry}
          />
        )}
        {conversations.data && (
          <ConversationList items={items} services={catalog.data?.services ?? []} />
        )}
      </section>
    </>
  );
}

function studioFields(timestamp) {
  const dateParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(timestamp));
  const parts = Object.fromEntries(dateParts.map(({ type, value }) => [type, value]));
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: formatStudioClock(timestamp),
  };
}

function addMinutes(value, minutes) {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return '';
  const total = Number(match[1]) * 60 + Number(match[2]) + minutes;
  if (total < 0 || total >= 24 * 60) return '';
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function makeSegments(schedule, resources) {
  if (!schedule.date || !schedule.shootStart || !schedule.shootStaffId || !schedule.roomId)
    return null;
  const segments = [];
  if (schedule.extraIds.includes('makeup')) {
    const makeupStart = toStudioTimestamp(`${schedule.date}T${schedule.makeupStart}`);
    const makeupEnd = toStudioTimestamp(`${schedule.date}T${addMinutes(schedule.makeupStart, 60)}`);
    if (!makeupStart || !makeupEnd || !schedule.makeupStaffId) return null;
    segments.push({
      kind: 'MAKEUP',
      startAt: makeupStart,
      endAt: makeupEnd,
      staffId: schedule.makeupStaffId,
      roomId: null,
    });
  }
  const shootStart = toStudioTimestamp(`${schedule.date}T${schedule.shootStart}`);
  const shootEnd = toStudioTimestamp(`${schedule.date}T${addMinutes(schedule.shootStart, 120)}`);
  if (
    !shootStart ||
    !shootEnd ||
    !resources.staff.some((item) => item.id === schedule.shootStaffId)
  )
    return null;
  segments.push({
    kind: 'SHOOT',
    startAt: shootStart,
    endAt: shootEnd,
    staffId: schedule.shootStaffId,
    roomId: schedule.roomId,
  });
  return segments;
}

function scheduleSummary(segments) {
  return segments
    .map(
      ({ kind, startAt, endAt }) =>
        `${kind === 'MAKEUP' ? 'Makeup' : 'Chụp'} ${formatStudioClock(startAt)}–${formatStudioClock(endAt)} ngày ${formatStudioDate(startAt)}`,
    )
    .join('; ');
}

function MessageList({ conversation }) {
  if (!conversation.messages.length)
    return <p className="muted">Chưa có tin nhắn trong hội thoại này.</p>;

  return (
    <ol className="message-list" aria-label="Nội dung trao đổi">
      {conversation.messages.map(({ id, senderId, text }) => (
        <li
          className={senderId === conversation.customerId ? 'message message-customer' : 'message'}
          key={id}
        >
          <strong>
            {senderId === conversation.customerId ? conversation.customerName : 'Thảo · GradStudio'}
          </strong>
          <p>{text}</p>
        </li>
      ))}
    </ol>
  );
}

function ConflictReport({ availability, sending, onSend, onUseAlternative }) {
  if (!availability || availability.available) return null;
  const reasons = availability.conflicts;

  return (
    <section className="notice notice-error stack" aria-labelledby="conflict-title">
      <h3 id="conflict-title">Lịch yêu cầu bị trùng</h3>
      <ul className="admin-conflict-list">
        {reasons.map((conflict) => (
          <li
            key={`${conflict.segmentIndex ?? 'slot'}-${conflict.resourceId ?? 'studio'}-${conflict.startAt ?? conflict.reason}`}
          >
            {conflict.reason} ({formatStudioClock(conflict.startAt)}–
            {formatStudioClock(conflict.endAt)}).
          </li>
        ))}
      </ul>
      {availability.alternative ? (
        <>
          <p>Khung giờ còn trống: {scheduleSummary(availability.alternative)}.</p>
          <button
            className="button button-secondary"
            type="button"
            onClick={onUseAlternative}
            disabled={Boolean(sending)}
          >
            Dùng giờ thay thế
          </button>
        </>
      ) : (
        <p>Hiện chưa có khung giờ thay thế phù hợp.</p>
      )}
      <button className="button" type="button" onClick={onSend} disabled={Boolean(sending)}>
        {sending === 'conflict' ? 'Đang gửi…' : 'Gửi lý do trùng lịch cho khách'}
      </button>
    </section>
  );
}

function ScheduleForm({
  conversation,
  catalog,
  resources,
  pending,
  onCheck,
  onPropose,
  onScheduleChange,
  availability,
  error,
}) {
  const [schedule, setSchedule] = useState(null);
  const [localError, setLocalError] = useState('');
  const initializedFor = useRef('');
  const request = conversation.bookingRequest;
  const services = catalog.data?.services ?? [];

  useEffect(() => {
    if (!request || !services.length || initializedFor.current === conversation.id) return;
    const service = services.find((item) => item.id === request.serviceId);
    if (!service) return;
    const preferred = studioFields(request.preferredStartAt);
    const makeup = resources.data?.staff?.find((person) => person.kinds.includes('MAKEUP'));
    const photographer = resources.data?.staff?.find((person) => person.kinds.includes('SHOOT'));
    setSchedule({
      date: preferred.date,
      makeupStart: preferred.time,
      shootStart: addMinutes(preferred.time, 60),
      makeupStaffId: makeup?.id ?? '',
      shootStaffId: photographer?.id ?? '',
      roomId: resources.data?.rooms?.[0]?.id ?? '',
      packageId: service.packages[0]?.id ?? '',
      extraIds: [...(request.extraIds ?? [])],
    });
    initializedFor.current = conversation.id;
  }, [conversation, request, resources.data, services]);

  if (!request) {
    return (
      <p className="muted">
        Hội thoại này không có yêu cầu đặt lịch. Bạn vẫn có thể trao đổi với khách.
      </p>
    );
  }
  if (!schedule) return <Loading>Đang chuẩn bị biểu mẫu lịch…</Loading>;

  const staff = resources.data?.staff ?? [];
  const rooms = resources.data?.rooms ?? [];
  const service = services.find((item) => item.id === request.serviceId);
  const packages = service?.packages ?? [];
  const selectedPackage = packages.find((item) => item.id === schedule.packageId);
  const segments = makeSegments(schedule, { staff });
  const verified =
    availability?.available && JSON.stringify(availability.segments) === JSON.stringify(segments);

  function update(patch) {
    setSchedule((current) => ({ ...current, ...patch }));
    setLocalError('');
    onScheduleChange();
  }

  function toggleExtra(id, checked) {
    update({
      extraIds: checked
        ? [...schedule.extraIds, id]
        : schedule.extraIds.filter((value) => value !== id),
    });
  }

  function check(event) {
    event.preventDefault();
    if (!segments) {
      setLocalError('Chọn ngày, giờ và nhân sự hợp lệ cho các phân đoạn.');
      return;
    }
    setLocalError('');
    onCheck(segments);
  }

  function propose() {
    if (!verified || !segments) return;
    onPropose({ packageId: schedule.packageId, extraIds: schedule.extraIds, segments });
  }

  function applyAlternative() {
    if (!availability?.alternative) return;
    const makeup = availability.alternative.find((segment) => segment.kind === 'MAKEUP');
    const shoot = availability.alternative.find((segment) => segment.kind === 'SHOOT');
    update({
      date: studioFields((makeup ?? shoot).startAt).date,
      ...(makeup ? { makeupStart: studioFields(makeup.startAt).time } : {}),
      ...(shoot ? { shootStart: studioFields(shoot.startAt).time } : {}),
    });
  }

  return (
    <form className="stack admin-schedule-form" onSubmit={check} noValidate>
      <div className="field">
        <label htmlFor="proposal-package">Gói chụp</label>
        <select
          id="proposal-package"
          value={schedule.packageId}
          onChange={(event) => update({ packageId: event.target.value })}
        >
          {packages.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name} · {formatVnd(item.price)}
            </option>
          ))}
        </select>
      </div>
      {service?.extras.length > 0 && (
        <fieldset className="field extra-options">
          <legend>Dịch vụ bổ sung</legend>
          {service.extras.map((extra) => (
            <label className="checkbox-option" key={extra.id}>
              <input
                type="checkbox"
                checked={schedule.extraIds.includes(extra.id)}
                onChange={(event) => toggleExtra(extra.id, event.target.checked)}
              />
              <span>
                {extra.name} · {formatVnd(extra.price)}
              </span>
            </label>
          ))}
        </fieldset>
      )}
      <div className="field">
        <label htmlFor="proposal-date">Ngày hẹn</label>
        <input
          id="proposal-date"
          type="date"
          value={schedule.date}
          onChange={(event) => update({ date: event.target.value })}
          required
        />
        <small className="muted">Giờ Việt Nam (UTC+7)</small>
      </div>
      {schedule.extraIds.includes('makeup') && (
        <div className="admin-schedule-grid">
          <div className="field">
            <label htmlFor="makeup-start">Bắt đầu makeup</label>
            <input
              id="makeup-start"
              type="time"
              value={schedule.makeupStart}
              onChange={(event) => update({ makeupStart: event.target.value })}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="makeup-staff">Nhân viên makeup</label>
            <select
              id="makeup-staff"
              value={schedule.makeupStaffId}
              onChange={(event) => update({ makeupStaffId: event.target.value })}
            >
              {staff
                .filter((person) => person.kinds.includes('MAKEUP'))
                .map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
            </select>
          </div>
        </div>
      )}
      <div className="admin-schedule-grid">
        <div className="field">
          <label htmlFor="shoot-start">Bắt đầu chụp</label>
          <input
            id="shoot-start"
            type="time"
            value={schedule.shootStart}
            onChange={(event) => update({ shootStart: event.target.value })}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="shoot-staff">Nhiếp ảnh gia</label>
          <select
            id="shoot-staff"
            value={schedule.shootStaffId}
            onChange={(event) => update({ shootStaffId: event.target.value })}
          >
            {staff
              .filter((person) => person.kinds.includes('SHOOT'))
              .map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="shoot-room">Phòng chụp</label>
        <select
          id="shoot-room"
          value={schedule.roomId}
          onChange={(event) => update({ roomId: event.target.value })}
        >
          {rooms.map((room) => (
            <option key={room.id} value={room.id}>
              {room.name}
            </option>
          ))}
        </select>
      </div>
      {selectedPackage && (
        <p className="muted">
          {selectedPackage.name} · {selectedPackage.durationMinutes / 60} giờ ·{' '}
          {selectedPackage.photoLimit} ảnh chỉnh sửa.
        </p>
      )}
      {localError && (
        <p className="field-error" role="alert">
          {localError}
        </p>
      )}
      {error && <FormError>{error}</FormError>}
      <div className="actions">
        <button
          className="button button-secondary"
          type="submit"
          disabled={Boolean(pending) || !resources.data}
        >
          {pending === 'availability' ? 'Đang kiểm tra…' : 'Kiểm tra lịch'}
        </button>
        <button
          className="button"
          type="button"
          onClick={propose}
          disabled={!verified || Boolean(pending)}
        >
          {pending === 'proposal' ? 'Đang gửi…' : 'Gửi đề xuất cho khách'}
        </button>
      </div>
      <ConflictReport
        availability={availability}
        sending={pending}
        onSend={() => onCheck(null, true)}
        onUseAlternative={applyAlternative}
      />
      {verified && (
        <p className="notice" role="status">
          Khung giờ đang khả dụng; gửi đề xuất sẽ kiểm tra lại lịch trước khi lưu.
        </p>
      )}
    </form>
  );
}

function AdminConversationDetail({ id }) {
  const { request } = useSession();
  const detail = useApiQuery(adminConversationEndpoint(id), { protected: true });
  const conversation = detail.data?.conversation;
  const catalog = useApiQuery(conversation ? '/api/catalog' : null);
  const resources = useApiQuery(conversation ? '/api/resources' : null, { protected: true });
  const bookingQuery = useApiQuery(
    conversation?.bookingId ? `/api/bookings/${encodeURIComponent(conversation.bookingId)}` : null,
    { protected: true },
  );
  const [message, setMessage] = useState('');
  const [messageErrorText, setMessageErrorText] = useState('');
  const [actionError, setActionError] = useState('');
  const [availability, setAvailability] = useState(null);
  const [bookingResult, setBookingResult] = useState(null);
  const { pending, submit } = useSubmission();
  const proposal = conversation?.proposal;
  const bookingId = conversation?.bookingId;
  const booking = bookingResult ?? bookingQuery.data?.booking;
  const canCreateBooking = proposal?.status === 'ACCEPTED' && !bookingId;

  async function sendMessage(text, action = 'message') {
    if (!conversation || conversation.status === 'COMPLETED') return;
    const trimmed = text.trim();
    const validation = messageError(trimmed);
    if (validation) {
      setMessageErrorText(validation);
      return;
    }
    setMessageErrorText('');
    setActionError('');
    await submit(action, async (signal) => {
      try {
        const updated = await request(`${adminConversationEndpoint(conversation.id)}/messages`, {
          protected: true,
          method: 'POST',
          body: { text: trimmed },
          signal,
        });
        if (!signal.aborted) {
          detail.setData(updated);
          if (action === 'message') setMessage('');
        }
      } catch (error) {
        if (signal.aborted) return;
        if (error.fields?.text) {
          setMessageErrorText(error.fields.text);
        } else {
          setActionError(
            error.status === 409
              ? error.message
              : 'Chưa gửi được tin nhắn. Nội dung vẫn được giữ để bạn thử lại.',
          );
        }
      }
    });
  }

  function sendConflictExplanation() {
    if (!availability || availability.available) return;
    const reasons = availability.conflicts.map(({ reason }) => reason).join(' ');
    const alternative = availability.alternative
      ? ` Studio đề xuất khung giờ thay thế: ${scheduleSummary(availability.alternative)}.`
      : ' Studio sẽ kiểm tra khung giờ khác.';
    void sendMessage(`Lịch bạn yêu cầu bị trùng. ${reasons}${alternative}`, 'conflict');
  }

  async function checkSchedule(segments, reportConflict = false) {
    if (reportConflict) {
      sendConflictExplanation();
      return;
    }
    setActionError('');
    await submit('availability', async (signal) => {
      try {
        const result = await request('/api/availability/check', {
          protected: true,
          method: 'POST',
          body: { segments },
          signal,
        });
        if (!signal.aborted) {
          setAvailability({ ...result, segments });
          if (result.available) setActionError('');
        }
      } catch (error) {
        if (signal.aborted) return;
        setAvailability(null);
        setActionError(error.message || 'Không kiểm tra được lịch. Vui lòng thử lại.');
      }
    });
  }

  async function sendProposal(body) {
    setActionError('');
    await submit('proposal', async (signal) => {
      try {
        const updated = await request(adminProposalEndpoint(conversation.id), {
          protected: true,
          method: 'POST',
          body,
          signal,
        });
        if (!signal.aborted) {
          detail.setData(updated);
          setAvailability(null);
        }
      } catch (error) {
        if (signal.aborted) return;
        setActionError(
          error.code === 'SCHEDULE_CONFLICT'
            ? `Lịch vừa phát sinh xung đột: ${error.message}`
            : error.message || 'Chưa gửi được đề xuất. Vui lòng thử lại.',
        );
        if (error.code === 'SCHEDULE_CONFLICT') setAvailability(null);
      }
    });
  }

  async function createBooking() {
    if (!canCreateBooking || !proposal || !conversation) return;
    setActionError('');
    await submit('booking', async (signal) => {
      try {
        const result = await request('/api/bookings', {
          protected: true,
          method: 'POST',
          body: { conversationId: conversation.id, proposalId: proposal.id },
          signal,
        });
        if (signal.aborted) return;
        setBookingResult(result.booking);
        detail.setData({ conversation: { ...conversation, bookingId: result.booking.id } });
      } catch (error) {
        if (signal.aborted) return;
        if (error.code === 'AGREEMENT_REQUIRED') {
          setActionError('Khách chưa đồng ý với đề xuất. Tạo booking vẫn bị khóa.');
          detail.retry();
        } else {
          setActionError(error.message || 'Chưa tạo được booking. Vui lòng cập nhật và thử lại.');
        }
      }
    });
  }

  if (detail.loading) return <Loading>Đang tải hội thoại…</Loading>;
  if (detail.error) {
    return (
      <LoadError
        error={detail.error}
        message="Không tải được hội thoại này."
        onRetry={detail.retry}
      />
    );
  }
  if (!conversation) return null;

  const services = catalog.data?.services ?? [];
  const serviceName =
    services.find((item) => item.id === conversation.bookingRequest?.serviceId)?.name ??
    conversation.bookingRequest?.serviceId ??
    'Trao đổi với studio';

  return (
    <div className="stack">
      <div className="conversation-heading">
        <Link className="text-link" to={paths.adminHome}>
          ← Danh sách hội thoại
        </Link>
        <div className="panel-heading">
          <div>
            <p className="eyebrow">{serviceName}</p>
            <h1>Hội thoại với {conversation.customerName}</h1>
          </div>
          <StatusBadge status={conversation.status} labels={conversationStatuses} announce />
        </div>
        <button
          className="button button-secondary admin-refresh"
          type="button"
          onClick={detail.retry}
          disabled={Boolean(pending)}
        >
          Cập nhật hội thoại
        </button>
      </div>
      {actionError && <FormError>{actionError}</FormError>}
      <div className="conversation-layout conversation-detail">
        <section className="panel stack" aria-labelledby="admin-messages-title">
          <h2 id="admin-messages-title">Tin nhắn</h2>
          <MessageList conversation={conversation} />
          {conversation.status === 'COMPLETED' ? (
            <p className="muted">Hội thoại đã hoàn thành.</p>
          ) : (
            <form
              className="stack conversation-composer"
              onSubmit={(event) => {
                event.preventDefault();
                void sendMessage(message);
              }}
              noValidate
            >
              <div className="field">
                <label htmlFor="admin-message">Trả lời khách hàng</label>
                <textarea
                  id="admin-message"
                  rows={3}
                  value={message}
                  readOnly={Boolean(pending)}
                  onChange={(event) => {
                    setMessage(event.target.value);
                    setMessageErrorText('');
                  }}
                  aria-invalid={Boolean(messageErrorText)}
                  aria-describedby={messageErrorText ? 'admin-message-error' : undefined}
                />
                <FieldError id="admin-message-error">{messageErrorText}</FieldError>
              </div>
              <div className="actions">
                <button className="button" type="submit" disabled={Boolean(pending)}>
                  {pending === 'message' ? 'Đang gửi…' : 'Gửi trả lời'}
                </button>
              </div>
            </form>
          )}
        </section>
        <aside className="stack" aria-label="Xếp lịch và booking">
          {conversation.bookingRequest && (
            <section className="panel stack" aria-labelledby="admin-request-title">
              <h2 id="admin-request-title">Yêu cầu đặt lịch</h2>
              <p>
                {serviceName} · {formatStudioDateTime(conversation.bookingRequest.preferredStartAt)}
              </p>
              {catalog.loading && <Loading>Đang tải gói chụp…</Loading>}
              {catalog.error && (
                <LoadError
                  error={catalog.error}
                  message="Không tải được danh mục dịch vụ."
                  onRetry={catalog.retry}
                />
              )}
            </section>
          )}
          {proposal?.status !== 'ACCEPTED' && !bookingId && (
            <section className="panel stack" aria-labelledby="admin-schedule-title">
              <h2 id="admin-schedule-title">
                {proposal ? 'Cập nhật đề xuất' : 'Kiểm tra lịch & gửi đề xuất'}
              </h2>
              {resources.loading && <Loading>Đang tải nhân sự và phòng…</Loading>}
              {resources.error && (
                <LoadError
                  error={resources.error}
                  message="Không tải được tài nguyên."
                  onRetry={resources.retry}
                />
              )}
              {catalog.data && resources.data && (
                <ScheduleForm
                  key={conversation.id}
                  conversation={conversation}
                  catalog={catalog}
                  resources={resources}
                  pending={pending}
                  onCheck={checkSchedule}
                  onPropose={sendProposal}
                  onScheduleChange={() => setAvailability(null)}
                  availability={availability}
                  error={actionError}
                />
              )}
            </section>
          )}
          {proposal && (
            <section className="panel stack" aria-labelledby="admin-proposal-title">
              <div className="panel-heading">
                <h2 id="admin-proposal-title">Đề xuất hiện tại</h2>
                <StatusBadge
                  status={proposal.status}
                  labels={{
                    PENDING: 'Chờ phản hồi',
                    ACCEPTED: 'Đã đồng ý',
                    DECLINED: 'Đã từ chối',
                  }}
                  announce
                />
              </div>
              <p>{scheduleSummary(proposal.segments)}.</p>
            </section>
          )}
          <section className="panel stack" aria-labelledby="create-booking-title">
            <h2 id="create-booking-title">Tạo booking</h2>
            {booking ? (
              <>
                <p>
                  <strong>{booking.id}</strong> ·{' '}
                  {bookingStatuses[booking.status] ?? booking.status}
                </p>
                <p>
                  Tổng {formatVnd(booking.money.total)} · Cọc {formatVnd(booking.money.deposit)} ·
                  Còn lại {formatVnd(booking.money.balance)}.
                </p>
                <p className="notice">
                  Booking đang chờ cọc; chưa giữ chỗ. Chỉ giữ lịch khi cọc thành công và tài nguyên
                  được kiểm tra lại.
                </p>
              </>
            ) : (
              <>
                <p className="muted">
                  {proposal?.status === 'ACCEPTED'
                    ? 'Khách đã đồng ý với đề xuất. Có thể tạo booking ở trạng thái Chờ cọc 30%.'
                    : proposal?.status === 'PENDING'
                      ? 'Tạo booking đang bị khóa: khách cần đồng ý với đề xuất trước.'
                      : proposal?.status === 'DECLINED'
                        ? 'Tạo booking đang bị khóa: khách đã từ chối đề xuất. Hãy gửi đề xuất mới để trao đổi tiếp.'
                        : 'Tạo booking đang bị khóa: cần gửi đề xuất và chờ khách đồng ý trước.'}
                </p>
                <button
                  className="button"
                  type="button"
                  onClick={createBooking}
                  disabled={!canCreateBooking || Boolean(pending)}
                >
                  {pending === 'booking' ? 'Đang tạo…' : 'Tạo booking'}
                </button>
              </>
            )}
            {bookingQuery.loading && <Loading>Đang tải trạng thái booking…</Loading>}
            {bookingQuery.error && (
              <LoadError
                error={bookingQuery.error}
                message="Không tải được booking."
                onRetry={bookingQuery.retry}
              />
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

export function AdminConversationPage() {
  const { conversationId } = useParams();
  return <AdminConversationDetail key={conversationId} id={conversationId} />;
}
