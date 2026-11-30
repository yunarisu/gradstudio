import { startTransition, useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { roleLabels, useSession } from '../shared/session/SessionProvider.jsx';
import { paths, roleHomePaths } from './paths.js';

const roleHomeLabels = {
  customer: 'Trang của tôi',
  admin: 'Hội thoại studio',
  staff: 'Công việc',
  superadmin: 'Tài khoản quản trị',
};

function Brand() {
  return (
    <>
      Grad<em>Studio</em>
    </>
  );
}

export function AppLayout() {
  const { user, signOut } = useSession();
  const navigate = useNavigate();
  const { pathname, hash } = useLocation();
  const main = useRef(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: route pathname changes must refocus main and scroll to top
  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
      return;
    }
    main.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  function handleSignOut() {
    startTransition(() => {
      signOut();
      navigate(paths.catalog, { replace: true });
    });
  }

  return (
    <>
      <a className="skip-link" href="#main-content">
        Đến nội dung chính
      </a>
      <header className="site-header">
        <div className="shell header-inner">
          <Link className="brand" to={paths.catalog}>
            <span className="brand-mark" aria-hidden="true">
              G
            </span>
            <Brand />
          </Link>
          <nav className="site-nav" aria-label="Điều hướng chính">
            <NavLink to={paths.catalog} end>
              Dịch vụ
            </NavLink>
            {user ? (
              <>
                <NavLink to={roleHomePaths[user.role]} end>
                  {roleHomeLabels[user.role]}
                </NavLink>
                {user.role === 'customer' && (
                  <>
                    <NavLink to={paths.customerConversations}>Hội thoại</NavLink>
                    <NavLink to={paths.customerBookings}>Lịch chụp</NavLink>
                  </>
                )}
                {user.role === 'admin' && <NavLink to={paths.adminBookings}>Booking</NavLink>}
                {user.role === 'superadmin' && (
                  <NavLink to={paths.superadminSettings}>Cài đặt studio</NavLink>
                )}
              </>
            ) : (
              <NavLink to={paths.signIn}>Đăng nhập</NavLink>
            )}
          </nav>
          {user && (
            <div className="account-bar">
              <div className="account-identity">
                <span className="avatar" aria-hidden="true">
                  {user.name.slice(0, 1)}
                </span>
                <div>
                  <strong>{user.name}</strong>
                  <small>{roleLabels[user.role]}</small>
                </div>
              </div>
              <button className="button button-secondary" type="button" onClick={handleSignOut}>
                Đăng xuất
              </button>
            </div>
          )}
        </div>
      </header>
      <main className="shell main-content" id="main-content" ref={main} tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="shell footer-inner">
          <span className="brand footer-brand">
            <Brand />
          </span>
          <Link className="text-link" to={paths.catalog}>
            Danh mục dịch vụ
          </Link>
        </div>
      </footer>
    </>
  );
}
