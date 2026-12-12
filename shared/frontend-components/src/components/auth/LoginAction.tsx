import { LogIn } from 'lucide-react';
import { Button, type ButtonSize, type ButtonVariant } from '../inputs/Button';

export interface LoginActionProps {
  label?: string;
  onLogin?: () => void;
  href?: string;
  loading?: boolean;
  disabled?: boolean;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

/**
 * OIDC BFF top-level initiation trigger only.
 * Never renders a password input form in the RP SPA.
 */
export function LoginAction({
  label = 'Đăng nhập qua SSO (IdP)',
  onLogin,
  href,
  loading = false,
  disabled = false,
  variant = 'primary',
  size = 'md',
  className = '',
}: LoginActionProps) {
  if (href && !onLogin && !disabled) {
    return (
      <a
        href={href}
        className={`hust-btn hust-btn--${variant} hust-btn--${size} ${className}`.trim()}
      >
        <LogIn size={16} strokeWidth={1.75} aria-hidden="true" />
        <span>{label}</span>
      </a>
    );
  }

  return (
    <Button
      variant={variant}
      size={size}
      loading={loading}
      disabled={disabled}
      onClick={onLogin}
      icon={<LogIn size={16} strokeWidth={1.75} aria-hidden="true" />}
      className={className}
    >
      {label}
    </Button>
  );
}
