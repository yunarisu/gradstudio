export const paths = {
  catalog: '/',
  signIn: '/sign-in',
  customerHome: '/customer',
  customerConversations: '/customer/conversations',
  customerConversation: '/customer/conversations/:conversationId',
  adminHome: '/admin/conversations',
  staffHome: '/staff/jobs',
  superadminHome: '/superadmin/admins',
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
