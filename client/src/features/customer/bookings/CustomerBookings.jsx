import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { paths } from '../../../app/paths.js';
import { Loading, LoadError, FormError } from '../../../shared/Feedback.jsx';
import { useApiQuery } from '../../../shared/api/useApiQuery.js';
import { useSession } from '../../../shared/session/SessionProvider.jsx';
import { useSubmission } from '../../../shared/forms/useSubmission.js';
import { formatStudioDateTime, formatVnd } from '../../../shared/format.js';
import { CustomerHome } from '../../home/RoleHome.jsx';
import {
  bookingPaths,
  bookingPath,
  bookingEndpoint,
  bookingStatuses,
  paymentStatuses,
  checkoutDestination,
  rememberCheckout,
  savedCheckout,
} from './bookings.js';
import './bookings.css';

export function CustomerReminders() {
  const query = useApiQuery('/api/reminders', { protected: true });
  const channelLabels = { ACCOUNT: 'Tài khoản', EMAIL: 'Email' };
  const emailLabels = { PENDING: 'Chờ gửi', SENT: 'Đã gửi', FAILED: 'Gửi thất bại' };
  return (
    <section className="panel stack" aria-labelledby="customer-reminders-title">
      <h2 id="customer-reminders-title">Nhắc lịch chụp</h2>
      <p className="muted">
        Thời gian theo giờ Việt Nam. Trạng thái email do studio cung cấp; bản thử nghiệm không gửi
        email thật.
      </p>
      {query.loading && <Loading>Đang tải nhắc lịch…</Loading>}
      {query.error && (
        <LoadError error={query.error} message="Không tải được nhắc lịch." onRetry={query.retry} />
      )}
      {query.data &&
        (query.data.items.length ? (
          <ul className="booking-list stack">
            {query.data.items.map((item) => (
              <li className="stack" key={item.id}>
                <Link className="text-link" to={bookingPath(item.bookingId)}>
                  Lịch hẹn {item.bookingId}
                </Link>
                <p>
                  Nhắc lúc <time dateTime={item.dueAt}>{formatStudioDateTime(item.dueAt)}</time>
                </p>
                <p>
                  Kênh:{' '}
                  {item.channels.map((channel) => channelLabels[channel] ?? channel).join(', ')}
                </p>
                {item.channels.includes('EMAIL') && (
                  <p>Email: {emailLabels[item.emailStatus] ?? item.emailStatus}</p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p>Chưa có nhắc lịch. Nhắc lịch sẽ được tạo khi đặt cọc thành công.</p>
        ))}
    </section>
  );
}

export function CustomerBookingHome() {
  return (
    <div className="stack">
      <CustomerHome />
      <div className="actions">
        <Link className="button" to={bookingPaths.list}>
          Lịch chụp của tôi
        </Link>
      </div>
      <CustomerReminders />
    </div>
  );
}

function BookingSchedule({ segments }) {
  return segments.length ? (
    <ol className="booking-schedule stack">
      {segments.map((segment) => (
        <li key={`${segment.kind}-${segment.startAt}-${segment.endAt}`}>
          <h3>{{ MAKEUP: 'Trang điểm', SHOOT: 'Chụp ảnh' }[segment.kind] ?? segment.kind}</h3>
          <p>
            <time dateTime={segment.startAt}>{formatStudioDateTime(segment.startAt)}</time> –{' '}
            <time dateTime={segment.endAt}>{formatStudioDateTime(segment.endAt)}</time>
          </p>
          <p className="muted">
            Nhân sự (mã): {segment.staffId}
            {segment.roomId && <> · Phòng (mã): {segment.roomId}</>}
          </p>
        </li>
      ))}
    </ol>
  ) : (
    <p>Chưa có chặng lịch.</p>
  );
}

export function CustomerBookingsPage() {
  const query = useApiQuery('/api/bookings', { protected: true });
  return (
    <div className="stack">
      <Link className="text-link" to={paths.customerHome}>
        ← Trang của tôi
      </Link>
      <h1>Lịch chụp của tôi</h1>
      {query.loading && <Loading>Đang tải lịch chụp…</Loading>}
      {query.error && (
        <LoadError error={query.error} message="Không tải được lịch chụp." onRetry={query.retry} />
      )}
      {query.data &&
        (query.data.items.length ? (
          query.data.items.map((booking) => (
            <article className="panel stack" key={booking.id}>
              <div className="panel-heading">
                <h2>{booking.id}</h2>
                <p className="booking-status">
                  {bookingStatuses[booking.status] ?? booking.status}
                </p>
              </div>
              <p>{booking.packageName}</p>
              <BookingSchedule segments={booking.segments} />
              <p>
                Tổng tiền: <strong>{formatVnd(booking.money.total)}</strong>
              </p>
              <Link className="button button-secondary" to={bookingPath(booking.id)}>
                Xem lịch hẹn {booking.id}
              </Link>
            </article>
          ))
        ) : (
          <p className="panel">Bạn chưa có lịch hẹn. Hãy trao đổi với studio để được tư vấn.</p>
        ))}
    </div>
  );
}

function BookingDetail({ id }) {
  const query = useApiQuery(bookingEndpoint(id), { protected: true });
  const { request, user } = useSession();
  const navigate = useNavigate();
  const { pending, submit } = useSubmission();
  const [error, setError] = useState('');
  const booking = query.data?.booking;
  const canDeposit = booking?.status === 'PENDING_DEPOSIT' && booking?.paymentStatus === 'UNPAID';
  const resume = savedCheckout(user.id, id);
  function deposit() {
    if (!canDeposit) return;
    void submit('deposit', async (signal) => {
      setError('');
      try {
        const result = await request(`${bookingEndpoint(id)}/payments`, {
          protected: true,
          method: 'POST',
          body: { kind: 'DEPOSIT' },
          signal,
        });
        if (signal.aborted) return;
        const destination = checkoutDestination(result.checkoutUrl);
        rememberCheckout(user.id, id, destination);
        navigate(destination);
      } catch (cause) {
        if (!signal.aborted)
          setError(
            cause.code === 'PAYMENT_PENDING'
              ? 'Đã có giao dịch đang chờ. Hãy tiếp tục giao dịch đã mở; nếu không còn địa chỉ thanh toán, liên hệ studio.'
              : cause.message || 'Chưa tạo được giao dịch. Vui lòng thử lại.',
          );
      }
    });
  }
  return (
    <div className="stack">
      <Link className="text-link" to={bookingPaths.list}>
        ← Lịch chụp của tôi
      </Link>
      <h1>{query.error?.status === 404 ? 'Không tìm thấy lịch hẹn' : `Lịch hẹn ${id}`}</h1>
      {query.loading && <Loading>Đang tải chi tiết lịch hẹn…</Loading>}
      {query.error && (
        <LoadError
          error={query.error}
          message={
            query.error.status === 404
              ? 'Lịch hẹn không tồn tại hoặc không thuộc tài khoản của bạn.'
              : 'Không tải được lịch hẹn.'
          }
          onRetry={query.retry}
        />
      )}
      {booking && (
        <>
          <section className="panel stack" aria-labelledby="booking-overview">
            <h2 id="booking-overview">{booking.packageName}</h2>
            <p className="booking-status" role="status">
              {bookingStatuses[booking.status] ?? booking.status}
            </p>
            <p>Thanh toán: {paymentStatuses[booking.paymentStatus] ?? booking.paymentStatus}</p>
            <p>{booking.photoLimit} ảnh chỉnh sửa · Thời gian theo giờ Việt Nam</p>
            <BookingSchedule segments={booking.segments} />
          </section>
          <Link className="button button-secondary" to={`${bookingPath(id)}/gallery`}>
            Chọn và nhận ảnh
          </Link>
          <section className="panel stack" aria-labelledby="booking-payment">
            <h2 id="booking-payment">Chi phí và đặt cọc</h2>
            <dl className="booking-money">
              <div>
                <dt>Tổng tiền</dt>
                <dd>{formatVnd(booking.money.total)}</dd>
              </div>
              <div>
                <dt>Tiền cọc 30%</dt>
                <dd>{formatVnd(booking.money.deposit)}</dd>
              </div>
              <div>
                <dt>Khoản 70% còn lại</dt>
                <dd>{formatVnd(booking.money.balance)}</dd>
              </div>
            </dl>
            {booking.paymentStatus === 'PAID' && <p>Đã thanh toán đủ; không còn khoản phải trả.</p>}
            {canDeposit && (
              <>
                <p className="notice">
                  Lịch chỉ được giữ sau khi đặt cọc thành công và studio kiểm tra lại nhân sự, phòng
                  chụp.
                </p>
                <FormError>{error}</FormError>
                <div className="actions">
                  <button
                    className="button"
                    disabled={Boolean(pending)}
                    onClick={deposit}
                    type="button"
                  >
                    {pending
                      ? 'Đang tạo giao dịch…'
                      : error
                        ? 'Thử lại đặt cọc 30%'
                        : 'Đặt cọc 30%'}
                  </button>
                  {resume && (
                    <Link className="button button-secondary" to={resume}>
                      Tiếp tục giao dịch đã mở
                    </Link>
                  )}
                </div>
              </>
            )}
            <button
              className="button button-secondary"
              disabled={Boolean(pending)}
              onClick={query.retry}
              type="button"
            >
              Cập nhật lịch hẹn
            </button>
          </section>
        </>
      )}
    </div>
  );
}

export function CustomerBookingPage() {
  const { bookingId } = useParams();
  return <BookingDetail key={bookingId} id={bookingId} />;
}
