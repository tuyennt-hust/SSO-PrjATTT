import React from 'react';
import { UserCheck } from 'lucide-react';
import type { SessionStatusValue, UserRole } from '../../fixtures/academicFixtures';
import { RoleBadge } from './RoleBadge';
import { SessionStatusBadge } from './SessionStatusBadge';

export interface SignedInUserSummaryProps {
  displayName: string;
  username: string;
  userRole: UserRole;
  sessionStatus?: SessionStatusValue;
  actions?: React.ReactNode;
  className?: string;
}

export function SignedInUserSummary({
  displayName,
  username,
  userRole,
  sessionStatus,
  actions,
  className = '',
}: SignedInUserSummaryProps) {
  return (
    <div className={`hust-user-summary ${className}`.trim()}>
      <UserCheck size={18} strokeWidth={1.75} aria-hidden="true" />
      <div className="hust-user-summary-meta">
        <span className="hust-user-summary-name">{displayName}</span>
        <span className="hust-user-summary-sub">{username}</span>
      </div>
      <RoleBadge userRole={userRole} />
      {sessionStatus && <SessionStatusBadge status={sessionStatus} />}
      {actions}
    </div>
  );
}
