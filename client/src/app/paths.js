export const paths = {
  catalog: '/',
  signIn: '/sign-in',
  customerHome: '/customer',
  customerConversations: '/customer/conversations',
  customerConversation: '/customer/conversations/:conversationId',
  adminHome: '/admin/conversations',
  adminConversation: '/admin/conversations/:conversationId',
  adminBookings: '/admin/bookings',
  adminBooking: '/admin/bookings/:bookingId',
  staffHome: '/staff/jobs',
  superadminHome: '/superadmin/admins',
  superadminSettings: '/superadmin/settings',
};

export const roleHomePaths = {
  customer: paths.customerHome,
  admin: paths.adminHome,
  staff: paths.staffHome,
  superadmin: paths.superadminHome,
};

export function customerConversationPath(id) {
  return `${paths.customerConversations}/${encodeURIComponent(id)}`;
}

export function adminConversationPath(id) {
  return `${paths.adminHome}/${encodeURIComponent(id)}`;
}

export function adminBookingPath(id) {
  return `${paths.adminBookings}/${encodeURIComponent(id)}`;
}
