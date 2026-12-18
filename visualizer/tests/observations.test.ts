import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  APPS, HISTORY_LIMIT, initialObservations, parseObservation, recordObservations,
  type Observation,
} from '../src/observations';
import { POLL_INTERVAL, REQUEST_TIMEOUT, startPolling } from '../src/polling';

const time = '2026-12-18T07:40:00.000Z';
const active = {
  app: 'student-portal',
  status: 'active',
  observedAt: '2026-12-18T07:40:00.123456789Z',
  tokenMetadata: {
    kind: 'ID Token',
    expiresAt: '2026-12-18T07:43:00Z',
    verification: 'valid',
    verifiedAt: '2026-12-18T07:40:00Z',
    expiryState: 'current',
  },
};
const response = (value: unknown) =>
  new Response(JSON.stringify(value), { headers: { 'Content-Type': 'application/json' } });
const inactive = APPS.map(({ id }) =>
  parseObservation({ app: id, status: 'inactive', observedAt: time }, id, time));

describe('RP status projection', () => {
  it('keeps only contract fields on an active response', () => {
    const input = {
      ...active,
      subject: 'synthetic-private-claim',
      tokenMetadata: { ...active.tokenMetadata, extra: 'synthetic-unexpected' },
    };
    expect(parseObservation(input, 'student-portal', time)).toEqual({
      app: 'student-portal', state: 'active', attemptedAt: time,
      observedAt: '2026-12-18T07:40:00.123Z',
      token: {
        kind: 'ID Token', expiresAt: '2026-12-18T07:43:00.000Z',
        verification: 'valid', verifiedAt: time, expiryState: 'current',
      },
    });
  });

  it('drops token metadata on inactive responses', () => {
    expect(parseObservation({ ...active, status: 'inactive' }, 'student-portal', time)).toMatchObject({
      state: 'inactive', token: null,
    });
  });

  it.each([
    null,
    { ...active, app: 'elearning' },
    { ...active, status: 'unexpected' },
    { ...active, observedAt: '2026-02-30T00:00:00Z' },
    { ...active, tokenMetadata: { ...active.tokenMetadata, kind: 'unexpected' } },
    { ...active, tokenMetadata: { ...active.tokenMetadata, expiryState: 'unexpected' } },
  ])('uses unknown for invalid schema %#', (input) => {
    expect(parseObservation(input, 'student-portal', time)).toEqual({
      app: 'student-portal', state: 'unknown', observedAt: null, token: null, attemptedAt: time,
    });
  });

  it('projects explicitly unknown token data without inventing verification', () => {
    expect(parseObservation({
      ...active,
      tokenMetadata: { kind: 'ID Token', expiresAt: 'unknown', verification: 'unknown', expiryState: 'unknown' },
    }, 'student-portal', time).token).toEqual({
      kind: 'ID Token', expiresAt: null, verification: 'unknown', verifiedAt: null, expiryState: 'unknown',
    });
  });

  it('keeps the RP active when its observed ID Token is expired', () => {
    expect(parseObservation({
      ...active,
      tokenMetadata: { ...active.tokenMetadata, expiresAt: time, expiryState: 'expired' },
    }, 'student-portal', time)).toMatchObject({
      state: 'active', token: { expiryState: 'expired', verification: 'valid' },
    });
  });
});

it('records only state transitions and caps the in-tab history', () => {
  let snapshot = recordObservations(initialObservations(), inactive);
  expect(snapshot.history).toEqual([]);
  snapshot = recordObservations(snapshot, inactive);
  expect(snapshot.history).toEqual([]);
  for (let i = 0; i < HISTORY_LIMIT + 3; i++) {
    const state = i % 2 === 0 ? 'active' : 'unknown';
    snapshot = recordObservations(snapshot, [{ ...inactive[0], state }]);
  }
  expect(snapshot.history).toHaveLength(HISTORY_LIMIT);
  expect(snapshot.history[0]).toMatchObject({ app: 'student-portal', from: 'unknown', to: 'active' });
  expect(snapshot.byApp.elearning.state).toBe('inactive');
});

class TestPage extends EventTarget {
  hidden = false;
  setHidden(hidden: boolean) {
    this.hidden = hidden;
    this.dispatchEvent(new Event('visibilitychange'));
  }
}

describe('status polling', () => {
  afterEach(() => vi.useRealTimers());

  it('requests each RP with credentials and no-store and maps errors to unknown', async () => {
    vi.useFakeTimers();
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(response(active))
      .mockRejectedValueOnce(new TypeError('Network or CORS error'))
      .mockResolvedValueOnce(new Response('{', { headers: { 'Content-Type': 'application/json' } }));
    const receive = vi.fn<(batch: Observation[]) => void>();
    const polling = startPolling(receive, () => {}, new TestPage(), fetcher);
    await vi.advanceTimersByTimeAsync(0);
    expect(receive.mock.calls[0][0].map(({ state }) => state)).toEqual(['active', 'unknown', 'unknown']);
    expect(fetcher.mock.calls.map(([url]) => url)).toEqual(
      APPS.map(({ origin }) => `${origin}/api/session/status`),
    );
    expect(fetcher.mock.calls[0][1]).toMatchObject({
      mode: 'cors', method: 'GET', credentials: 'include', cache: 'no-store', redirect: 'error',
    });
    polling.stop();
  });

  it('bounds in-flight requests and aborts on timeout, hiding and stopping', async () => {
    vi.useFakeTimers();
    const page = new TestPage();
    const fetcher = vi.fn<typeof fetch>((_, options) => new Promise((_, reject) => {
      options?.signal?.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
    }));
    const receive = vi.fn<(batch: Observation[]) => void>();
    const polling = startPolling(receive, () => {}, page, fetcher);
    polling.refresh();
    expect(fetcher).toHaveBeenCalledTimes(3);
    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT);
    expect(receive.mock.calls[0][0].every(({ state }) => state === 'unknown')).toBe(true);
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL);
    const secondSignal = fetcher.mock.calls[3][1]?.signal;
    page.setHidden(true);
    expect(secondSignal?.aborted).toBe(true);
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL * 2);
    expect(fetcher).toHaveBeenCalledTimes(6);
    page.setHidden(false);
    expect(fetcher).toHaveBeenCalledTimes(9);
    const resumedSignal = fetcher.mock.calls[6][1]?.signal;
    polling.stop();
    expect(resumedSignal?.aborted).toBe(true);
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL);
    expect(receive).toHaveBeenCalledTimes(1);
  });
});
