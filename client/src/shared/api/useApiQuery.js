import { useEffect, useState } from 'react';
import { useSession } from '../session/SessionProvider.jsx';

export function useApiQuery(path, { protected: requiresSession = false } = {}) {
  const { request } = useSession();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!path) return;

    const controller = new AbortController();
    const { signal } = controller;
    const query = { path, attempt, request, requiresSession };
    request(path, { protected: requiresSession, signal }).then(
      (data) => {
        if (!signal.aborted) setResult({ ...query, data });
      },
      (error) => {
        if (!signal.aborted) setResult({ ...query, error });
      },
    );

    return () => controller.abort();
  }, [path, attempt, request, requiresSession]);

  const current =
    result &&
    result.path === path &&
    result.attempt === attempt &&
    result.request === request &&
    result.requiresSession === requiresSession
      ? result
      : null;

  return {
    loading: Boolean(path) && !current,
    data: current?.data,
    error: current?.error,
    retry: () => setAttempt((value) => value + 1),
    setData: (data) => setResult({ path, attempt, request, requiresSession, data }),
  };
}
