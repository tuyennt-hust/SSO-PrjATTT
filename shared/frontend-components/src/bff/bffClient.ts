import type { BffErrorPayload, BffSessionResponse } from './types';

export interface CsrfProof {
  headerName: string;
  token: string;
}

export class BffHttpError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly requiredRole?: string;

  constructor(
    status: number,
    message: string,
    code?: string,
    requiredRole?: string,
  ) {
    super(message);
    this.name = 'BffHttpError';
    this.status = status;
    this.code = code;
    this.requiredRole = requiredRole;
  }
}

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * In-memory CSRF proof holder (never persisted to localStorage/sessionStorage).
 */
let memoryCsrfProof: CsrfProof | null = null;

export function setMemoryCsrfProof(proof: CsrfProof | null): void {
  memoryCsrfProof = proof;
}

export function getMemoryCsrfProof(): CsrfProof | null {
  return memoryCsrfProof;
}

export function readXsrfCookie(): string | null {
  if (typeof document === 'undefined' || !document.cookie) {
    return null;
  }
  const pairs = document.cookie.split(';');
  for (const pair of pairs) {
    const eqIndex = pair.indexOf('=');
    if (eqIndex <= 0) {
      continue;
    }
    const name = pair.slice(0, eqIndex).trim();
    if (name === 'XSRF-TOKEN') {
      try {
        return decodeURIComponent(pair.slice(eqIndex + 1).trim());
      } catch {
        return pair.slice(eqIndex + 1).trim();
      }
    }
  }
  return null;
}

export function resolveCsrfProof(): CsrfProof | null {
  if (memoryCsrfProof && memoryCsrfProof.token) {
    return memoryCsrfProof;
  }
  const cookieToken = readXsrfCookie();
  if (cookieToken) {
    return {
      headerName: memoryCsrfProof?.headerName || 'X-XSRF-TOKEN',
      token: cookieToken,
    };
  }
  return null;
}

export async function fetchBffSession(
  sessionEndpoint = '/api/session',
): Promise<BffSessionResponse> {
  const response = await fetch(sessionEndpoint, {
    method: 'GET',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw await toBffHttpError(response);
  }

  const data = (await response.json()) as BffSessionResponse;
  if (data.csrfToken) {
    setMemoryCsrfProof({
      headerName: data.csrfHeaderName || 'X-CSRF-TOKEN',
      token: data.csrfToken,
    });
  }
  return data;
}

export interface BffFetchOptions extends RequestInit {
  sessionEndpoint?: string;
  skipCsrfRetry?: boolean;
}

async function toBffHttpError(response: Response): Promise<BffHttpError> {
  let payload: BffErrorPayload | null = null;
  try {
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      payload = (await response.json()) as BffErrorPayload;
    }
  } catch {
    payload = null;
  }
  const message =
    payload?.message ||
    payload?.error ||
    `HTTP ${response.status} ${response.statusText || 'Error'}`.trim();
  return new BffHttpError(
    response.status,
    message,
    payload?.code,
    payload?.requiredRole,
  );
}

/**
 * Low-level credentialed fetch for same-origin BFF endpoints.
 * Automatically attaches CSRF header on mutating methods and retries once on 403
 * after refreshing the CSRF token from GET /api/session.
 */
export async function bffFetch(
  input: string,
  options: BffFetchOptions = {},
): Promise<Response> {
  const {
    sessionEndpoint = '/api/session',
    skipCsrfRetry = false,
    headers: customHeaders,
    method = 'GET',
    ...rest
  } = options;

  const upperMethod = method.toUpperCase();
  const headers = new Headers(customHeaders);

  if (STATE_CHANGING_METHODS.has(upperMethod)) {
    let csrf = resolveCsrfProof();
    if (!csrf) {
      try {
        await fetchBffSession(sessionEndpoint);
        csrf = resolveCsrfProof();
      } catch {
        // Proceed without CSRF so the server enforces 403 deterministically if missing
      }
    }
    if (csrf) {
      headers.set(csrf.headerName, csrf.token);
    }
  }

  const response = await fetch(input, {
    ...rest,
    method: upperMethod,
    credentials: 'include',
    headers,
  });

  if (
    response.status === 403 &&
    STATE_CHANGING_METHODS.has(upperMethod) &&
    !skipCsrfRetry
  ) {
    try {
      const refreshed = await fetchBffSession(sessionEndpoint);
      if (refreshed.csrfToken) {
        const retryHeaders = new Headers(customHeaders);
        retryHeaders.set(
          refreshed.csrfHeaderName || 'X-CSRF-TOKEN',
          refreshed.csrfToken,
        );
        return await fetch(input, {
          ...rest,
          method: upperMethod,
          credentials: 'include',
          headers: retryHeaders,
        });
      }
    } catch {
      return response;
    }
  }

  return response;
}

export async function bffGet<T>(
  url: string,
  options: Omit<BffFetchOptions, 'method'> = {},
): Promise<T> {
  const response = await bffFetch(url, {
    ...options,
    method: 'GET',
    headers: {
      Accept: 'application/json',
      ...options.headers,
    },
  });
  if (!response.ok) {
    throw await toBffHttpError(response);
  }
  return (await response.json()) as T;
}

export async function bffPost<T = unknown>(
  url: string,
  body?: unknown,
  options: Omit<BffFetchOptions, 'method' | 'body'> = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  let serializedBody: BodyInit | undefined;
  if (body !== undefined) {
    headers.set('Content-Type', 'application/json');
    serializedBody = JSON.stringify(body);
  }

  const response = await bffFetch(url, {
    ...options,
    method: 'POST',
    headers,
    body: serializedBody,
  });

  if (!response.ok) {
    throw await toBffHttpError(response);
  }

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return (await response.json()) as T;
  }
  return undefined as T;
}
