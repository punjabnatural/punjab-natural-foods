'use client';

import { useState } from 'react';
import { api } from '@/services/api';
import { Spinner, Stars } from '@/components/ui';

export default function ReviewSection({ reviews = [], products = [] }) {
  const [form, setForm] = useState({ name: '', email: '', productSlug: '', rating: '5', body: '' });
  const [state, setState] = useState({ status: 'idle', message: '' });

  async function submit(event) {
    event.preventDefault();
    setState({ status: 'loading', message: '' });
    const { productSlug, ...payload } = form;
    try {
      await api.submitReview({ ...payload, rating: Number(form.rating), ...(productSlug ? { productSlug } : {}) });
      setForm({ name: '', email: '', productSlug: '', rating: '5', body: '' });
      setState({ status: 'success', message: 'Thank you. Your review has been sent for approval.' });
    } catch (error) {
      setState({ status: 'error', message: error.message });
    }
  }

  return (
    <section className="container-x py-section sm:py-section-lg">
      <div className="text-center">
        <p className="eyebrow">Kind words</p>
        <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">From our customers</h2>
        <div className="gold-rule" />
      </div>

      {reviews.length ? (
        <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {reviews.slice(0, 4).map((review) => (
            <article key={review.id} className="flex flex-col rounded-2xl bg-white p-6 shadow-soft">
              <Stars n={Number(review.rating)} />
              <p className="mt-4 flex-1 font-serif text-base italic leading-relaxed">“{review.body}”</p>
              <div className="mt-5 border-t border-ink/10 pt-4 text-sm">
                <p className="font-semibold">{review.name}</p>
                {review.product_bought && <p className="mt-1 text-xs text-ink/50">{review.product_bought}</p>}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="mt-10 text-center text-sm text-ink/55">Be the first to share your experience.</p>
      )}

      <div className="mx-auto mt-14 max-w-3xl rounded-3xl border border-ink/10 bg-white p-6 shadow-soft sm:p-9">
        <div className="text-center">
          <p className="eyebrow">Your experience matters</p>
          <h3 className="mt-2 font-serif text-2xl font-semibold">Write a review</h3>
        </div>
        <form onSubmit={submit} className="mt-7 grid gap-5 sm:grid-cols-2">
          <div><label className="label" htmlFor="review-name">Name</label><input id="review-name" className="field" required minLength={2} maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label" htmlFor="review-email">Email</label><input id="review-email" type="email" className="field" required maxLength={200} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><label className="label" htmlFor="review-product">Product bought</label>
            <select id="review-product" className="field" value={form.productSlug} onChange={(e) => setForm({ ...form, productSlug: e.target.value })}>
              <option value="">Select a product (optional)</option>
              {products.map((product) => <option key={product.id} value={product.slug}>{product.name}</option>)}
            </select>
          </div>
          <div><label className="label" htmlFor="review-rating">Rating</label><select id="review-rating" className="field" value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })}>
            {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} {rating === 1 ? 'star' : 'stars'}</option>)}
          </select></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="review-body">Your review</label><textarea id="review-body" className="field min-h-28 resize-y" required minLength={5} maxLength={2000} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></div>
          <div className="sm:col-span-2 flex flex-col items-center gap-3">
            <button type="submit" disabled={state.status === 'loading'} className="btn-dark min-w-44">{state.status === 'loading' ? <Spinner /> : 'Submit review'}</button>
            <p aria-live="polite" className={`min-h-5 text-center text-sm ${state.status === 'error' ? 'text-bad' : state.status === 'success' ? 'text-ok' : 'text-ink/55'}`}>{state.message}</p>
          </div>
        </form>
      </div>
    </section>
  );
}
