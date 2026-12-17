import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { AppError, validationError } from './errors.js';

const SANDBOX = 'https://sandbox-pgw.2c2p.com/payment/4.5/';

function gatewayError(code = 'PAYMENT_GATEWAY_ERROR') {
  return new AppError(502, code, 'Không thể xác minh giao dịch với cổng thanh toán.');
}

function requireText(value, name, max) {
  if (typeof value !== 'string' || !value.trim() || value.length > max) {
    throw validationError({ [name]: 'Giá trị không hợp lệ.' }, 'Dữ liệu thanh toán không hợp lệ.');
  }
  return value;
}

function requireAmount(amount) {
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw validationError({ amount: 'Số tiền VND phải là số nguyên dương.' });
  }
}

function requireInvoice(providerRef) {
  if (typeof providerRef !== 'string' || !/^[a-zA-Z0-9]{1,50}$/.test(providerRef)) {
    throw validationError({ providerRef: 'Mã hóa đơn không hợp lệ.' });
  }
}

/** Generate once per attempt, then persist and reuse for retries/inquiry.
 * Randomness avoids reusing seed counters after database resets.
 */
export function generateProviderInvoice() {
  return randomUUID().replaceAll('-', '');
}

/** Explicit config: merchantId, secretKey, optional baseUrl and timeoutMs.
 * No browser result data is accepted. The service owns all inputs and DB updates.
 * References: https://developer.2c2p.com/docs/api-payment-token
 * https://developer.2c2p.com/docs/api-payment-inquiry
 * https://developer.2c2p.com/docs/response-code-payment
 */
export function createPaymentGateway(config, { fetchImpl = globalThis.fetch } = {}) {
  const merchantId = requireText(config?.merchantId, 'merchantId', 25);
  const secretKey = requireText(config?.secretKey, 'secretKey', 4096);
  const configuredBaseUrl = config.baseUrl ?? SANDBOX;
  const baseUrl = SANDBOX;
  const timeoutMs = config.timeoutMs ?? 10000;
  if (
    (configuredBaseUrl !== SANDBOX && configuredBaseUrl !== SANDBOX.slice(0, -1)) ||
    !Number.isInteger(timeoutMs) ||
    timeoutMs < 1 ||
    timeoutMs > 60000 ||
    typeof fetchImpl !== 'function'
  ) {
    throw validationError({}, 'Cấu hình cổng thanh toán sandbox không hợp lệ.');
  }

  async function request(endpoint, data) {
    const controller = new AbortController();
    let timer;
    try {
      // Race also bounds injected transports that ignore AbortSignal, including JSON reads.
      return await Promise.race([
        (async () => {
          const payload = jwt.sign(data, secretKey, { algorithm: 'HS256', noTimestamp: true });
          const response = await fetchImpl(baseUrl + endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ payload }),
            redirect: 'error',
            signal: controller.signal,
          });
          if (!response?.ok) throw gatewayError();
          const body = await response.json();
          if (typeof body?.payload !== 'string') throw gatewayError();
          let decoded;
          try {
            decoded = jwt.verify(body.payload, secretKey, { algorithms: ['HS256'] });
          } catch {
            throw gatewayError('INVALID_PAYMENT_RESULT');
          }
          if (!decoded || typeof decoded !== 'object' || Array.isArray(decoded)) {
            throw gatewayError();
          }
          if (typeof decoded.respCode !== 'string' || !/^\d{4}$/.test(decoded.respCode)) {
            throw gatewayError();
          }
          return decoded;
        })(),
        new Promise((_, reject) => {
          timer = setTimeout(() => {
            reject(gatewayError('PAYMENT_GATEWAY_TIMEOUT'));
            controller.abort();
          }, timeoutMs);
        }),
      ]);
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw gatewayError();
    } finally {
      clearTimeout(timer);
    }
  }

  /** Inputs are server-owned. providerRef must be unique across attempts and seeds. */
  async function createCheckout({ amount, bookingId, paymentId, providerRef, returnUrl }) {
    requireAmount(amount);
    requireInvoice(providerRef);
    requireText(bookingId, 'bookingId', 100);
    requireText(paymentId, 'paymentId', 100);
    requireText(returnUrl, 'returnUrl', 2048);
    let frontendReturnUrl;
    try {
      frontendReturnUrl = new URL(returnUrl);
      if (
        !['https:', 'http:'].includes(frontendReturnUrl.protocol) ||
        frontendReturnUrl.username ||
        frontendReturnUrl.password ||
        (frontendReturnUrl.protocol === 'http:' &&
          !['localhost', '127.0.0.1', '[::1]'].includes(frontendReturnUrl.hostname))
      ) {
        throw new Error();
      }
    } catch {
      throw validationError({ returnUrl: 'URL trả về không hợp lệ.' });
    }
    const result = await request('paymentToken', {
      merchantID: merchantId,
      invoiceNo: providerRef,
      description: `GradStudio ${bookingId} ${paymentId}`,
      amount,
      currencyCode: 'VND',
      frontendReturnUrl: frontendReturnUrl.href,
    });
    if (
      result.respCode !== '0000' ||
      typeof result.paymentToken !== 'string' ||
      !result.paymentToken
    ) {
      throw gatewayError();
    }
    let checkout;
    try {
      checkout = new URL(result.webPaymentUrl);
      if (
        checkout.origin !== 'https://sandbox-pgw-ui.2c2p.com' ||
        checkout.username ||
        checkout.password ||
        checkout.pathname !== '/payment/4.5/' ||
        !checkout.hash.startsWith('#/token/') ||
        decodeURIComponent(checkout.hash.slice('#/token/'.length)) !== result.paymentToken
      ) {
        throw new Error();
      }
    } catch {
      throw gatewayError();
    }
    return { checkoutUrl: checkout.href, providerRef };
  }

  /** Query only by a persisted, trusted invoice and expected server-owned amount.
   * UNKNOWN/UNCONFIRMED are not terminal failures and must never settle a booking.
   */
  async function inquirePayment({ providerRef, amount }) {
    requireInvoice(providerRef);
    requireAmount(amount);
    const result = await request('paymentInquiry', {
      merchantID: merchantId,
      invoiceNo: providerRef,
    });
    const expected = {
      merchantID: merchantId,
      invoiceNo: providerRef,
      amount,
      currencyCode: 'VND',
    };
    let hasTransactionIdentity = true;
    // Non-success inquiry responses may carry null/empty fields and a zero amount.
    // Populated contradictions are rejected even when the response is not successful.
    for (const [key, value] of Object.entries(expected)) {
      const actual = result[key];
      const placeholder =
        actual === undefined ||
        actual === null ||
        actual === '' ||
        (key === 'amount' && actual === 0);
      if (result.respCode !== '0000' && placeholder) {
        hasTransactionIdentity = false;
        continue;
      }
      if (actual !== value) {
        throw gatewayError('INVALID_PAYMENT_RESULT');
      }
    }
    let status = 'UNKNOWN';
    if (result.respCode === '0000') status = 'SUCCEEDED';
    else if (['0001', '2001'].includes(result.respCode)) status = 'PENDING';
    else if (['0003', '4080'].includes(result.respCode)) status = 'CANCELLED';
    else if (['2002', '2003', '0999'].includes(result.respCode)) status = 'UNCONFIRMED';
    // Conservative explicit declines; other codes require service reconciliation.
    else if (['4005', '4051', '4054', '4057', '4099'].includes(result.respCode)) status = 'FAILED';
    if (['CANCELLED', 'FAILED'].includes(status) && !hasTransactionIdentity) {
      status = 'UNCONFIRMED';
    }
    return { providerRef, status, responseCode: result.respCode };
  }

  return { createCheckout, inquirePayment };
}
