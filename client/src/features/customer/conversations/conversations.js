export const conversationsEndpoint = '/api/conversations';

export function conversationEndpoint(id) {
  return `${conversationsEndpoint}/${encodeURIComponent(id)}`;
}

export function proposalDecisionEndpoint(conversationId, proposalId) {
  return `${conversationEndpoint(conversationId)}/proposals/${encodeURIComponent(proposalId)}/decision`;
}

export const conversationStatuses = {
  NEW: 'Chưa trả lời',
  CONSULTING: 'Đang tư vấn',
  SCHEDULED: 'Đã chốt lịch',
  COMPLETED: 'Hoàn thành',
};

export const proposalStatuses = {
  PENDING: 'Chờ phản hồi',
  ACCEPTED: 'Đã đồng ý',
  DECLINED: 'Đã từ chối',
};

export function messageError(text) {
  return text.length < 1 || text.length > 1000
    ? 'Nhập tin nhắn từ 1 đến 1.000 ký tự.'
    : '';
}
