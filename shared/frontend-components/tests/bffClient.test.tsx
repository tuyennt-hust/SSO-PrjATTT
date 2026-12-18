import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  bffPost,
  ForbiddenState,
  IdpUnavailableState,
  LocalLogoutAction,
  LoginAction,
  SessionExpiredState,
  SessionStatusBadge,
  setMemoryCsrfProof,
  SsoLogoutAction,
  useBffSession,
} from '../src';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

function BffHarness({ navigate }: { navigate: (url: string) => void }) {
  const {
    state,
    sessionStatus,
    session,
    error,
    login,
    localLogout,
    ssoLogout,
    reportHttpStatus,
  } = useBffSession({
    revalidateDebounceMs: 20,
    navigate,
  });

  return (
    <div>
      <div data-testid="bff-state">{state}</div>
      <SessionStatusBadge status={sessionStatus} />
      {session?.user ? <div data-testid="user-name">{session.user.displayName}</div> : null}
      <LoginAction onLogin={() => login('/grades')} />
      <LocalLogoutAction onLocalLogout={() => void localLogout()} />
      <SsoLogoutAction onSsoLogout={() => void ssoLogout()} />
      <button type="button" onClick={() => reportHttpStatus(401)}>
        Simulate 401
      </button>
      <button type="button" onClick={() => reportHttpStatus(503)}>
        Simulate 503
      </button>
      <button type="button" onClick={() => reportHttpStatus(403, 'Thiếu quyền TEACHER', 'TEACHER')}>
        Simulate 403
      </button>
      {state === 'expired' ? <SessionExpiredState onLogin={() => login()} /> : null}
      {state === 'idp_unavailable' ? <IdpUnavailableState onRetry={() => undefined} /> : null}
      {state === 'forbidden' ? (
        <ForbiddenState requiredRole={error?.requiredRole} />
      ) : null}
    </div>
  );
}

describe('Shared BFF Session & CSRF Client', () => {
  beforeEach(() => {
    setMemoryCsrfProof(null);
    document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches GET /api/session with credentials include and renders authenticated state', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      jsonResponse({
        authenticated: true,
        app: 'student-portal',
        user: {
          username: 'lab-student',
          displayName: 'Nguyễn Minh Hoàng (Giả lập)',
          role: 'STUDENT',
          roles: ['STUDENT'],
        },
        role: 'STUDENT',
        roles: ['STUDENT'],
        expiresAt: '2026-12-12T08:30:00Z',
        csrfToken: 'csrf-token-1',
        csrfHeaderName: 'X-CSRF-TOKEN',
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const navigate = vi.fn();

    render(<BffHarness navigate={navigate} />);

    await waitFor(() => {
      expect(screen.getByTestId('bff-state')).toHaveTextContent('authenticated');
    });
    expect(screen.getByTestId('user-name')).toHaveTextContent('Nguyễn Minh Hoàng (Giả lập)');
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/session',
      expect.objectContaining({
        method: 'GET',
        credentials: 'include',
      }),
    );

    await userEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    expect(navigate).toHaveBeenCalledWith('/login?returnTo=%2Fgrades');
  });

  it.each([
    [/^Đăng xuất ứng dụng$/, '/logout/local'],
    [/^Đăng xuất toàn hệ thống$/, '/logout/sso'],
  ])('submits a CSRF-protected navigation POST for %s', async (label, action) => {
    const fetchMock = vi.fn().mockResolvedValueOnce(jsonResponse({
      authenticated: true,
      user: { username: 'lab-student', displayName: 'Student Fixture', role: 'STUDENT', roles: ['STUDENT'] },
      role: 'STUDENT',
      roles: ['STUDENT'],
      csrfToken: 'fixture-csrf',
      csrfHeaderName: 'X-CSRF-TOKEN',
    }));
    vi.stubGlobal('fetch', fetchMock);
    const submit = vi.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(function (this: HTMLFormElement) {
      expect(this.getAttribute('action')).toBe(action);
      expect(this.method).toBe('post');
      expect(new FormData(this).get('_csrf')).toBe('fixture-csrf');
    });
    render(<BffHarness navigate={vi.fn()} />);
    await waitFor(() => expect(screen.getByTestId('bff-state')).toHaveTextContent('authenticated'));
    await userEvent.click(screen.getByRole('button', { name: label }));
    expect(submit).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('retries a POST once when 403 occurs by refreshing CSRF token from /api/session', async () => {
    setMemoryCsrfProof({ headerName: 'X-CSRF-TOKEN', token: 'stale-token' });

    const fetchMock = vi
      .fn()
      // First POST returns 403 due to rotated CSRF token
      .mockResolvedValueOnce(jsonResponse({ message: 'Invalid CSRF' }, 403))
      // Refresh GET /api/session returns fresh token
      .mockResolvedValueOnce(
        jsonResponse({
          authenticated: true,
          user: null,
          role: null,
          roles: [],
          expiresAt: null,
          csrfToken: 'fresh-token',
          csrfHeaderName: 'X-CSRF-TOKEN',
        }),
      )
      // Retried POST succeeds
      .mockResolvedValueOnce(jsonResponse({ status: 'logged_out' }));

    vi.stubGlobal('fetch', fetchMock);

    const result = await bffPost<{ status: string }>('/logout/local');
    expect(result).toEqual({ status: 'logged_out' });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect((fetchMock.mock.calls[0][1].headers as Headers).get('X-CSRF-TOKEN')).toBe('stale-token');
    expect(fetchMock.mock.calls[1][0]).toBe('/api/session');
    expect((fetchMock.mock.calls[2][1].headers as Headers).get('X-CSRF-TOKEN')).toBe('fresh-token');
  });

  it('maps 401/503/403 HTTP status transitions and re-validates on window focus', async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          authenticated: true,
          user: {
            username: 'lab-student',
            displayName: 'Student Fixture',
            role: 'STUDENT',
            roles: ['STUDENT'],
          },
          role: 'STUDENT',
          roles: ['STUDENT'],
          expiresAt: null,
          csrfToken: 't1',
          csrfHeaderName: 'X-CSRF-TOKEN',
        }),
      )
      // Focus re-validation detects cross-RP SLO (authenticated -> false)
      .mockResolvedValueOnce(
        jsonResponse({
          authenticated: false,
          user: null,
          role: null,
          roles: [],
          expiresAt: null,
          csrfToken: 't2',
          csrfHeaderName: 'X-CSRF-TOKEN',
        }),
      );
    vi.stubGlobal('fetch', fetchMock);

    render(<BffHarness navigate={vi.fn()} />);
    await waitFor(() => {
      expect(screen.getByTestId('bff-state')).toHaveTextContent('authenticated');
    });

    await act(async () => {
      window.dispatchEvent(new Event('focus'));
      await new Promise((r) => setTimeout(r, 40));
    });

    await waitFor(() => {
      expect(screen.getByTestId('bff-state')).toHaveTextContent('expired');
    });
    expect(screen.getByText('Phiên làm việc đã hết hạn')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Simulate 503' }));
    expect(screen.getByTestId('bff-state')).toHaveTextContent('idp_unavailable');
    expect(screen.getByText(/Không thể kết nối Identity Provider/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Simulate 403' }));
    expect(screen.getByTestId('bff-state')).toHaveTextContent('forbidden');
    expect(screen.getByText(/yêu cầu vai trò TEACHER/i)).toBeInTheDocument();
  });
});
