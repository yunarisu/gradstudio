import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { customerConversationPath } from '../../../app/paths.js';
import { FieldError, FormError, LoadError, Loading } from '../../../shared/Feedback.jsx';
import { formatVnd, toStudioTimestamp } from '../../../shared/format.js';
import { useSubmission } from '../../../shared/forms/useSubmission.js';
import { getFieldErrors } from '../../../shared/forms/validation.js';
import { useSession } from '../../../shared/session/SessionProvider.jsx';
import { conversationsEndpoint, messageError } from './conversations.js';

const newConversationFields = {
  message: 'message',
  'bookingRequest.serviceId': 'serviceId',
  'bookingRequest.preferredStartAt': 'preferredStartAt',
  'bookingRequest.extraIds': 'extraIds',
  bookingRequest: 'bookingRequest',
  serviceId: 'serviceId',
  preferredStartAt: 'preferredStartAt',
  extraIds: 'extraIds',
};

export function NewConversationForm({ catalog }) {
  const { request } = useSession();
  const navigate = useNavigate();
  const [message, setMessage] = useState('');
  const [includeBooking, setIncludeBooking] = useState(false);
  const [serviceId, setServiceId] = useState('');
  const [preferredStart, setPreferredStart] = useState('');
  const [extraIds, setExtraIds] = useState([]);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const { pending, submit } = useSubmission();

  const services = catalog.data?.services ?? [];
  const service = services.find(({ id }) => id === serviceId);
  const busy = Boolean(pending);
  const needsCatalog = includeBooking && services.length === 0;

  function changeService(event) {
    setServiceId(event.target.value);
    setExtraIds([]);
    setErrors((current) => ({ ...current, serviceId: '', extraIds: '' }));
  }

  function changeExtra(id, checked) {
    setExtraIds((selected) =>
      checked ? [...selected, id] : selected.filter((value) => value !== id),
    );
    setErrors((current) => ({ ...current, extraIds: '' }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (busy || needsCatalog) return;

    const nextErrors = {};
    const body = { message: message.trim() };
    const textError = messageError(body.message);
    if (textError) nextErrors.message = textError;

    if (includeBooking) {
      const preferredStartAt = toStudioTimestamp(preferredStart);
      if (!service) nextErrors.serviceId = 'Chọn một dịch vụ trong danh mục.';
      if (!preferredStartAt) nextErrors.preferredStartAt = 'Chọn ngày và giờ hợp lệ.';
      if (
        new Set(extraIds).size !== extraIds.length ||
        (service && extraIds.some((id) => !service.extras.some((extra) => extra.id === id)))
      ) {
        nextErrors.extraIds = 'Chọn các dịch vụ bổ sung của loại chụp này.';
      }
      body.bookingRequest = { serviceId, preferredStartAt, extraIds };
    }

    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length) return;

    void submit('create', async (signal) => {
      try {
        const { conversation } = await request(conversationsEndpoint, {
          protected: true,
          method: 'POST',
          body,
          signal,
        });
        if (!signal.aborted) navigate(customerConversationPath(conversation.id));
      } catch (error) {
        if (signal.aborted) return;
        const fields = getFieldErrors(error, newConversationFields);
        setErrors(fields);
        if (!Object.keys(fields).length) setFormError('Chưa gửi được hội thoại. Vui lòng thử lại.');
      }
    });
  }

  return (
    <section className="panel stack" aria-labelledby="new-conversation-title">
      <h2 id="new-conversation-title">Bắt đầu hội thoại</h2>
      <form className="stack" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="new-message">Tin nhắn</label>
          <textarea
            id="new-message"
            name="message"
            rows={4}
            required
            readOnly={busy}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={errors.message ? 'new-message-error' : undefined}
          />
          <FieldError id="new-message-error">{errors.message}</FieldError>
        </div>
        <label className="checkbox-option">
          <input
            type="checkbox"
            checked={includeBooking}
            disabled={busy}
            aria-controls={includeBooking ? 'request-fields' : undefined}
            aria-describedby={
              includeBooking && errors.bookingRequest ? 'booking-request-error' : undefined
            }
            onChange={(event) => setIncludeBooking(event.target.checked)}
          />
          <span>Thêm yêu cầu đặt lịch</span>
        </label>
        {includeBooking && (
          <div className="stack request-fields" id="request-fields">
            <FieldError id="booking-request-error">{errors.bookingRequest}</FieldError>
            {catalog.loading && <Loading>Đang tải các loại chụp…</Loading>}
            {catalog.error && (
              <LoadError
                error={catalog.error}
                message="Không tải được các loại chụp."
                onRetry={catalog.retry}
              />
            )}
            {catalog.data && !services.length && (
              <p className="muted">Chưa có dịch vụ để chọn. Bạn vẫn có thể gửi riêng tin nhắn.</p>
            )}
            {services.length > 0 && (
              <div className="field">
                <label htmlFor="request-service">Loại chụp</label>
                <select
                  id="request-service"
                  name="serviceId"
                  required
                  disabled={busy}
                  value={serviceId}
                  onChange={changeService}
                  aria-invalid={Boolean(errors.serviceId)}
                  aria-describedby={errors.serviceId ? 'request-service-error' : undefined}
                >
                  <option value="">Chọn loại chụp</option>
                  {services.map(({ id, name }) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </select>
                <FieldError id="request-service-error">{errors.serviceId}</FieldError>
              </div>
            )}
            <div className="field">
              <label htmlFor="preferred-start">Ngày giờ mong muốn</label>
              <input
                id="preferred-start"
                name="preferredStartAt"
                type="datetime-local"
                required
                readOnly={busy}
                value={preferredStart}
                onChange={(event) => setPreferredStart(event.target.value)}
                aria-invalid={Boolean(errors.preferredStartAt)}
                aria-describedby={
                  errors.preferredStartAt ? 'studio-time request-start-error' : 'studio-time'
                }
              />
              <p className="muted" id="studio-time">
                Giờ Việt Nam (UTC+7)
              </p>
              <FieldError id="request-start-error">{errors.preferredStartAt}</FieldError>
            </div>
            {service && (
              <fieldset
                className="field extra-options"
                disabled={busy}
                aria-invalid={Boolean(errors.extraIds)}
                aria-describedby={errors.extraIds ? 'request-extras-error' : undefined}
              >
                <legend>Dịch vụ bổ sung</legend>
                {service.extras.length ? (
                  service.extras.map(({ id, name, price }) => (
                    <label className="checkbox-option" key={id}>
                      <input
                        type="checkbox"
                        name="extraIds"
                        value={id}
                        checked={extraIds.includes(id)}
                        onChange={(event) => changeExtra(id, event.target.checked)}
                      />
                      <span>
                        {name} · {formatVnd(price)}
                      </span>
                    </label>
                  ))
                ) : (
                  <p className="muted">Loại chụp này chưa có dịch vụ bổ sung.</p>
                )}
                <FieldError id="request-extras-error">{errors.extraIds}</FieldError>
              </fieldset>
            )}
          </div>
        )}
        <FormError>{formError}</FormError>
        <div className="actions">
          <button className="button" type="submit" disabled={busy || needsCatalog}>
            {busy ? 'Đang gửi…' : 'Gửi hội thoại'}
          </button>
        </div>
      </form>
    </section>
  );
}
