import React from 'react';
import { Inbox } from 'lucide-react';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div className={`hust-state-box ${className}`.trim()} role="status">
      <div className="hust-state-icon" aria-hidden="true">
        {icon ?? <Inbox size={20} strokeWidth={1.75} />}
      </div>
      <h3 className="hust-state-title">{title}</h3>
      {description ? <p className="hust-state-description">{description}</p> : null}
      {action}
    </div>
  );
}
