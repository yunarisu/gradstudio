import { useState } from 'react';
import { useSession } from '../../shared/session/SessionProvider.jsx';
import { FieldError, FormError } from '../../shared/Feedback.jsx';
import { getFieldErrors } from '../../shared/forms/validation.js';
import { useSubmission } from '../../shared/forms/useSubmission.js';
import './auth.css';

const loginFields = { email: 'email', password: 'password' };
const validEmail = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

export function SignInPage() {
  const { request, signIn, sessionExpired } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const { pending, submit } = useSubmission();

  function handleSubmit(event) {
    event.preventDefault();
    if (pending) return;

    const trimmedEmail = email.trim();
    const nextErrors = {};
    if (trimmedEmail.length > 254 || !validEmail.test(trimmedEmail)) {
      nextErrors.email = 'Nhập địa chỉ email hợp lệ (tối đa 254 ký tự).';
    }
    if (password.length < 1 || password.length > 128) {
      nextErrors.password = 'Nhập mật khẩu từ 1 đến 128 ký tự.';
    }
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length) return;

    void submit('login', async (signal) => {
      try {
        const session = await request('/api/auth/login', {
          method: 'POST',
          body: { email: trimmedEmail, password },
          signal,
        });
        if (!signal.aborted) signIn(session);
      } catch (error) {
        if (signal.aborted) return;
        const fields = getFieldErrors(error, loginFields);
        setErrors(fields);
        if (error.code === 'INVALID_CREDENTIALS') {
          setFormError('Email hoặc mật khẩu không đúng.');
        } else if (!Object.keys(fields).length) {
          setFormError('Chưa đăng nhập được. Vui lòng thử lại.');
        }
      }
    });
  }

  return (
    <section className="sign-in" aria-labelledby="sign-in-title">
      <div className="page-heading">
        <h1 id="sign-in-title">Đăng nhập</h1>
        <p className="muted">Đăng nhập vào tài khoản GradStudio của bạn.</p>
        {sessionExpired && (
          <p className="notice" role="status">
            Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.
          </p>
        )}
      </div>
      <form className="panel stack" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'email-error' : undefined}
            readOnly={Boolean(pending)}
          />
          <FieldError id="email-error">{errors.email}</FieldError>
        </div>
        <div className="field">
          <label htmlFor="password">Mật khẩu</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'password-error' : undefined}
            readOnly={Boolean(pending)}
          />
          <FieldError id="password-error">{errors.password}</FieldError>
        </div>
        <FormError>{formError}</FormError>
        <div className="actions">
          <button className="button" type="submit" disabled={Boolean(pending)}>
            {pending ? 'Đang đăng nhập…' : 'Đăng nhập'}
          </button>
        </div>
      </form>
    </section>
  );
}
