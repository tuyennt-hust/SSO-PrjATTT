import React from 'react';
import { Menu } from 'lucide-react';
import type { AppIdentityId } from '../../themes/appIdentities';
import { AppIdentity } from './AppIdentity';

export interface AppHeaderProps {
  appId: AppIdentityId;
  onOpenMobileMenu?: () => void;
  showMobileMenuButton?: boolean;
  rightSlot?: React.ReactNode;
  className?: string;
}

export function AppHeader({
  appId,
  onOpenMobileMenu,
  showMobileMenuButton = true,
  rightSlot,
  className = '',
}: AppHeaderProps) {
  return (
    <header className={`hust-header ${className}`.trim()}>
      <div className="hust-header-accent-rule" aria-hidden="true" />
      <div className="hust-header-inner">
        <div className="hust-header-left">
          {showMobileMenuButton && onOpenMobileMenu ? (
            <button
              type="button"
              className="hust-btn hust-btn--secondary hust-btn--icon-only hust-mobile-nav-trigger"
              aria-label="Mở menu điều hướng"
              onClick={onOpenMobileMenu}
            >
              <Menu size={20} strokeWidth={1.75} aria-hidden="true" />
            </button>
          ) : null}
          <AppIdentity appId={appId} showCode={appId === 'sso-visualizer'} showSubtitle={appId === 'sso-visualizer'} />
        </div>
        {rightSlot ? <div className="hust-header-right">{rightSlot}</div> : null}
      </div>
    </header>
  );
}
