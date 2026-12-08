const DEFAULT_CORS_ORIGINS = ['https://punjab-natural-foods.vercel.app'];

function parseOriginList(name, value) {
  if (!value) return [];
  return value.split(',').map((entry) => {
    const origin = entry.trim();
    if (!origin) return null;
    let url;
    try {
      url = new URL(origin);
    } catch {
      throw new Error(`${name} contains an invalid frontend origin`);
    }
    if (!['http:', 'https:'].includes(url.protocol)) {
      throw new Error(`${name} frontend origins must use HTTP or HTTPS`);
    }
    return url.origin;
  }).filter(Boolean);
}

export function getCorsOrigins({ isProd, corsOrigin, corsOrigins, frontendUrl }) {
  const configured = [
    ...parseOriginList('CORS_ORIGIN', corsOrigin),
    ...parseOriginList('CORS_ORIGINS', corsOrigins),
    ...parseOriginList('FRONTEND_URL', frontendUrl),
  ];
  const defaults = [...DEFAULT_CORS_ORIGINS];
  if (!isProd && configured.length === 0) defaults.push('http://localhost:3000');
  return [...new Set([...defaults, ...configured])];
}

export function requireNeonSsl(databaseUrl) {
  const url = new URL(databaseUrl);
  if (url.hostname === 'neon.tech' || url.hostname.endsWith('.neon.tech')) {
    url.searchParams.set('sslmode', 'require');
  }
  return url.toString();
}
