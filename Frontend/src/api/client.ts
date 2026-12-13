import { API_URL } from './config';
import type { TokenResponse } from './types';

// Error thrown for every failed request, so screens only need one catch.
export class ApiError extends Error {
  constructor(
    public status: number, // HTTP status, or 0 if the server could not be reached
    public code: string, // backend code such as INVALID_CREDENTIALS, or a client-side one
    message: string,
    public fieldErrors: Record<string, string[]> = {}, // per-field messages from validation errors
    public traceId?: string, // server-side id of the request, handy when reporting a problem
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// The access token lives in memory only: it is gone on page reload and cannot be read from
// localStorage by injected scripts. After a reload the refresh cookie gets a new one.
let accessToken: string | null = null;
let accessTokenExpiresAt: number | null = null;

export function setAccessToken(token: string | null, expiresIn?: number) {
  accessToken = token;
  accessTokenExpiresAt = token && expiresIn ? Date.now() + expiresIn * 1000 : null;
}

export function hasAccessToken() {
  return accessToken !== null;
}

export async function getValidAccessToken() {
  if (!accessToken || !accessTokenExpiresAt || accessTokenExpiresAt <= Date.now() + 30_000) {
    return (await refreshSession()).accessToken;
  }
  return accessToken;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  skipAuth?: boolean; // do not send the access token (used for the refresh call)
}

// One plain call to the API, with no retry logic.
async function send<T>(path: string, { method = 'GET', body, skipAuth }: RequestOptions = {}) {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (accessToken && !skipAuth) headers.Authorization = `Bearer ${accessToken}`;

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      // Lets the browser send and store the HttpOnly refresh-token cookie.
      credentials: 'include',
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Please try again.');
  }

  if (response.status === 204) return undefined as T;

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    // Errors use ProblemDetails: { status, title, detail, code, traceId }. Validation errors come
    // from ASP.NET itself: they have { errors } but no code.
    throw new ApiError(
      response.status,
      data?.code ?? (data?.errors ? 'VALIDATION_ERROR' : 'UNKNOWN_ERROR'),
      data?.detail ?? data?.title ?? 'Something went wrong.',
      data?.errors ?? {},
      data?.traceId,
    );
  }

  return data as T;
}

let refreshing: Promise<TokenResponse> | null = null;

// Trades the refresh cookie for a new access token. The backend replaces the refresh token on
// every use, so a second parallel refresh would fail: callers share one request instead.
export function refreshSession() {
  refreshing ??= send<TokenResponse>('/auth/refresh', { method: 'POST', skipAuth: true })
    .then((tokens) => {
      setAccessToken(tokens.accessToken, tokens.expiresIn);
      return tokens;
    })
    .catch((error) => {
      setAccessToken(null);
      throw error;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

// Every API call goes through here. If the access token has expired (401), get a new one
// and retry once. Auth endpoints are skipped: a 401 on login just means wrong credentials.
export async function request<T>(path: string, options: RequestOptions = {}) {
  try {
    return await send<T>(path, options);
  } catch (error) {
    const expired =
      error instanceof ApiError &&
      error.status === 401 &&
      accessToken !== null &&
      !path.startsWith('/auth/');
    if (!expired) throw error;

    await refreshSession();
    return send<T>(path, options);
  }
}
