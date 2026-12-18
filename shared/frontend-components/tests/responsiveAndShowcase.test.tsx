import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import * as publicExports from '../src';
import { ToastProvider } from '../src/components/feedback/Toast';
import { ShowcaseApp } from '../src/showcase/ShowcaseApp';

describe('Showcase Playground & Production Isolation', () => {
  it('excludes ShowcaseApp from the @hust-sso/ui public production export barrel', () => {
    expect('ShowcaseApp' in publicExports).toBe(false);
  });

  it('switches app identity previews and validates course code input in ShowcaseApp', async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider autoDismissMs={0}>
        <ShowcaseApp />
      </ToastProvider>,
    );

    expect(
      screen.getByText(/6\. Xem trước bản sắc hiện tại: Student Portal/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'E-Learning' }));
    expect(
      screen.getByText(/6\. Xem trước bản sắc hiện tại: E-Learning/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Digital Library' }));
    expect(
      screen.getByText(/6\. Xem trước bản sắc hiện tại: Digital Library/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'SSO Visualizer' }));
    expect(
      screen.getByText(/6\. Xem trước bản sắc hiện tại: SSO Visualizer/i),
    ).toBeInTheDocument();

    const courseInput = screen.getByLabelText(/Mã học phần tra cứu/i);
    await user.clear(courseInput);
    expect(
      screen.getByText('Vui lòng nhập mã học phần (ví dụ: IT4015).'),
    ).toBeInTheDocument();
  });
});
