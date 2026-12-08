import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { apiUrl, getServerApiBase, logApiTransportFailure } from '@/services/api-url.mjs';

const API = getServerApiBase();
export const COOKIE = 'ph_admin';

const cookieOpts = {
  httpOnly: true,                       // not readable from JavaScript (XSS cannot steal it)
  sameSite: 'strict',                   // not sent on cross-site requests (CSRF)
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: 60 * 60 * 8,
};

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  let res;
  try {
    res = await fetch(apiUrl(API, 'api/auth/login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': request.headers.get('x-forwarded-for') || '' },
      body: JSON.stringify({ email: body.email, password: body.password }),
    });
  } catch (error) {
    logApiTransportFailure('Admin login', 'POST', apiUrl(API, 'api/auth/login'), error);
    return NextResponse.json({ error: 'Cannot reach the API server' }, { status: 502 });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return NextResponse.json({ error: data.error || 'Login failed' }, { status: res.status });
  (await cookies()).set(COOKIE, data.token, cookieOpts);
  return NextResponse.json({ user: data.user });
}

export async function GET() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  let res;
  try {
    res = await fetch(apiUrl(API, 'api/auth/me'), { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
  } catch (error) {
    logApiTransportFailure('Admin session', 'GET', apiUrl(API, 'api/auth/me'), error);
    res = null;
  }
  if (!res || !res.ok) {
    (await cookies()).delete(COOKIE);
    return NextResponse.json({ error: 'Session expired' }, { status: 401 });
  }
  return NextResponse.json({ user: await res.json() });
}

export async function DELETE() {
  (await cookies()).delete(COOKIE);
  return NextResponse.json({ ok: true });
}
