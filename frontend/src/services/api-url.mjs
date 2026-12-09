const LOCAL_API = 'http://localhost:4000';
const RETRY_DELAYS = [1000, 2000, 4000];
const RETRYABLE_STATUSES = new Set([502, 503, 504]);
const IDEMPOTENT_METHODS = new Set(['GET', 'HEAD', 'OPTIONS', 'PUT', 'DELETE']);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function hasIdempotencyKey(headers = {}) {
  if (!headers) return false;
  if (typeof Headers !== 'undefined' && headers instanceof Headers) return headers.has('Idempotency-Key');
  return Object.keys(headers).some((name) => name.toLowerCase() === 'idempotency-key' && Boolean(headers[name]));
}

export async function fetchWithRetry(url, options = {}, {
  onRetry,
  fetchImpl = fetch,
  sleepImpl = sleep,
  timeoutMs = 30000,
} = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const mayRetry = IDEMPOTENT_METHODS.has(method) || hasIdempotencyKey(options.headers);

  for (let retry = 0; ; retry += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    let response;
    let networkError;
    try {
      response = await fetchImpl(url, { ...options, signal: controller.signal });
    } catch (error) {
      networkError = error;
    } finally {
      clearTimeout(timeout);
    }

    const shouldRetry = mayRetry && retry < RETRY_DELAYS.length &&
      (networkError || RETRYABLE_STATUSES.has(response?.status));
    if (!shouldRetry) {
      if (networkError) throw networkError;
      return response;
    }

    if (response?.body) {
      try {
        await response.body.cancel();
      } catch (error) {
        console.warn('[api] Failed to discard a retry response body', error);
      }
    }
    const delayMs = RETRY_DELAYS[retry];
    onRetry?.({ retry: retry + 1, delayMs });
    await sleepImpl(delayMs);
  }
}

export function normalizeApiBaseUrl(value, variableName, isProduction = process.env.NODE_ENV === 'production') {
  const configuredUrl = typeof value === 'string' ? value.trim() : '';
  if (!configuredUrl) {
    if (isProduction) throw new Error(`Missing ${variableName}; configure the backend URL before building for production.`);
    return LOCAL_API;
  }

  let url;
  try {
    url = new URL(configuredUrl);
  } catch {
    throw new Error(`${variableName} must be an absolute backend URL, such as https://api.example.com.`);
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error(`${variableName} must be an HTTP(S) backend origin without credentials, query, or fragment.`);
  }
  if (url.pathname.replace(/\/+$/, '')) {
    throw new Error(`${variableName} must be a backend origin without an API path.`);
  }
  return url.origin;
}

export function getPublicApiBase() {
  return normalizeApiBaseUrl(process.env.NEXT_PUBLIC_API_URL, 'NEXT_PUBLIC_API_URL');
}

export function getServerApiBase() {
  return normalizeApiBaseUrl(
    process.env.API_URL?.trim() || process.env.NEXT_PUBLIC_API_URL,
    'API_URL or NEXT_PUBLIC_API_URL'
  );
}

export function apiUrl(base, path) {
  return `${base.replace(/\/+$/, '')}/${String(path).replace(/^\/+/, '')}`;
}

export function logApiTransportFailure(scope, method, url, error) {
  const failure = error instanceof Error ? error : new Error(String(error));
  let endpoint = String(url).split('?')[0];
  try {
    const parsed = new URL(url, 'http://localhost');
    endpoint = `${parsed.origin}${parsed.pathname}`;
  } catch {
    endpoint = String(url).split('?')[0];
  }
  console.error(`[api] ${scope} network request failed`, {
    method,
    endpoint,
    error: failure.message,
    code: failure.cause?.code,
  });
}
