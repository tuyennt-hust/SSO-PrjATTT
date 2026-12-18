import React from 'react';
import { AlertTriangle } from 'lucide-react';

export interface ErrorStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: 'error' | 'warning';
  className?: string;
}

export function ErrorState({
  title,
  description,
  action,
  icon,
  tone = 'error',
  className = '',
}: ErrorStateProps) {
  return (
    <div className={`hust-state-box ${className}`.trim()} role="alert">
      <div
        className={`hust-state-icon ${
          tone === 'error' ? 'hust-state-icon--error' : 'hust-state-icon--warning'
        }`}
        aria-hidden="true"
      >
        {icon ?? <AlertTriangle size={20} strokeWidth={1.75} />}
      </div>
      <h3 className="hust-state-title">{title}</h3>
      <p className="hust-state-description">{description}</p>
      {action}
    </div>
  );
}
