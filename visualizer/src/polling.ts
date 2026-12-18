import { APPS, parseObservation, type Observation } from './observations';

export const POLL_INTERVAL = 10_000;
export const REQUEST_TIMEOUT = 4_000;
const STATUS_PATH = '/api/session/status';

type PageVisibility = Pick<Document, 'hidden' | 'addEventListener' | 'removeEventListener'>;

export function startPolling(
  onObservations: (observations: Observation[]) => void,
  onPending: (pending: boolean) => void,
  page: PageVisibility = document,
  fetcher: typeof fetch = fetch,
) {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let active: AbortController | undefined;

  function cancelPending() {
    clearTimeout(timer);
    const controller = active;
    active = undefined;
    controller?.abort();
  }

  async function refresh() {
    if (stopped || active || page.hidden) return;
    clearTimeout(timer);
    const controller = new AbortController();
    active = controller;
    onPending(true);
    const limit = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);
    const results = await Promise.all(APPS.map(async ({ id, origin }) => {
      let data: unknown = null;
      try {
        const response = await fetcher(`${origin}${STATUS_PATH}`, {
          method: 'GET',
          mode: 'cors',
          credentials: 'include',
          cache: 'no-store',
          redirect: 'error',
          signal: controller.signal,
        });
        if (response.ok && /^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') ?? '')) {
          data = await response.json();
        }
      } catch {
        // Network failures, CORS errors and invalid JSON result in an unknown observation.
      }
      return parseObservation(data, id, new Date().toISOString());
    }));
    clearTimeout(limit);
    if (active !== controller) return;
    active = undefined;
    onObservations(results);
    onPending(false);
    timer = setTimeout(refresh, POLL_INTERVAL);
  }

  function onVisibilityChange() {
    if (page.hidden) {
      cancelPending();
      onPending(false);
    } else {
      void refresh();
    }
  }

  page.addEventListener('visibilitychange', onVisibilityChange);
  void refresh();

  return {
    refresh,
    stop() {
      stopped = true;
      cancelPending();
      page.removeEventListener('visibilitychange', onVisibilityChange);
    },
  };
}
