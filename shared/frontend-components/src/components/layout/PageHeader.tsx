import React from 'react';

export interface PageHeaderProps {
  title: string;
  description?: string;
  breadcrumb?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  description,
  breadcrumb,
  actions,
  className = '',
}: PageHeaderProps) {
  return (
    <header className={`hust-page-header ${className}`.trim()}>
      <div className="hust-page-header-copy">
        {breadcrumb}
        <h1 className="hust-page-title">{title}</h1>
        {description ? (
          <p className="hust-page-description">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="hust-page-actions">{actions}</div> : null}
    </header>
  );
}
