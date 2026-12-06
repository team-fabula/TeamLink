import { API_URL } from './config';

// Error thrown for every failed request, so screens only need one catch.
export class ApiError extends Error {
  constructor(
    public status: number, // HTTP status, or 0 if the server could not be reached
    public code: string, // backend code such as INVALID_CREDENTIALS, or a client-side one
    message: string,
    public fieldErrors: Record<string, string[]> = {}, // per-field messages from validation errors
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// The access token lives in memory only: it is gone on page reload and cannot be read from
// localStorage by injected scripts. After a reload the refresh cookie gets a new one.
let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
}

export async function request<T>(path: string, { method = 'GET', body }: RequestOptions = {}) {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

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
    // Errors use ProblemDetails: { status, title, detail, code }. Validation errors add { errors }.
    throw new ApiError(
      response.status,
      data?.code ?? 'UNKNOWN_ERROR',
      data?.detail ?? data?.title ?? 'Something went wrong.',
      data?.errors ?? {},
    );
  }

  return data as T;
}
