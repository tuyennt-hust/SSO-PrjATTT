import { Loader2 } from 'lucide-react';

export interface LoadingStateProps {
  title?: string;
  description?: string;
  className?: string;
}

export function LoadingState({
  title = 'Đang tải dữ liệu…',
  description,
  className = '',
}: LoadingStateProps) {
  return (
    <div
      className={`hust-state-box ${className}`.trim()}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="hust-state-icon" aria-hidden="true">
        <Loader2 size={20} strokeWidth={1.75} className="hust-spinner" />
      </div>
      <h3 className="hust-state-title">{title}</h3>
      {description ? <p className="hust-state-description">{description}</p> : null}
    </div>
  );
}
