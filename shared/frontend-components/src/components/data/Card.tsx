import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  description?: string;
  headerAction?: React.ReactNode;
  muted?: boolean;
}

export function Card({
  title,
  description,
  headerAction,
  muted = false,
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <section
      className={`hust-card ${muted ? 'hust-card--muted' : ''} ${className}`.trim()}
      {...rest}
    >
      {title || description || headerAction ? (
        <div className="hust-card-header">
          <div>
            {title ? <h2 className="hust-card-title">{title}</h2> : null}
            {description ? (
              <p className="hust-card-description">{description}</p>
            ) : null}
          </div>
          {headerAction}
        </div>
      ) : null}
      {children}
    </section>
  );
}
