export class ApiError extends Error {
  status: number;
  code?: string;
  retryable: boolean;

  constructor(message: string, status: number, code?: string, retryable = true) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.retryable = retryable;
  }
}

export async function parseApiResponse<T>(res: Response): Promise<T> {
  const contentType = res.headers.get('content-type') || '';
  const rawText = await res.text();
  const trimmed = rawText.trim();

  const looksLikeJson =
    contentType.includes('application/json') ||
    trimmed.startsWith('{') ||
    trimmed.startsWith('[');

  if (looksLikeJson && trimmed.length > 0) {
    let parsed: Record<string, unknown> | null = null;
    try {
      parsed = JSON.parse(trimmed) as Record<string, unknown>;
    } catch {
      throw new ApiError('Received an incomplete response from the server. Please try again.', res.status);
    }

    if (!res.ok) {
      const code = typeof parsed?.code === 'string' ? parsed.code : undefined;
      const retryable = typeof parsed?.retryable === 'boolean' ? parsed.retryable : res.status >= 500 || res.status === 429;
      const msg =
        typeof parsed?.error === 'string' && parsed.error
          ? parsed.error
          : `Request failed (${res.status}). Please try again.`;
      throw new ApiError(msg, res.status, code, retryable);
    }

    return parsed as unknown as T;
  }

  if (trimmed.startsWith('<') || contentType.includes('text/html')) {
    throw new ApiError(
      'The TalkTantra server is waking up or temporarily busy. Please wait a few seconds and try again.',
      res.status || 503
    );
  }

  if (!res.ok) {
    throw new ApiError(`Request failed (${res.status}). Please try again.`, res.status);
  }

  throw new ApiError('Unexpected empty response from the server. Please try again.', res.status || 500);
}

export async function fetchApiJson<T>(
  url: string,
  init: RequestInit,
  timeoutMs = 60000
): Promise<T> {
  const doFetch = async () => {
    try {
      const signal =
        init.signal ??
        (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
          ? AbortSignal.timeout(timeoutMs)
          : undefined);
      return await fetch(url, { ...init, signal });
    } catch (err) {
      if (err instanceof Error && (err.name === 'AbortError' || err.name === 'TimeoutError')) {
        throw new ApiError(
          'The request timed out while waiting for the AI response. Please click Try Again.',
          504,
          'REQUEST_TIMEOUT',
          true
        );
      }
      throw new ApiError(
        'Network error: unable to reach the TalkTantra server. Please check your connection and try again.',
        0,
        'NETWORK_ERROR',
        true
      );
    }
  };

  let res = await doFetch();
  const contentType = res.headers.get('content-type') || '';

  // Only retry once if a proxy returned a temporary HTML wake-up page or 502/504 without JSON error body
  if (
    contentType.includes('text/html') ||
    ((res.status === 502 || res.status === 504) && !contentType.includes('application/json'))
  ) {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    res = await doFetch();
  }

  return parseApiResponse<T>(res);
}
