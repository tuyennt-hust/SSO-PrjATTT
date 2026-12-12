import React from 'react';
import type { AppNavItem } from '../../themes/appIdentities';

export interface SidebarProps {
  items: AppNavItem[];
  activeId?: string;
  onSelect?: (id: string, item: AppNavItem) => void;
  ariaLabel?: string;
  footerSlot?: React.ReactNode;
  className?: string;
}

export function Sidebar({
  items,
  activeId,
  onSelect,
  ariaLabel = 'Điều hướng chức năng',
  footerSlot,
  className = '',
}: SidebarProps) {
  return (
    <aside className={`hust-sidebar ${className}`.trim()} aria-label={ariaLabel}>
      <nav className="hust-sidebar-nav" aria-label={ariaLabel}>
        <ul className="hust-nav-list">
          {items.map((item) => {
            const isActive = item.id === activeId;
            return (
              <li key={item.id}>
                {onSelect ? (
                  <button
                    type="button"
                    className="hust-nav-link"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => onSelect(item.id, item)}
                  >
                    <span>{item.label}</span>
                  </button>
                ) : (
                  <a
                    href={item.href}
                    className="hust-nav-link"
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <span>{item.label}</span>
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
      {footerSlot}
    </aside>
  );
}
