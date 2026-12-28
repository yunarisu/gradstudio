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

export function adminConversationsLoadError(conversations, catalog) {
  const error = conversations.error ?? catalog.error;
  if (!error) return null;
  const message =
    conversations.error && catalog.error
      ? 'Không tải được danh sách hội thoại và tên dịch vụ.'
      : conversations.error
        ? 'Không tải được danh sách hội thoại.'
        : 'Không tải được tên dịch vụ.';
  return {
    error,
    message,
    retry() {
      if (conversations.error) conversations.retry();
      if (catalog.error) catalog.retry();
    },
  };
}
