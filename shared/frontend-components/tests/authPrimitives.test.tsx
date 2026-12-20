import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  ForbiddenState,
  IdpUnavailableState,
  LocalLogoutAction,
  LoginAction,
  RoleBadge,
  SessionExpiredState,
  SessionStatusBadge,
  SignedInUserSummary,
  SsoLogoutAction,
  SYNTHETIC_USERS,
} from '../src';

describe('Auth UI Primitives — Props/Callbacks Only & Zero Password Forms', () => {
  it('renders non-color-only status labels for active, inactive, unknown, and expired sessions', () => {
    render(
      <div>
        <SessionStatusBadge status="active" />
        <SessionStatusBadge status="inactive" />
        <SessionStatusBadge status="unknown" />
        <SessionStatusBadge status="expired" />
      </div>,
    );

    expect(screen.getByText('Đã đăng nhập')).toBeInTheDocument();
    expect(screen.getByText('Chưa đăng nhập')).toBeInTheDocument();
    expect(screen.getByText('Không rõ trạng thái')).toBeInTheDocument();
    expect(screen.getByText('Phiên đã hết hạn')).toBeInTheDocument();
  });

  it('renders RoleBadge for STUDENT, TEACHER, and ADMIN', () => {
    render(
      <div>
        <RoleBadge userRole="STUDENT" />
        <RoleBadge userRole="TEACHER" />
        <RoleBadge userRole="ADMIN" />
      </div>,
    );

    expect(screen.getByText('STUDENT · Sinh viên')).toBeInTheDocument();
    expect(screen.getByText('TEACHER · Giảng viên')).toBeInTheDocument();
    expect(screen.getByText('ADMIN · Quản trị lab')).toBeInTheDocument();
  });

  it('invokes LoginAction, LocalLogoutAction, and SsoLogoutAction callbacks without rendering password inputs', async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn();
    const onLocalLogout = vi.fn();
    const onSsoLogout = vi.fn();
    const fixture = SYNTHETIC_USERS.STUDENT;

    const { container } = render(
      <SignedInUserSummary
        displayName={fixture.displayName}
        username={fixture.username}
        userRole={fixture.role}
        actions={
          <>
            <LoginAction onLogin={onLogin} />
            <LocalLogoutAction onLocalLogout={onLocalLogout} />
            <SsoLogoutAction onSsoLogout={onSsoLogout} />
          </>
        }
      />,
    );

    expect(screen.queryByText('Đã đăng nhập')).toBeNull();
    expect(screen.getByText(fixture.displayName)).toBeInTheDocument();
    expect(screen.getByText(fixture.username)).toBeInTheDocument();
    expect(screen.getByText('STUDENT · Sinh viên')).toBeInTheDocument();
    expect(container.querySelector('input[type="password"]')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    await user.click(screen.getByRole('button', { name: 'Đăng xuất ứng dụng' }));
    await user.click(screen.getByRole('button', { name: 'Đăng xuất toàn hệ thống' }));

    expect(onLogin).toHaveBeenCalledTimes(1);
    expect(onLocalLogout).toHaveBeenCalledTimes(1);
    expect(onSsoLogout).toHaveBeenCalledTimes(1);
  });

  it('renders SessionExpiredState, IdpUnavailableState, and ForbiddenState with recovery callbacks', async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn();
    const onRetry = vi.fn();
    const onBack = vi.fn();

    render(
      <div>
        <SessionExpiredState onLogin={onLogin} />
        <IdpUnavailableState onRetry={onRetry} />
        <ForbiddenState requiredRole="ADMIN" onBack={onBack} />
      </div>,
    );

    await user.click(screen.getByRole('button', { name: 'Đăng nhập lại qua SSO' }));
    await user.click(screen.getByRole('button', { name: 'Thử kết nối lại' }));
    await user.click(screen.getByRole('button', { name: 'Quay lại khu vực được phép' }));

    expect(onLogin).toHaveBeenCalledTimes(1);
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
