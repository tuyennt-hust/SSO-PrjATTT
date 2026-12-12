import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';

export type AlertTone = 'info' | 'success' | 'warning' | 'error';

export interface AlertProps {
  tone?: AlertTone;
  title?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

const ALERT_ICONS: Record<AlertTone, React.ComponentType<{ size?: number; strokeWidth?: number }>> = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: AlertCircle,
};

export function Alert({
  tone = 'info',
  title,
  children,
  action,
  className = '',
}: AlertProps) {
  const Icon = ALERT_ICONS[tone];
  const role = tone === 'error' || tone === 'warning' ? 'alert' : 'status';

  return (
    <div className={`hust-alert hust-alert--${tone} ${className}`.trim()} role={role}>
      <span aria-hidden="true" style={{ display: 'inline-flex', marginTop: '2px' }}>
        <Icon size={18} strokeWidth={1.75} />
      </span>
      <div className="hust-alert-body">
        {title ? <p className="hust-alert-title">{title}</p> : null}
        <div className="hust-alert-desc">{children}</div>
      </div>
      {action}
    </div>
  );
}
