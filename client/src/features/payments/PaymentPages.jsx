import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Loading, LoadError } from '../../shared/Feedback.jsx';
import { useApiQuery } from '../../shared/api/useApiQuery.js';
import { useSession } from '../../shared/session/SessionProvider.jsx';
import { useSubmission } from '../../shared/forms/useSubmission.js';
import { formatVnd } from '../../shared/format.js';
import {
  attemptStatuses,
  bookingStatuses,
  bookingPaths,
  bookingPath,
  paymentEndpoint,
  paymentKinds,
  forgetCheckout,
} from '../customer/bookings/bookings.js';
import '../customer/bookings/bookings.css';

function PaymentSummary({ payment }) {
  return (
    <section className="panel stack" aria-labelledby="payment-summary">
      <h2 id="payment-summary">{paymentKinds[payment.kind] ?? payment.kind}</h2>
      <p>
        Lịch hẹn {payment.bookingId} · Giao dịch {payment.id}
      </p>
      <p>
        Số tiền: <strong>{formatVnd(payment.amount)}</strong>
      </p>
      <p className="booking-status" role="status">
        {attemptStatuses[payment.status] ?? payment.status}
      </p>
      {payment.failureReason && <p className="notice notice-error">{payment.failureReason}</p>}
    </section>
  );
}

function MissingPayment({ returnPage = false }) {
  return (
    <div className="stack">
      <h1>Chưa đủ thông tin thanh toán</h1>
      <p role="alert">
        {returnPage
          ? 'Đường dẫn thiếu hoặc lặp mã giao dịch / mã kết quả. Hãy mở lại đường dẫn từ trang thanh toán.'
          : 'Hãy tạo giao dịch từ lịch hẹn trước khi mở trang thanh toán.'}
      </p>
      <Link className="button button-secondary" to={bookingPaths.list}>
        Về lịch chụp của tôi
      </Link>
    </div>
  );
}

function Checkout({ id }) {
  const query = useApiQuery(paymentEndpoint(id), { protected: true });
  const { user } = useSession();
  const navigate = useNavigate();
  const { pending, submit } = useSubmission();
  const payment = query.data?.payment;
  useEffect(() => {
    if (payment && payment.status !== 'PENDING') forgetCheckout(user.id, payment.bookingId);
  }, [payment, user.id]);
  function finish(outcome) {
    void submit(outcome, async () => {
      const queryString = new URLSearchParams({
        paymentId: payment.id,
        resultToken: `demo-${payment.id}-${outcome}`,
      });
      navigate(`${bookingPaths.paymentReturn}?${queryString}`);
    });
  }
  return (
    <div className="stack">
      <h1>Thanh toán thử nghiệm</h1>
      <p className="notice">Đây là cổng thanh toán mô phỏng PA#3, không thu tiền thật.</p>
      {query.loading && <Loading>Đang tải giao dịch…</Loading>}
      {query.error && (
        <LoadError
          error={query.error}
          message={
            query.error.status === 404
              ? 'Không tìm thấy giao dịch của bạn. Hãy tạo giao dịch từ lịch hẹn.'
              : 'Không tải được giao dịch.'
          }
          onRetry={query.retry}
        />
      )}
      {payment && (
        <>
          <PaymentSummary payment={payment} />
          {payment.status === 'PENDING' && (
            <div className="actions">
              <button
                className="button"
                type="button"
                disabled={Boolean(pending)}
                onClick={() => finish('succeeded')}
              >
                Mô phỏng thành công
              </button>
              <button
                className="button button-secondary"
                type="button"
                disabled={Boolean(pending)}
                onClick={() => finish('failed')}
              >
                Mô phỏng thất bại
              </button>
            </div>
          )}
          <Link className="text-link" to={bookingPath(payment.bookingId)}>
            Về lịch hẹn {payment.bookingId}
          </Link>
        </>
      )}
      {!payment && (
        <Link className="text-link" to={bookingPaths.list}>
          Về lịch chụp của tôi
        </Link>
      )}
    </div>
  );
}

export function PaymentTestPage() {
  const { paymentId } = useParams();
  return paymentId ? <Checkout key={paymentId} id={paymentId} /> : <MissingPayment />;
}

function PaymentResult({ id, resultToken }) {
  const { request, user } = useSession();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ loading: true });
  // biome-ignore lint/correctness/useExhaustiveDependencies: attempt retriggers settlement after transient errors
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setState({ loading: true });
    async function settle() {
      // Read ownership/existence first. The API, not the query string, decides the outcome.
      await request(paymentEndpoint(id), { protected: true, signal });
      const result = await request(`${paymentEndpoint(id)}/result`, {
        protected: true,
        method: 'POST',
        body: { resultToken },
        signal,
      });
      if (!signal.aborted) {
        if (result.payment.status !== 'PENDING') forgetCheckout(user.id, result.payment.bookingId);
        setState({ result });
      }
    }
    settle().catch((error) => {
      if (!signal.aborted) setState({ error });
    });
    return () => controller.abort();
  }, [id, resultToken, request, user.id, attempt]);
  const { result, error, loading } = state;
  return (
    <div className="stack">
      <h1>Kết quả thanh toán</h1>
      {loading && <Loading>Đang xác nhận kết quả với studio…</Loading>}
      {error && (
        <LoadError
          error={error}
          message={
            error.status === 404
              ? 'Không tìm thấy giao dịch của bạn.'
              : error.message ||
                'Chưa xác nhận được kết quả. Thử lại cùng giao dịch, không tạo giao dịch mới.'
          }
          onRetry={() => setAttempt((value) => value + 1)}
        />
      )}
      {result && (
        <>
          <PaymentSummary payment={result.payment} />
          <p>
            Trạng thái lịch hẹn:{' '}
            <strong>{bookingStatuses[result.booking.status] ?? result.booking.status}</strong>
          </p>
          {result.payment.status === 'FAILED' && (
            <p>
              Bạn có thể quay về lịch hẹn để kiểm tra và thử thanh toán lại nếu còn đủ điều kiện.
            </p>
          )}
          <Link className="button" to={bookingPath(result.booking.id)}>
            Về lịch hẹn {result.booking.id}
          </Link>
        </>
      )}
      {!result && (
        <Link className="text-link" to={bookingPaths.list}>
          Về lịch chụp của tôi
        </Link>
      )}
    </div>
  );
}

export function PaymentReturnPage() {
  const [params] = useSearchParams();
  const id = params.get('paymentId');
  const token = params.get('resultToken');
  if (
    !id?.trim() ||
    !token?.trim() ||
    token.length > 2048 ||
    params.getAll('paymentId').length !== 1 ||
    params.getAll('resultToken').length !== 1
  )
    return <MissingPayment returnPage />;
  return <PaymentResult key={`${id}:${token}`} id={id} resultToken={token} />;
}
