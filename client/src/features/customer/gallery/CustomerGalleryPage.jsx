import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useSession } from '../../../shared/session/SessionProvider.jsx';
import { useApiQuery } from '../../../shared/api/useApiQuery.js';
import { ApiError } from '../../../shared/api/request.js';
import { useSubmission } from '../../../shared/forms/useSubmission.js';
import { Loading, LoadError, FormError } from '../../../shared/Feedback.jsx';
import { formatVnd } from '../../../shared/format.js';
import {
  bookingEndpoint,
  bookingPath,
  bookingPaths,
  bookingStatuses,
  checkoutDestination,
  rememberCheckout,
  rememberPendingPayment,
  savedCheckout,
} from '../bookings/bookings.js';
import './gallery.css';

function PrivatePreview({ preview }) {
  const session = useSession();
  const latest = useRef(session);
  latest.current = session;
  const { token } = session;
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: attempt retriggers private image loading on retry
  useEffect(() => {
    const controller = new AbortController();
    let url;
    setState(null);
    async function load() {
      if (!preview.url.startsWith('/api/')) throw new Error('Đường dẫn ảnh không hợp lệ.');
      const response = await fetch(preview.url, {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        if (response.status === 401 && !controller.signal.aborted && latest.current.token === token)
          latest.current.expireSession();
        throw new ApiError(response.status, payload?.error);
      }
      const blob = await response.blob();
      if (controller.signal.aborted) return;
      url = URL.createObjectURL(blob);
      setState({ url });
    }
    load().catch((error) => {
      if (!controller.signal.aborted) setState({ error });
    });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [preview.url, token, attempt]);
  return (
    <>
      {!state && <Loading>Đang tải ảnh…</Loading>}
      {state?.error && (
        <LoadError message="Không tải được ảnh." onRetry={() => setAttempt((x) => x + 1)} />
      )}
      {state?.url && (
        <img
          src={state.url}
          alt={preview.alt}
          onError={() => setState({ error: new Error('Không đọc được ảnh.') })}
        />
      )}
    </>
  );
}

function GalleryEditor({ initialBooking, data, refresh }) {
  const [booking, setBooking] = useState(initialBooking);
  const [saved, setSaved] = useState(data.selection);
  const [draft, setDraft] = useState(data.selection.previewIds);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [pendingPaymentHint, setPendingPaymentHint] = useState(false);
  const { request, user } = useSession();
  const { pending, submit } = useSubmission();
  const navigate = useNavigate();
  const dirty =
    draft.length !== saved.previewIds.length || draft.some((id) => !saved.previewIds.includes(id));
  const editable = booking.status === 'CONFIRMED' && booking.paymentStatus === 'DEPOSIT_PAID';
  const shoots = booking.segments.filter((segment) => segment.kind === 'SHOOT');
  const afterShoot =
    shoots.length > 0 && shoots.every((segment) => Date.parse(segment.endAt) <= Date.now());
  const canPay = editable && afterShoot && saved.previewIds.length > 0 && !dirty;
  const resume = savedCheckout(user.id, booking.id);
  const externalResume = Boolean(resume?.startsWith('https://'));
  const finalUrl =
    typeof booking.finalFileUrl === 'string' &&
    (/^https:\/\//.test(booking.finalFileUrl) || /^\/assets\//.test(booking.finalFileUrl))
      ? booking.finalFileUrl
      : null;
  function toggle(id) {
    setError('');
    setNotice('');
    if (draft.includes(id)) setDraft(draft.filter((value) => value !== id));
    else if (draft.length >= saved.limit)
      setError(
        `Bạn chỉ được chọn tối đa ${saved.limit} ảnh. Hãy bỏ chọn một ảnh trước khi chọn ảnh khác.`,
      );
    else setDraft([...draft, id]);
  }
  function action(kind) {
    void submit(kind, async (signal) => {
      setError('');
      setNotice('');
      try {
        if (kind === 'save') {
          const result = await request(`${bookingEndpoint(booking.id)}/selection`, {
            protected: true,
            method: 'PUT',
            body: { previewIds: draft },
            signal,
          });
          if (!signal.aborted) {
            setSaved(result.selection);
            setDraft(result.selection.previewIds);
            setNotice('Đã lưu lựa chọn.');
          }
        } else if (kind === 'pay') {
          if (!canPay) return;
          const result = await request(`${bookingEndpoint(booking.id)}/payments`, {
            protected: true,
            method: 'POST',
            body: { kind: 'BALANCE' },
            signal,
          });
          if (signal.aborted) return;
          const destination = checkoutDestination(result.checkoutUrl);
          rememberCheckout(user.id, booking.id, destination.url);
          rememberPendingPayment(user.id, {
            bookingId: booking.id,
            kind: 'BALANCE',
            paymentId: result.payment.id,
            checkoutUrl: destination.url,
          });
          if (destination.external) window.location.assign(destination.url);
          else navigate(destination.url);
        } else if (kind === 'check-pending') {
          const result = await request(`${bookingEndpoint(booking.id)}/payments?kind=BALANCE`, {
            protected: true,
            signal,
          });
          if (signal.aborted) return;
          if (result.payment && result.resultToken) {
            const queryString = new URLSearchParams({
              paymentId: result.payment.id,
              resultToken: result.resultToken,
            });
            navigate(`${bookingPaths.paymentReturn}?${queryString}`);
          } else {
            setError('Hiện chưa có giao dịch thanh toán phần còn lại nào đang chờ xác minh.');
          }
        } else {
          const result = await request(`${bookingEndpoint(booking.id)}/receive`, {
            protected: true,
            method: 'POST',
            signal,
          });
          if (!signal.aborted) setBooking(result.booking);
        }
      } catch (cause) {
        if (!signal.aborted) {
          if (cause.code === 'PAYMENT_PENDING') setPendingPaymentHint(true);
          setError(
            cause.fields?.previewIds ||
              cause.message ||
              'Không thể kết nối với studio. Hãy thử lại.',
          );
        }
      }
    });
  }
  return (
    <div className="stack">
      <p role="status">Trạng thái: {bookingStatuses[booking.status] ?? booking.status}</p>
      <p>
        {booking.paymentStatus === 'PAID'
          ? 'Đã thanh toán đủ; không còn dư nợ.'
          : `Khoản còn phải trả: ${formatVnd(booking.money.balance)}`}
      </p>
      <p role="status">
        Đang chọn: {draft.length}/{saved.limit} ảnh. Đã lưu: {saved.previewIds.length} ảnh.
      </p>
      {dirty && (
        <p className="notice">Có thay đổi chưa lưu. Vui lòng lưu lựa chọn trước khi thanh toán.</p>
      )}
      {!data.items.length && <p>Chưa có ảnh xem trước. Vui lòng chờ studio tải ảnh lên.</p>}
      <div className="customer-gallery">
        {data.items.map((preview) => (
          <figure className="panel stack" key={preview.id}>
            <PrivatePreview preview={preview} />
            <label className="gallery-choice">
              <input
                type="checkbox"
                checked={draft.includes(preview.id)}
                disabled={!editable || !!pending}
                onChange={() => toggle(preview.id)}
              />
              Chọn ảnh {preview.id}
            </label>
            <p className="muted">
              {saved.previewIds.includes(preview.id) ? 'Trong lựa chọn đã lưu' : 'Chưa lưu ảnh này'}
            </p>
          </figure>
        ))}
      </div>
      <FormError>{error}</FormError>
      <p role="status">{notice}</p>
      <div className="actions">
        {editable && (
          <button
            className="button"
            type="button"
            disabled={!!pending || !dirty || draft.length === 0}
            onClick={() => action('save')}
          >
            Lưu lựa chọn
          </button>
        )}
        {editable && (
          <button
            className="button"
            type="button"
            disabled={!!pending || !canPay}
            onClick={() => action('pay')}
          >
            Thanh toán 70% còn lại
          </button>
        )}
        {editable &&
          resume &&
          !dirty &&
          (externalResume ? (
            <a className="text-link" href={resume}>
              Tiếp tục giao dịch đã mở
            </a>
          ) : (
            <Link className="text-link" to={resume}>
              Tiếp tục giao dịch đã mở
            </Link>
          ))}
        {editable && (resume || pendingPaymentHint) && !dirty && (
          <button
            className="button button-secondary"
            type="button"
            disabled={!!pending}
            onClick={() => action('check-pending')}
          >
            Kiểm tra giao dịch đang chờ
          </button>
        )}
        <button
          className="button button-secondary"
          type="button"
          disabled={!!pending || dirty}
          onClick={refresh}
        >
          Cập nhật từ studio
        </button>
      </div>
      {pending && <Loading>Đang xử lý…</Loading>}
      {editable && !afterShoot && <p>Thanh toán phần còn lại sau khi buổi chụp kết thúc.</p>}
      {editable && !saved.previewIds.length && <p>Hãy chọn và lưu ảnh trước khi thanh toán.</p>}
      {booking.paymentStatus === 'PAID' && !finalUrl && (
        <p role="status">Đang chờ studio bàn giao</p>
      )}
      {booking.paymentStatus === 'PAID' && finalUrl && (
        <section className="panel stack">
          <h2>Ảnh hoàn thiện</h2>
          <a className="text-link" href={finalUrl} target="_blank" rel="noopener noreferrer">
            Mở tệp ảnh cuối
          </a>
          {booking.status === 'CONFIRMED' && (
            <button
              className="button"
              type="button"
              disabled={!!pending}
              onClick={() => action('receive')}
            >
              Nhận ảnh
            </button>
          )}
        </section>
      )}
    </div>
  );
}

function Gallery({ id }) {
  const booking = useApiQuery(bookingEndpoint(id), { protected: true });
  const gallery = useApiQuery(booking.data ? `${bookingEndpoint(id)}/previews` : null, {
    protected: true,
  });
  return (
    <div className="stack">
      <Link className="text-link" to={bookingPath(id)}>
        ← Chi tiết lịch hẹn {id}
      </Link>
      <h1>
        {booking.error?.status === 404 ? 'Không tìm thấy booking' : `Chọn và nhận ảnh · ${id}`}
      </h1>
      {(booking.loading || gallery.loading) && <Loading>Đang tải thư viện…</Loading>}
      {booking.error && (
        <LoadError
          message={
            booking.error.status === 404
              ? 'Booking không tồn tại hoặc không thuộc tài khoản của bạn.'
              : 'Không tải được booking.'
          }
          onRetry={booking.retry}
        />
      )}
      {gallery.error && (
        <LoadError message="Không tải được danh sách ảnh." onRetry={gallery.retry} />
      )}
      {booking.data && gallery.data && (
        <GalleryEditor
          initialBooking={booking.data.booking}
          data={gallery.data}
          refresh={() => {
            booking.retry();
            gallery.retry();
          }}
        />
      )}
    </div>
  );
}

export function CustomerGalleryPage() {
  const { bookingId } = useParams();
  return <Gallery key={bookingId} id={bookingId} />;
}
