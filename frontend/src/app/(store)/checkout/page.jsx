'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Icon, Spinner } from '@/components/ui';
import OrderSummary from '@/components/OrderSummary';
import { useCart } from '@/hooks/useCart';
import { useOrderSummary } from '@/hooks/useOrderSummary';
import { api } from '@/services/api';

const empty = { fullName: '', phone: '', email: '', address: '', city: '', instructions: '' };

function validate(f) {
  const e = {};
  if (f.fullName.trim().length < 2) e.fullName = 'Please enter your full name';
  if (!/^\+?[\d\s\-()]{7,20}$/.test(f.phone.trim())) e.phone = 'Enter a valid phone number';
  if (f.email.trim() && !/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = 'Enter a valid email or leave it blank';
  if (f.address.trim().length < 8) e.address = 'Please enter your complete delivery address';
  if (f.city.trim().length < 2) e.city = 'Please enter your city';
  return e;
}

function Field({ id, label, error, optional, children }) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}{optional && <span className="ml-1 font-normal normal-case tracking-normal text-ink/40">(optional)</span>}</label>
      {children}
      {error && <p id={`${id}-err`} role="alert" className="mt-1.5 text-xs text-bad">{error}</p>}
    </div>
  );
}

export default function CheckoutPage() {
  const router = useRouter();
  const { lines, ready, clear } = useCart();
  const summary = useOrderSummary();
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');

  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined })); };
  const inputProps = (k) => ({ id: k, value: form[k], onChange: set(k), className: `field ${errors[k] ? 'border-bad focus:border-bad focus:ring-bad/20' : ''}`, 'aria-invalid': !!errors[k], 'aria-describedby': errors[k] ? `${k}-err` : undefined });

  async function onSubmit(e) {
    e.preventDefault();
    setServerError('');
    const v = validate(form);
    setErrors(v);
    if (Object.keys(v).length) { document.getElementById(Object.keys(v)[0])?.focus(); return; }

    setBusy(true);
    try {
      const order = await api.placeOrder({
        ...form,
        email: form.email.trim() || undefined,
        instructions: form.instructions.trim() || undefined,
        discountCode: summary.promo?.code,
        items: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
      });
      try {
        sessionStorage.setItem('pureharvest-last-order', JSON.stringify(order));
        sessionStorage.removeItem('pureharvest-promo');
      } catch { /* ignore */ }
      clear();
      router.push(`/order/${encodeURIComponent(order.orderNumber)}/receipt`);
    } catch (err) {
      if (err.details?.length) {
        const m = {};
        err.details.forEach((d) => { if (d.field && !m[d.field]) m[d.field] = d.message; });
        setErrors(m);
      }
      setServerError(err.message);
      setBusy(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  if (!ready) return <div className="container-x py-20"><div className="skeleton h-96 w-full" /></div>;

  if (lines.length === 0) {
    return (
      <div className="container-x py-24 text-center">
        <h1 className="text-3xl font-semibold">Your cart is empty</h1>
        <p className="mt-3 text-ink/60">Add something to your cart before checking out.</p>
        <Link href="/shop" className="btn-gold mt-8">Browse Products</Link>
      </div>
    );
  }

  return (
    <div className="container-x py-12">
      <h1 className="text-3xl font-semibold sm:text-4xl">Checkout</h1>
      <div className="mt-2 h-px w-16 bg-gold" />

      {serverError && (
        <div role="alert" className="mt-8 flex items-start gap-3 rounded-2xl border border-bad/30 bg-bad/5 p-5 text-sm text-bad">
          <Icon name="close" size={18} className="mt-0.5 shrink-0" />
          <div><p className="font-semibold">We could not place your order</p><p className="mt-1">{serverError}</p>
            <Link href="/cart" className="mt-2 inline-block font-semibold underline">Review your cart</Link></div>
        </div>
      )}

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_380px]">
        <form id="checkout-form" onSubmit={onSubmit} noValidate className="space-y-8">
          <section className="rounded-3xl bg-white p-6 shadow-soft sm:p-8">
            <h2 className="font-serif text-xl font-semibold">Delivery Details</h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <Field id="fullName" label="Full name" error={errors.fullName}><input {...inputProps('fullName')} autoComplete="name" placeholder="Your full name" /></Field>
              <Field id="phone" label="Phone number" error={errors.phone}><input {...inputProps('phone')} type="tel" autoComplete="tel" inputMode="tel" placeholder="03XX XXXXXXX" /></Field>
              <div className="sm:col-span-2"><Field id="email" label="Email" optional error={errors.email}><input {...inputProps('email')} type="email" autoComplete="email" placeholder="you@example.com" /></Field></div>
              <div className="sm:col-span-2"><Field id="address" label="Complete delivery address" error={errors.address}><textarea {...inputProps('address')} rows={3} autoComplete="street-address" placeholder="House / flat number, street, area" /></Field></div>
              <Field id="city" label="City" error={errors.city}><input {...inputProps('city')} autoComplete="address-level2" placeholder="e.g. Lahore" /></Field>
              <div className="sm:col-span-2"><Field id="instructions" label="Delivery instructions" optional error={errors.instructions}><textarea {...inputProps('instructions')} rows={2} placeholder="Landmarks, preferred time, gate code…" /></Field></div>
            </div>
          </section>

          <section className="rounded-3xl bg-white p-6 shadow-soft sm:p-8">
            <h2 className="font-serif text-xl font-semibold">Payment Method</h2>
            <label className="mt-5 flex items-center gap-4 rounded-2xl border-2 border-gold bg-gold-soft/60 p-5">
              <input type="radio" checked readOnly className="h-4 w-4 accent-[#D4AF37]" />
              <span><span className="block font-semibold">Cash on Delivery</span><span className="text-sm text-ink/60">Pay in cash when your order arrives.</span></span>
              <Icon name="truck" className="ml-auto text-gold-dark" size={26} />
            </label>
          </section>
        </form>

        <OrderSummary summary={summary} lines={lines} showItems>
          <button type="submit" form="checkout-form" disabled={busy} className="btn-gold mt-6 w-full py-4">
            {busy ? <><Spinner /> Placing order…</> : <>Place Order <Icon name="arrow" size={16} /></>}
          </button>
          <p className="mt-3 text-center text-xs text-ink/50">By placing your order you agree to be contacted to confirm delivery.</p>
        </OrderSummary>
      </div>
    </div>
  );
}
