import { APPS } from './observations';

export const STUDENT_ORIGIN = APPS.find(({ id }) => id === 'student-portal')!.origin;

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function date(value: unknown): string | null {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,9})?Z$/.test(value)) return null;
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return null;
  const iso = new Date(ms).toISOString();
  return iso.slice(0, 19) === value.slice(0, 19) ? iso : null;
}

export type ProbeResult = 'reusable' | 'login_required' | 'unknown';
export type ProbeObservation = { result: ProbeResult; observedAt: string };

export function parseProbeMessage(event: Pick<MessageEvent, 'origin' | 'source' | 'data'>,
  popup: Window, correlation: string): ProbeObservation | null {
  if (event.origin !== STUDENT_ORIGIN || event.source !== popup || !object(event.data)) return null;
  const { type, result, observedAt: timestamp, correlation: returned } = event.data;
  if (Object.keys(event.data).length !== 4 || type !== 'hust-sso-probe' || returned !== correlation) return null;
  if (result !== 'reusable' && result !== 'login_required' && result !== 'unknown') return null;
  const observedAt = date(timestamp);
  return observedAt ? { result, observedAt } : null;
}

const eventTypes = ['LOGIN', 'LOGIN_ERROR', 'LOGOUT', 'LOGOUT_ERROR'] as const;
type EventType = typeof eventTypes[number];
type Outcome = 'success' | 'failure';
export type AuditEvent = { source: 'keycloak'; eventType: EventType; outcome: Outcome; occurredAt: string; app: string | null };

export function parseAudit(payload: unknown): AuditEvent[] | null {
  if (!object(payload) || payload.status !== 'available' || !Array.isArray(payload.events) || payload.events.length > 30) return null;
  const entries: AuditEvent[] = [];
  for (const row of payload.events) {
    if (!object(row) || row.source !== 'keycloak') return null;
    const { eventType } = row;
    if (typeof eventType !== 'string' || !eventTypes.some((value) => value === eventType)
    ) return null;
    const outcome = eventType.endsWith('_ERROR') ? 'failure' : 'success';
    if (row.outcome !== outcome) return null;
    const occurredAt = date(row.occurredAt);
    const app = APPS.find(({ id }) => id === row.app)?.name ?? null;
    if (!occurredAt || (row.app !== null && app === null)) return null;
    entries.push({ source: 'keycloak', eventType: eventType as EventType, outcome, occurredAt, app });
  }
  return entries;
}
