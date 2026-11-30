import { Link } from 'react-router-dom';
import { useSession } from '../shared/session/SessionProvider.jsx';
import { paths, roleHomePaths } from './paths.js';

export function ForbiddenPage() {
  const { user } = useSession();

  return (
    <section className="page-heading">
      <h1>Không có quyền truy cập</h1>
      <p className="muted">Tài khoản hiện tại không được phép mở trang này.</p>
      <Link className="button" to={roleHomePaths[user.role]}>
        Về trang của tôi
      </Link>
    </section>
  );
}

export function NotFoundPage() {
  return (
    <section className="page-heading">
      <h1>Không tìm thấy trang</h1>
      <p className="muted">Địa chỉ này không có trong GradStudio.</p>
      <Link className="button" to={paths.catalog}>
        Về danh mục dịch vụ
      </Link>
    </section>
  );
}
