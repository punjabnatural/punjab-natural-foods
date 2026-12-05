'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Icon, Spinner } from '@/components/ui';
import { STATUS_LABELS } from '@/services/format';

/* ---------------- Badges (green = good, red = bad, gold = waiting) ---------------- */
const TONES = {
  green: 'bg-ok/10 text-emerald-700 ring-ok/30',
  solidGreen: 'bg-ok text-white ring-ok',
  red: 'bg-bad/10 text-red-700 ring-bad/30',
  gold: 'bg-gold-soft text-gold-dark ring-gold/40',
  gray: 'bg-neutral-100 text-neutral-600 ring-neutral-300',
};

export function Badge({ tone = 'gray', children, dot = true }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${TONES[tone]}`}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}{children}
    </span>
  );
}

const ORDER_TONE = { pending: 'gold', confirmed: 'green', processing: 'green', shipped: 'green', delivered: 'solidGreen', cancelled: 'red' };
export const OrderBadge = ({ status }) => <Badge tone={ORDER_TONE[status] || 'gray'}>{STATUS_LABELS[status] || status}</Badge>;
export const ActiveBadge = ({ active }) => <Badge tone={active ? 'green' : 'red'}>{active ? 'Active' : 'Inactive'}</Badge>;
export function StockBadge({ status }) {
  const map = { in_stock: ['green', 'In stock'], low_stock: ['gold', 'Low stock'], out_of_stock: ['red', 'Out of stock'] };
  const [tone, label] = map[status] || ['gray', status];
  return <Badge tone={tone}>{label}</Badge>;
}

/* ---------------- Toasts ---------------- */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((message, type = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-5 right-5 z-[70] flex w-[calc(100%-2.5rem)] max-w-sm flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} role="status" className={`pointer-events-auto flex animate-fade-up items-start gap-3 rounded-xl border bg-white px-4 py-3 text-sm shadow-lift ${t.type === 'error' ? 'border-bad/40' : 'border-ok/40'}`}>
            <span className={`mt-0.5 h-2 w-2 shrink-0 rounded-full ${t.type === 'error' ? 'bg-bad' : 'bg-ok'}`} />
            <span className="flex-1">{t.message}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------------- Layout helpers ---------------- */
export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="font-sans text-2xl font-bold tracking-tight">{title}</h1>{subtitle && <p className="mt-1 text-sm text-neutral-500">{subtitle}</p>}</div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export function Loading({ label = 'Loading…' }) {
  return <div className="flex items-center justify-center gap-3 py-16 text-sm text-neutral-500"><Spinner />{label}</div>;
}

export function ErrorBox({ error, onRetry }) {
  return (
    <div role="alert" className="rounded-xl border border-bad/30 bg-bad/5 p-5 text-sm text-red-700">
      <p className="font-semibold">Something went wrong</p><p className="mt-1">{error?.message || String(error)}</p>
      {onRetry && <button onClick={onRetry} className="a-btn-ghost mt-3">Try again</button>}
    </div>
  );
}

export function Empty({ title, text }) {
  return <div className="px-6 py-14 text-center"><p className="font-semibold">{title}</p>{text && <p className="mt-1 text-sm text-neutral-500">{text}</p>}</div>;
}

export function Pagination({ pagination, onPage }) {
  if (!pagination || pagination.totalPages <= 1) return pagination ? <p className="px-4 py-3 text-xs text-neutral-500">{pagination.total} total</p> : null;
  const { page, totalPages, total } = pagination;
  return (
    <div className="flex items-center justify-between border-t border-neutral-200 px-4 py-3 text-sm">
      <span className="text-xs text-neutral-500">{total} total · page {page} of {totalPages}</span>
      <div className="flex gap-2">
        <button className="a-btn-ghost py-1.5" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
        <button className="a-btn-ghost py-1.5" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}

export function Modal({ title, onClose, children, wide = false, fullScreen = false, footer, headerActions }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose]);
  return (
    <div className={`fixed inset-0 z-[60] flex ${fullScreen ? 'items-stretch justify-center' : 'items-end justify-center sm:items-center sm:p-6'}`} role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 animate-fade-in bg-ink/50" onClick={onClose} />
      <div className={`relative flex animate-fade-up flex-col bg-white shadow-lift ${fullScreen ? 'h-full max-h-full w-full max-w-none rounded-none' : `max-h-[92vh] w-full rounded-t-2xl sm:rounded-2xl ${wide ? 'max-w-3xl' : 'max-w-lg'}`}`}>
        <div className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-6 py-4">
          <h2 className="font-sans text-lg font-bold">{title}</h2>
          <div className="flex items-center gap-1">
            {headerActions}
            <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-neutral-100" aria-label="Close"><Icon name="close" size={18} /></button>
          </div>
        </div>
        <div className={`overflow-y-auto px-6 py-5 ${fullScreen ? 'min-h-0 flex-1' : ''}`}>{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-neutral-200 bg-neutral-50 px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}

export function Confirm({ title, message, confirmLabel = 'Delete', onConfirm, onCancel, busy }) {
  return (
    <Modal title={title} onClose={onCancel} footer={<>
      <button className="a-btn-ghost" onClick={onCancel}>Cancel</button>
      <button className="a-btn bg-bad text-white hover:bg-red-600" onClick={onConfirm} disabled={busy}>{busy ? <Spinner /> : confirmLabel}</button>
    </>}>
      <p className="text-sm text-neutral-600">{message}</p>
    </Modal>
  );
}

export function FormError({ error }) {
  if (!error) return null;
  return <p role="alert" className="rounded-lg bg-bad/10 px-3 py-2 text-sm text-red-700">{error}</p>;
}
