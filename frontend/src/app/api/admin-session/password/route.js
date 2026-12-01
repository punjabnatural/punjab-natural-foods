import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

/** Password change for the signed-in admin (uses the httpOnly session cookie). */
export async function POST(request) {
  const token = (await cookies()).get('ph_admin')?.value;
  if (!token) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const res = await fetch(`${API}/api/auth/change-password`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ currentPassword: body.currentPassword, newPassword: body.newPassword }), cache: 'no-store',
  }).catch(() => null);
  if (!res) return NextResponse.json({ error: 'Cannot reach the API server' }, { status: 502 });
  return NextResponse.json(await res.json().catch(() => ({})), { status: res.status });
}
