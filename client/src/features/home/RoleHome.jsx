import { Link } from 'react-router-dom';
import { paths } from '../../app/paths.js';
import { roleLabels, useSession } from '../../shared/session/SessionProvider.jsx';

export function CustomerHome() {
  const { user } = useSession();

  return (
    <>
      <div className="page-heading">
        <h1>Chào {user.name}</h1>
        <p className="muted">Xem lại các cuộc trao đổi hoặc gửi yêu cầu đặt lịch chụp mới.</p>
      </div>
      <div className="actions">
        <Link className="button" to={paths.customerConversations}>
          Hội thoại của tôi
        </Link>
        <Link className="button button-secondary" to={paths.catalog}>
          Xem dịch vụ
        </Link>
      </div>
    </>
  );
}

export function RoleHome({ title }) {
  const { user } = useSession();

  return (
    <section className="page-heading">
      <h1>{title}</h1>
      <p className="muted">
        Bạn đã đăng nhập với vai trò {roleLabels[user.role].toLocaleLowerCase('vi')}.
      </p>
      <p>Tính năng của khu vực này đang được chuẩn bị.</p>
      <Link className="button button-secondary" to={paths.catalog}>
        Xem danh mục dịch vụ
      </Link>
    </section>
  );
}
