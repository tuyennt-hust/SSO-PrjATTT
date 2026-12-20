import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { PublicEntry } from '../src/components/layout/PublicEntry';

it.each([
  ['student-portal', 'Cổng thông tin sinh viên'],
  ['elearning', 'Hệ thống học tập trực tuyến'],
  ['digital-library', 'Thư viện số'],
] as const)('keeps %s public until the visitor requests login', async (appId, title) => {
  const login = vi.fn();
  const user = userEvent.setup();
  const page = (pending: boolean) =>
    <PublicEntry appId={appId} pending={pending} onLogin={login} />;
  const { rerender } = render(page(true));
  expect(screen.getByRole('button', { name: /Đăng nhập/ })).toBeDisabled();
  rerender(page(false));
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(title);
  expect(screen.getAllByRole('link')).toHaveLength(2);
  expect(screen.queryByRole('table')).toBeNull();
  expect(screen.queryByRole('searchbox')).toBeNull();
  expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeEnabled();
  expect(screen.getAllByRole('article')).toHaveLength(3);
  expect(screen.queryByText(/SSO|Hướng dẫn sử dụng/)).toBeNull();
  expect(login).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: /Đăng nhập/ }));
  expect(login).toHaveBeenCalledOnce();
});
