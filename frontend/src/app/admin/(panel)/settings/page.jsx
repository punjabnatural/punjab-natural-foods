'use client';

import { useEffect, useState } from 'react';
import { useAdminQuery } from '@/hooks/useAdminQuery';
import { adminApi, ApiError } from '@/services/api';
import { ErrorBox, FormError, Loading, PageHeader, useToast } from '@/components/admin/AdminUI';
import { Spinner } from '@/components/ui';
import { useAdminUser } from '@/components/admin/AdminUser';

const SETTINGS_FIELDS = [
  'storeName', 'currency', 'shippingFee', 'freeShippingThreshold', 'contactPhone', 'contactEmail',
  'announcementText', 'whatsappNumber', 'aboutText', 'companyPhone', 'companyEmail',
  'companyAddress', 'companyCity', 'companyWebsite', 'storeVisitors', 'peopleReached',
  'happyCustomers', 'fiveStarRating',
];

function StoreSettings() {
  const toast = useToast();
  const { data, error, loading, reload } = useAdminQuery('settings');
  const [f, setF] = useState(null);
  const [saved, setSaved] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (data) {
      setF(data);
      setSaved(data);
    }
  }, [data]);

  const changed = !!f && !!saved && SETTINGS_FIELDS.some((key) => String(f[key] ?? '') !== String(saved[key] ?? ''));

  async function save(e) {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      await adminApi.put('settings', {
        storeName: f.storeName, currency: f.currency, shippingFee: Number(f.shippingFee),
        freeShippingThreshold: Number(f.freeShippingThreshold), contactPhone: f.contactPhone,
        contactEmail: f.contactEmail, announcementText: f.announcementText, whatsappNumber: f.whatsappNumber,
        aboutText: f.aboutText, companyPhone: f.companyPhone, companyEmail: f.companyEmail,
        companyAddress: f.companyAddress, companyCity: f.companyCity, companyWebsite: f.companyWebsite,
        storeVisitors: Number(f.storeVisitors), peopleReached: Number(f.peopleReached),
        happyCustomers: Number(f.happyCustomers), fiveStarRating: Number(f.fiveStarRating),
      });
      toast('Settings saved');
      setSaved(f);
      reload();
    } catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  }
  if (loading && !f) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!f) return null;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <form onSubmit={save} className="a-card w-full space-y-4 p-6">
      <h2 className="font-sans text-base font-bold">Store settings</h2>
      <FormError error={err} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="a-label" htmlFor="sn">Store name</label><input id="sn" required className="a-input" value={f.storeName} onChange={set('storeName')} /></div>
        <div><label className="a-label" htmlFor="cur">Currency code</label><input id="cur" required className="a-input" value={f.currency} onChange={set('currency')} /></div>
        <div><label className="a-label" htmlFor="sf">Delivery fee</label><input id="sf" required type="number" min="0" className="a-input" value={f.shippingFee} onChange={set('shippingFee')} /></div>
        <div><label className="a-label" htmlFor="ft">Free delivery over</label><input id="ft" required type="number" min="0" className="a-input" value={f.freeShippingThreshold} onChange={set('freeShippingThreshold')} /></div>
        <div><label className="a-label" htmlFor="cp">Contact phone</label><input id="cp" required className="a-input" value={f.contactPhone} onChange={set('contactPhone')} /></div>
        <div><label className="a-label" htmlFor="ce">Contact email</label><input id="ce" required type="email" className="a-input" value={f.contactEmail} onChange={set('contactEmail')} /></div>
      </div>
      <div><label className="a-label" htmlFor="announcement">Announcement bar text</label><input id="announcement" required maxLength="200" className="a-input" value={f.announcementText} onChange={set('announcementText')} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="a-label" htmlFor="whatsapp">WhatsApp number</label><input id="whatsapp" maxLength="40" className="a-input" value={f.whatsappNumber} onChange={set('whatsappNumber')} placeholder="+92..." /></div>
        <div><label className="a-label" htmlFor="about">About the store</label><textarea id="about" maxLength="3000" rows="3" className="a-input" value={f.aboutText} onChange={set('aboutText')} /></div>
      </div>
      <div>
        <h3 className="font-sans text-sm font-bold">Receipt and shipping label details</h3>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <div><label className="a-label" htmlFor="companyPhone">Company phone</label><input id="companyPhone" maxLength="40" className="a-input" value={f.companyPhone || ''} onChange={set('companyPhone')} /></div>
          <div><label className="a-label" htmlFor="companyEmail">Company email</label><input id="companyEmail" type="email" className="a-input" value={f.companyEmail || ''} onChange={set('companyEmail')} /></div>
          <div><label className="a-label" htmlFor="companyWebsite">Company website</label><input id="companyWebsite" type="url" className="a-input" value={f.companyWebsite || ''} onChange={set('companyWebsite')} placeholder="https://..." /></div>
          <div><label className="a-label" htmlFor="companyCity">Company city (shipping origin)</label><input id="companyCity" maxLength="100" className="a-input" value={f.companyCity || ''} onChange={set('companyCity')} /></div>
          <div className="sm:col-span-2"><label className="a-label" htmlFor="companyAddress">Company address</label><textarea id="companyAddress" maxLength="500" rows="2" className="a-input" value={f.companyAddress || ''} onChange={set('companyAddress')} /></div>
        </div>
      </div>
      <div>
        <h3 className="font-sans text-sm font-bold">Homepage stats</h3>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <div><label className="a-label" htmlFor="visitors">Store visitors</label><input id="visitors" type="number" min="0" max="1000000000" required className="a-input" value={f.storeVisitors} onChange={set('storeVisitors')} /></div>
          <div><label className="a-label" htmlFor="reached">People reached</label><input id="reached" type="number" min="0" max="1000000000" required className="a-input" value={f.peopleReached} onChange={set('peopleReached')} /></div>
          <div><label className="a-label" htmlFor="customers">Happy customers</label><input id="customers" type="number" min="0" max="1000000000" required className="a-input" value={f.happyCustomers} onChange={set('happyCustomers')} /></div>
          <div><label className="a-label" htmlFor="rating">5-star rating (0–5)</label><input id="rating" type="number" min="0" max="5" step="0.1" required className="a-input" value={f.fiveStarRating} onChange={set('fiveStarRating')} /></div>
        </div>
      </div>
      <div className="flex justify-end"><button className="a-btn-gold" disabled={busy || !changed}>{busy ? <Spinner /> : 'Save settings'}</button></div>
    </form>
  );
}

function PasswordForm() {
  const toast = useToast();
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const changed = Object.values(f).some(Boolean);

  async function save(e) {
    e.preventDefault(); setErr('');
    if (f.newPassword !== f.confirm) return setErr('The new passwords do not match');
    setBusy(true);
    try {
      // Goes through the proxy-less session route: the proxy only exposes /api/admin/*, so use the auth endpoint via the session route.
      const res = await fetch('/api/admin-session/password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ currentPassword: f.currentPassword, newPassword: f.newPassword }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new ApiError(res.status, data.error || 'Could not change password');
      toast('Password changed'); setF({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  }

  return (
    <form onSubmit={save} className="a-card w-full space-y-4 p-6">
      <h2 className="font-sans text-base font-bold">Change password</h2>
      <FormError error={err} />
      <div><label className="a-label" htmlFor="cpw">Current password</label><input id="cpw" type="password" required autoComplete="current-password" className="a-input" value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="a-label" htmlFor="npw">New password</label><input id="npw" type="password" required minLength={10} autoComplete="new-password" className="a-input" value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} /></div>
        <div><label className="a-label" htmlFor="cnf">Confirm new password</label><input id="cnf" type="password" required autoComplete="new-password" className="a-input" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} /></div>
      </div>
      <p className="text-xs text-neutral-500">At least 10 characters, with a letter and a number.</p>
      <div className="flex justify-end"><button className="a-btn-gold" disabled={busy || !changed}>{busy ? <Spinner /> : 'Change password'}</button></div>
    </form>
  );
}

export default function SettingsPage() {
  const user = useAdminUser();
  return (
    <>
      <PageHeader title="Settings" subtitle="Store details, delivery and your account." />
      <div className="grid w-full max-w-7xl gap-6">
        {user.role === 'admin' ? <StoreSettings /> : <div className="a-card p-6 text-sm text-neutral-600">Store settings can only be changed by an administrator.</div>}
        <PasswordForm />
      </div>
    </>
  );
}
