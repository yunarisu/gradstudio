import { Navigate, Route, Routes, matchPath, useLocation } from 'react-router-dom';
import { CatalogPage } from '../features/catalog/CatalogPage.jsx';
import { SignInPage } from '../features/auth/SignInPage.jsx';
import { g7CustomerScreens } from '../features/customer/bookings/g7Routes.jsx';
import { CustomerGalleryPage } from '../features/customer/gallery/CustomerGalleryPage.jsx';
import { ConversationsPage } from '../features/customer/conversations/ConversationsPage.jsx';
import { ConversationPage } from '../features/customer/conversations/ConversationPage.jsx';
import {
  AdminConversationsPage,
  AdminConversationPage,
} from '../features/admin/conversations/AdminConversations.jsx';
import { AdminBookingsPage, AdminBookingPage } from '../features/admin/bookings/AdminBookings.jsx';
import { StaffJobsPage } from '../features/staff/StaffJobsPage.jsx';
import {
  SuperadminAccountsPage,
  SuperadminSettingsPage,
} from '../features/superadmin/SuperadminPages.jsx';
import { useSession } from '../shared/session/SessionProvider.jsx';
import { AppLayout } from './AppLayout.jsx';
import { paths, roleHomePaths } from './paths.js';
import { ForbiddenPage, NotFoundPage } from './RouteMessages.jsx';

const roleScreens = {
  customer: [
    ...g7CustomerScreens,
    { path: paths.customerBookingGallery, element: <CustomerGalleryPage /> },
    { path: paths.customerConversations, element: <ConversationsPage /> },
    { path: paths.customerConversation, element: <ConversationPage /> },
  ],
  admin: [
    { path: paths.adminHome, element: <AdminConversationsPage /> },
    { path: paths.adminConversation, element: <AdminConversationPage /> },
    { path: paths.adminBookings, element: <AdminBookingsPage /> },
    { path: paths.adminBooking, element: <AdminBookingPage /> },
  ],
  staff: [{ path: paths.staffHome, element: <StaffJobsPage /> }],
  superadmin: [
    { path: paths.superadminHome, element: <SuperadminAccountsPage /> },
    { path: paths.superadminSettings, element: <SuperadminSettingsPage /> },
  ],
};

function signInDestination(role, returnTo) {
  const home = roleHomePaths[role];
  if (typeof returnTo !== 'string' || !returnTo.startsWith('/') || /^[/\\]{2}/.test(returnTo)) {
    return home;
  }

  const url = new URL(returnTo, window.location.origin);
  const allowed =
    url.origin === window.location.origin &&
    roleScreens[role].some(({ path }) => matchPath(path, url.pathname));

  return allowed ? url.pathname + url.search + url.hash : home;
}

function SignInRoute() {
  const { user } = useSession();
  const { state } = useLocation();
  if (user) return <Navigate to={signInDestination(user.role, state?.returnTo)} replace />;
  return <SignInPage />;
}

function ProtectedScreen({ role, children }) {
  const { user } = useSession();
  const { pathname, search, hash } = useLocation();

  if (!user) {
    return <Navigate to={paths.signIn} replace state={{ returnTo: pathname + search + hash }} />;
  }

  return user.role === role ? children : <ForbiddenPage />;
}

export function AppRouter() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path={paths.catalog} element={<CatalogPage />} />
        <Route path={paths.signIn} element={<SignInRoute />} />
        {Object.entries(roleScreens).flatMap(([role, screens]) =>
          screens.map(({ path, element }) => (
            <Route
              key={path}
              path={path}
              element={<ProtectedScreen role={role}>{element}</ProtectedScreen>}
            />
          )),
        )}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
