import React from 'react';

export type BadgeTone =
  | 'neutral'
  | 'accent'
  | 'success'
  | 'warning'
  | 'error'
  | 'info';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  icon?: React.ReactNode;
}

export function Badge({
  tone = 'neutral',
  icon,
  className = '',
  children,
  ...rest
}: BadgeProps) {
  return (
    <span className={`hust-badge hust-badge--${tone} ${className}`.trim()} {...rest}>
      {icon ? <span aria-hidden="true" style={{ display: 'inline-flex' }}>{icon}</span> : null}
      <span>{children}</span>
    </span>
  );
}
