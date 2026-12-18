import { ServerOff } from 'lucide-react';
import { ErrorState } from '../data/ErrorState';
import { Button } from '../inputs/Button';

export interface IdpUnavailableStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}

export function IdpUnavailableState({
  title = 'Không thể kết nối Identity Provider (HTTP 503)',
  description = 'Keycloak hiện không phản hồi hoặc đang bảo trì trong kịch bản thử nghiệm outage. Các phiên còn hạn vẫn có thể xem thông tin cho phép.',
  onRetry,
  className = '',
}: IdpUnavailableStateProps) {
  return (
    <ErrorState
      tone="error"
      icon={<ServerOff size={20} strokeWidth={1.75} />}
      title={title}
      description={description}
      className={className}
      action={
        onRetry ? (
          <Button variant="secondary" onClick={onRetry}>
            Thử kết nối lại
          </Button>
        ) : null
      }
    />
  );
}
