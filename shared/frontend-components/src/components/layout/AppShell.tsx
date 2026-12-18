import React, { useCallback, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import {
  APP_IDENTITIES,
  type AppIdentityId,
  type AppNavItem,
} from '../../themes/appIdentities';
import { AppHeader } from './AppHeader';
import { MobileNavigation } from './MobileNavigation';
import { Sidebar } from './Sidebar';

export interface AppShellProps {
  appId: AppIdentityId;
  navItems?: AppNavItem[];
  activeNavId?: string;
  onSelectNav?: (id: string, item: AppNavItem) => void;
  headerRight?: React.ReactNode;
  sidebarFooter?: React.ReactNode;
  showSidebar?: boolean;
  skipTargetId?: string;
  children: React.ReactNode;
}

export function AppShell({
  appId,
  navItems,
  activeNavId,
  onSelectNav,
  headerRight,
  sidebarFooter,
  showSidebar = true,
  skipTargetId = 'main-content',
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const closeMobileMenu = useCallback(() => setMobileMenuOpen(false), []);
  const identity = APP_IDENTITIES[appId];
  const resolvedNav = navItems ?? identity.defaultNav;
  const isVisualizer = appId === 'sso-visualizer';

  return (
    <div className="hust-shell" data-app-id={appId}>
      <a className="hust-skip-link" href={`#${skipTargetId}`}>
        Chuyển tới nội dung chính
      </a>

      <div className="hust-sim-banner" role="region" aria-label="Thông báo môi trường mô phỏng">
        <div className="hust-sim-banner-inner">
          <span className="hust-sim-banner-badge">
            <ShieldAlert size={14} strokeWidth={1.75} aria-hidden="true" />
            <span>{isVisualizer ? 'HUST SSO Lab — Academic Simulation System' : 'HUST SSO Lab'}</span>
          </span>
          {isVisualizer ? (
            <span>
              Dữ liệu và định danh giả lập phục vụ nghiên cứu an toàn thông tin tại{' '}
              <span className="hust-mono">{identity.origin}</span>
            </span>
          ) : <span>Dữ liệu và tài khoản giả lập.</span>}
        </div>
      </div>

      <AppHeader
        appId={appId}
        showMobileMenuButton={showSidebar && resolvedNav.length > 0}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        rightSlot={headerRight}
      />

      <div
        className={`hust-shell-body ${
          !showSidebar || resolvedNav.length === 0 ? 'hust-shell-body--no-sidebar' : ''
        }`.trim()}
      >
        {showSidebar && resolvedNav.length > 0 ? (
          <Sidebar
            items={resolvedNav}
            activeId={activeNavId}
            onSelect={onSelectNav}
            footerSlot={sidebarFooter}
          />
        ) : null}

        <main id={skipTargetId} className="hust-main" tabIndex={-1}>
          {children}
        </main>
      </div>

      {showSidebar && resolvedNav.length > 0 ? (
        <MobileNavigation
          open={mobileMenuOpen}
          onClose={closeMobileMenu}
          appId={appId}
          items={resolvedNav}
          activeId={activeNavId}
          onSelect={onSelectNav}
          footerSlot={sidebarFooter}
        />
      ) : null}

      <footer className="hust-footer">
        <div className="hust-footer-inner">
          {isVisualizer ? <span>{identity.disclaimer} ({identity.inspiration})</span> : null}
          <div className="hust-footer-links">
            {identity.officialReferences.map((ref) => (
              <a
                key={ref.url}
                href={ref.url}
                target="_blank"
                rel="noreferrer noopener"
              >
                {ref.label}
              </a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
