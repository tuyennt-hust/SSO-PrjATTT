import { Power } from 'lucide-react';
import { Button, type ButtonSize, type ButtonVariant } from '../inputs/Button';

export interface SsoLogoutActionProps {
  label?: string;
  onSsoLogout: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

export function SsoLogoutAction({
  label = 'Đăng xuất toàn hệ thống (SSO)',
  onSsoLogout,
  loading = false,
  disabled = false,
  variant = 'danger',
  size = 'sm',
  className = '',
}: SsoLogoutActionProps) {
  return (
    <Button
      variant={variant}
      size={size}
      loading={loading}
      disabled={disabled}
      onClick={onSsoLogout}
      icon={<Power size={15} strokeWidth={1.75} aria-hidden="true" />}
      className={className}
    >
      {label}
    </Button>
  );
}
