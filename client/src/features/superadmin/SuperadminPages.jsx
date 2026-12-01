import { useState } from 'react';
import { FormError, FieldError, LoadError, Loading } from '../../shared/Feedback.jsx';
import { useApiQuery } from '../../shared/api/useApiQuery.js';
import { useSubmission } from '../../shared/forms/useSubmission.js';
import { useSession } from '../../shared/session/SessionProvider.jsx';
import './superadmin.css';

function AdminAccountList({ query }) {
  if (query.loading) return <Loading>Đang tải tài khoản Admin…</Loading>;
  if (query.error) {
    return (
      <LoadError
        error={query.error}
        message="Không tải được tài khoản Admin."
        onRetry={query.retry}
      />
    );
  }

  const items = query.data?.items ?? [];
  return (
    <section className="panel stack" aria-labelledby="admin-account-list-title">
      <h2 id="admin-account-list-title">Tài khoản Admin</h2>
      {items.length === 0 ? (
        <p className="muted">Chưa có tài khoản Admin.</p>
      ) : (
        <ul className="superadmin-account-list">
          {items.map((account) => (
            <li key={account.id}>
              <strong>{account.name}</strong>
              <span>{account.email}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function CreateAdminForm({ query }) {
  const { request } = useSession();
  const { pending, submit } = useSubmission();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [created, setCreated] = useState(null);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: '' }));
    setError('');
    setCreated(null);
  }

  async function createAccount(event) {
    event.preventDefault();
    await submit('create', async (signal) => {
      setError('');
      setFieldErrors({});
      setCreated(null);
      try {
        const result = await request('/api/admin-accounts', {
          protected: true,
          method: 'POST',
          body: form,
          signal,
        });
        setCreated(result.user);
        setForm({ name: '', email: '', password: '' });
        query.retry();
      } catch (requestError) {
        setError(requestError.message);
        setFieldErrors(requestError.fields ?? {});
      }
    });
  }

  return (
    <section className="panel stack" aria-labelledby="create-admin-title">
      <h2 id="create-admin-title">Tạo tài khoản Admin</h2>
      <p className="muted">Tài khoản mới có thể đăng nhập ngay sau khi tạo.</p>
      <form className="stack" onSubmit={createAccount} noValidate>
        <div className="field">
          <label htmlFor="admin-name">Tên Admin</label>
          <input
            id="admin-name"
            autoComplete="name"
            maxLength={80}
            required
            value={form.name}
            onChange={(event) => update('name', event.target.value)}
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={fieldErrors.name ? 'admin-name-error' : undefined}
          />
          <FieldError id="admin-name-error">{fieldErrors.name}</FieldError>
        </div>
        <div className="field">
          <label htmlFor="admin-email">Email</label>
          <input
            id="admin-email"
            type="email"
            autoComplete="email"
            maxLength={254}
            required
            value={form.email}
            onChange={(event) => update('email', event.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'admin-email-error' : undefined}
          />
          <FieldError id="admin-email-error">{fieldErrors.email}</FieldError>
        </div>
        <div className="field">
          <label htmlFor="admin-password">Mật khẩu</label>
          <input
            id="admin-password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            required
            value={form.password}
            onChange={(event) => update('password', event.target.value)}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={
              fieldErrors.password
                ? 'admin-password-help admin-password-error'
                : 'admin-password-help'
            }
          />
          <small id="admin-password-help" className="muted">
            Từ 8 đến 128 ký tự.
          </small>
          <FieldError id="admin-password-error">{fieldErrors.password}</FieldError>
        </div>
        <FormError>{error}</FormError>
        {created && (
          <p className="notice" role="status">
            Đã tạo tài khoản {created.name} ({created.email}). Hãy đăng xuất để kiểm tra đăng nhập
            tài khoản mới.
          </p>
        )}
        <button className="button" type="submit" disabled={Boolean(pending)}>
          {pending ? 'Đang tạo…' : 'Tạo tài khoản Admin'}
        </button>
      </form>
    </section>
  );
}

export function SuperadminAccountsPage() {
  const query = useApiQuery('/api/admin-accounts', { protected: true });

  return (
    <div className="stack">
      <header className="page-heading">
        <p className="eyebrow">Quản trị hệ thống</p>
        <h1>Tài khoản Admin</h1>
        <p>Tạo và xem các tài khoản có quyền điều hành GradStudio.</p>
      </header>
      <CreateAdminForm query={query} />
      <AdminAccountList query={query} />
    </div>
  );
}

function SettingsForm({ initialSettings }) {
  const { request } = useSession();
  const { pending, submit } = useSubmission();
  const [settings, setSettings] = useState(initialSettings);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  function update(field, value) {
    setSettings((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: '' }));
    setError('');
    setMessage('');
  }

  async function saveSettings(event) {
    event.preventDefault();
    await submit('save', async (signal) => {
      setError('');
      setFieldErrors({});
      setMessage('');
      try {
        const result = await request('/api/settings', {
          protected: true,
          method: 'PUT',
          body: { ...settings, reminderLeadHours: Number(settings.reminderLeadHours) },
          signal,
        });
        setSettings(result.settings);
        setMessage('Đã lưu giờ hoạt động và thời gian nhắc lịch.');
      } catch (requestError) {
        setError(requestError.message);
        setFieldErrors(requestError.fields ?? {});
      }
    });
  }

  return (
    <form className="panel stack" onSubmit={saveSettings} noValidate>
      <h2>Giờ hoạt động và nhắc lịch</h2>
      <p className="muted">Thay đổi áp dụng cho các lần kiểm tra lịch và nhắc lịch mới.</p>
      <div className="superadmin-settings-grid">
        <div className="field">
          <label htmlFor="opening-time">Giờ mở cửa</label>
          <input
            id="opening-time"
            type="time"
            required
            value={settings.openingTime}
            onChange={(event) => update('openingTime', event.target.value)}
            aria-invalid={Boolean(fieldErrors.openingTime)}
            aria-describedby={fieldErrors.openingTime ? 'opening-error' : undefined}
          />
          <FieldError id="opening-error">{fieldErrors.openingTime}</FieldError>
        </div>
        <div className="field">
          <label htmlFor="closing-time">Giờ đóng cửa</label>
          <input
            id="closing-time"
            type="time"
            required
            value={settings.closingTime}
            onChange={(event) => update('closingTime', event.target.value)}
            aria-invalid={Boolean(fieldErrors.closingTime)}
            aria-describedby={fieldErrors.closingTime ? 'closing-error' : undefined}
          />
          <FieldError id="closing-error">{fieldErrors.closingTime}</FieldError>
        </div>
        <div className="field">
          <label htmlFor="reminder-hours">Nhắc lịch trước (giờ)</label>
          <input
            id="reminder-hours"
            type="number"
            min={1}
            max={168}
            step={1}
            required
            value={settings.reminderLeadHours}
            onChange={(event) => update('reminderLeadHours', event.target.value)}
            aria-invalid={Boolean(fieldErrors.reminderLeadHours)}
            aria-describedby={
              fieldErrors.reminderLeadHours ? 'reminder-help reminder-error' : 'reminder-help'
            }
          />
          <small id="reminder-help" className="muted">
            Từ 1 đến 168 giờ trước lịch hẹn.
          </small>
          <FieldError id="reminder-error">{fieldErrors.reminderLeadHours}</FieldError>
        </div>
      </div>
      <FormError>{error}</FormError>
      {message && (
        <p className="notice" role="status">
          {message}
        </p>
      )}
      <button className="button" type="submit" disabled={Boolean(pending)}>
        {pending ? 'Đang lưu…' : 'Lưu cài đặt'}
      </button>
    </form>
  );
}

export function SuperadminSettingsPage() {
  const query = useApiQuery('/api/settings', { protected: true });

  if (query.loading) return <Loading>Đang tải cài đặt studio…</Loading>;
  if (query.error) {
    return (
      <LoadError
        error={query.error}
        message="Không tải được cài đặt studio."
        onRetry={query.retry}
      />
    );
  }

  return (
    <div className="stack">
      <header className="page-heading">
        <p className="eyebrow">Quản trị hệ thống</p>
        <h1>Cài đặt studio</h1>
        <p>Điều chỉnh khung giờ nhận lịch và thời điểm tạo nhắc lịch cho các booking mới.</p>
      </header>
      <SettingsForm
        key={JSON.stringify(query.data.settings)}
        initialSettings={query.data.settings}
      />
    </div>
  );
}
