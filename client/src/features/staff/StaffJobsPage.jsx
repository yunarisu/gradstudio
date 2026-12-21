import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApiQuery } from '../../shared/api/useApiQuery.js';
import { ApiError } from '../../shared/api/request.js';
import { useSession } from '../../shared/session/SessionProvider.jsx';
import { useSubmission } from '../../shared/forms/useSubmission.js';
import { Loading, LoadError, FormError, FieldError } from '../../shared/Feedback.jsx';
import { formatStudioDateTime } from '../../shared/format.js';
import './staff.css';

const statuses = {
  ASSIGNED: 'Được phân công',
  IN_PROGRESS: 'Đang thực hiện',
  DONE: 'Đã hoàn thành',
};

// JSON requests use the shared session client. Multipart and binary responses
// deliberately do not pass through its JSON serializer/parser.
function useMediaRequest() {
  const session = useSession();
  const latest = useRef(session);
  latest.current = session;
  return async (path, { body, signal, binary = false } = {}) => {
    if (!path.startsWith('/api/')) throw new TypeError('Expected a relative /api/ URL.');
    const token = session.token;
    let response;
    try {
      response = await fetch(path, {
        method: body ? 'POST' : 'GET',
        body,
        signal,
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: binary ? 'image/*' : 'application/json',
        },
      });
    } catch (error) {
      if (signal?.aborted) throw error;
      throw new ApiError(0, { code: 'NETWORK_ERROR' });
    }
    if (!response.ok) {
      const payload = await response.json().catch(() => null);
      if (response.status === 401 && !signal?.aborted && latest.current.token === token)
        latest.current.expireSession();
      throw new ApiError(response.status, payload?.error);
    }
    return binary ? response.blob() : response.json();
  };
}

function PrivateImage({ preview }) {
  const { token } = useSession();
  const media = useMediaRequest();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: media reads the current session; token and attempt intentionally trigger image loading
  useEffect(() => {
    const controller = new AbortController();
    let objectUrl;
    setResult(null);
    media(preview.url, { binary: true, signal: controller.signal })
      .then((blob) => {
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setResult({ url: objectUrl });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ error });
      });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [preview.url, token, attempt]);
  return (
    <figure className="staff-photo">
      {!result && <Loading>Đang tải ảnh…</Loading>}
      {result?.error && (
        <LoadError message={result.error.message} onRetry={() => setAttempt((x) => x + 1)} />
      )}
      {result?.url && (
        <img
          src={result.url}
          alt={preview.alt}
          onError={() =>
            setResult({ error: new Error('Không thể hiển thị ảnh. Hãy thử tải lại.') })
          }
        />
      )}
      <figcaption>{preview.id}</figcaption>
    </figure>
  );
}

function JobCard({ job, onUpdated }) {
  const { request } = useSession();
  const { pending, submit } = useSubmission();
  const [error, setError] = useState(null);
  async function update(status) {
    await submit(status, async (signal) => {
      setError(null);
      try {
        const data = await request(`/api/jobs/${encodeURIComponent(job.id)}`, {
          protected: true,
          method: 'PATCH',
          body: { status },
          signal,
        });
        if (!signal.aborted) onUpdated(data.job);
      } catch (cause) {
        if (!signal.aborted) setError(cause);
      }
    });
  }
  return (
    <article className="panel stack" data-job={job.id}>
      <h2>
        {job.kind === 'MAKEUP' ? 'Trang điểm' : 'Chụp ảnh'} · {job.bookingId}
      </h2>
      <p>
        {formatStudioDateTime(job.startAt)} – {formatStudioDateTime(job.endAt)}
      </p>
      <p>Địa điểm: {job.location}</p>
      <p role="status">
        Tiến độ: <strong>{statuses[job.status] ?? job.status}</strong>
      </p>
      <div className="actions">
        {job.status === 'ASSIGNED' && (
          <button
            className="button"
            type="button"
            disabled={!!pending}
            onClick={() => update('IN_PROGRESS')}
          >
            Bắt đầu công việc
          </button>
        )}
        {job.status !== 'DONE' && (
          <button
            className="button button-secondary"
            type="button"
            disabled={!!pending}
            onClick={() => update('DONE')}
          >
            Hoàn thành công việc
          </button>
        )}
        <Link className="text-link" to={`?bookingId=${encodeURIComponent(job.bookingId)}`}>
          Ảnh của {job.bookingId}
        </Link>
      </div>
      {pending && <Loading>Đang lưu tiến độ…</Loading>}
      <FormError>{error?.message}</FormError>
    </article>
  );
}

function Gallery({ bookingId }) {
  const gallery = useApiQuery(`/api/bookings/${encodeURIComponent(bookingId)}/previews`, {
    protected: true,
  });
  const media = useMediaRequest();
  const { pending, submit } = useSubmission();
  const input = useRef(null);
  const [fileError, setFileError] = useState('');
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState('');
  async function upload(event) {
    event.preventDefault();
    const file = input.current.files[0];
    const invalid = !file
      ? 'Vui lòng chọn ảnh.'
      : !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)
        ? 'Chỉ chấp nhận PNG, JPEG hoặc WebP.'
        : file.size === 0
          ? 'Ảnh không được rỗng.'
          : file.size > 5 * 1024 * 1024
            ? 'Ảnh không được lớn hơn 5 MiB.'
            : '';
    setFileError(invalid);
    setError(null);
    setNotice('');
    if (invalid) {
      input.current.focus();
      return;
    }
    await submit('upload', async (signal) => {
      const body = new FormData();
      body.append('file', file);
      try {
        const data = await media(`/api/bookings/${encodeURIComponent(bookingId)}/previews`, {
          body,
          signal,
        });
        if (signal.aborted) return;
        input.current.value = '';
        setNotice(`Đã tải lên ${data.preview.id}.`);
        gallery.retry();
      } catch (cause) {
        if (signal.aborted) return;
        setFileError(cause.fields?.file ?? (cause.status === 413 ? cause.message : ''));
        setError(cause);
      }
    });
  }
  return (
    <section className="panel stack" aria-labelledby="gallery-heading">
      <h2 id="gallery-heading">Ảnh của {bookingId}</h2>
      <Link className="text-link" to="/staff/jobs">
        Đóng thư viện
      </Link>
      <form className="stack" onSubmit={upload}>
        <div className="field">
          <label htmlFor="staff-file">Ảnh xem trước</label>
          <input
            ref={input}
            id="staff-file"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={!!pending}
            aria-invalid={!!fileError}
            aria-describedby={`file-help${fileError ? ' file-error' : ''}`}
            onChange={() => {
              setFileError('');
              setNotice('');
            }}
          />
          <p id="file-help">PNG, JPEG hoặc WebP, không rỗng, tối đa 5 MiB.</p>
          <FieldError id="file-error">{fileError}</FieldError>
        </div>
        <button className="button" type="submit" disabled={!!pending}>
          {pending ? 'Đang tải ảnh lên…' : 'Tải ảnh lên'}
        </button>
        <FormError>{error?.message}</FormError>
        <p role="status">{notice}</p>
      </form>
      {gallery.loading && <Loading>Đang tải thư viện…</Loading>}
      {gallery.error && <LoadError message={gallery.error.message} onRetry={gallery.retry} />}
      {gallery.data?.items.length === 0 && <p>Chưa có ảnh xem trước.</p>}
      <div className="staff-gallery">
        {gallery.data?.items.map((preview) => (
          <PrivateImage key={preview.id} preview={preview} />
        ))}
      </div>
    </section>
  );
}

export function StaffJobsPage() {
  const jobs = useApiQuery('/api/jobs', { protected: true });
  const [params] = useSearchParams();
  const bookingId = params.get('bookingId');
  return (
    <div className="stack staff-jobs">
      <h1>Công việc được giao</h1>
      <p>
        Lịch làm việc theo giờ Việt Nam. Chọn công việc để cập nhật tiến độ và tải ảnh của booking
        được phân công.
      </p>
      {jobs.loading && <Loading>Đang tải công việc…</Loading>}
      {jobs.error && <LoadError message={jobs.error.message} onRetry={jobs.retry} />}
      {jobs.data?.items.length === 0 && <p>Chưa có công việc được phân công.</p>}
      {jobs.data?.items.map((job) => (
        <JobCard
          key={job.id}
          job={job}
          onUpdated={(updated) =>
            jobs.setData({
              ...jobs.data,
              items: jobs.data.items.map((item) => (item.id === updated.id ? updated : item)),
            })
          }
        />
      ))}
      {bookingId &&
        jobs.data &&
        (jobs.data.items.some((job) => job.bookingId === bookingId) ? (
          <Gallery key={bookingId} bookingId={bookingId} />
        ) : (
          <FormError>Booking này không nằm trong công việc được phân công.</FormError>
        ))}
    </div>
  );
}
