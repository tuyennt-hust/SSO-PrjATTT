import { expect, it } from 'vitest';
import { parseAudit, parseProbeMessage, STUDENT_ORIGIN } from '../src/idp-data';

const observedAt = '2026-12-19T01:00:00.000Z';

it('requires the opener flow’s exact popup, origin, correlation and response shape', () => {
  const popup = {} as Window;
  const data = { type: 'hust-sso-probe', result: 'reusable', observedAt, correlation: 'fixture' };
  const event = { origin: STUDENT_ORIGIN, source: popup, data };
  expect(parseProbeMessage(event, popup, 'fixture')).toEqual({ result: 'reusable', observedAt });
  expect(parseProbeMessage({ ...event, source: null }, popup, 'fixture')).toBeNull();
  expect(parseProbeMessage({ ...event, origin: 'https://outside.example.test' }, popup, 'fixture')).toBeNull();
  expect(parseProbeMessage(event, popup, 'different')).toBeNull();
  expect(parseProbeMessage({ ...event, data: { ...data, unexpected: 1 } }, popup, 'fixture')).toBeNull();
});

it('keeps only audit allowlist and rejects invalid source and oversized payloads', () => {
  const event = { source: 'keycloak', eventType: 'LOGIN', outcome: 'success', occurredAt: observedAt,
    app: 'student-portal', userId: 'private-fixture' };
  expect(parseAudit({ status: 'available', events: [event] })).toEqual([
    { source: 'keycloak', eventType: 'LOGIN', outcome: 'success', occurredAt: observedAt, app: 'Student Portal' },
  ]);
  expect(parseAudit({ status: 'available', events: Array(31).fill(event) })).toBeNull();
  expect(parseAudit({ status: 'available', events: [{ ...event, source: 'mock' }] })).toBeNull();
});
