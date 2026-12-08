const LOCAL_API = 'http://localhost:4000';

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
