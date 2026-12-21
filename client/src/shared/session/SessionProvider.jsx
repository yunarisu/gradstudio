import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { ApiError, requestJson } from '../api/request.js';

const storageKey = 'gradstudio.session';
const SessionContext = createContext(null);

export const roleLabels = {
  customer: 'Khách hàng',
  admin: 'Quản trị viên',
  staff: 'Nhân viên',
  superadmin: 'Quản trị hệ thống',
};

function validSession(value) {
  return (
    typeof value?.token === 'string' &&
    value.token.trim().length > 0 &&
    typeof value.user?.id === 'string' &&
    typeof value.user.name === 'string' &&
    typeof value.user.email === 'string' &&
    Object.hasOwn(roleLabels, value.user.role)
  );
}

function restoreSession() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(storageKey));
    return validSession(stored) ? stored : null;
  } catch {
    return null;
  }
}

export function SessionProvider({ children }) {
  const [session, setSession] = useState(restoreSession);
  const [sessionExpired, setSessionExpired] = useState(false);
  const activeSession = useRef(session);

  const clearSession = useCallback((expired = false) => {
    activeSession.current = null;
    setSession(null);
    setSessionExpired(expired);
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      // Browsers that block storage can still use the in-memory session.
    }
  }, []);

  function signIn({ user, token }) {
    const next = { user, token };
    if (!validSession(next)) {
      throw new ApiError(200, {
        code: 'INVALID_RESPONSE',
        message: 'Studio trả về thông tin đăng nhập không hợp lệ.',
      });
    }

    activeSession.current = next;
    setSession(next);
    setSessionExpired(false);
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // The session remains available until the page reloads.
    }
  }

  const request = useCallback(
    async (path, { protected: requiresSession = false, ...options } = {}) => {
      if (!requiresSession) return requestJson(path, options);
      if (!session || activeSession.current !== session) {
        throw new ApiError(401, { code: 'UNAUTHENTICATED', message: 'Vui lòng đăng nhập.' });
      }

      try {
        return await requestJson(path, { ...options, token: session.token });
      } catch (error) {
        if (error.status === 401 && !options.signal?.aborted && activeSession.current === session) {
          clearSession(true);
        }
        throw error;
      }
    },
    [session, clearSession],
  );

  return (
    <SessionContext.Provider
      value={{
        user: session?.user ?? null,
        token: session?.token ?? null,
        signIn,
        signOut: () => clearSession(),
        expireSession: () => clearSession(true),
        sessionExpired,
        request,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  return useContext(SessionContext);
}
