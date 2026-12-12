import { LogOut } from 'lucide-react';
import { Button, type ButtonSize, type ButtonVariant } from '../inputs/Button';

export interface LocalLogoutActionProps {
  label?: string;
  onLocalLogout: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

export function LocalLogoutAction({
  label = 'Đăng xuất ứng dụng (Local)',
  onLocalLogout,
  loading = false,
  disabled = false,
  variant = 'secondary',
  size = 'sm',
  className = '',
}: LocalLogoutActionProps) {
  return (
    <Button
      variant={variant}
      size={size}
      loading={loading}
      disabled={disabled}
      onClick={onLocalLogout}
      icon={<LogOut size={15} strokeWidth={1.75} aria-hidden="true" />}
      className={className}
    >
      {label}
    </Button>
  );
}
