import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { apiUrl, getServerApiBase, logApiTransportFailure } from '@/services/api-url.mjs';

const API = getServerApiBase();
const COOKIE = 'ph_admin';

/**
 * Forwards admin requests to the Fastify API, attaching the JWT from the httpOnly cookie.
 * The browser never sees the token. Only /api/admin/* on the backend is reachable through here.
 */
async function forward(request, { params }) {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });

  const { path } = await params;
  const target = apiUrl(API, `api/admin/${path.map(encodeURIComponent).join('/')}${new URL(request.url).search}`);

  const headers = { Authorization: `Bearer ${token}` };
  const type = request.headers.get('content-type');
  if (type) headers['Content-Type'] = type;

  const hasBody = !['GET', 'HEAD'].includes(request.method);
  let res;
  try {
    res = await fetch(target, {
      method: request.method,
      headers,
      body: hasBody ? Buffer.from(await request.arrayBuffer()) : undefined,
      cache: 'no-store',
    });
  } catch (error) {
    logApiTransportFailure('Admin proxy', request.method, target, error);
    return NextResponse.json({ error: 'Cannot reach the API server' }, { status: 502 });
  }

  if (res.status === 401) (await cookies()).delete(COOKIE);
  if (res.status === 204) return new NextResponse(null, { status: 204 });
  return new NextResponse(await res.text(), { status: res.status, headers: { 'Content-Type': res.headers.get('content-type') || 'application/json' } });
}

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE };
