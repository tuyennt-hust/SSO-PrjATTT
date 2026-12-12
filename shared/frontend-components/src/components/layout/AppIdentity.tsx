import React from 'react';
import {
  Activity,
  BookOpen,
  GraduationCap,
  Library,
} from 'lucide-react';
import {
  APP_IDENTITIES,
  type AppIdentityId,
} from '../../themes/appIdentities';

export interface AppIdentityProps {
  appId: AppIdentityId;
  showCode?: boolean;
  showSubtitle?: boolean;
  className?: string;
}

const APP_ICONS: Record<AppIdentityId, React.ComponentType<{ size?: number; strokeWidth?: number; 'aria-hidden'?: boolean }>> = {
  'student-portal': GraduationCap,
  elearning: BookOpen,
  'digital-library': Library,
  'sso-visualizer': Activity,
};

export function AppIdentity({
  appId,
  showCode = true,
  showSubtitle = true,
  className = '',
}: AppIdentityProps) {
  const config = APP_IDENTITIES[appId];
  const Icon = APP_ICONS[appId];

  return (
    <div className={`hust-identity ${className}`.trim()}>
      <span className="hust-identity-mark" aria-hidden="true">
        <Icon size={20} strokeWidth={1.75} aria-hidden />
      </span>
      <span className="hust-identity-text">
        <span className="hust-identity-title-row">
          <span className="hust-identity-name">{config.name}</span>
          {showCode ? (
            <span className="hust-identity-code">{config.code}</span>
          ) : null}
        </span>
        {showSubtitle ? (
          <span className="hust-identity-subtitle">{config.subtitle}</span>
        ) : null}
      </span>
    </div>
  );
}
