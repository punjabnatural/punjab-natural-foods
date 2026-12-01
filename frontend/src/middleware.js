import { NextResponse } from 'next/server';

// Gate the admin area: no session cookie -> login. (The API re-verifies the token on every call.)
export function middleware(request) {
  const { pathname } = request.nextUrl;
  const hasSession = request.cookies.has('ph_admin');
  const isLogin = pathname === '/admin/login';

  if (!hasSession && !isLogin) {
    const url = request.nextUrl.clone();
    url.pathname = '/admin/login';
    url.search = '';
    return NextResponse.redirect(url);
  }
  if (hasSession && isLogin) {
    const url = request.nextUrl.clone();
    url.pathname = '/admin';
    return NextResponse.redirect(url);
  }
  const res = NextResponse.next();
  res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  res.headers.set('Cache-Control', 'no-store');
  return res;
}

export const config = { matcher: ['/admin', '/admin/:path*'] };
