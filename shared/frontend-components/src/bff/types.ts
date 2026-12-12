import type { SessionStatusValue, UserRole } from '../fixtures/academicFixtures';

export type BffSessionState =
  | 'loading'
  | 'authenticated'
  | 'unauthenticated'
  | 'expired'
  | 'idp_unavailable'
  | 'forbidden';

export interface BffUserSummary {
  username: string;
  displayName: string;
  role: UserRole;
  roles: UserRole[];
}

export interface BffSessionResponse {
  authenticated: boolean;
  app?: string;
  user: BffUserSummary | null;
  role: UserRole | null;
  roles: UserRole[];
  expiresAt: string | null;
  csrfToken: string;
  csrfHeaderName: string;
}

export interface BffLogoutResponse {
  status: 'logged_out' | 'slo_redirect_required';
  redirectUrl?: string | null;
  message?: string;
}

export interface BffErrorPayload {
  error?: string;
  code?: string;
  message?: string;
  requiredRole?: string;
}

export const SESSION_STATE_TO_BADGE: Record<BffSessionState, SessionStatusValue> = {
  loading: 'unknown',
  authenticated: 'active',
  unauthenticated: 'inactive',
  expired: 'expired',
  idp_unavailable: 'unknown',
  forbidden: 'active',
};
