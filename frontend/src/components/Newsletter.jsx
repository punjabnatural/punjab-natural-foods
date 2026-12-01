'use client';

import { useState } from 'react';
import { api } from '@/services/api';
import { Spinner } from '@/components/ui';

export default function Newsletter({ dark = false }) {
  const [email, setEmail] = useState('');
  const [state, setState] = useState({ status: 'idle', message: '' });

  async function onSubmit(e) {
    e.preventDefault();
    setState({ status: 'loading', message: '' });
    try {
      await api.subscribe(email);
      setEmail('');
      setState({ status: 'done', message: 'Thank you for subscribing. Welcome to Punjab Natural Foods.' });
    } catch (err) {
      setState({ status: 'error', message: err.message });
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto w-full max-w-lg" noValidate>
      <div className={`flex flex-col gap-3 rounded-3xl p-1.5 sm:flex-row sm:rounded-full ${dark ? 'bg-white/10 ring-1 ring-white/15' : 'bg-white shadow-soft'}`}>
        <label htmlFor="nl-email" className="sr-only">Email address</label>
        <input id="nl-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email address"
          className={`min-w-0 flex-1 rounded-full bg-transparent px-5 py-3 text-sm outline-none ${dark ? 'text-white placeholder:text-white/40' : 'placeholder:text-ink/40'}`} />
        <button disabled={state.status === 'loading'} className="btn-gold">{state.status === 'loading' ? <Spinner /> : 'Subscribe'}</button>
      </div>
      <p aria-live="polite" className={`mt-3 text-center text-sm ${state.status === 'error' ? 'text-bad' : 'text-ok'}`}>{state.message}</p>
    </form>
  );
}
