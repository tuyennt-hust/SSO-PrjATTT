import { ShieldX } from 'lucide-react';
import { ErrorState } from '../data/ErrorState';
import { Button } from '../inputs/Button';

export interface ForbiddenStateProps {
  requiredRole?: string;
  title?: string;
  description?: string;
  onBack?: () => void;
  className?: string;
}

export function ForbiddenState({
  requiredRole,
  title = 'Không có quyền truy cập tài nguyên (HTTP 403)',
  description,
  onBack,
  className = '',
}: ForbiddenStateProps) {
  const resolvedDesc =
    description ??
    (requiredRole
      ? `Tài nguyên này yêu cầu vai trò ${requiredRole}. Kiểm soát truy cập được thực thi tại backend BFF.`
      : 'Vai trò hiện tại không đủ quyền truy cập tài nguyên này theo chính sách RBAC.');

  return (
    <ErrorState
      tone="error"
      icon={<ShieldX size={20} strokeWidth={1.75} />}
      title={title}
      description={resolvedDesc}
      className={className}
      action={
        onBack ? (
          <Button variant="secondary" onClick={onBack}>
            Quay lại khu vực được phép
          </Button>
        ) : null
      }
    />
  );
}
