/**
 * Lightweight typed fetch wrapper. Keeps the admin Bearer token purely
 * in memory (never in localStorage or sessionStorage).
 */

let inMemoryAdminToken: string | null = null;

export function setAdminToken(token: string | null): void {
  inMemoryAdminToken = token;
}

export function getAdminToken(): string | null {
  return inMemoryAdminToken;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function apiRequest<T>(
  url: string,
  options: RequestInit & { auth?: boolean } = {}
): Promise<T> {
  const { auth = false, headers: customHeaders, ...rest } = options;
  const headers: Record<string, string> = {
    ...(rest.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(customHeaders as Record<string, string> | undefined),
  };

  if (auth && inMemoryAdminToken) {
    headers.Authorization = `Bearer ${inMemoryAdminToken}`;
  }

  const response = await fetch(url, { ...rest, headers });
  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json()
    : null;

  if (!response.ok) {
    let message: string;
    if (
      payload &&
      typeof payload === 'object' &&
      'error' in payload &&
      typeof payload.error === 'string'
    ) {
      message = payload.error;
    } else if (response.status === 404 && url.startsWith('/api/')) {
      message =
        'Admin API not found (404). Make sure Netlify Functions are enabled by deploying this repo with netlify.toml.';
    } else {
      message = `Request failed (${response.status})`;
    }
    throw new ApiError(message, response.status);
  }

  return payload as T;
}
