import { APP_IDENTITIES } from '@hust-sso/ui';

const rpIds = ['student-portal', 'elearning', 'digital-library'] as const;
export type AppId = typeof rpIds[number];
export const APPS = rpIds.map((id) => {
  const { name, origin } = APP_IDENTITIES[id];
  return { id, name, origin };
});
export type SessionState = 'active' | 'inactive' | 'unknown';

type TokenMetadata = {
  kind: 'ID Token' | 'Access Token' | 'Refresh Token';
  expiresAt: string | null;
  verification: 'valid' | 'unknown';
  verifiedAt: string | null;
  expiryState: 'current' | 'expired' | 'unknown';
};

export type Observation = {
  app: AppId;
  state: SessionState;
  observedAt: string | null;
  attemptedAt: string | null;
  token: TokenMetadata | null;
};

export const HISTORY_LIMIT = 24;

type Transition = {
  id: number;
  app: AppId;
  from: SessionState;
  to: SessionState;
  at: string;
};

type Snapshot = {
  byApp: Record<AppId, Observation>;
  history: Transition[];
  sequence: number;
};

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function utcInstant(value: unknown): string | null {
  if (typeof value !== 'string'
      || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,9})?Z$/.test(value)) return null;
  const epoch = Date.parse(value);
  if (!Number.isFinite(epoch)) return null;
  const normalized = new Date(epoch).toISOString();
  return normalized.slice(0, 19) === value.slice(0, 19) ? normalized : null;
}

function tokenMetadata(value: unknown): TokenMetadata | null {
  if (!record(value)) return null;
  const { kind, verification, expiryState } = value;
  if (kind !== 'ID Token' && kind !== 'Access Token' && kind !== 'Refresh Token') return null;
  if (verification !== 'valid' && verification !== 'unknown') return null;
  if (expiryState !== 'current' && expiryState !== 'expired' && expiryState !== 'unknown') return null;
  const expiresAt = utcInstant(value.expiresAt);
  const verifiedAt = utcInstant(value.verifiedAt);
  if (!expiresAt && value.expiresAt !== 'unknown') return null;
  if (!verifiedAt && value.verifiedAt != null) return null;
  if ((expiresAt === null) !== (expiryState === 'unknown')) return null;
  return { kind, verification, expiryState, expiresAt, verifiedAt };
}

function unknownObservation(app: AppId, attemptedAt: string | null): Observation {
  return { app, state: 'unknown', attemptedAt, observedAt: null, token: null };
}

export function parseObservation(payload: unknown, app: AppId, attemptedAt: string): Observation {
  if (!record(payload) || payload.app !== app) return unknownObservation(app, attemptedAt);
  const state = payload.status;
  const observedAt = utcInstant(payload.observedAt);
  if (!observedAt || (state !== 'active' && state !== 'inactive')) {
    return unknownObservation(app, attemptedAt);
  }
  const token = state === 'active' ? tokenMetadata(payload.tokenMetadata) : null;
  if (state === 'active' && token === null) return unknownObservation(app, attemptedAt);
  return { app, state, attemptedAt, observedAt, token };
}

export function initialObservations(): Snapshot {
  return {
    byApp: {
      'student-portal': unknownObservation('student-portal', null),
      elearning: unknownObservation('elearning', null),
      'digital-library': unknownObservation('digital-library', null),
    },
    history: [],
    sequence: 0,
  };
}

export function recordObservations(previous: Snapshot, observations: Observation[]): Snapshot {
  const byApp = { ...previous.byApp };
  const changes: Transition[] = [];
  let sequence = previous.sequence;
  for (const observation of observations) {
    const prior = byApp[observation.app];
    const at = observation.observedAt ?? observation.attemptedAt;
    if (prior.attemptedAt && at && prior.state !== observation.state) {
      changes.unshift({ id: ++sequence, app: observation.app, from: prior.state, to: observation.state, at });
    }
    byApp[observation.app] = observation;
  }
  return { byApp, sequence, history: [...changes, ...previous.history].slice(0, HISTORY_LIMIT) };
}
