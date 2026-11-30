export function Loading({ children = 'Đang tải…' }) {
  return (
    <p className="loading muted" role="status">
      <span className="loading-indicator" aria-hidden="true" />
      {children}
    </p>
  );
}

export function LoadError({ error, message, onRetry }) {
  return (
    <div className="notice notice-error load-error">
      <p role="alert">{error?.status === 403 ? 'Bạn không có quyền xem nội dung này.' : message}</p>
      <button className="button button-secondary" type="button" onClick={onRetry}>
        Thử lại
      </button>
    </div>
  );
}

export function FormError({ children }) {
  return children ? (
    <p className="notice notice-error" role="alert">
      {children}
    </p>
  ) : null;
}

export function FieldError({ id, children }) {
  return children ? (
    <p className="field-error" id={id}>
      {children}
    </p>
  ) : null;
}
