import { useCallback, useEffect, useRef, useState } from 'react';
import type { SessionStatusValue } from '../fixtures/academicFixtures';
import {
  BffHttpError,
  bffPost,
  fetchBffSession,
  setMemoryCsrfProof,
} from './bffClient';
import {
  SESSION_STATE_TO_BADGE,
  type BffLogoutResponse,
  type BffSessionResponse,
  type BffSessionState,
} from './types';

export interface BffSessionErrorInfo {
  status?: number;
  message: string;
  requiredRole?: string;
}

export interface UseBffSessionOptions {
  sessionEndpoint?: string;
  revalidateDebounceMs?: number;
  navigate?: (url: string) => void;
}

export interface UseBffSessionResult {
  state: BffSessionState;
  sessionStatus: SessionStatusValue;
  session: BffSessionResponse | null;
  error: BffSessionErrorInfo | null;
  isBusy: boolean;
  refreshSession: () => Promise<BffSessionResponse | null>;
  reportHttpStatus: (
    status: number,
    message?: string,
    requiredRole?: string,
  ) => void;
  login: (returnPath?: string) => void;
  localLogout: () => Promise<void>;
  ssoLogout: () => Promise<void>;
}

const defaultNavigate = (url: string) => {
  window.location.assign(url);
};

export function useBffSession(
  options: UseBffSessionOptions = {},
): UseBffSessionResult {
  const {
    sessionEndpoint = '/api/session',
    revalidateDebounceMs = 300,
    navigate = defaultNavigate,
  } = options;

  const [state, setState] = useState<BffSessionState>('loading');
  const [session, setSession] = useState<BffSessionResponse | null>(null);
  const [error, setError] = useState<BffSessionErrorInfo | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const wasAuthenticatedRef = useRef(false);
  const debounceTimerRef = useRef<number | null>(null);

  const applyHttpError = useCallback(
    (status: number, message?: string, requiredRole?: string) => {
      if (status === 401) {
        setSession(null);
        setMemoryCsrfProof(null);
        if (wasAuthenticatedRef.current) {
          setState('expired');
          setError({
            status: 401,
            message:
              message ??
              'Phiên làm việc đã hết hạn hoặc bị hủy qua Single Logout.',
          });
        } else {
          setState('unauthenticated');
          setError(null);
        }
        return;
      }
      if (status === 403) {
        setState('forbidden');
        setError({
          status: 403,
          message:
            message ??
            'Vai trò hiện tại không đủ quyền truy cập tài nguyên yêu cầu.',
          requiredRole,
        });
        return;
      }
      if (status === 502 || status === 503 || status === 504) {
        setState('idp_unavailable');
        setError({
          status,
          message:
            message ??
            'Dịch vụ định danh (IdP) hoặc BFF tạm thời không khả dụng.',
        });
        return;
      }
      setError({
        status,
        message: message ?? `Lỗi HTTP ${status}`,
      });
    },
    [],
  );

  const refreshSession = useCallback(async (): Promise<BffSessionResponse | null> => {
    try {
      const data = await fetchBffSession(sessionEndpoint);
      setSession(data);
      setError(null);
      if (data.authenticated && data.user) {
        wasAuthenticatedRef.current = true;
        setState('authenticated');
      } else {
        if (wasAuthenticatedRef.current) {
          wasAuthenticatedRef.current = false;
          setState('expired');
          setError({
            status: 401,
            message:
              'Phiên ứng dụng đã kết thúc (có thể do hết hạn hoặc Single Logout từ ứng dụng khác).',
          });
        } else {
          setState('unauthenticated');
        }
      }
      return data;
    } catch (err) {
      if (err instanceof BffHttpError) {
        applyHttpError(err.status, err.message, err.requiredRole);
      } else {
        setState('idp_unavailable');
        setError({
          status: 503,
          message:
            err instanceof Error
              ? err.message
              : 'Không thể kết nối tới BFF.',
        });
      }
      return null;
    }
  }, [applyHttpError, sessionEndpoint]);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    const scheduleRevalidate = () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = window.setTimeout(() => {
        void refreshSession();
      }, revalidateDebounceMs);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        scheduleRevalidate();
      }
    };

    window.addEventListener('focus', scheduleRevalidate);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('focus', scheduleRevalidate);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, [refreshSession, revalidateDebounceMs]);

  const login = useCallback(
    (returnPath?: string) => {
      const safeReturn =
        returnPath && returnPath.startsWith('/') && !returnPath.startsWith('//')
          ? `?returnTo=${encodeURIComponent(returnPath)}`
          : '';
      navigate(`/login${safeReturn}`);
    },
    [navigate],
  );

  const localLogout = useCallback(async () => {
    setIsBusy(true);
    try {
      await bffPost<BffLogoutResponse>('/logout/local', undefined, {
        sessionEndpoint,
      });
      wasAuthenticatedRef.current = false;
      setSession(null);
      setError(null);
      setState('unauthenticated');
      await refreshSession();
    } catch (err) {
      if (err instanceof BffHttpError) {
        applyHttpError(err.status, err.message, err.requiredRole);
      } else {
        setError({
          message:
            err instanceof Error
              ? err.message
              : 'Đăng xuất cục bộ thất bại.',
        });
      }
    } finally {
      setIsBusy(false);
    }
  }, [applyHttpError, refreshSession, sessionEndpoint]);

  const ssoLogout = useCallback(async () => {
    setIsBusy(true);
    try {
      const res = await bffPost<BffLogoutResponse>('/logout/sso', undefined, {
        sessionEndpoint,
      });
      wasAuthenticatedRef.current = false;
      setSession(null);
      setMemoryCsrfProof(null);
      setState('unauthenticated');
      if (res?.redirectUrl) {
        navigate(res.redirectUrl);
      }
    } catch (err) {
      if (err instanceof BffHttpError) {
        applyHttpError(err.status, err.message, err.requiredRole);
      } else {
        setError({
          message:
            err instanceof Error
              ? err.message
              : 'Đăng xuất SSO thất bại.',
        });
      }
    } finally {
      setIsBusy(false);
    }
  }, [applyHttpError, navigate, sessionEndpoint]);

  return {
    state,
    sessionStatus: SESSION_STATE_TO_BADGE[state],
    session,
    error,
    isBusy,
    refreshSession,
    reportHttpStatus: applyHttpError,
    login,
    localLogout,
    ssoLogout,
  };
}
