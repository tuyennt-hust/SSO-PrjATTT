import { Clock3 } from 'lucide-react';
import { ErrorState } from '../data/ErrorState';
import { LoginAction } from './LoginAction';

export interface SessionExpiredStateProps {
  title?: string;
  description?: string;
  onLogin?: () => void;
  loginHref?: string;
  className?: string;
}

export function SessionExpiredState({
  title = 'Phiên làm việc đã hết hạn',
  description = 'Phiên ứng dụng không còn hiệu lực hoặc đã bị đăng xuất. Vui lòng điều hướng đăng nhập lại qua IdP của lab.',
  onLogin,
  loginHref,
  className = '',
}: SessionExpiredStateProps) {
  return (
    <ErrorState
      tone="warning"
      icon={<Clock3 size={20} strokeWidth={1.75} />}
      title={title}
      description={description}
      className={className}
      action={<LoginAction onLogin={onLogin} href={loginHref} label="Đăng nhập lại qua SSO" />}
    />
  );
}
