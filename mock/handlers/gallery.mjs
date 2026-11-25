import { rows, fail, missing, owned, assigned, route } from './jobs.mjs';

// Preview storage: {id, bookingId, url, alt, contentType, dataBase64}.
// Load mock/data/previews.json into store.previews once at server startup.
const publicPreview = ({ id, url, alt }) => ({ id, url, alt });
const selectionFor = (store, booking) => ({ previewIds:
  rows(store, 'selections').find(s => s.bookingId === booking.id)?.previewIds ?? [], limit: booking.photoLimit });
function accessible(store, user, bookingId) {
  const booking = rows(store, 'bookings').find(b => b.id === bookingId);
  return booking && (user.role === 'customer' ? booking.customerId === user.id : assigned(booking, user)) ? booking : null;
}
const invalidFile = () => fail(400, 'VALIDATION_ERROR', 'Tệp ảnh không hợp lệ.', { file: 'Chọn đúng một ảnh PNG, JPEG hoặc WebP không rỗng.' });
const tooLarge = () => fail(413, 'UPLOAD_TOO_LARGE', 'Ảnh vượt quá 5 MiB.');
const MAX_FILE = 5 * 1024 * 1024;
async function readFile(req) {
  const contentType = req?.headers?.['content-type'];
  if (!/^multipart\/form-data\s*;/i.test(contentType ?? '')) return { error: invalidFile() };
  const chunks = [];
  let size = 0;
  // Bound the complete envelope as well as the decoded file, before parsing.
  for await (const chunk of req) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += bytes.length;
    if (size > MAX_FILE + 65536) return { error: tooLarge() };
    chunks.push(bytes);
  }
  let form;
  try {
    form = await new Request('http://localhost/upload', { method: 'POST',
      headers: { 'Content-Type': contentType }, body: Buffer.concat(chunks) }).formData();
  } catch { return { error: invalidFile() }; }
  const entries = [...form.entries()];
  if (entries.length !== 1 || entries[0][0] !== 'file') return { error: invalidFile() };
  const file = entries[0][1];
  if (typeof file === 'string' || !file.size || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type))
    return { error: invalidFile() };
  if (file.size > MAX_FILE) return { error: tooLarge() };
  const bytes = Buffer.from(await file.arrayBuffer());
  const signatureOK = file.type === 'image/png' ? bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))
    : file.type === 'image/jpeg' ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
      : bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
  return signatureOK ? { bytes, contentType: file.type } : { error: invalidFile() };
}
export const routes = [
  route('POST', '/api/bookings/:bookingId/previews', ['staff'], async ({ user, params, store, req }) => {
    const booking = accessible(store, user, params.bookingId);
    if (!booking) return missing();
    if (booking.status !== 'CONFIRMED') return fail(409, 'UPLOAD_NOT_ALLOWED', 'Booking chưa được xác nhận.');
    const file = await readFile(req);
    if (file.error) return file.error;
    // Reading the stream yields: check assignment and state again before writing.
    const current = accessible(store, user, params.bookingId);
    if (!current) return missing();
    if (current.status !== 'CONFIRMED') return fail(409, 'UPLOAD_NOT_ALLOWED', 'Booking chưa được xác nhận.');
    // Seed IDs use a separate namespace. Allocate against the shared store,
    // without yielding before insertion, so concurrent uploads cannot collide.
    const usedIds = new Set(rows(store, 'previews').map(p => p.id));
    let sequence = 1;
    while (usedIds.has(`preview-${sequence}`)) sequence += 1;
    const previewId = `preview-${sequence}`;
    const preview = { id: previewId, bookingId: booking.id,
      url: `/api/bookings/${encodeURIComponent(booking.id)}/previews/${previewId}/file`,
      alt: 'Ảnh xem trước tốt nghiệp', contentType: file.contentType, dataBase64: file.bytes.toString('base64') };
    rows(store, 'previews').push(preview);
    return { status: 201, body: { preview: publicPreview(preview) } };
  }),
  route('GET', '/api/bookings/:bookingId/previews', ['customer', 'staff'], ({ user, params, store }) => {
    const booking = accessible(store, user, params.bookingId);
    return booking ? { status: 200, body: { items: rows(store, 'previews')
      .filter(p => p.bookingId === booking.id).map(publicPreview), selection: selectionFor(store, booking) } } : missing();
  }),
  route('GET', '/api/bookings/:bookingId/previews/:previewId/file', ['customer', 'staff'], ({ user, params, store }) => {
    const booking = accessible(store, user, params.bookingId);
    const preview = booking && rows(store, 'previews').find(p => p.bookingId === booking.id && p.id === params.previewId);
    return preview ? { status: 200, body: Buffer.from(preview.dataBase64, 'base64'),
      headers: { 'Content-Type': preview.contentType, 'Cache-Control': 'private, no-store' } } : missing();
  }),
  route('PUT', '/api/bookings/:bookingId/selection', ['customer'], ({ user, params, body, store }) => {
    const booking = owned(store, user, params.bookingId);
    if (!booking) return missing();
    if (booking.status !== 'CONFIRMED' || booking.paymentStatus !== 'DEPOSIT_PAID'
      || rows(store, 'payments').some(p => p.bookingId === booking.id && p.kind === 'BALANCE' && p.status === 'PENDING'))
      return fail(409, 'SELECTION_NOT_ALLOWED', 'Hiện không thể thay đổi lựa chọn ảnh.');
    if (!body || typeof body !== 'object' || Array.isArray(body)
      || Object.keys(body).some(key => key !== 'previewIds')) {
      return fail(400, 'VALIDATION_ERROR', 'Lựa chọn ảnh không hợp lệ.',
        { body: 'Chỉ hỗ trợ trường previewIds.' });
    }
    const ids = body?.previewIds;
    const valid = new Set(rows(store, 'previews').filter(p => p.bookingId === booking.id).map(p => p.id));
    if (!Array.isArray(ids) || !ids.length || ids.length > booking.photoLimit
      || new Set(ids).size !== ids.length || ids.some(value => typeof value !== 'string' || !valid.has(value)))
      return fail(400, 'VALIDATION_ERROR', 'Lựa chọn ảnh không hợp lệ.',
        { previewIds: `Chọn từ 1 đến ${booking.photoLimit} ảnh riêng biệt của booking này.` });
    store.selections = rows(store, 'selections').filter(s => s.bookingId !== booking.id)
      .concat({ bookingId: booking.id, previewIds: [...ids] });
    return { status: 200, body: { selection: selectionFor(store, booking) } };
  }),
];
