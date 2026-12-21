import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Loading, LoadError } from '../../shared/Feedback.jsx';
import { useApiQuery } from '../../shared/api/useApiQuery.js';
import { useSession } from '../../shared/session/SessionProvider.jsx';
import { useSubmission } from '../../shared/forms/useSubmission.js';
import { formatVnd } from '../../shared/format.js';
import {
  attemptStatuses,
  bookingEndpoint,
  bookingStatuses,
  bookingPaths,
  bookingPath,
  paymentEndpoint,
  paymentKinds,
  forgetCheckout,
  savedPendingPayment,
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
          {result.payment.status === 'PENDING' && (
            <div className="stack">
              <p className="notice">
                Cổng thanh toán chưa chốt kết quả cuối cùng. Bạn có thể kiểm tra lại cùng giao dịch
                này mà không tạo giao dịch mới.
              </p>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => setAttempt((value) => value + 1)}
              >
                Kiểm tra lại kết quả
              </button>
            </div>
          )}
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

function PendingPaymentReturn() {
  const { request, user } = useSession();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ loading: true });

  // biome-ignore lint/correctness/useExhaustiveDependencies: attempt retries pending payment discovery
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setState({ loading: true });

    async function discover() {
      const remembered = savedPendingPayment(user.id);
      if (remembered) {
        const res = await request(
          `${bookingEndpoint(remembered.bookingId)}/payments?kind=${encodeURIComponent(remembered.kind)}`,
          { protected: true, signal },
        );
        if (res.payment && res.resultToken) {
          return { paymentId: res.payment.id, resultToken: res.resultToken };
        }
      }

      const list = await request('/api/bookings', { protected: true, signal });
      for (const booking of list.items ?? []) {
        const candidateKind =
          booking.status === 'PENDING_DEPOSIT' && booking.paymentStatus === 'UNPAID'
            ? 'DEPOSIT'
            : booking.status === 'CONFIRMED' && booking.paymentStatus === 'DEPOSIT_PAID'
              ? 'BALANCE'
              : null;
        if (!candidateKind) continue;
        const res = await request(`${bookingEndpoint(booking.id)}/payments?kind=${candidateKind}`, {
          protected: true,
          signal,
        });
        if (res.payment && res.resultToken) {
          return { paymentId: res.payment.id, resultToken: res.resultToken };
        }
      }
      return null;
    }

    discover()
      .then((found) => {
        if (!signal.aborted) setState({ loading: false, found });
      })
      .catch((error) => {
        if (!signal.aborted) setState({ loading: false, error });
      });

    return () => controller.abort();
  }, [request, user.id, attempt]);

  if (state.found) {
    return (
      <PaymentResult
        key={`${state.found.paymentId}:${state.found.resultToken}`}
        id={state.found.paymentId}
        resultToken={state.found.resultToken}
      />
    );
  }
  return (
    <div className="stack">
      <h1>Kết quả thanh toán</h1>
      {state.loading && <Loading>Đang tìm giao dịch thanh toán đang chờ…</Loading>}
      {state.error && (
        <LoadError
          error={state.error}
          message={state.error.message || 'Không kiểm tra được giao dịch đang chờ.'}
          onRetry={() => setAttempt((value) => value + 1)}
        />
      )}
      {!state.loading && !state.error && !state.found && (
        <p className="notice" role="status">
          Không tìm thấy giao dịch đang chờ xác minh. Bạn có thể kiểm tra lại trạng thái trong danh
          sách lịch chụp của mình.
        </p>
      )}
      <Link className="button button-secondary" to={bookingPaths.list}>
        Về lịch chụp của tôi
      </Link>
    </div>
  );
}

export function PaymentReturnPage() {
  const [params] = useSearchParams();
  const hasPaymentId = params.has('paymentId');
  const hasResultToken = params.has('resultToken');
  if (!hasPaymentId && !hasResultToken) {
    return <PendingPaymentReturn />;
  }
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
