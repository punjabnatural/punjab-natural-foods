'use client';

import { useState } from 'react';
import { Logo, Spinner } from '@/components/ui';
import { auth } from '@/services/api';

export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await auth.login(email, password);
      window.location.href = '/admin';
    } catch (err) {
      setError(err.status === 429 ? 'Too many attempts. Please wait a few minutes and try again.' : err.message);
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-ink px-5 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center"><Logo light /></div>
        <form onSubmit={onSubmit} className="rounded-3xl bg-white p-8 shadow-lift">
          <h1 className="font-serif text-2xl font-semibold">Admin sign in</h1>
          <p className="mt-1 text-sm text-neutral-500">Manage products, orders and inventory.</p>
          <div className="mt-6 space-y-4">
            <div><label htmlFor="email" className="a-label">Email</label><input id="email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className="a-input py-2.5" /></div>
            <div><label htmlFor="password" className="a-label">Password</label><input id="password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="a-input py-2.5" /></div>
            {error && <p role="alert" className="rounded-lg bg-bad/10 px-3 py-2 text-sm text-red-700">{error}</p>}
            <button disabled={busy} className="a-btn-gold w-full py-3">{busy ? <Spinner /> : 'Sign in'}</button>
          </div>
        </form>
        <p className="mt-6 text-center text-xs text-white/40">Authorised staff only.</p>
      </div>
    </main>
  );
}
