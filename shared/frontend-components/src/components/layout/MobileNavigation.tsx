import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import type { AppIdentityId, AppNavItem } from '../../themes/appIdentities';
import { AppIdentity } from './AppIdentity';

export interface MobileNavigationProps {
  open: boolean;
  onClose: () => void;
  appId: AppIdentityId;
  items: AppNavItem[];
  activeId?: string;
  onSelect?: (id: string, item: AppNavItem) => void;
  footerSlot?: React.ReactNode;
}

export function MobileNavigation({
  open,
  onClose,
  appId,
  items,
  activeId,
  onSelect,
  footerSlot,
}: MobileNavigationProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const trigger = document.activeElement;
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
      if (event.key === 'Tab') {
        const candidates = panelRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button, input, select, textarea, [tabindex]',
        );
        const controls = Array.from(candidates ?? []).filter(
          (element) => element.tabIndex >= 0 && !element.matches(':disabled, [hidden]'),
        );
        const first = controls[0];
        const last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (trigger instanceof HTMLElement) trigger.focus();
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="hust-mobile-drawer-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={panelRef}
        className="hust-mobile-drawer-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Menu điều hướng di động"
      >
        <div className="hust-mobile-drawer-head">
          <AppIdentity appId={appId} showCode={appId === 'sso-visualizer'} showSubtitle={false} />
          <button
            ref={closeButtonRef}
            type="button"
            className="hust-btn hust-btn--ghost hust-btn--icon-only"
            aria-label="Đóng menu điều hướng"
            onClick={onClose}
          >
            <X size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Điều hướng di động">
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
                      onClick={() => {
                        onSelect(item.id, item);
                        onClose();
                      }}
                    >
                      {item.label}
                    </button>
                  ) : (
                    <a
                      href={item.href}
                      className="hust-nav-link"
                      aria-current={isActive ? 'page' : undefined}
                      onClick={onClose}
                    >
                      {item.label}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        {footerSlot}
      </div>
    </div>
  );
}
