import { ChevronRight } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  href?: string;
  onClick?: () => void;
}

export interface BreadcrumbProps {
  items: BreadcrumbItem[];
  ariaLabel?: string;
  className?: string;
}

export function Breadcrumb({
  items,
  ariaLabel = 'Điều hướng phân cấp',
  className = '',
}: BreadcrumbProps) {
  if (items.length === 0) {
    return null;
  }

  return (
    <nav aria-label={ariaLabel} className={className}>
      <ol className="hust-breadcrumb-list">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="hust-breadcrumb-item">
              {index > 0 ? (
                <ChevronRight size={14} strokeWidth={1.75} aria-hidden="true" />
              ) : null}
              {isLast ? (
                <span className="hust-breadcrumb-current" aria-current="page">
                  {item.label}
                </span>
              ) : item.onClick ? (
                <button
                  type="button"
                  onClick={item.onClick}
                  className="hust-btn hust-btn--ghost hust-btn--sm"
                  style={{ minHeight: '28px', padding: '2px 6px' }}
                >
                  {item.label}
                </button>
              ) : (
                <a href={item.href ?? '#'}>{item.label}</a>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
