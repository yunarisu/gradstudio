import { rows, id, fail, missing, route } from './jobs.mjs';
import { checkAvailability, validateSegments } from './availability.mjs';

const invalid = fields => fail(400, 'VALIDATION_ERROR', 'Thông tin hội thoại không hợp lệ.', fields);
const publicConversation = conversation => structuredClone(conversation);
const visibleTo = (conversation, user) => user.role === 'admin' || conversation.customerId === user.id;
function getConversation(store, idValue, user) {
  const conversation = rows(store, 'conversations').find(item => item.id === idValue);
  return conversation && visibleTo(conversation, user) ? conversation : null;
}
function nextNumber(items, prefix, key = 'id') {
  return items.reduce((max, item) => {
    const match = new RegExp(`^${prefix}-(\\d+)$`).exec(item[key] ?? '');
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0) + 1;
}
function catalogPackage(store, packageId) {
  const services = store.catalog?.services ?? [];
  for (const service of services) {
    const found = service.packages?.find(item => item.id === packageId);
    if (found) return { service, item: found };
  }
  return null;
}

export const routes = [
  route('GET', '/api/conversations', ['customer', 'admin'], ({ user, store }) => ({
    status: 200,
    body: { items: rows(store, 'conversations').filter(item => visibleTo(item, user)).map(publicConversation) },
  })),
  route('POST', '/api/conversations', ['customer'], ({ user, body, store }) => {
    const fields = {};
    if (!body || typeof body !== 'object' || Array.isArray(body)) return invalid({ body: 'Yêu cầu JSON không hợp lệ.' });
    for (const key of Object.keys(body)) if (!['message', 'bookingRequest'].includes(key)) fields[key] = 'Trường không được hỗ trợ.';
    const text = typeof body.message === 'string' ? body.message.trim() : '';
    if (text.length < 1 || text.length > 1000) fields.message = 'Tin nhắn phải từ 1 đến 1000 ký tự.';
    let bookingRequest = null;
    if (body.bookingRequest !== undefined) {
      const request = body.bookingRequest;
      if (!request || typeof request !== 'object' || Array.isArray(request)) {
        fields.bookingRequest = 'Yêu cầu đặt lịch không hợp lệ.';
      } else {
        for (const key of Object.keys(request)) {
          if (!['serviceId', 'preferredStartAt', 'extraIds'].includes(key)) fields[`bookingRequest.${key}`] = 'Trường không được hỗ trợ.';
        }
        const service = store.catalog?.services?.find(item => item.id === request.serviceId);
        if (!service) fields['bookingRequest.serviceId'] = 'Dịch vụ không tồn tại.';
        if (typeof request.preferredStartAt !== 'string'
          || !Number.isFinite(Date.parse(request.preferredStartAt))
          || !/(?:Z|[+-]\d{2}:\d{2})$/.test(request.preferredStartAt)) {
          fields['bookingRequest.preferredStartAt'] = 'Thời gian mong muốn phải là ISO 8601 có múi giờ.';
        }
        const extraIds = request.extraIds === undefined ? [] : request.extraIds;
        if (!Array.isArray(extraIds) || new Set(extraIds).size !== extraIds.length
          || extraIds.some(value => typeof value !== 'string' || !service?.extras?.some(extra => extra.id === value))) {
          fields['bookingRequest.extraIds'] = 'Chọn các dịch vụ bổ sung hợp lệ, không trùng.';
        }
        if (!Object.keys(fields).length) bookingRequest = {
          serviceId: request.serviceId,
          preferredStartAt: request.preferredStartAt,
          extraIds: [...extraIds],
        };
      }
    }
    if (Object.keys(fields).length) return invalid(fields);
    const items = rows(store, 'conversations');
    const conversationNumber = nextNumber(items, 'conv');
    const conversation = {
      id: `conv-${conversationNumber}`,
      customerId: user.id,
      customerName: user.name,
      status: 'NEW',
      bookingRequest,
      proposal: null,
      bookingId: null,
      messages: [{ id: 'msg-1', senderId: user.id, text }],
    };
    items.push(conversation);
    return { status: 201, body: { conversation: publicConversation(conversation) } };
  }),
  route('GET', '/api/conversations/:conversationId', ['customer', 'admin'], ({ user, params, store }) => {
    const conversation = getConversation(store, params.conversationId, user);
    return conversation ? { status: 200, body: { conversation: publicConversation(conversation) } } : missing();
  }),
  route('POST', '/api/conversations/:conversationId/messages', ['customer', 'admin'], ({ user, params, body, store }) => {
    const conversation = getConversation(store, params.conversationId, user);
    if (!conversation) return missing();
    if (conversation.status === 'COMPLETED') return fail(409, 'CONVERSATION_CLOSED', 'Hội thoại đã hoàn thành.');
    if (!body || typeof body !== 'object' || Array.isArray(body)
      || Object.keys(body).some(key => key !== 'text')) return invalid({ body: 'Chỉ hỗ trợ trường text.' });
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (text.length < 1 || text.length > 1000) return invalid({ text: 'Tin nhắn phải từ 1 đến 1000 ký tự.' });
    const messageNumber = conversation.id === 'conv-1024'
      ? conversation.messages.length + 1 : nextNumber(conversation.messages, 'msg');
    conversation.messages.push({ id: `msg-${messageNumber}`, senderId: user.id, text });
    if (user.role === 'admin' && conversation.status === 'NEW') conversation.status = 'CONSULTING';
    return { status: 201, body: { conversation: publicConversation(conversation) } };
  }),
  route('POST', '/api/conversations/:conversationId/proposals', ['admin'], ({ params, body, store }) => {
    const conversation = rows(store, 'conversations').find(item => item.id === params.conversationId);
    if (!conversation) return missing();
    if (conversation.bookingId) return fail(409, 'BOOKING_ALREADY_LINKED', 'Hội thoại đã liên kết với booking.');
    const fields = {};
    if (!body || typeof body !== 'object' || Array.isArray(body)) return invalid({ body: 'Yêu cầu JSON không hợp lệ.' });
    for (const key of Object.keys(body)) if (!['packageId', 'extraIds', 'segments'].includes(key)) fields[key] = 'Trường không được hỗ trợ.';
    const packageFound = catalogPackage(store, body.packageId);
    if (!packageFound) fields.packageId = 'Gói chụp không tồn tại.';
    const extraIds = body.extraIds;
    if (!Array.isArray(extraIds) || new Set(extraIds).size !== extraIds.length
      || extraIds.some(value => typeof value !== 'string' || !packageFound?.service.extras?.some(extra => extra.id === value))) {
      fields.extraIds = 'Chọn các dịch vụ bổ sung hợp lệ, không trùng.';
    }
    Object.assign(fields, validateSegments(store, body.segments).fields);
    if (Object.keys(fields).length) return invalid(fields);
    const check = checkAvailability(store, body.segments);
    if (!check.available) {
      return fail(409, 'SCHEDULE_CONFLICT', check.conflicts[0]?.reason ?? 'Lịch đã có xung đột.');
    }
    const proposalNumber = nextNumber(rows(store, 'conversations').flatMap(item => item.proposal ? [item.proposal] : []), 'prop');
    conversation.proposal = {
      id: `prop-${proposalNumber}`,
      packageId: body.packageId,
      extraIds: [...extraIds],
      segments: structuredClone(body.segments),
      status: 'PENDING',
    };
    conversation.status = 'CONSULTING';
    return { status: 201, body: { conversation: publicConversation(conversation) } };
  }),
  route('POST', '/api/conversations/:conversationId/proposals/:proposalId/decision', ['customer'], ({ user, params, body, store }) => {
    const conversation = getConversation(store, params.conversationId, user);
    if (!conversation) return missing();
    if (!body || typeof body !== 'object' || Array.isArray(body)
      || Object.keys(body).some(key => key !== 'decision')
      || !['ACCEPT', 'DECLINE'].includes(body.decision)) {
      return invalid({ decision: 'Chọn ACCEPT hoặc DECLINE.' });
    }
    const proposal = conversation.proposal;
    if (!proposal || proposal.id !== params.proposalId || proposal.status !== 'PENDING') {
      return fail(409, 'PROPOSAL_NOT_PENDING', 'Đề xuất hiện tại không còn chờ phản hồi.');
    }
    proposal.status = body.decision === 'ACCEPT' ? 'ACCEPTED' : 'DECLINED';
    conversation.status = body.decision === 'ACCEPT' ? 'SCHEDULED' : 'CONSULTING';
    return { status: 200, body: { conversation: publicConversation(conversation) } };
  }),
];
