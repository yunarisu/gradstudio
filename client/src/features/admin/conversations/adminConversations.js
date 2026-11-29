export const adminConversationsEndpoint = '/api/conversations';

export function adminConversationEndpoint(id) {
  return `${adminConversationsEndpoint}/${encodeURIComponent(id)}`;
}

export function adminProposalEndpoint(id) {
  return `${adminConversationEndpoint(id)}/proposals`;
}

export const conversationStatuses = {
  NEW: 'Chưa trả lời',
  CONSULTING: 'Đang tư vấn',
  SCHEDULED: 'Đã chốt lịch',
  COMPLETED: 'Hoàn thành',
};

export const bookingStatuses = {
  PENDING_DEPOSIT: 'Chờ cọc 30%',
  CONFIRMED: 'Đã đặt lịch',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
};
