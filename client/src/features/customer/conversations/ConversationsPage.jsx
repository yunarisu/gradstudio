import { Link } from 'react-router-dom';
import { customerConversationPath } from '../../../app/paths.js';
import { LoadError, Loading } from '../../../shared/Feedback.jsx';
import { useApiQuery } from '../../../shared/api/useApiQuery.js';
import { useCatalog } from '../../catalog/catalog.js';
import { NewConversationForm } from './NewConversationForm.jsx';
import { StatusBadge } from './StatusBadge.jsx';
import { conversationStatuses, conversationsEndpoint } from './conversations.js';
import './conversations.css';

function ConversationList({ items }) {
  if (!items.length) return <p className="muted">Bạn chưa có hội thoại nào với studio.</p>;

  return (
    <ul className="conversation-list">
      {items.map((conversation) => (
        <li key={conversation.id}>
          <Link className="conversation-card" to={customerConversationPath(conversation.id)}>
            <div className="panel-heading">
              <strong>Hội thoại {conversation.id}</strong>
              <StatusBadge status={conversation.status} labels={conversationStatuses} />
            </div>
            <p className="muted">{conversation.messages.at(-1)?.text ?? 'Chưa có tin nhắn.'}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ConversationsPage() {
  const { data, loading, error, retry } = useApiQuery(conversationsEndpoint, { protected: true });
  const catalog = useCatalog();

  return (
    <>
      <div className="page-heading">
        <h1>Hội thoại của tôi</h1>
        <p className="muted">Hỏi studio về gói chụp hoặc gửi thời gian bạn muốn đặt lịch.</p>
      </div>
      <div className="conversation-layout">
        <section className="panel stack" aria-labelledby="conversation-list-title">
          <h2 id="conversation-list-title">Các cuộc trao đổi</h2>
          {loading && <Loading>Đang tải hội thoại…</Loading>}
          {error && (
            <LoadError
              error={error}
              message="Không tải được danh sách hội thoại."
              onRetry={retry}
            />
          )}
          {data && <ConversationList items={data.items} />}
        </section>
        <NewConversationForm catalog={catalog} />
      </div>
    </>
  );
}
