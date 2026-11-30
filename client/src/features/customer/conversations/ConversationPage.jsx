import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { paths } from '../../../app/paths.js';
import { FieldError, FormError, LoadError, Loading } from '../../../shared/Feedback.jsx';
import { useApiQuery } from '../../../shared/api/useApiQuery.js';
import { useSubmission } from '../../../shared/forms/useSubmission.js';
import { getFieldErrors } from '../../../shared/forms/validation.js';
import { useSession } from '../../../shared/session/SessionProvider.jsx';
import { useCatalog } from '../../catalog/catalog.js';
import { BookingRequestCard, ProposalCard } from './ConversationSchedule.jsx';
import { StatusBadge } from './StatusBadge.jsx';
import {
  conversationEndpoint,
  conversationStatuses,
  messageError,
  proposalDecisionEndpoint,
} from './conversations.js';
import './conversations.css';

function MessageList({ conversation }) {
  if (!conversation.messages.length)
    return <p className="muted">Chưa có tin nhắn trong hội thoại này.</p>;

  return (
    <ol className="message-list" aria-label="Nội dung trao đổi">
      {conversation.messages.map(({ id, senderId, text }) => {
        const fromCustomer = senderId === conversation.customerId;
        return (
          <li className={fromCustomer ? 'message message-customer' : 'message'} key={id}>
            <strong>{fromCustomer ? conversation.customerName : 'GradStudio'}</strong>
            <p>{text}</p>
          </li>
        );
      })}
    </ol>
  );
}

function ConversationDetail({ id }) {
  const { request } = useSession();
  const detail = useApiQuery(conversationEndpoint(id), { protected: true });
  const conversation = detail.data?.conversation;
  const { bookingRequest, proposal, bookingId } = conversation ?? {};
  const catalog = useCatalog(Boolean(bookingRequest || proposal));
  const services = catalog.data?.services ?? [];
  const [text, setText] = useState('');
  const [textError, setTextError] = useState('');
  const [sendError, setSendError] = useState('');
  const [decisionError, setDecisionError] = useState('');
  const [decisionNotice, setDecisionNotice] = useState('');
  const { pending, submit } = useSubmission();

  function sendMessage(event) {
    event.preventDefault();
    if (pending || !conversation || conversation.status === 'COMPLETED') return;

    const trimmed = text.trim();
    const validation = messageError(trimmed);
    setTextError(validation);
    setSendError('');
    if (validation) return;

    void submit('message', async (signal) => {
      try {
        const updated = await request(`${conversationEndpoint(conversation.id)}/messages`, {
          protected: true,
          method: 'POST',
          body: { text: trimmed },
          signal,
        });
        if (signal.aborted) return;
        detail.setData(updated);
        setText('');
      } catch (error) {
        if (signal.aborted) return;
        const fields = getFieldErrors(error, { text: 'text' });
        if (fields.text) {
          setTextError(fields.text);
        } else if (error.code === 'CONVERSATION_CLOSED') {
          setSendError('Hội thoại đã hoàn thành. Vui lòng cập nhật hội thoại.');
        } else {
          setSendError('Chưa gửi được tin nhắn. Vui lòng thử lại.');
        }
      }
    });
  }

  function decide(decision) {
    if (pending || proposal?.status !== 'PENDING') return;

    setDecisionNotice('');
    setDecisionError('');
    void submit(decision, async (signal) => {
      try {
        const updated = await request(proposalDecisionEndpoint(conversation.id, proposal.id), {
          protected: true,
          method: 'POST',
          body: { decision },
          signal,
        });
        if (!signal.aborted) detail.setData(updated);
      } catch (error) {
        if (signal.aborted) return;
        if (error.status === 409 && error.code === 'PROPOSAL_NOT_PENDING') {
          setDecisionNotice('Đề xuất đã thay đổi. Hãy xem lại thông tin mới trước khi phản hồi.');
          detail.retry();
        } else {
          const fields = getFieldErrors(error, { decision: 'decision' });
          setDecisionError(fields.decision ?? 'Chưa gửi được phản hồi. Vui lòng thử lại.');
        }
      }
    });
  }

  return (
    <div className="stack">
      <div className="conversation-heading">
        <Link className="text-link" to={paths.customerConversations}>
          ← Hội thoại của tôi
        </Link>
        <div className="panel-heading">
          <h1>
            {detail.error?.status === 404 ? (
              'Không tìm thấy hội thoại'
            ) : (
              <>Hội thoại {conversation?.id}</>
            )}
          </h1>
          {conversation && (
            <StatusBadge status={conversation.status} labels={conversationStatuses} announce />
          )}
        </div>
        {conversation && (
          <div className="actions">
            <button
              className="button button-secondary"
              type="button"
              onClick={detail.retry}
              disabled={Boolean(pending)}
            >
              Cập nhật hội thoại
            </button>
            {proposal && (
              <a className="text-link" href="#de-xuat">
                Xem đề xuất
              </a>
            )}
          </div>
        )}
      </div>
      {decisionNotice && (
        <p className="notice" role="status">
          {decisionNotice}
        </p>
      )}
      {detail.loading && <Loading>Đang tải hội thoại…</Loading>}
      {detail.error && (
        <LoadError
          error={detail.error}
          message={
            detail.error.status === 404
              ? 'Hội thoại này không có trong danh sách của bạn.'
              : 'Không tải được hội thoại.'
          }
          onRetry={detail.retry}
        />
      )}
      {conversation && (
        <div className="conversation-layout conversation-detail">
          <section className="panel stack" aria-labelledby="messages-title">
            <h2 id="messages-title">Tin nhắn</h2>
            <MessageList conversation={conversation} />
            {conversation.status === 'COMPLETED' ? (
              <p className="muted">Hội thoại đã hoàn thành.</p>
            ) : (
              <form className="stack conversation-composer" onSubmit={sendMessage} noValidate>
                <div className="field">
                  <label htmlFor="follow-up">Tin nhắn mới</label>
                  <textarea
                    id="follow-up"
                    name="text"
                    rows={3}
                    required
                    readOnly={Boolean(pending)}
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    aria-invalid={Boolean(textError)}
                    aria-describedby={textError ? 'follow-up-error' : undefined}
                  />
                  <FieldError id="follow-up-error">{textError}</FieldError>
                </div>
                <FormError>{sendError}</FormError>
                <div className="actions">
                  <button className="button" type="submit" disabled={Boolean(pending)}>
                    {pending === 'message' ? 'Đang gửi…' : 'Gửi tin nhắn'}
                  </button>
                </div>
              </form>
            )}
          </section>
          {(bookingRequest || proposal || bookingId) && (
            <aside className="stack" aria-label="Thông tin đặt lịch">
              {catalog.error && (
                <LoadError
                  error={catalog.error}
                  message="Không tải được tên dịch vụ và gói chụp."
                  onRetry={catalog.retry}
                />
              )}
              {proposal && (
                <ProposalCard
                  proposal={proposal}
                  bookingId={bookingId}
                  services={services}
                  error={decisionError}
                  pending={pending}
                  onDecision={decide}
                />
              )}
              {bookingRequest && (
                <BookingRequestCard bookingRequest={bookingRequest} services={services} />
              )}
              {bookingId && (
                <p className="panel">
                  Mã lịch hẹn <strong>{bookingId}</strong>
                </p>
              )}
            </aside>
          )}
        </div>
      )}
    </div>
  );
}

export function ConversationPage() {
  const { conversationId } = useParams();
  return <ConversationDetail key={conversationId} id={conversationId} />;
}
