'use client';

import { useState } from 'react';
import { api } from '@/services/api';
import { Spinner } from '@/components/ui';

export default function ContactForm() {
  const [values, setValues] = useState({ name: '', email: '', message: '' });
  const [state, setState] = useState({ status: 'idle', message: '' });

  async function submit(event) {
    event.preventDefault();
    setState({ status: 'loading', message: '' });
    try {
      await api.contact(values);
      setValues({ name: '', email: '', message: '' });
      setState({ status: 'success', message: 'Thanks for reaching out. Our team will be in touch.' });
    } catch (error) {
      setState({ status: 'error', message: error.message });
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div><label htmlFor="contact-name" className="label">Your name</label><input id="contact-name" className="field" required minLength={2} maxLength={120} value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} /></div>
      <div><label htmlFor="contact-email" className="label">Email address</label><input id="contact-email" type="email" className="field" required maxLength={200} value={values.email} onChange={(event) => setValues({ ...values, email: event.target.value })} /></div>
      <div><label htmlFor="contact-message" className="label">How can we help?</label><textarea id="contact-message" className="field min-h-36 resize-y" required minLength={10} maxLength={3000} value={values.message} onChange={(event) => setValues({ ...values, message: event.target.value })} /></div>
      <button type="submit" disabled={state.status === 'loading'} className="btn-gold w-full py-3.5">{state.status === 'loading' ? <Spinner /> : 'Send message'}</button>
      <p aria-live="polite" className={`min-h-5 text-center text-sm ${state.status === 'error' ? 'text-bad' : 'text-ok'}`}>{state.message}</p>
    </form>
  );
}
