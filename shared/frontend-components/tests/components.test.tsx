import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  AppShell,
  Button,
  Checkbox,
  ConfirmationDialog,
  Dialog,
  EmptyState,
  ErrorState,
  FormField,
  Input,
  LoadingState,
  SearchInput,
  Select,
  Table,
  ToastProvider,
  useToast,
} from '../src';

function SearchHarness() {
  const [query, setQuery] = useState('IT4015');
  return (
    <SearchInput
      aria-label="Tìm học phần"
      value={query}
      onValueChange={setQuery}
    />
  );
}

function DialogHarness({ onConfirm }: { onConfirm: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <Button onClick={() => setOpen(true)}>Mở xác nhận</Button>
      <ConfirmationDialog
        open={open}
        onCancel={() => setOpen(false)}
        onConfirm={() => {
          onConfirm();
          setOpen(false);
        }}
        title="Xác nhận đăng xuất"
        description="Hành động này chỉ gọi callback mô phỏng."
        confirmLabel="Đồng ý"
        cancelLabel="Đóng"
      />
    </div>
  );
}

function ToastHarness() {
  const { pushToast } = useToast();
  return (
    <Button
      onClick={() =>
        pushToast({
          tone: 'success',
          title: 'Đã lưu cấu hình',
          description: 'Kiểm tra thành công.',
        })
      }
    >
      Hiện thông báo
    </Button>
  );
}

describe('Shared UI Components — Interactions & Accessibility Semantics', () => {
  it('links FormField label, hint, and error to Input via aria-describedby and aria-invalid', () => {
    render(
      <FormField
        label="Mã học phần"
        required
        hint="Nhập mã dạng IT4015"
        error="Mã học phần không hợp lệ"
      >
        <Input placeholder="IT4015" />
      </FormField>,
    );

    const input = screen.getByLabelText(/Mã học phần/i);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('required');
    expect(input).toHaveAccessibleDescription(/Nhập mã dạng IT4015.*Mã học phần không hợp lệ/);
    expect(screen.getByRole('alert')).toHaveTextContent('Mã học phần không hợp lệ');
  });

  it('clears SearchInput value when clear button is clicked', async () => {
    const user = userEvent.setup();
    render(<SearchHarness />);

    const input = screen.getByRole('searchbox', { name: 'Tìm học phần' });
    expect(input).toHaveValue('IT4015');

    await user.click(screen.getByRole('button', { name: 'Xóa từ khóa tìm kiếm' }));
    expect(input).toHaveValue('');
  });

  it('renders Select options and Checkbox state changes', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onCheck = vi.fn();

    render(
      <div>
        <Select
          aria-label="Khoa viện"
          defaultValue="soict"
          onChange={(e) => onSelect(e.target.value)}
          options={[
            { value: 'soict', label: 'SoICT' },
            { value: 'sofl', label: 'SOFL' },
          ]}
        />
        <Checkbox label="Đồng ý dữ liệu giả lập" onChange={(e) => onCheck(e.target.checked)} />
      </div>,
    );

    await user.selectOptions(screen.getByLabelText('Khoa viện'), 'sofl');
    expect(onSelect).toHaveBeenCalledWith('sofl');

    await user.click(screen.getByRole('checkbox', { name: 'Đồng ý dữ liệu giả lập' }));
    expect(onCheck).toHaveBeenCalledWith(true);
  });

  it('opens ConfirmationDialog, supports Escape key, confirms callback, and restores focus', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<DialogHarness onConfirm={onConfirm} />);

    const trigger = screen.getByRole('button', { name: 'Mở xác nhận' });
    await user.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Xác nhận đăng xuất' });
    expect(dialog).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    await user.click(trigger);
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Đồng ý' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('pushes and dismisses Toast notifications', async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider autoDismissMs={0}>
        <ToastHarness />
      </ToastProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Hiện thông báo' }));
    expect(screen.getByText('Đã lưu cấu hình')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Đóng thông báo Đã lưu cấu hình' }));
    expect(screen.queryByText('Đã lưu cấu hình')).not.toBeInTheDocument();
  });

  it('renders AppShell disclaimer, navigation, mobile drawer, and state primitives', async () => {
    const user = userEvent.setup();
    const onSelectNav = vi.fn();

    render(
      <AppShell
        appId="student-portal"
        activeNavId="overview"
        onSelectNav={onSelectNav}
        sidebarFooter={<select aria-label="Kỳ học"><option>Học kỳ 1</option></select>}
      >
        <Table
          caption="Bảng mẫu"
          rows={[]}
          getRowKey={(_, i) => String(i)}
          columns={[{ key: 'a', header: 'Cột A', render: () => null }]}
          emptyMessage="Chưa có dữ liệu"
        />
        <LoadingState title="Đang tải" />
        <EmptyState title="Trống" />
        <ErrorState title="Lỗi mẫu" description="Mô tả lỗi" />
        <Dialog open={false} onClose={() => {}} title="Hidden">
          Hidden
        </Dialog>
      </AppShell>,
    );

    expect(screen.getByText('HUST SSO Lab')).toBeInTheDocument();
    expect(screen.queryByText('RP-01')).not.toBeInTheDocument();
    expect(screen.queryByText('https://student.hust-sso.test')).not.toBeInTheDocument();
    expect(screen.getByText('Chưa có dữ liệu')).toBeInTheDocument();

    const menuTrigger = screen.getByRole('button', { name: 'Mở menu điều hướng' });
    await user.click(menuTrigger);
    const mobileDialog = screen.getByRole('dialog', { name: 'Menu điều hướng di động' });
    const closeButton = within(mobileDialog).getByRole('button', { name: 'Đóng menu điều hướng' });
    expect(closeButton).toHaveFocus();
    await user.tab({ shift: true });
    expect(within(mobileDialog).getByRole('combobox', { name: 'Kỳ học' })).toHaveFocus();
    await user.tab();
    expect(closeButton).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(menuTrigger).toHaveFocus();
    await user.click(menuTrigger);
    const reopenedDialog = screen.getByRole('dialog', { name: 'Menu điều hướng di động' });
    await user.click(within(reopenedDialog).getByRole('button', { name: 'Kết quả học tập' }));
    expect(onSelectNav).toHaveBeenCalledWith(
      'grades',
      expect.objectContaining({ id: 'grades' }),
    );
  });
});
