// Session token kept strictly in JS memory (never localStorage or sessionStorage).
let sessionToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setSessionToken(token: string | null): void {
  sessionToken = token;
}

export function getSessionToken(): string | null {
  return sessionToken;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const isPinLoginEndpoint = url.startsWith('/api/auth/pin');
  const isAiEndpoint = url.startsWith('/api/ai/');
  const isGetMethod = !options.method || options.method.toUpperCase() === 'GET';
  const maxAttempts = isGetMethod ? 4 : isAiEndpoint ? 3 : 2;
  const timeoutMs = isAiEndpoint ? 95_000 : 30_000;

  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const requestToken = sessionToken;
    const headers = new Headers(options.headers || {});
    if (requestToken) {
      headers.set('Authorization', `Bearer ${requestToken}`);
    }
    if (!headers.has('Accept')) {
      headers.set('Accept', 'application/json');
    }
    if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }

    const backoffMs = Math.min(2800, 500 * Math.pow(1.7, attempt)) + Math.floor(Math.random() * 250);

    let res: Response;
    try {
      res = await fetch(url, {
        ...options,
        credentials: 'same-origin',
        cache: 'no-store',
        signal: options.signal ?? AbortSignal.timeout(timeoutMs),
        headers,
      });
    } catch (err) {
      lastError = err instanceof Error ? err : new Error('Network connection error');
      if (attempt < maxAttempts - 1) {
        await sleep(backoffMs);
        continue;
      }
      throw new Error('Connection temporarily interrupted by proxy or network timeout. Please retry.');
    }

    const refreshedToken = res.headers.get('X-Session-Token');
    if (res.ok && refreshedToken && sessionToken === requestToken) {
      sessionToken = refreshedToken;
    }

    const rawText = await res.text();
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const looksHtml =
      contentType.includes('text/html') ||
      rawText.trimStart().startsWith('<');

    if (looksHtml) {
      if (attempt < maxAttempts - 1) {
        await sleep(backoffMs);
        continue;
      }
      throw new Error(
        'Proxy connection temporarily refreshed. Please retry in a moment.'
      );
    }

    if ((res.status === 502 || res.status === 503 || res.status === 504 || res.status === 429) && attempt < maxAttempts - 1) {
      await sleep(backoffMs);
      continue;
    }

    let data: Record<string, unknown> = {};
    let parsedJsonOk = true;
    if (rawText) {
      try {
        data = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        parsedJsonOk = false;
        if (!res.ok) {
          if (attempt < maxAttempts - 1 && (res.status >= 500 || res.status === 408)) {
            await sleep(backoffMs);
            continue;
          }
          throw new Error(`Request failed (${res.status})`);
        }
        throw new Error('Server returned an unexpected non-JSON response. Please retry.');
      }
    }

    const isTerminalSessionExpiry =
      !isPinLoginEndpoint &&
      parsedJsonOk &&
      contentType.includes('application/json') &&
      (data?.code === 'SESSION_EXPIRED' ||
        data?.code === 'AUTH_REQUIRED' ||
        data?.error === 'Session expired or invalid' ||
        data?.error === 'Authentication required');

    if (res.status === 401 && isTerminalSessionExpiry) {
      if (requestToken && sessionToken === requestToken) {
        sessionToken = null;
        unauthorizedHandler?.();
      }
      throw new Error('Session expired. Please enter PIN to unlock again.');
    }

    if (!res.ok) {
      const errMsg = typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`;
      throw new Error(errMsg);
    }
    return data as T;
  }

  throw lastError || new Error('Request failed. Please retry.');
}
